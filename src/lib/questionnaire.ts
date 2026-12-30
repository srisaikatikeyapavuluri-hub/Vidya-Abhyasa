import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import type {
  ActivityTypeOption,
  LearningEasierOption,
  LearningHarderOption,
  StartingStyleOption,
  StudentQuestionnaire,
  StudentQuestionnaireFields,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

/* Fixed document path under the signed-in student's own Firestore record */
export const QUESTIONNAIRE_DOC_ID = 'aboutMyself';

/* Synchronized verbatim with firebase-blueprint.json and firestore.rules */
export const QUESTIONNAIRE_LIMITS = {
  topicsToExplore: 500,
  activityTypesMax: 8,
  makesLearningEasierMax: 6,
  makesLearningHarderMax: 6,
  learningContextNote: 500,
} as const;

export const ACTIVITY_TYPE_OPTIONS: { id: ActivityTypeOption; label: string }[] = [
  {
    id: 'reading-and-summarizing',
    label: 'Reading papers, articles, or documentation and summarizing key points',
  },
  {
    id: 'building-small-prototypes',
    label: 'Building small demos, scripts, or hands-on prototypes',
  },
  {
    id: 'analyzing-data-or-patterns',
    label: 'Working with spreadsheets, charts, or datasets',
  },
  {
    id: 'talking-to-users',
    label: 'Listening to people’s problems and asking structured questions',
  },
  {
    id: 'writing-and-explaining',
    label: 'Writing notes, guides, or clear explanations',
  },
  {
    id: 'visual-design-or-media',
    label: 'Organizing visuals, slides, audio, or video clips',
  },
  {
    id: 'scoping-small-projects',
    label: 'Breaking an open brief into a realistic task list and scope',
  },
  {
    id: 'comparing-tools-and-methods',
    label: 'Testing and comparing how different tools or methods behave',
  },
];

export const STARTING_STYLE_OPTIONS: { value: Exclude<StartingStyleOption, ''>; label: string }[] =
  [
    {
      value: 'small-example-first',
      label: 'Following a small worked example step by step',
    },
    {
      value: 'overview-first',
      label: 'Reading a brief big-picture overview before starting',
    },
    {
      value: 'experiment-directly',
      label: 'Jumping into a rough draft and adjusting as I go',
    },
    {
      value: 'discuss-first',
      label: 'Talking through the goal with a peer, mentor, or group first',
    },
    {
      value: 'depends-on-task',
      label: 'It depends on the task or subject',
    },
  ];

export const LEARNING_EASIER_OPTIONS: { id: LearningEasierOption; label: string }[] = [
  {
    id: 'clear-steps',
    label: 'Clear, small steps with a visible stopping point',
  },
  {
    id: 'concrete-goal',
    label: 'Having a concrete finished output to aim for',
  },
  {
    id: 'real-examples',
    label: 'Seeing practical examples before trying it myself',
  },
  {
    id: 'quiet-focused-block',
    label: 'One uninterrupted block of focused time',
  },
  {
    id: 'learning-with-others',
    label: 'Working alongside or checking in with someone else',
  },
  {
    id: 'written-reference',
    label: 'Keeping written notes or a checklist I can return to',
  },
];

export const LEARNING_HARDER_OPTIONS: { id: LearningHarderOption; label: string }[] = [
  {
    id: 'unclear-starting-point',
    label: 'Not knowing what the first small step should be',
  },
  {
    id: 'too-many-resources',
    label: 'Too many links, videos, or options at once',
  },
  {
    id: 'long-open-ended-tasks',
    label: 'Long tasks without a clear finish line',
  },
  {
    id: 'unfamiliar-tools',
    label: 'Setup issues or unfamiliar software and tools',
  },
  {
    id: 'tight-schedule',
    label: 'Competing classes, labs, or exam deadlines',
  },
  {
    id: 'working-alone-stuck',
    label: 'Getting stuck without a simple way to ask a question',
  },
];

export const EMPTY_QUESTIONNAIRE_FIELDS: StudentQuestionnaireFields = {
  topicsToExplore: '',
  activityTypesToTry: [],
  startingStyle: '',
  makesLearningEasier: [],
  makesLearningHarder: [],
  learningContextNote: '',
};

export const NOT_ANSWERED_LABEL = 'Not answered yet';

const ALLOWED_ACTIVITY_TYPES = new Set<string>(ACTIVITY_TYPE_OPTIONS.map((o) => o.id));
const ALLOWED_STARTING_STYLES = new Set<string>(['', ...STARTING_STYLE_OPTIONS.map((o) => o.value)]);
const ALLOWED_EASIER = new Set<string>(LEARNING_EASIER_OPTIONS.map((o) => o.id));
const ALLOWED_HARDER = new Set<string>(LEARNING_HARDER_OPTIONS.map((o) => o.id));

function normalizeAllowlistedList<T extends string>(
  values: unknown,
  allowlist: Set<string>,
  maxItems: number,
): T[] {
  if (!Array.isArray(values)) {
    return [];
  }
  const unique = new Set<T>();
  for (const raw of values) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (allowlist.has(trimmed)) {
      unique.add(trimmed as T);
    }
    if (unique.size >= maxItems) {
      break;
    }
  }
  return Array.from(unique);
}

