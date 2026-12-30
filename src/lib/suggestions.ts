import { EXPLORATION_PATHS, getActivitiesByPath } from '../data/catalog';
import type {
  ActivityTypeOption,
  ExampleActivity,
  ExplorationPath,
  PathId,
  StudentProfile,
  StudentQuestionnaire,
} from '../types';
import { getWeeklyTimeLabel, normalizeSelectedPaths } from './profile';
import {
  countAnsweredQuestions,
  getActivityTypeLabel,
  getLearningEasierLabel,
  getLearningHarderLabel,
  getStartingStyleLabel,
  normalizeActivityTypes,
  normalizeLearningEasier,
  normalizeLearningHarder,
} from './questionnaire';

export type SuggestionChoiceStatus = 'chosen' | 'unsure' | 'dismissed';

export type SuggestionChoiceMap = Partial<Record<PathId, SuggestionChoiceStatus>>;

export interface SuggestionReason {
  source: 'profile-interest' | 'questionnaire-activity' | 'saved-topic-note';
  text: string;
}

export interface ExplorationSuggestion {
  id: PathId;
  path: ExplorationPath;
  starterActivity: ExampleActivity;
  reasons: SuggestionReason[];
  practicalNote: string | null;
}

export type SuggestionReadiness = 'ready' | 'missing-profile' | 'missing-questionnaire' | 'too-little-info' | 'no-direct-match';

export interface SuggestionResult {
  readiness: SuggestionReadiness;
  suggestions: ExplorationSuggestion[];
  contextSummary: {
    selectedPathCount: number;
    answeredQuestionCount: number;
    hasTopicNotes: boolean;
  };
}

const SESSION_KEY_PREFIX = 'exploration-notes:suggestions:';

/* Explicit, transparent keyword checks — only literal matched words are quoted back to the student */
const PATH_KEYWORDS: Record<PathId, string[]> = {
  research: [
    'paper',
    'papers',
    'research',
    'literature',
    'journal',
    'lab',
    'experiment',
    'method',
    'methods',
    'study',
    'reading',
    'evidence',
    'analysis',
  ],
  startups: [
    'startup',
    'startups',
    'product',
    'founder',
    'user',
    'users',
    'customer',
    'customers',
    'problem',
    'idea',
    'ideas',
    'prototype',
    'mvp',
    'business',
    'venture',
  ],
  freelancing: [
    'freelance',
    'freelancing',
    'client',
    'clients',
    'scope',
    'scoping',
    'estimate',
    'project',
    'projects',
    'proposal',
    'independent',
    'contract',
  ],
  'practical-skills': [
    'spreadsheet',
    'spreadsheets',
    'excel',
    'sheets',
    'data',
    'dataset',
    'csv',
    'video',
    'editing',
    'caption',
    'captions',
    'audio',
    'content',
    'media',
    'chart',
    'charts',
    'tool',
    'tools',
    'visual',
  ],
};

/* Explicit mapping from questionnaire activity preferences to existing catalog paths + starter tasks */
const ACTIVITY_TYPE_TO_PATHS: Record<
  ActivityTypeOption,
  { pathId: PathId; starterActivityId: string }[]
> = {
  'reading-and-summarizing': [
    { pathId: 'research', starterActivityId: 'research-paper-breakdown' },
  ],
  'comparing-tools-and-methods': [
    { pathId: 'research', starterActivityId: 'research-compare-approaches' },
  ],
  'talking-to-users': [{ pathId: 'startups', starterActivityId: 'startups-problem-map' }],
  'building-small-prototypes': [
    { pathId: 'startups', starterActivityId: 'startups-assumption-test' },
    { pathId: 'practical-skills', starterActivityId: 'practical-spreadsheet-cleanup' },
  ],
  'scoping-small-projects': [
    { pathId: 'freelancing', starterActivityId: 'freelancing-scope-note' },
  ],
  'analyzing-data-or-patterns': [
    { pathId: 'practical-skills', starterActivityId: 'practical-spreadsheet-cleanup' },
  ],
  'visual-design-or-media': [
    { pathId: 'practical-skills', starterActivityId: 'practical-video-edit' },
  ],
  'writing-and-explaining': [
    { pathId: 'research', starterActivityId: 'research-paper-breakdown' },
    { pathId: 'freelancing', starterActivityId: 'freelancing-scope-note' },
  ],
};

function findMatchedKeywords(rawText: string, pathId: PathId): string[] {
  const lowered = rawText.toLowerCase();
  const tokens = new Set(lowered.split(/[^a-z0-9]+/).filter(Boolean));
  return PATH_KEYWORDS[pathId].filter((kw) => tokens.has(kw));
}

