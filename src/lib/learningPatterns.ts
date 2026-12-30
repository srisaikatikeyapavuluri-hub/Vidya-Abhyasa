import type { User } from 'firebase/auth';
import type { TrackedSkillsMap } from './trackedSkills';
import type {
  CustomTopic,
  ExplorationChecklistItem,
  LearningPatternReview,
  ObservationFeedback,
  PatternReviewDecision,
  SkillCheckIn,
  StudentProfile,
  StudentQuestionnaire,
} from '../types';

export interface LearningPatternRequestPayload {
  accountUid: string;
  profile: {
    courseOrDegree: string;
    disciplineOrBranch: string;
    yearOfStudy: string;
    curiousTopics: string;
    selectedPaths: string[];
    weeklyTime: string;
  } | null;
  interests: {
    topicsToExplore: string;
    activityTypesToTry: string[];
    startingStyle: string;
    makesLearningEasier: string[];
    makesLearningHarder: string[];
    learningContextNote: string;
  } | null;
  activeLearnings: Array<{
    skillKey: string;
    title: string;
    status: string;
    source: string;
    dateAdded: string;
    learningGoal: string;
  }>;
  checkIns: Array<{
    id: string;
    checkInDate: string;
    skillKey: string;
    skillType: string;
    skillTitle: string;
    whatTried: string;
    whatLearned: string;
    learningFeelings: string[];
    feelingNote: string;
    difficultiesNote: string;
    nextDirection: string;
    nextStepPlan: string;
  }>;
  studentCorrectionNote?: string;
}

export interface SavedPatternReviewState {
  uid: string;
  review: LearningPatternReview | null;
  decision: PatternReviewDecision;
  correctionNote: string;
  observationResponses?: Record<string, ObservationFeedback>;
  updatedAt: string;
}

const STORAGE_KEY_PREFIX = 'kalvi_via_pattern_review:';

function storageKeyForUid(uid: string): string {
  return `${STORAGE_KEY_PREFIX}${uid}`;
}