export function normalizeActivityTypes(values: unknown): ActivityTypeOption[] {
  return normalizeAllowlistedList<ActivityTypeOption>(
    values,
    ALLOWED_ACTIVITY_TYPES,
    QUESTIONNAIRE_LIMITS.activityTypesMax,
  );
}

export function normalizeLearningEasier(values: unknown): LearningEasierOption[] {
  return normalizeAllowlistedList<LearningEasierOption>(
    values,
    ALLOWED_EASIER,
    QUESTIONNAIRE_LIMITS.makesLearningEasierMax,
  );
}

export function normalizeLearningHarder(values: unknown): LearningHarderOption[] {
  return normalizeAllowlistedList<LearningHarderOption>(
    values,
    ALLOWED_HARDER,
    QUESTIONNAIRE_LIMITS.makesLearningHarderMax,
  );
}

export function getActivityTypeLabel(value: ActivityTypeOption): string {
  return ACTIVITY_TYPE_OPTIONS.find((o) => o.id === value)?.label ?? value;
}

export function getStartingStyleLabel(value: StartingStyleOption): string {
  if (!value) return NOT_ANSWERED_LABEL;
  return STARTING_STYLE_OPTIONS.find((o) => o.value === value)?.label ?? NOT_ANSWERED_LABEL;
}

export function getLearningEasierLabel(value: LearningEasierOption): string {
  return LEARNING_EASIER_OPTIONS.find((o) => o.id === value)?.label ?? value;
}

export function getLearningHarderLabel(value: LearningHarderOption): string {
  return LEARNING_HARDER_OPTIONS.find((o) => o.id === value)?.label ?? value;
}

export function questionnaireToFields(q: StudentQuestionnaire): StudentQuestionnaireFields {
  return {
    topicsToExplore: q.topicsToExplore,
    activityTypesToTry: normalizeActivityTypes(q.activityTypesToTry),
    startingStyle: ALLOWED_STARTING_STYLES.has(q.startingStyle) ? q.startingStyle : '',
    makesLearningEasier: normalizeLearningEasier(q.makesLearningEasier),
    makesLearningHarder: normalizeLearningHarder(q.makesLearningHarder),
    learningContextNote: q.learningContextNote,
  };
}

export function getQuestionnaireSyncKey(userId: string, q: StudentQuestionnaire): string {
  const updatedMs =
    q.updatedAt && typeof q.updatedAt.toMillis === 'function' ? String(q.updatedAt.toMillis()) : '';
  return [
    userId,
    updatedMs,
    q.topicsToExplore,
    normalizeActivityTypes(q.activityTypesToTry).join(','),
    q.startingStyle,
    normalizeLearningEasier(q.makesLearningEasier).join(','),
    normalizeLearningHarder(q.makesLearningHarder).join(','),
    q.learningContextNote,
  ].join('|');
}

export interface QuestionnaireValidationErrors {
  topicsToExplore?: string;
  activityTypesToTry?: string;
  startingStyle?: string;
  makesLearningEasier?: string;
  makesLearningHarder?: string;
  learningContextNote?: string;
}