function buildPracticalNote(
  profile: StudentProfile,
  questionnaire: StudentQuestionnaire,
  activityTitle: string,
  timeLabel: string,
): string | null {
  const easier = normalizeLearningEasier(questionnaire.makesLearningEasier);
  const harder = normalizeLearningHarder(questionnaire.makesLearningHarder);

  if (profile.weeklyTime === 'under-1-hour' || harder.includes('tight-schedule')) {
    const reasonText =
      profile.weeklyTime === 'under-1-hour'
        ? `your saved weekly time (“${getWeeklyTimeLabel(profile.weeklyTime)}”)`
        : `what you noted makes tasks harder (“${getLearningHarderLabel('tight-schedule')}”)`;
    return `Based on ${reasonText}, “${activityTitle}” is scoped to ${timeLabel} so you can pause after the first two steps if needed.`;
  }

  if (harder.includes('too-many-resources')) {
    return `Based on what you noted makes tasks harder (“${getLearningHarderLabel('too-many-resources')}”), you can stick to this single ${timeLabel} activity instead of collecting extra links first.`;
  }

  if (harder.includes('unclear-starting-point')) {
    return `Based on what you noted makes tasks harder (“${getLearningHarderLabel('unclear-starting-point')}”), this activity lists explicit numbered steps starting from one small task.`;
  }

  if (harder.includes('unfamiliar-tools')) {
    return `Based on what you noted makes tasks harder (“${getLearningHarderLabel('unfamiliar-tools')}”), this activity relies only on common tools you likely already have.`;
  }

  if (questionnaire.startingStyle === 'small-example-first') {
    return `Based on how you prefer to start (“${getStartingStyleLabel('small-example-first')}”), try following the step-by-step example format directly in this ${timeLabel} task.`;
  }

  if (easier.includes('concrete-goal') || easier.includes('clear-steps')) {
    const label = easier.includes('concrete-goal')
      ? getLearningEasierLabel('concrete-goal')
      : getLearningEasierLabel('clear-steps');
    return `Based on what you noted makes learning easier (“${label}”), this ${timeLabel} task ends with one small, concrete finish line.`;
  }

  if (questionnaire.startingStyle === 'discuss-first' || easier.includes('learning-with-others')) {
    const label =
      questionnaire.startingStyle === 'discuss-first'
        ? getStartingStyleLabel('discuss-first')
        : getLearningEasierLabel('learning-with-others');
    return `Based on your saved preference (“${label}”), you could share or talk through your finished draft with a peer once you try it.`;
  }

  return null;
}

