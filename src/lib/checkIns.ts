import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { EXAMPLE_ACTIVITIES, EXPLORATION_PATHS, getPathById } from '../data/catalog';
import { getCatalogTopicById } from '../data/sharedCatalog';
import type {
  CheckInLearningFeeling,
  CheckInNextDirection,
  CheckInSkillTarget,
  CheckInSkillType,
  CustomTopic,
  ExplorationChecklistItem,
  SkillCheckIn,
  SkillCheckInFields,
} from '../types';
import { getChecklistStatusLabel } from './explorationChecklist';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  CHECK_IN_OPTIONAL_RANDOM_INPUT_MESSAGE,
  CHECK_IN_RANDOM_INPUT_MESSAGE,
  isMeaninglessCheckInText,
} from './textQuality';

/* Synchronized verbatim with firebase-blueprint.json and firestore.rules */
export const CHECK_IN_LIMITS = {
  skillKeyMin: 3,
  skillKeyMax: 160,
  skillIdMax: 80,
  skillTitleSnapshotMax: 120,
  whatTriedMin: 4,
  whatTriedMax: 1200,
  whatLearnedMax: 1200,
  learningFeelingsMax: 7,
  feelingNoteMax: 600,
  difficultiesNoteMax: 1200,
  nextStepPlanMax: 600,
} as const;

export const LEARNING_FEELING_OPTIONS: { value: CheckInLearningFeeling; label: string }[] = [
  { value: 'curious', label: 'Curious' },
  { value: 'interested', label: 'Interested' },
  { value: 'focused', label: 'Focused' },
  { value: 'bored', label: 'Bored' },
  { value: 'frustrated', label: 'Frustrated' },
  { value: 'overwhelmed', label: 'Overwhelmed' },
  { value: 'satisfied', label: 'Satisfied' },
];

export const NEXT_DIRECTION_OPTIONS: {
  value: CheckInNextDirection;
  label: string;
  helper: string;
}[] = [
  {
    value: 'continue',
    label: 'Continue',
    helper: 'Keep exploring this skill or path in a similar way.',
  },
  {
    value: 'change-approach',
    label: 'Change my learning approach',
    helper: 'Stay with this topic, but adjust the steps, pace, or resource.',
  },
  {
    value: 'pause',
    label: 'Pause',
    helper: 'Set this aside for now—no penalty, and you can revisit later.',
  },
  {
    value: 'explore-else',
    label: 'Explore something else',
    helper: 'Shift your attention to a different skill or path.',
  },
];

const MAX_LIST_RESULTS = 200;
const ALLOWED_SKILL_TYPES = new Set<string>(['path', 'activity', 'custom-topic', 'catalog-topic']);
const ALLOWED_LEARNING_FEELINGS = new Set<string>(LEARNING_FEELING_OPTIONS.map((o) => o.value));
const ALLOWED_NEXT_DIRECTIONS = new Set<string>(NEXT_DIRECTION_OPTIONS.map((o) => o.value));
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const SKILL_KEY_PATTERN = /^(path|activity|custom-topic|catalog-topic):[a-zA-Z0-9_-]+$/;

export function makeSkillKey(skillType: CheckInSkillType, skillId: string): string {
  return `${skillType}:${skillId}`;
}