export function validateQuestionnaireFields(
  fields: StudentQuestionnaireFields,
): QuestionnaireValidationErrors {
  const errors: QuestionnaireValidationErrors = {};

  if (fields.topicsToExplore.trim().length > QUESTIONNAIRE_LIMITS.topicsToExplore) {
    errors.topicsToExplore = `Keep this answer under ${QUESTIONNAIRE_LIMITS.topicsToExplore} characters.`;
  }

  if (
    fields.activityTypesToTry.length > QUESTIONNAIRE_LIMITS.activityTypesMax ||
    fields.activityTypesToTry.some((item) => !ALLOWED_ACTIVITY_TYPES.has(item))
  ) {
    errors.activityTypesToTry = 'Choose from the listed activity options only.';
  }

  if (!ALLOWED_STARTING_STYLES.has(fields.startingStyle)) {
    errors.startingStyle = 'Choose one of the listed options or clear your choice.';
  }

  if (
    fields.makesLearningEasier.length > QUESTIONNAIRE_LIMITS.makesLearningEasierMax ||
    fields.makesLearningEasier.some((item) => !ALLOWED_EASIER.has(item))
  ) {
    errors.makesLearningEasier = 'Choose from the listed options only.';
  }

  if (
    fields.makesLearningHarder.length > QUESTIONNAIRE_LIMITS.makesLearningHarderMax ||
    fields.makesLearningHarder.some((item) => !ALLOWED_HARDER.has(item))
  ) {
    errors.makesLearningHarder = 'Choose from the listed options only.';
  }

  if (fields.learningContextNote.trim().length > QUESTIONNAIRE_LIMITS.learningContextNote) {
    errors.learningContextNote = `Keep this note under ${QUESTIONNAIRE_LIMITS.learningContextNote} characters.`;
  }

  return errors;
}

export function sanitizeQuestionnaireFields(
  fields: StudentQuestionnaireFields,
): StudentQuestionnaireFields {
  return {
    topicsToExplore: fields.topicsToExplore.trim().slice(0, QUESTIONNAIRE_LIMITS.topicsToExplore),
    activityTypesToTry: normalizeActivityTypes(fields.activityTypesToTry),
    startingStyle: ALLOWED_STARTING_STYLES.has(fields.startingStyle) ? fields.startingStyle : '',
    makesLearningEasier: normalizeLearningEasier(fields.makesLearningEasier),
    makesLearningHarder: normalizeLearningHarder(fields.makesLearningHarder),
    learningContextNote: fields.learningContextNote
      .trim()
      .slice(0, QUESTIONNAIRE_LIMITS.learningContextNote),
  };
}

export function countAnsweredQuestions(fields: StudentQuestionnaireFields): number {
  let count = 0;
  if (fields.topicsToExplore.trim()) count += 1;
  if (normalizeActivityTypes(fields.activityTypesToTry).length > 0) count += 1;
  if (fields.startingStyle) count += 1;
  if (normalizeLearningEasier(fields.makesLearningEasier).length > 0) count += 1;
  if (normalizeLearningHarder(fields.makesLearningHarder).length > 0) count += 1;
  if (fields.learningContextNote.trim()) count += 1;
  return count;
}

export async function getStudentQuestionnaire(
  userId: string,
): Promise<StudentQuestionnaire | null> {
  const path = `users/${userId}/questionnaire/${QUESTIONNAIRE_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'questionnaire', QUESTIONNAIRE_DOC_ID));
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data();
    return {
      userId: String(data.userId ?? userId),
      topicsToExplore: typeof data.topicsToExplore === 'string' ? data.topicsToExplore : '',
      activityTypesToTry: normalizeActivityTypes(data.activityTypesToTry),
      startingStyle: ALLOWED_STARTING_STYLES.has(String(data.startingStyle ?? ''))
        ? ((data.startingStyle ?? '') as StartingStyleOption)
        : '',
      makesLearningEasier: normalizeLearningEasier(data.makesLearningEasier),
      makesLearningHarder: normalizeLearningHarder(data.makesLearningHarder),
      learningContextNote:
        typeof data.learningContextNote === 'string' ? data.learningContextNote : '',
      createdAt: data.createdAt ?? null,
      updatedAt: data.updatedAt ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStudentQuestionnaire(
  userId: string,
  fields: StudentQuestionnaireFields,
  isExisting: boolean,
): Promise<StudentQuestionnaire> {
  const clean = sanitizeQuestionnaireFields(fields);
  const path = `users/${userId}/questionnaire/${QUESTIONNAIRE_DOC_ID}`;
  const ref = doc(db, 'users', userId, 'questionnaire', QUESTIONNAIRE_DOC_ID);

  try {
    if (isExisting) {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }

  const saved = await getStudentQuestionnaire(userId);
  if (!saved) {
    throw new Error('Questionnaire answers could not be reloaded after saving.');
  }
  return saved;
}