export function buildExplorationSuggestions(
  profile: StudentProfile | null,
  questionnaire: StudentQuestionnaire | null,
): SuggestionResult {
  if (!profile) {
    return {
      readiness: 'missing-profile',
      suggestions: [],
      contextSummary: { selectedPathCount: 0, answeredQuestionCount: 0, hasTopicNotes: false },
    };
  }

  const selectedPaths = normalizeSelectedPaths(profile.selectedPaths);
  const hasTopicNotes = Boolean(
    profile.curiousTopics.trim() || questionnaire?.topicsToExplore.trim(),
  );

  if (!questionnaire) {
    return {
      readiness: 'missing-questionnaire',
      suggestions: [],
      contextSummary: {
        selectedPathCount: selectedPaths.length,
        answeredQuestionCount: 0,
        hasTopicNotes,
      },
    };
  }

  const answeredQuestionCount = countAnsweredQuestions(questionnaire);

  if (selectedPaths.length === 0 && answeredQuestionCount === 0) {
    return {
      readiness: 'too-little-info',
      suggestions: [],
      contextSummary: {
        selectedPathCount: 0,
        answeredQuestionCount: 0,
        hasTopicNotes: false,
      },
    };
  }

  const selectedActivityTypes = normalizeActivityTypes(questionnaire.activityTypesToTry);
  const combinedTopics = [
    questionnaire.topicsToExplore.trim(),
    profile.curiousTopics.trim(),
    questionnaire.learningContextNote.trim(),
  ]
    .filter(Boolean)
    .join(' ');

  const candidates: {
    suggestion: ExplorationSuggestion;
    signalCount: number;
  }[] = [];

  for (const path of EXPLORATION_PATHS) {
    const pathActivities = getActivitiesByPath(path.id);
    if (pathActivities.length === 0) continue;

    const reasons: SuggestionReason[] = [];
    let preferredActivityId: string | null = null;

    // 1. Direct profile path selection
    if (selectedPaths.includes(path.id)) {
      reasons.push({
        source: 'profile-interest',
        text: `You selected “${path.shortLabel}” in your profile path interests.`,
      });
    }

    // Special transparent handling for 'content-creation' (interest only, no separate active path yet)
    if (path.id === 'practical-skills' && selectedPaths.includes('content-creation')) {
      reasons.push({
        source: 'profile-interest',
        text: 'You selected “Content creation” in your profile (stored as an interest only; there is no separate Content creation path yet, so the short-form video & captioning activity below is the closest existing option).',
      });
      preferredActivityId = 'practical-video-edit';
    }

    // 2. Explicit questionnaire activity-type selections
    for (const activityType of selectedActivityTypes) {
      const mappings = ACTIVITY_TYPE_TO_PATHS[activityType] ?? [];
      for (const mapping of mappings) {
        if (mapping.pathId === path.id) {
          reasons.push({
            source: 'questionnaire-activity',
            text: `In “Interests & About Myself”, you checked “${getActivityTypeLabel(activityType)}”.`,
          });
          if (!preferredActivityId) {
            preferredActivityId = mapping.starterActivityId;
          }
        }
      }
    }

    // 3. Literal keyword matches from the student's own saved topic/note text
    if (combinedTopics) {
      const matched = findMatchedKeywords(combinedTopics, path.id).slice(0, 3);
      if (matched.length > 0) {
        const quoted = matched.map((w) => `“${w}”`).join(', ');
        const whereLabel = questionnaire.topicsToExplore.trim()
          ? 'your saved topics & notes'
          : 'your saved profile topic note';
        reasons.push({
          source: 'saved-topic-note',
          text: `${whereLabel.charAt(0).toUpperCase()}${whereLabel.slice(1)} mention ${quoted}.`,
        });
        if (
          path.id === 'practical-skills' &&
          matched.some((w) => ['video', 'editing', 'caption', 'captions', 'audio', 'content', 'media'].includes(w))
        ) {
          preferredActivityId = 'practical-video-edit';
        }
      }
    }

    // Only include paths that actually connect to at least one saved interest or answer
    if (reasons.length === 0) {
      continue;
    }

    const starterActivity =
      pathActivities.find((a) => a.id === preferredActivityId) ?? pathActivities[0];

    const practicalNote = buildPracticalNote(
      profile,
      questionnaire,
      starterActivity.title,
      starterActivity.estimatedMinutesLabel,
    );

    candidates.push({
      suggestion: {
        id: path.id,
        path,
        starterActivity,
        reasons,
        practicalNote,
      },
      // Internal ordering only (never shown as a score, rank, or percentage)
      signalCount:
        reasons.length + (reasons.some((r) => r.source === 'profile-interest') ? 1 : 0),
    });
  }

  if (candidates.length === 0) {
    return {
      readiness: 'no-direct-match',
      suggestions: [],
      contextSummary: {
        selectedPathCount: selectedPaths.length,
        answeredQuestionCount,
        hasTopicNotes,
      },
    };
  }

  candidates.sort((a, b) => b.signalCount - a.signalCount);

  return {
    readiness: 'ready',
    // Return all directly matched options; SuggestionsView shows a few at once with a "Show more" action.
    suggestions: candidates.map((c) => c.suggestion),
    contextSummary: {
      selectedPathCount: selectedPaths.length,
      answeredQuestionCount,
      hasTopicNotes,
    },
  };
}

/* Session-only storage helpers (no Firestore collection exists yet for suggestion choices) */
export function readSuggestionChoices(userId: string): SuggestionChoiceMap {
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_KEY_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const allowedIds = new Set<string>(EXPLORATION_PATHS.map((p) => p.id));
    const allowedStatuses = new Set<string>(['chosen', 'unsure', 'dismissed']);
    const result: SuggestionChoiceMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (allowedIds.has(k) && typeof v === 'string' && allowedStatuses.has(v)) {
        result[k as PathId] = v as SuggestionChoiceStatus;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function writeSuggestionChoices(userId: string, choices: SuggestionChoiceMap): void {
  try {
    window.sessionStorage.setItem(`${SESSION_KEY_PREFIX}${userId}`, JSON.stringify(choices));
  } catch {
    /* Ignore sessionStorage quota or privacy errors */
  }
}

export function clearAllSuggestionChoices(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(SESSION_KEY_PREFIX)) {
        keys.push(k);
      }
    }
    for (const k of keys) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    /* Ignore sessionStorage errors */
  }
}
