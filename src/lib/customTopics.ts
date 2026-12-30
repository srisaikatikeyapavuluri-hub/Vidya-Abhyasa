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
import type {
  CustomTopic,
  CustomTopicExploreStatus,
  CustomTopicFields,
  FirstActivityChoice,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { parseGuideFromFirestore, serializeGuideForFirestore } from './skillGuide';

/* Synchronized verbatim with firebase-blueprint.json and firestore.rules */
export const CUSTOM_TOPIC_LIMITS = {
  titleMin: 2,
  titleMax: 80,
  learningGoalMax: 500,
} as const;

const MAX_LIST_RESULTS = 100;
const ALLOWED_EXPLORE_STATUSES = new Set<string>(['considering', 'chosen', 'unsure']);
const ALLOWED_ACTIVITY_CHOICES = new Set<string>(['none', 'try', 'skip']);

export interface CustomTopicValidationErrors {
  title?: string;
  learningGoal?: string;
}

export function validateCustomTopicFields(fields: CustomTopicFields): CustomTopicValidationErrors {
  const errors: CustomTopicValidationErrors = {};
  const trimmedTitle = fields.title.trim();
  const trimmedGoal = fields.learningGoal.trim();

  if (trimmedTitle.length < CUSTOM_TOPIC_LIMITS.titleMin) {
    errors.title = `Enter a skill or path name (${CUSTOM_TOPIC_LIMITS.titleMin}–${CUSTOM_TOPIC_LIMITS.titleMax} characters).`;
  } else if (trimmedTitle.length > CUSTOM_TOPIC_LIMITS.titleMax) {
    errors.title = `Keep the name under ${CUSTOM_TOPIC_LIMITS.titleMax} characters.`;
  }

  if (trimmedGoal.length > CUSTOM_TOPIC_LIMITS.learningGoalMax) {
    errors.learningGoal = `Keep what you want to learn under ${CUSTOM_TOPIC_LIMITS.learningGoalMax} characters.`;
  }

  return errors;
}

export function sanitizeCustomTopicFields(fields: CustomTopicFields): {
  title: string;
  learningGoal: string;
  exploreStatus: CustomTopicExploreStatus;
  guideJson: string;
  firstActivityChoice: FirstActivityChoice;
} {
  return {
    title: fields.title.trim().slice(0, CUSTOM_TOPIC_LIMITS.titleMax),
    learningGoal: fields.learningGoal.trim().slice(0, CUSTOM_TOPIC_LIMITS.learningGoalMax),
    exploreStatus: ALLOWED_EXPLORE_STATUSES.has(fields.exploreStatus)
      ? fields.exploreStatus
      : 'considering',
    guideJson: serializeGuideForFirestore(fields.guide ?? null),
    firstActivityChoice:
      fields.firstActivityChoice && ALLOWED_ACTIVITY_CHOICES.has(fields.firstActivityChoice)
        ? fields.firstActivityChoice
        : 'none',
  };
}

export function getCustomTopicStatusLabel(status: CustomTopicExploreStatus): string {
  switch (status) {
    case 'chosen':
      return 'Chosen to explore';
    case 'unsure':
      return 'Not sure yet';
    default:
      return 'Considering';
  }
}

function generateTopicId(): string {
  const timePart = Date.now().toString(36);
  const randPart = Math.random().toString(36).slice(2, 10);
  return `topic-${timePart}-${randPart}`;
}

function parseCustomTopic(
  topicId: string,
  data: Record<string, unknown>,
  fallbackUserId: string,
): CustomTopic | null {
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  if (!title) return null;
  const rawStatus = typeof data.exploreStatus === 'string' ? data.exploreStatus : 'considering';
  const exploreStatus = ALLOWED_EXPLORE_STATUSES.has(rawStatus)
    ? (rawStatus as CustomTopicExploreStatus)
    : 'considering';

  const rawChoice =
    typeof data.firstActivityChoice === 'string' ? data.firstActivityChoice : 'none';
  const firstActivityChoice = ALLOWED_ACTIVITY_CHOICES.has(rawChoice)
    ? (rawChoice as FirstActivityChoice)
    : 'none';

  return {
    id: topicId,
    userId: typeof data.userId === 'string' ? data.userId : fallbackUserId,
    title,
    learningGoal: typeof data.learningGoal === 'string' ? data.learningGoal : '',
    exploreStatus,
    guide: parseGuideFromFirestore(data.guideJson),
    firstActivityChoice,
    createdAt: (data.createdAt as CustomTopic['createdAt']) ?? null,
    updatedAt: (data.updatedAt as CustomTopic['updatedAt']) ?? null,
  };
}

export async function getStudentCustomTopics(userId: string): Promise<CustomTopic[]> {
  const path = `users/${userId}/customTopics`;
  try {
    const q = query(
      collection(db, 'users', userId, 'customTopics'),
      where('userId', '==', userId),
      limit(MAX_LIST_RESULTS),
    );
    const snapshot = await getDocs(q);
    const list: CustomTopic[] = [];
    snapshot.forEach((docSnap) => {
      const parsed = parseCustomTopic(docSnap.id, docSnap.data(), userId);
      if (parsed) list.push(parsed);
    });
    list.sort((a, b) => {
      const aMs =
        a.updatedAt && typeof a.updatedAt.toMillis === 'function' ? a.updatedAt.toMillis() : 0;
      const bMs =
        b.updatedAt && typeof b.updatedAt.toMillis === 'function' ? b.updatedAt.toMillis() : 0;
      return bMs - aMs;
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createStudentCustomTopic(
  userId: string,
  fields: CustomTopicFields,
): Promise<CustomTopic> {
  const topicId = generateTopicId();
  const clean = sanitizeCustomTopicFields(fields);
  const path = `users/${userId}/customTopics/${topicId}`;
  const ref = doc(db, 'users', userId, 'customTopics', topicId);

  try {
    await setDoc(ref, {
      userId,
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
      throw new Error('Your topic could not be reloaded after saving.');
    }
    const parsed = parseCustomTopic(snap.id, snap.data(), userId);
    if (!parsed) {
      throw new Error('Saved topic had an unexpected format.');
    }
    return parsed;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateStudentCustomTopic(
  userId: string,
  topicId: string,
  fields: CustomTopicFields,
): Promise<CustomTopic> {
  const clean = sanitizeCustomTopicFields(fields);
  const path = `users/${userId}/customTopics/${topicId}`;
  const ref = doc(db, 'users', userId, 'customTopics', topicId);

  try {
    await updateDoc(ref, {
      title: clean.title,
      learningGoal: clean.learningGoal,
      exploreStatus: clean.exploreStatus,
      guideJson: clean.guideJson,
      firstActivityChoice: clean.firstActivityChoice,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Updated topic could not be reloaded.');
    }
    const parsed = parseCustomTopic(snap.id, snap.data(), userId);
    if (!parsed) {
      throw new Error('Updated topic had an unexpected format.');
    }
    return parsed;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteStudentCustomTopic(userId: string, topicId: string): Promise<void> {
  const path = `users/${userId}/customTopics/${topicId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'customTopics', topicId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