export function readSavedPatternReviewState(uid: string): SavedPatternReviewState | null {
  if (!uid || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKeyForUid(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedPatternReviewState>;
    if (parsed.uid !== uid) return null;
    const decision: PatternReviewDecision =
      parsed.decision === 'accepted' ||
      parsed.decision === 'ignored' ||
      parsed.decision === 'corrected'
        ? parsed.decision
        : 'none';
    const observationResponses: Record<string, ObservationFeedback> = {};
    if (parsed.observationResponses && typeof parsed.observationResponses === 'object') {
      for (const [k, v] of Object.entries(parsed.observationResponses)) {
        if (!v || typeof v !== 'object') continue;
        const entry = v as Partial<ObservationFeedback>;
        if (entry.status === 'dismissed' || entry.status === 'corrected') {
          observationResponses[k] = {
            status: entry.status,
            ...(typeof entry.note === 'string' && entry.note.trim()
              ? { note: entry.note.trim().slice(0, 600) }
              : {}),
          };
        }
      }
    }
    return {
      uid,
      review:
        parsed.review && typeof parsed.review === 'object'
          ? (parsed.review as LearningPatternReview)
          : null,
      decision,
      correctionNote: typeof parsed.correctionNote === 'string' ? parsed.correctionNote : '',
      observationResponses,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function savePatternReviewState(state: SavedPatternReviewState): void {
  if (!state.uid || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKeyForUid(state.uid), JSON.stringify(state));
  } catch {
    /* ignore storage quota / privacy mode failures */
  }
}

export function clearAllPatternReviewStates(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(STORAGE_KEY_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    /* ignore */
  }
}

export function buildLearningPatternRequestPayload(params: {
  uid: string;
  profile: StudentProfile | null;
  questionnaire: StudentQuestionnaire | null;
  checklistItems: ExplorationChecklistItem[];
  customTopics: CustomTopic[];
  trackedSkills: TrackedSkillsMap;
  checkIns: SkillCheckIn[];
  studentCorrectionNote?: string;
}): LearningPatternRequestPayload {
  const {
    uid,
    profile,
    questionnaire,
    checklistItems,
    customTopics,
    trackedSkills,
    checkIns,
    studentCorrectionNote,
  } = params;

  const customTopicById = new Map(customTopics.map((topic) => [topic.id, topic]));
  const activeLearnings: LearningPatternRequestPayload['activeLearnings'] = [];
  const seenSkillKeys = new Set<string>();

  for (const item of checklistItems) {
    const skillKey = `${item.topicType}:${item.topicId}`;
    seenSkillKeys.add(skillKey);
    const matchedCustom =
      item.topicType === 'custom-topic' ? customTopicById.get(item.topicId) : undefined;
    activeLearnings.push({
      skillKey,
      title: item.chosenTitle,
      status: item.status === 'exploring' ? 'active' : item.status,
      source:
        item.topicType === 'catalog-topic'
          ? 'active-learnings-catalog'
          : 'active-learnings-custom',
      dateAdded: item.dateAdded,
      learningGoal: matchedCustom?.learningGoal ?? '',
    });
  }

  for (const tracked of Object.values(trackedSkills)) {
    if (seenSkillKeys.has(tracked.skillKey)) continue;
    seenSkillKeys.add(tracked.skillKey);
    const matchedCustom =
      tracked.skillType === 'custom-topic' ? customTopicById.get(tracked.skillId) : undefined;
    activeLearnings.push({
      skillKey: tracked.skillKey,
      title: tracked.skillTitleSnapshot,
      status: tracked.trackingStatus,
      source: 'tracked-skill',
      dateAdded: '',
      learningGoal: matchedCustom?.learningGoal ?? '',
    });
  }

  // Strictly non-PII profile context (no displayName, phoneNumber, email, or userId sent to Gemini)
  const sanitizedProfile = profile
    ? {
        courseOrDegree: profile.courseOrDegree,
        disciplineOrBranch: profile.disciplineOrBranch,
        yearOfStudy: profile.yearOfStudy,
        curiousTopics: profile.curiousTopics,
        selectedPaths: [...profile.selectedPaths],
        weeklyTime: profile.weeklyTime,
      }
    : null;

  const sanitizedInterests = questionnaire
    ? {
        topicsToExplore: questionnaire.topicsToExplore,
        activityTypesToTry: [...questionnaire.activityTypesToTry],
        startingStyle: questionnaire.startingStyle,
        makesLearningEasier: [...questionnaire.makesLearningEasier],
        makesLearningHarder: [...questionnaire.makesLearningHarder],
        learningContextNote: questionnaire.learningContextNote,
      }
    : null;

  const sanitizedCheckIns = checkIns.slice(0, 60).map((entry) => ({
    id: entry.id,
    checkInDate: entry.checkInDate,
    skillKey: entry.skillKey,
    skillType: entry.skillType,
    skillTitle: entry.skillTitleSnapshot,
    whatTried: entry.whatTried,
    whatLearned: entry.whatLearned,
    learningFeelings: [...entry.learningFeelings],
    feelingNote: entry.feelingNote,
    difficultiesNote: entry.difficultiesNote,
    nextDirection: entry.nextDirection,
    nextStepPlan: entry.nextStepPlan,
  }));

  const trimmedCorrection = studentCorrectionNote?.trim();

  return {
    accountUid: uid,
    profile: sanitizedProfile,
    interests: sanitizedInterests,
    activeLearnings: activeLearnings.slice(0, 50),
    checkIns: sanitizedCheckIns,
    ...(trimmedCorrection ? { studentCorrectionNote: trimmedCorrection.slice(0, 600) } : {}),
  };
}

export async function requestLearningPatternReview(params: {
  user: User;
  payload: LearningPatternRequestPayload;
}): Promise<LearningPatternReview> {
  const { user, payload } = params;
  const idToken = await user.getIdToken();

  const response = await fetch('/api/learning-patterns', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });

  let data: { review?: LearningPatternReview; error?: string } | null = null;
  try {
    data = (await response.json()) as { review?: LearningPatternReview; error?: string };
  } catch {
    data = null;
  }

  if (!response.ok || !data?.review) {
    throw new Error(
      data?.error ||
        `Could not review your learning patterns right now (HTTP ${response.status}). Your saved data is unchanged.`,
    );
  }

  return data.review;
}