export function parseSkillKey(
  skillKey: string | undefined,
): { skillType: CheckInSkillType; skillId: string } | null {
  if (!skillKey || !SKILL_KEY_PATTERN.test(skillKey)) return null;
  const colonIdx = skillKey.indexOf(':');
  if (colonIdx <= 0) return null;
  const skillType = skillKey.slice(0, colonIdx);
  const skillId = skillKey.slice(colonIdx + 1);
  if (!ALLOWED_SKILL_TYPES.has(skillType) || !ID_PATTERN.test(skillId)) return null;
  return { skillType: skillType as CheckInSkillType, skillId };
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!DATE_PATTERN.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getLearningFeelingLabel(feeling: CheckInLearningFeeling): string {
  return LEARNING_FEELING_OPTIONS.find((o) => o.value === feeling)?.label ?? feeling;
}

export function getNextDirectionLabel(direction: CheckInNextDirection): string {
  return NEXT_DIRECTION_OPTIONS.find((o) => o.value === direction)?.label ?? direction;
}

export function getSkillTypeLabel(skillType: CheckInSkillType): string {
  switch (skillType) {
    case 'path':
      return 'Curated path';
    case 'activity':
      return 'Starter activity';
    case 'custom-topic':
      return 'Your skill (private)';
    case 'catalog-topic':
      return 'Catalog skill';
  }
}

export function buildAllSkillTargets(
  customTopics: CustomTopic[],
  existingCheckIns: SkillCheckIn[],
  checklistItems: ExplorationChecklistItem[] = [],
): CheckInSkillTarget[] {
  const byKey = new Map<string, CheckInSkillTarget>();

  // 1. Signed-in student's Active Learnings (stable skillType + skillId reference)
  for (const item of checklistItems) {
    const key = makeSkillKey(item.topicType, item.topicId);
    const statusLabel = getChecklistStatusLabel(item.status);
    const sourceLabel = getSkillTypeLabel(item.topicType);
    byKey.set(key, {
      skillKey: key,
      skillType: item.topicType,
      skillId: item.topicId,
      title: item.chosenTitle,
      subtitle: `Active Learnings (${statusLabel}) · ${sourceLabel}`,
      isInActiveLearnings: true,
      checklistStatus: item.status,
    });
  }

  // 2. Curated paths
  for (const path of EXPLORATION_PATHS) {
    const key = makeSkillKey('path', path.id);
    if (!byKey.has(key)) {
      byKey.set(key, {
        skillKey: key,
        skillType: 'path',
        skillId: path.id,
        title: path.title,
        subtitle: 'Curated exploration path',
        isInActiveLearnings: false,
      });
    }
  }

  // 3. Curated starter activities / named skills
  for (const activity of EXAMPLE_ACTIVITIES) {
    const path = getPathById(activity.pathId);
    const key = makeSkillKey('activity', activity.id);
    if (!byKey.has(key)) {
      byKey.set(key, {
        skillKey: key,
        skillType: 'activity',
        skillId: activity.id,
        title: activity.namedSkill,
        subtitle: `Starter activity · ${path?.shortLabel ?? activity.pathId}`,
        isInActiveLearnings: false,
      });
    }
  }

  // 4. Saved student-added custom topics (skip if already represented via Active Learnings)
  for (const topic of customTopics) {
    const key = makeSkillKey('custom-topic', topic.id);
    if (!byKey.has(key)) {
      byKey.set(key, {
        skillKey: key,
        skillType: 'custom-topic',
        skillId: topic.id,
        title: topic.title,
        subtitle: 'Your skill (private) · not yet in Active Learnings',
        isInActiveLearnings: false,
      });
    }
  }

  // 5. Preserve historical check-in targets even if a skill was removed from Active Learnings or deleted
  for (const entry of existingCheckIns) {
    if (!byKey.has(entry.skillKey)) {
      const catalogTopic =
        entry.skillType === 'catalog-topic' ? getCatalogTopicById(entry.skillId) : undefined;
      byKey.set(entry.skillKey, {
        skillKey: entry.skillKey,
        skillType: entry.skillType,
        skillId: entry.skillId,
        title: entry.skillTitleSnapshot || catalogTopic?.name || entry.skillId,
        subtitle: `${getSkillTypeLabel(entry.skillType)} (saved history)`,
        isInActiveLearnings: false,
      });
    }
  }

  return Array.from(byKey.values());
}

export function groupCheckInsBySkill(checkIns: SkillCheckIn[]): Record<string, SkillCheckIn[]> {
  const grouped: Record<string, SkillCheckIn[]> = {};
  for (const entry of checkIns) {
    if (!grouped[entry.skillKey]) {
      grouped[entry.skillKey] = [];
    }
    grouped[entry.skillKey].push(entry);
  }
  for (const list of Object.values(grouped)) {
    list.sort(compareCheckInsNewestFirst);
  }
  return grouped;
}

function compareCheckInsNewestFirst(a: SkillCheckIn, b: SkillCheckIn): number {
  if (a.checkInDate !== b.checkInDate) {
    return b.checkInDate.localeCompare(a.checkInDate);
  }
  const aMs = a.createdAt && typeof a.createdAt.toMillis === 'function' ? a.createdAt.toMillis() : 0;
  const bMs = b.createdAt && typeof b.createdAt.toMillis === 'function' ? b.createdAt.toMillis() : 0;
  if (aMs !== bMs) return bMs - aMs;
  return b.id.localeCompare(a.id);
}

export interface CheckInValidationErrors {
  checkInDate?: string;
  whatTried?: string;
  whatLearned?: string;
  feelingNote?: string;
  difficultiesNote?: string;
  nextDirection?: string;
  nextStepPlan?: string;
}

export function validateCheckInFields(fields: SkillCheckInFields): CheckInValidationErrors {
  const errors: CheckInValidationErrors = {};
  const trimmedDate = fields.checkInDate.trim();
  const trimmedTried = fields.whatTried.trim();
  const trimmedLearned = fields.whatLearned.trim();
  const trimmedFeelingNote = fields.feelingNote.trim();
  const trimmedDifficulties = fields.difficultiesNote.trim();
  const trimmedNextPlan = fields.nextStepPlan.trim();

  if (!DATE_PATTERN.test(trimmedDate)) {
    errors.checkInDate = 'Choose a valid check-in date (YYYY-MM-DD).';
  }

  if (!trimmedTried) {
    errors.whatTried = 'Briefly note what you tried since the last check-in.';
  } else if (trimmedTried.length < CHECK_IN_LIMITS.whatTriedMin) {
    errors.whatTried = 'Write a short note about what you did while learning (at least 4 characters).';
  } else if (trimmedTried.length > CHECK_IN_LIMITS.whatTriedMax) {
    errors.whatTried = `Keep this note under ${CHECK_IN_LIMITS.whatTriedMax} characters.`;
  } else if (isMeaninglessCheckInText(trimmedTried, { minLetters: 4 })) {
    errors.whatTried = CHECK_IN_RANDOM_INPUT_MESSAGE;
  }

  if (trimmedLearned.length > CHECK_IN_LIMITS.whatLearnedMax) {
    errors.whatLearned = `Keep this note under ${CHECK_IN_LIMITS.whatLearnedMax} characters.`;
  } else if (trimmedLearned && isMeaninglessCheckInText(trimmedLearned, { minLetters: 3 })) {
    errors.whatLearned = CHECK_IN_OPTIONAL_RANDOM_INPUT_MESSAGE;
  }

  if (trimmedFeelingNote.length > CHECK_IN_LIMITS.feelingNoteMax) {
    errors.feelingNote = `Keep this note under ${CHECK_IN_LIMITS.feelingNoteMax} characters.`;
  } else if (
    trimmedFeelingNote &&
    isMeaninglessCheckInText(trimmedFeelingNote, { minLetters: 3 })
  ) {
    errors.feelingNote = CHECK_IN_OPTIONAL_RANDOM_INPUT_MESSAGE;
  }

  if (trimmedDifficulties.length > CHECK_IN_LIMITS.difficultiesNoteMax) {
    errors.difficultiesNote = `Keep this note under ${CHECK_IN_LIMITS.difficultiesNoteMax} characters.`;
  } else if (
    trimmedDifficulties &&
    isMeaninglessCheckInText(trimmedDifficulties, { minLetters: 3 })
  ) {
    errors.difficultiesNote = CHECK_IN_OPTIONAL_RANDOM_INPUT_MESSAGE;
  }

  if (!ALLOWED_NEXT_DIRECTIONS.has(fields.nextDirection)) {
    errors.nextDirection = 'Choose how you want to handle this skill or path right now.';
  }

  if (trimmedNextPlan.length > CHECK_IN_LIMITS.nextStepPlanMax) {
    errors.nextStepPlan = `Keep your next-step note under ${CHECK_IN_LIMITS.nextStepPlanMax} characters.`;
  } else if (trimmedNextPlan && isMeaninglessCheckInText(trimmedNextPlan, { minLetters: 3 })) {
    errors.nextStepPlan = CHECK_IN_OPTIONAL_RANDOM_INPUT_MESSAGE;
  }

  return errors;
}

export function normalizeLearningFeelings(input: unknown): CheckInLearningFeeling[] {
  if (!Array.isArray(input)) return [];
  const unique: CheckInLearningFeeling[] = [];
  for (const item of input) {
    if (
      typeof item === 'string' &&
      ALLOWED_LEARNING_FEELINGS.has(item) &&
      !unique.includes(item as CheckInLearningFeeling)
    ) {
      unique.push(item as CheckInLearningFeeling);
    }
    if (unique.length >= CHECK_IN_LIMITS.learningFeelingsMax) break;
  }
  return unique;
}

export function sanitizeCheckInFields(fields: SkillCheckInFields): SkillCheckInFields {
  const rawDate = fields.checkInDate.trim();
  const safeDate = DATE_PATTERN.test(rawDate) ? rawDate : getTodayDateString();
  const safeDirection: CheckInNextDirection = ALLOWED_NEXT_DIRECTIONS.has(fields.nextDirection)
    ? fields.nextDirection
    : 'continue';

  return {
    checkInDate: safeDate,
    whatTried: fields.whatTried.trim().slice(0, CHECK_IN_LIMITS.whatTriedMax),
    whatLearned: fields.whatLearned.trim().slice(0, CHECK_IN_LIMITS.whatLearnedMax),
    learningFeelings: normalizeLearningFeelings(fields.learningFeelings),
    feelingNote: fields.feelingNote.trim().slice(0, CHECK_IN_LIMITS.feelingNoteMax),
    difficultiesNote: fields.difficultiesNote.trim().slice(0, CHECK_IN_LIMITS.difficultiesNoteMax),
    nextDirection: safeDirection,
    nextStepPlan: fields.nextStepPlan.trim().slice(0, CHECK_IN_LIMITS.nextStepPlanMax),
  };
}

function generateCheckInId(): string {
  const timePart = Date.now().toString(36);
  const randPart = Math.random().toString(36).slice(2, 10);
  return `checkin-${timePart}-${randPart}`;
}

export function parseCheckIn(
  checkInId: string,
  data: Record<string, unknown>,
  fallbackUserId: string,
): SkillCheckIn | null {
  const skillType =
    typeof data.skillType === 'string' && ALLOWED_SKILL_TYPES.has(data.skillType)
      ? (data.skillType as CheckInSkillType)
      : null;
  const skillId = typeof data.skillId === 'string' && ID_PATTERN.test(data.skillId) ? data.skillId : '';
  if (!skillType || !skillId) return null;

  const expectedKey = makeSkillKey(skillType, skillId);
  const skillKey =
    typeof data.skillKey === 'string' && data.skillKey === expectedKey ? data.skillKey : expectedKey;
  const skillTitleSnapshot =
    typeof data.skillTitleSnapshot === 'string' && data.skillTitleSnapshot.trim()
      ? data.skillTitleSnapshot.trim()
      : skillId;
  const whatTried = typeof data.whatTried === 'string' ? data.whatTried : '';
  if (!whatTried.trim()) return null;

  const rawDate = typeof data.checkInDate === 'string' ? data.checkInDate : '';
  const checkInDate = DATE_PATTERN.test(rawDate) ? rawDate : getTodayDateString();
  const nextDirection =
    typeof data.nextDirection === 'string' && ALLOWED_NEXT_DIRECTIONS.has(data.nextDirection)
      ? (data.nextDirection as CheckInNextDirection)
      : 'continue';

  const legacyDifficulties = typeof data.processNotes === 'string' ? data.processNotes : '';

  return {
    id: checkInId,
    userId: typeof data.userId === 'string' ? data.userId : fallbackUserId,
    skillKey,
    skillType,
    skillId,
    skillTitleSnapshot,
    checkInDate,
    whatTried,
    whatLearned: typeof data.whatLearned === 'string' ? data.whatLearned : '',
    learningFeelings: normalizeLearningFeelings(data.learningFeelings),
    feelingNote: typeof data.feelingNote === 'string' ? data.feelingNote : '',
    difficultiesNote:
      typeof data.difficultiesNote === 'string' ? data.difficultiesNote : legacyDifficulties,
    nextDirection,
    nextStepPlan: typeof data.nextStepPlan === 'string' ? data.nextStepPlan : '',
    createdAt: (data.createdAt as SkillCheckIn['createdAt']) ?? null,
    updatedAt: (data.updatedAt as SkillCheckIn['updatedAt']) ?? null,
  };
}

export async function getStudentCheckIns(userId: string): Promise<SkillCheckIn[]> {
  const path = `users/${userId}/checkIns`;
  try {
    const q = query(
      collection(db, 'users', userId, 'checkIns'),
      where('userId', '==', userId),
      limit(MAX_LIST_RESULTS),
    );
    const snapshot = await getDocs(q);
    const list: SkillCheckIn[] = [];
    snapshot.forEach((docSnap) => {
      const parsed = parseCheckIn(docSnap.id, docSnap.data(), userId);
      if (parsed) list.push(parsed);
    });
    list.sort(compareCheckInsNewestFirst);
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createStudentCheckIn(
  userId: string,
  target: CheckInSkillTarget,
  fields: SkillCheckInFields,
): Promise<SkillCheckIn> {
  const checkInId = generateCheckInId();
  const clean = sanitizeCheckInFields(fields);
  const path = `users/${userId}/checkIns/${checkInId}`;
  const ref = doc(db, 'users', userId, 'checkIns', checkInId);
  const skillKey = makeSkillKey(target.skillType, target.skillId);
  const skillTitleSnapshot = target.title.trim().slice(0, CHECK_IN_LIMITS.skillTitleSnapshotMax);

  try {
    await setDoc(ref, {
      userId,
      skillKey,
      skillType: target.skillType,
      skillId: target.skillId,
      skillTitleSnapshot,
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Your check-in could not be reloaded after saving.');
    }
    const parsed = parseCheckIn(snap.id, snap.data(), userId);
    if (!parsed) {
      throw new Error('Saved check-in had an unexpected format.');
    }
    return parsed;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateStudentCheckIn(
  userId: string,
  checkInId: string,
  fields: SkillCheckInFields,
): Promise<SkillCheckIn> {
  const clean = sanitizeCheckInFields(fields);
  const path = `users/${userId}/checkIns/${checkInId}`;
  const ref = doc(db, 'users', userId, 'checkIns', checkInId);

  try {
    await updateDoc(ref, {
      checkInDate: clean.checkInDate,
      whatTried: clean.whatTried,
      whatLearned: clean.whatLearned,
      learningFeelings: clean.learningFeelings,
      feelingNote: clean.feelingNote,
      difficultiesNote: clean.difficultiesNote,
      nextDirection: clean.nextDirection,
      nextStepPlan: clean.nextStepPlan,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Updated check-in could not be reloaded.');
    }
    const parsed = parseCheckIn(snap.id, snap.data(), userId);
    if (!parsed) {
      throw new Error('Updated check-in had an unexpected format.');
    }
    return parsed;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteStudentCheckIn(userId: string, checkInId: string): Promise<void> {
  const path = `users/${userId}/checkIns/${checkInId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'checkIns', checkInId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
