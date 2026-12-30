import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  CalendarClock,
  Check,
  Edit3,
  EyeOff,
  FileSearch,
  Info,
  Loader2,
  MessageSquarePlus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { formatDisplayDate } from '../lib/checkIns';
import type { TrackedSkillsMap } from '../lib/trackedSkills';
import type {
  AppView,
  CustomTopic,
  ExplorationChecklistItem,
  LearningPatternReview,
  ObservationFeedback,
  PatternActionType,
  PatternEvidenceCitation,
  PatternReviewDecision,
  PatternSourceAnswer,
  PerspectiveAlignment,
  SkillCheckIn,
  StudentProfile,
  StudentQuestionnaire,
} from '../types';

interface LearningPatternsViewProps {
  user: User | null;
  authReady: boolean;
  profile: StudentProfile | null;
  profileLoading: boolean;
  questionnaire: StudentQuestionnaire | null;
  questionnaireLoading: boolean;
  checklistItems: ExplorationChecklistItem[];
  checklistLoading: boolean;
  customTopics: CustomTopic[];
  trackedSkills: TrackedSkillsMap;
  checkIns: SkillCheckIn[];
  checkInsLoading: boolean;
  review: LearningPatternReview | null;
  reviewLoading: boolean;
  reviewError: string | null;
  decision: PatternReviewDecision;
  correctionNote: string;
  observationResponses: Record<string, ObservationFeedback>;
  onRunReview: (overrideCorrectionNote?: string) => Promise<void>;
  onAcceptReview: () => void;
  onIgnoreReview: () => void;
  onResetDecision: () => void;
  onSaveCorrection: (note: string) => void;
  onSaveObservationFeedback: (observationId: string, feedback: ObservationFeedback | null) => void;
  onNavigate: (view: AppView) => void;
}

const ALIGNMENT_BADGE_CLASS: Record<PerspectiveAlignment, string> = {
  consistent: 'border-accent/30 bg-accent-soft text-accent',
  'possibly-changing': 'border-caution/40 bg-caution-soft text-caution',
  'not-enough-evidence': 'border-border-hairline bg-surface-muted text-ink-muted',
};

const ACTION_BADGE_CLASS: Record<PatternActionType, string> = {
  continue: 'border-accent/30 bg-accent-soft text-accent',
  'try-different-method': 'border-caution/30 bg-caution-soft text-caution',
  'attempt-related-task': 'border-accent/30 bg-accent-soft text-accent',
  pause: 'border-border-hairline bg-surface-muted text-ink',
  'explore-another-skill': 'border-border-hairline bg-surface-muted text-ink',
};

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function LearningPatternsView({
  user,
  authReady,
  profile,
  profileLoading,
  questionnaire,
  questionnaireLoading,
  checklistItems,
  checklistLoading,
  customTopics,
  trackedSkills,
  checkIns,
  checkInsLoading,
  review,
  reviewLoading,
  reviewError,
  decision,
  correctionNote,
  observationResponses,
  onRunReview,
  onAcceptReview,
  onIgnoreReview,
  onResetDecision,
  onSaveCorrection,
  onSaveObservationFeedback,
  onNavigate,
}: LearningPatternsViewProps) {
  const [correctEditorOpen, setCorrectEditorOpen] = useState(false);
  const [draftCorrection, setDraftCorrection] = useState(correctionNote);
  const [showIgnoredSummary, setShowIgnoredSummary] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [activeObsEditorId, setActiveObsEditorId] = useState<string | null>(null);
  const [draftObsNote, setDraftObsNote] = useState('');

  useEffect(() => {
    setDraftCorrection(correctionNote);
  }, [correctionNote]);

  useEffect(() => {
    if (decision !== 'ignored') {
      setShowIgnoredSummary(false);
    }
  }, [decision]);

  const dataLoading =
    profileLoading || questionnaireLoading || checklistLoading || checkInsLoading;

  const activeChecklistCount = checklistItems.filter((item) => item.status === 'exploring').length;
  const pausedChecklistCount = checklistItems.filter((item) => item.status === 'paused').length;
  const trackedOnlyCount = Object.keys(trackedSkills).length;
  const distinctCheckInSkills = new Set(checkIns.map((c) => c.skillKey)).size;

  const renderEvidenceList = (evidence: PatternEvidenceCitation[]) => {
    if (evidence.length === 0) {
      return (
        <p className="mt-2 text-xs text-ink-muted">
          No specific dated check-in was attached to this item.
        </p>
      );
    }

    return (
      <ul className="mt-2 space-y-2">
        {evidence.map((cite) => (
          <li
            key={`${cite.checkInId}:${cite.skillKey}`}
            className="flex flex-col gap-2 rounded-md border border-border-hairline bg-canvas px-3 py-2.5 text-xs sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="min-w-0">
              <p className="font-semibold text-ink">
                <span className="tabular-meta">{formatDisplayDate(cite.checkInDate)}</span> ·{' '}
                <span>{cite.skillTitle}</span>
              </p>
              <p className="mt-1 leading-relaxed text-ink-muted">“{cite.quoteOrDetail}”</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'check-ins', skillKey: cite.skillKey })}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 self-start rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-accent transition-colors hover:border-accent hover:bg-accent-soft whitespace-nowrap"
            >
              <Edit3 className="h-3 w-3" strokeWidth={1.75} />
              <span>Edit check-in</span>
            </button>
          </li>
        ))}
      </ul>
    );
  };

  const renderSourceAnswerAction = (source: PatternSourceAnswer) => {
    if (source.sourceType === 'check-in' && source.skillKey) {
      return (
        <button
          type="button"
          onClick={() => onNavigate({ page: 'check-ins', skillKey: source.skillKey })}
          className="inline-flex min-h-[32px] shrink-0 items-center gap-1 self-start rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-accent transition-colors hover:border-accent hover:bg-accent-soft whitespace-nowrap"
        >
          <Edit3 className="h-3 w-3" strokeWidth={1.75} />
          <span>Edit check-in</span>
        </button>
      );
    }
    if (source.sourceType === 'profile') {
      return (
        <button
          type="button"
          onClick={() => onNavigate({ page: 'profile-setup' })}
          className="inline-flex min-h-[32px] shrink-0 items-center gap-1 self-start rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap"
        >
          <span>View profile</span>
        </button>
      );
    }
    if (source.sourceType === 'questionnaire') {
      return (
        <button
          type="button"
          onClick={() => onNavigate({ page: 'questionnaire' })}
          className="inline-flex min-h-[32px] shrink-0 items-center gap-1 self-start rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap"
        >
          <span>View answers</span>
        </button>
      );
    }
    if (source.sourceType === 'active-learning') {
      return (
        <button
          type="button"
          onClick={() => onNavigate({ page: 'active-learnings' })}
          className="inline-flex min-h-[32px] shrink-0 items-center gap-1 self-start rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap"
        >
          <span>Active Learnings</span>
        </button>
      );
    }
    return null;
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div
          className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8"
          aria-busy="true"
          aria-label="Checking sign-in status"
        >
          <div className="h-4 w-40 animate-pulse rounded bg-surface-muted" />
          <div className="mt-3 h-8 w-64 animate-pulse rounded bg-surface-muted" />
          <div className="mt-6 h-28 w-full animate-pulse rounded bg-surface-muted" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <header className="border-b border-border-hairline pb-6">
          <p className="text-xs font-semibold text-ink-muted">Private learning pattern review</p>
          <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">Learning patterns</h1>
          <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
            When you ask for a review, Kalvi Via looks only at your own saved profile context,
            interests, Active Learnings, and dated check-ins to surface grounded patterns and
            optional next steps.
          </p>
        </header>

        <section className="mt-8 rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-ink">
            Sign in to review your learning patterns
          </h2>
          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-ink-muted">
            Pattern reviews run strictly on your own private records when you click{' '}
            <strong className="text-ink">Review my learning patterns</strong>. Nothing from another
            student’s account is ever included.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login', returnTo: { page: 'patterns' } })}
              className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'signup', returnTo: { page: 'patterns' } })}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-hover sm:min-h-[40px]"
            >
              Browse Exploring paths
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Header + explicit trigger */}
      <header className="border-b border-border-hairline pb-7">
        <p className="text-xs text-ink-muted">
          Private to your account · Runs only when requested · Never alters Active Learnings
          automatically
        </p>
        <div className="mt-2 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold text-ink sm:text-4xl">Learning patterns</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              Review observed patterns across your own dated check-ins, active skills, and
              interests—separating recorded facts from tentative suggestions for what you could try
              next.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={reviewLoading || dataLoading}
              onClick={() => {
                setFeedbackNotice(null);
                void onRunReview();
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-55 whitespace-nowrap sm:min-h-[40px]"
            >
              {reviewLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
              ) : (
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>
                {reviewLoading
                  ? 'Reviewing patterns...'
                  : review
                    ? 'Run fresh review'
                    : 'Review my learning patterns'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Transparent data scope preview */}
      <section
        aria-label="What this review reads"
        className="mt-6 rounded-lg border border-border-hairline bg-surface-muted/45 p-4 sm:p-5"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-ink">
              Only your saved records are used when you click Review my learning patterns
            </p>
            <p className="text-xs leading-relaxed text-ink-muted">
              No analysis runs in the background while typing or saving check-ins. Your display name,
              email, phone number, and any other students’ records are never included.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'check-ins' })}
              className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
            >
              <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Edit check-ins</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'active-learnings' })}
              className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-ink underline underline-offset-4 hover:text-accent"
            >
              <BookmarkCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Active Learnings</span>
            </button>
          </div>
        </div>

        <dl className="mt-4 grid gap-3 border-t border-border-hairline pt-4 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-ink-muted">Profile context</dt>
            <dd className="mt-0.5 font-semibold text-ink">
              {profileLoading
                ? 'Loading...'
                : profile
                  ? `${profile.courseOrDegree} · ${profile.yearOfStudy}`
                  : 'Not set yet'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Interests questionnaire</dt>
            <dd className="mt-0.5 font-semibold text-ink">
              {questionnaireLoading
                ? 'Loading...'
                : questionnaire
                  ? 'Saved'
                  : 'Not filled yet'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Active Learnings</dt>
            <dd className="tabular-meta mt-0.5 font-semibold text-ink">
              {checklistLoading
                ? 'Loading...'
                : `${activeChecklistCount} active · ${pausedChecklistCount} paused${trackedOnlyCount > 0 ? ` (+${trackedOnlyCount} tracked)` : ''}`}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Dated check-ins</dt>
            <dd className="tabular-meta mt-0.5 font-semibold text-ink">
              {checkInsLoading
                ? 'Loading...'
                : `${checkIns.length} ${checkIns.length === 1 ? 'entry' : 'entries'} across ${distinctCheckInSkills} ${distinctCheckInSkills === 1 ? 'skill' : 'skills'}`}
            </dd>
          </div>
        </dl>
      </section>

      {review &&
        !reviewLoading &&
        !checkInsLoading &&
        review.dataScopeSummary.usableCheckInsCount +
          review.dataScopeSummary.flaggedLowQualityCount !==
          checkIns.length && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs text-ink">
            <p className="leading-relaxed">
              <span className="font-semibold text-caution">Your saved check-ins changed:</span>{' '}
              This saved summary was generated from{' '}
              {review.dataScopeSummary.usableCheckInsCount +
                review.dataScopeSummary.flaggedLowQualityCount}{' '}
              check-ins, and you now have {checkIns.length}. Run a fresh review when ready.
            </p>
            <button
              type="button"
              onClick={() => {
                setFeedbackNotice(null);
                void onRunReview();
              }}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-caution/40 bg-surface px-3 py-1.5 font-semibold text-ink hover:border-accent hover:text-accent"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Run fresh review</span>
            </button>
          </div>
        )}

      {/* Loading state */}
      {reviewLoading && (
        <section
          aria-live="polite"
          aria-busy="true"
          className="mt-6 rounded-lg border border-accent/30 bg-accent-soft p-6"
        >
          <div className="flex items-start gap-3">
            <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-accent" strokeWidth={2} />
            <div>
              <h2 className="text-base font-semibold text-ink">
                Reviewing your saved learning history
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Checking your dated check-ins, active learnings, and optional correction note. Your
                saved check-ins and Active Learnings remain untouched.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Error state (preserves saved data & any prior review) */}
      {reviewError && !reviewLoading && (
        <section
          role="alert"
          className="mt-6 rounded-lg border border-danger/30 bg-danger-soft p-5 text-sm text-danger"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} />
              <div>
                <p className="font-semibold">Could not complete pattern review</p>
                <p className="mt-1 text-xs leading-relaxed text-danger">{reviewError}</p>
                <p className="mt-1.5 text-xs text-ink-muted">
                  All of your saved check-ins, reflections, profile context, and Active Learnings
                  are preserved safely.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onRunReview()}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 self-start rounded-md border border-danger/30 bg-surface px-3.5 py-2 text-xs font-semibold text-danger hover:bg-canvas"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Try review again</span>
            </button>
          </div>
        </section>
      )}

      {/* Initial idle state before first run */}
      {!review && !reviewLoading && !reviewError && (
        <section className="mt-6 rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <FileSearch className="h-5 w-5 shrink-0 text-accent" strokeWidth={1.75} />
            <h2 className="text-xl font-semibold text-ink">
              Ready when you want to reflect on your progress
            </h2>
          </div>
          <p className="mt-2.5 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
            Select <strong className="text-ink">Review my learning patterns</strong> above to inspect
            patterns across your active skills—such as what kept you curious, where tools or steps
            slowed you down, and whether you might continue, try a different learning method,
            attempt a related task, pause, or explore another skill.
          </p>
          <p className="mt-2 max-w-[65ch] text-xs leading-relaxed text-ink-muted">
            If there isn’t enough check-in detail yet, or if a check-in looks blank or unclear, the
            review will tell you directly instead of inventing a pattern.
          </p>
          {!checkInsLoading && checkIns.length < 2 && (
            <div className="mt-4 rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs leading-relaxed text-ink">
              <p className="font-semibold text-caution">
                {checkIns.length === 0
                  ? '0 check-ins saved so far'
                  : '1 check-in saved — first observation only'}
              </p>
              <p className="mt-1 text-ink-muted">
                {checkIns.length === 0
                  ? 'Running a review right now will tell you what is missing and ask for your first dated check-in instead of guessing patterns.'
                  : 'Running a review now will analyze this entry cautiously alongside your starting answers as a first observation—and state clearly that there is not enough history to identify a trend yet.'}
              </p>
            </div>
          )}
          {customTopics.length === 0 && checklistItems.length === 0 && checkIns.length === 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
              >
                <span>Browse skills in Exploring paths</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'check-ins' })}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
              >
                <span>Record your first check-in</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* Insufficient-history state */}
      {review && review.status === 'insufficient-history' && !reviewLoading && (
        <div className="mt-6 space-y-6">
          <section className="rounded-lg border border-caution/30 bg-surface p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-caution" strokeWidth={1.75} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-caution">More check-in history needed</p>
                <h2 className="mt-1 text-xl font-semibold text-ink">{review.headline}</h2>
                {review.insufficientHistoryReason && (
                  <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-ink">
                    {review.insufficientHistoryReason}
                  </p>
                )}
                {review.requestedMoreCheckInsPrompt && (
                  <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-ink-muted">
                    {review.requestedMoreCheckInsPrompt}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'check-ins' })}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
                  >
                    <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Add or update check-ins</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'active-learnings' })}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
                  >
                    <span>Open Active Learnings</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {review.entriesNeedingClarification.length > 0 && (
            <section
              aria-label="Check-ins needing clarification"
              className="rounded-lg border border-caution/30 bg-caution-soft p-5 sm:p-6"
            >
              <h3 className="text-base font-semibold text-ink">
                Entries that need more detail before they can count as evidence
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                These saved check-ins looked blank or too brief, so they were excluded instead of
                guessing what happened. Your reflections stay private and editable.
              </p>
              <ul className="mt-4 space-y-2.5">
                {review.entriesNeedingClarification.map((item) => (
                  <li
                    key={item.checkInId}
                    className="flex flex-col gap-2 rounded-md border border-border-hairline bg-surface p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-semibold text-ink">
                        <span className="tabular-meta">{formatDisplayDate(item.checkInDate)}</span>{' '}
                        · {item.skillTitle}
                      </p>
                      <p className="mt-1 text-ink-muted">{item.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'check-ins', skillKey: item.skillKey })}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 self-start rounded-md border border-border-hairline bg-canvas px-3 py-1.5 font-semibold text-accent hover:border-accent whitespace-nowrap"
                    >
                      <Edit3 className="h-3 w-3" strokeWidth={1.75} />
                      <span>Edit check-in</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="rounded-md border border-border-hairline bg-surface-muted/40 p-4 text-xs leading-relaxed text-ink-muted">
            {review.cautionBoundariesNote}
          </p>

          {review.missingContextNotes && review.missingContextNotes.length > 0 && (
            <section
              aria-label="Missing starting context"
              className="rounded-lg border border-border-hairline bg-surface p-5 text-xs"
            >
              <h3 className="text-sm font-semibold text-ink">
                Starting answers currently missing
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 leading-relaxed text-ink-muted">
                {review.missingContextNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'profile-setup' })}
                  className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                >
                  Open profile
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'questionnaire' })}
                  className="font-semibold text-ink underline underline-offset-4 hover:text-accent"
                >
                  Open Interests &amp; About Myself
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Ready or First-observation state */}
      {review &&
        (review.status === 'ready' || review.status === 'first-observation') &&
        !reviewLoading && (
        <div className="mt-6 space-y-6">
          {/* Decision feedback banners */}
          <div aria-live="polite" className="space-y-3">
            {feedbackNotice && (
              <p className="flex items-center gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent">
                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{feedbackNotice}</span>
              </p>
            )}

            {decision === 'accepted' && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-accent/30 bg-accent-soft px-4 py-3 text-xs text-ink">
                <p>
                  <span className="font-semibold text-accent">Summary accepted:</span> Kept as a
                  reference for your next step. Your Active Learnings were not changed
                  automatically.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onResetDecision();
                    setFeedbackNotice(null);
                  }}
                  className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                >
                  Clear status
                </button>
              </div>
            )}

            {decision === 'corrected' && correctionNote.trim() && (
              <div className="rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs text-ink">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-caution">Your correction note is saved</p>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed text-ink">
                      “{correctionNote}”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackNotice(null);
                      void onRunReview(correctionNote);
                    }}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-caution/40 bg-surface px-3 py-1.5 font-semibold text-ink hover:border-accent hover:text-accent"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Re-run review with correction</span>
                  </button>
                </div>
              </div>
            )}

            {decision === 'ignored' && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-hairline bg-surface-muted px-4 py-3.5 text-xs text-ink">
                <div className="flex items-start gap-2">
                  <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
                  <p>
                    <span className="font-semibold">You ignored this summary.</span> Your saved
                    check-ins and Active Learnings remain unchanged.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowIgnoredSummary((prev) => !prev)}
                    className="font-semibold text-ink underline underline-offset-4 hover:text-accent"
                  >
                    {showIgnoredSummary ? 'Hide ignored summary' : 'Show ignored summary'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDecision();
                      setFeedbackNotice(null);
                    }}
                    className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                  >
                    Restore summary
                  </button>
                </div>
              </div>
            )}
          </div>

          {(decision !== 'ignored' || showIgnoredSummary) && (
            <>
              {/* Overview card */}
              <section className="rounded-lg border border-border-hairline bg-surface p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                  <span>Generated {formatTimestamp(review.generatedAt)}</span>
                  <span className="tabular-meta">
                    {review.dataScopeSummary.usableCheckInsCount} usable{' '}
                    {review.dataScopeSummary.usableCheckInsCount === 1 ? 'check-in' : 'check-ins'}{' '}
                    across {review.dataScopeSummary.analyzedSkillCount}{' '}
                    {review.dataScopeSummary.analyzedSkillCount === 1 ? 'skill' : 'skills'}
                  </span>
                </div>
                {review.status === 'first-observation' && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded border border-caution/40 bg-caution-soft px-2.5 py-1 text-xs font-semibold text-caution">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span>First observation only — not enough history for a trend</span>
                  </p>
                )}
                <h2 className="mt-2 text-xl font-semibold text-ink sm:text-2xl">
                  {review.headline}
                </h2>
                {review.trendCautionNote && (
                  <p className="mt-2 text-xs leading-relaxed text-ink">
                    {review.trendCautionNote}
                  </p>
                )}
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  Included:{' '}
                  {review.dataScopeSummary.usedProfile ? 'profile context' : 'no profile context'} ·{' '}
                  {review.dataScopeSummary.usedInterests
                    ? 'Interests & About Myself'
                    : 'no Interests & About Myself answers'}{' '}
                  · {review.dataScopeSummary.activeLearningsCount} active{' '}
                  {review.dataScopeSummary.activeLearningsCount === 1 ? 'learning' : 'learnings'}
                  {review.dataScopeSummary.flaggedLowQualityCount > 0
                    ? ` · ${review.dataScopeSummary.flaggedLowQualityCount} low-detail ${
                        review.dataScopeSummary.flaggedLowQualityCount === 1 ? 'entry' : 'entries'
                      } excluded from evidence`
                    : ''}
                  .
                </p>
              </section>

              {/* Starting perspective summary + missing context notice */}
              {(review.startingPerspectiveSummary ||
                (review.missingContextNotes && review.missingContextNotes.length > 0)) && (
                <section
                  aria-label="Your starting perspective"
                  className="rounded-lg border border-border-hairline bg-surface-muted/45 p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-ink">
                      Your starting perspective (baseline, not a label)
                    </h3>
                    {review.startingPerspectiveSummary?.sourceLabels &&
                      review.startingPerspectiveSummary.sourceLabels.length > 0 && (
                        <span className="text-xs text-ink-muted">
                          Sources: {review.startingPerspectiveSummary.sourceLabels.join(' · ')}
                        </span>
                      )}
                  </div>
                  {review.startingPerspectiveSummary && (
                    <p className="mt-2 text-sm leading-relaxed text-ink">
                      {review.startingPerspectiveSummary.explicitlySaid}
                    </p>
                  )}
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    Initial profile choices and questionnaire answers reflect where you started—they
                    are never a test result or permanent label.
                  </p>
                  {((review.missingContextNotes && review.missingContextNotes.length > 0) ||
                    review.startingPerspectiveSummary?.missingNote) && (
                    <div className="mt-3 rounded-md border border-caution/30 bg-caution-soft px-3.5 py-2.5 text-xs text-ink">
                      <p className="font-semibold text-caution">Missing starting information</p>
                      {review.missingContextNotes && review.missingContextNotes.length > 0 ? (
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-ink-muted">
                          {review.missingContextNotes.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-ink-muted">
                          {review.startingPerspectiveSummary?.missingNote}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'profile-setup' })}
                          className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                        >
                          Update profile
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'questionnaire' })}
                          className="font-semibold text-ink underline underline-offset-4 hover:text-accent"
                        >
                          Update Interests &amp; About Myself
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Comparison of starting answers with later check-ins */}
              {review.perspectiveComparisons && review.perspectiveComparisons.length > 0 && (
                <section
                  aria-label="Comparing your starting answers with your check-ins"
                  className="space-y-4"
                >
                  <div>
                    <h3 className="text-lg font-semibold text-ink">
                      {review.status === 'first-observation'
                        ? 'First observation: starting answers vs. your initial check-in'
                        : 'Comparing your starting answers with later check-ins'}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Each card separates what you explicitly said, what the AI tentatively notices,
                      and an optional next experiment you can choose—along with the exact answers
                      used.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {review.perspectiveComparisons.map((item) => {
                      const obsFeedback = observationResponses[item.id];
                      const isDismissed = obsFeedback?.status === 'dismissed';
                      const isCorrected = obsFeedback?.status === 'corrected';
                      const isEditing = activeObsEditorId === item.id;

                      return (
                        <article
                          key={item.id}
                          className={`rounded-lg border border-border-hairline bg-surface p-5 sm:p-6 ${
                            isDismissed ? 'opacity-70' : ''
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-hairline pb-3">
                            <div>
                              <span
                                className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold ${ALIGNMENT_BADGE_CLASS[item.alignment]}`}
                              >
                                {item.alignmentLabel}
                              </span>
                              <h4 className="mt-1.5 text-base font-semibold text-ink">
                                {item.topicOrArea}
                              </h4>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditing) {
                                    setActiveObsEditorId(null);
                                  } else {
                                    setDraftObsNote(obsFeedback?.note ?? '');
                                    setActiveObsEditorId(item.id);
                                  }
                                }}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-border-hairline bg-canvas px-2.5 py-1 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
                              >
                                <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                                <span>{isCorrected ? 'Edit correction' : 'Correct'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveObsEditorId(null);
                                  onSaveObservationFeedback(
                                    item.id,
                                    isDismissed ? null : { status: 'dismissed' },
                                  );
                                }}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-border-hairline bg-canvas px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink"
                              >
                                <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                                <span>{isDismissed ? 'Restore' : 'Dismiss'}</span>
                              </button>
                            </div>
                          </div>

                          {isDismissed ? (
                            <p className="mt-3 text-xs text-ink-muted">
                              You dismissed this observation. Click Restore above if you want to
                              show it again.
                            </p>
                          ) : (
                            <>
                              {isCorrected && obsFeedback?.note && (
                                <div className="mt-3 rounded-md border border-caution/30 bg-caution-soft px-3.5 py-2.5 text-xs text-ink">
                                  <p className="font-semibold text-caution">Your correction</p>
                                  <p className="mt-0.5 leading-relaxed">{obsFeedback.note}</p>
                                </div>
                              )}

                              <div className="mt-4 grid gap-3 lg:grid-cols-3">
                                <div className="rounded-md border border-border-hairline bg-canvas p-3.5">
                                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                                    What you explicitly said
                                  </p>
                                  <p className="mt-1.5 text-xs leading-relaxed text-ink">
                                    {item.whatStudentExplicitlySaid}
                                  </p>
                                </div>

                                <div className="rounded-md border border-accent/25 bg-accent-soft/65 p-3.5">
                                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                                    Tentative AI observation
                                  </p>
                                  <p className="mt-1.5 text-xs leading-relaxed text-ink">
                                    {item.tentativeObservation}
                                  </p>
                                </div>

                                <div className="rounded-md border border-border-hairline bg-surface-muted/45 p-3.5">
                                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                                    Optional next experiment
                                  </p>
                                  <p className="mt-1.5 text-xs leading-relaxed text-ink">
                                    {item.possibleNextExperiment}
                                  </p>
                                </div>
                              </div>

                              <div className="mt-4 border-t border-border-hairline pt-3">
                                <p className="text-xs font-semibold text-ink">
                                  Your answers that informed this observation
                                </p>
                                {item.sourceAnswers.length === 0 ? (
                                  <p className="mt-1 text-xs text-ink-muted">
                                    No specific saved answer was linked to this observation.
                                  </p>
                                ) : (
                                  <ul className="mt-2 space-y-2">
                                    {item.sourceAnswers.map((source, sIdx) => (
                                      <li
                                        key={`${item.id}-${source.sourceType}-${sIdx}`}
                                        className="flex flex-col gap-2 rounded-md border border-border-hairline bg-canvas px-3 py-2 text-xs sm:flex-row sm:items-start sm:justify-between"
                                      >
                                        <div className="min-w-0">
                                          <p className="font-semibold text-ink">{source.label}</p>
                                          <p className="mt-0.5 leading-relaxed text-ink-muted">
                                            “{source.detail}”
                                          </p>
                                        </div>
                                        {renderSourceAnswerAction(source)}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </>
                          )}

                          {isEditing && (
                            <div className="mt-4 space-y-2.5 rounded-md border border-border-hairline bg-canvas p-3.5">
                              <label
                                htmlFor={`obs-note-${item.id}`}
                                className="block text-xs font-semibold text-ink"
                              >
                                Correct or add context for this observation
                              </label>
                              <textarea
                                id={`obs-note-${item.id}`}
                                rows={2}
                                maxLength={600}
                                value={draftObsNote}
                                onChange={(e) => setDraftObsNote(e.target.value)}
                                placeholder="Example: I paused Java because of exams, not because I lost interest."
                                className="block w-full rounded-md border border-border-hairline bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-muted/65 focus:border-accent focus:outline-none"
                              />
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const note = draftObsNote.trim();
                                    onSaveObservationFeedback(
                                      item.id,
                                      note ? { status: 'corrected', note } : null,
                                    );
                                    setActiveObsEditorId(null);
                                  }}
                                  className="inline-flex min-h-[34px] items-center rounded-md border border-border-hairline bg-surface px-3 py-1 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
                                >
                                  Save correction
                                </button>
                                <button
                                  type="button"
                                  disabled={!draftObsNote.trim() || reviewLoading}
                                  onClick={() => {
                                    const note = draftObsNote.trim();
                                    const combined = [correctionNote.trim(), `${item.topicOrArea}: ${note}`]
                                      .filter(Boolean)
                                      .join(' | ')
                                      .slice(0, 600);
                                    onSaveCorrection(combined);
                                    onSaveObservationFeedback(item.id, { status: 'corrected', note });
                                    setActiveObsEditorId(null);
                                    void onRunReview(combined);
                                  }}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-accent px-3 py-1 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                                >
                                  <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                                  <span>Save &amp; re-run review</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveObsEditorId(null)}
                                  className="inline-flex min-h-[34px] items-center px-2 text-xs font-semibold text-ink-muted hover:text-ink"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Low-quality entries notice */}
              {review.entriesNeedingClarification.length > 0 && (
                <section
                  aria-label="Low-detail check-ins excluded from evidence"
                  className="rounded-lg border border-caution/30 bg-caution-soft p-5 sm:p-6"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0 text-caution"
                      strokeWidth={1.75}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-ink">
                        Entries not used as evidence (need clarification)
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        The entries below looked empty, placeholder-like, or too vague to represent
                        what happened. They were skipped rather than guessing. You can edit any of
                        them privately anytime.
                      </p>
                      <ul className="mt-3 space-y-2">
                        {review.entriesNeedingClarification.map((entry) => (
                          <li
                            key={entry.checkInId}
                            className="flex flex-col gap-2 rounded-md border border-border-hairline bg-surface p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <p className="font-semibold text-ink">
                                <span className="tabular-meta">
                                  {formatDisplayDate(entry.checkInDate)}
                                </span>{' '}
                                · {entry.skillTitle}
                              </p>
                              <p className="mt-0.5 text-ink-muted">{entry.reason}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({ page: 'check-ins', skillKey: entry.skillKey })
                              }
                              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 self-start rounded-md border border-border-hairline bg-canvas px-3 py-1.5 font-semibold text-accent hover:border-accent whitespace-nowrap"
                            >
                              <Edit3 className="h-3 w-3" strokeWidth={1.75} />
                              <span>Edit check-in</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </section>
              )}

              {/* Observed patterns per skill: Facts vs Interpretation */}
              <section aria-label="Observed patterns per active skill" className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-ink">
                    Observed patterns across your skills
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    Recorded facts from your check-ins are shown separately from tentative
                    pattern interpretations, with links back to the dated entries they came from.
                  </p>
                </div>

                {review.skillPatterns.length === 0 ? (
                  <div className="rounded-lg border border-border-hairline bg-surface p-6 text-sm text-ink-muted">
                    No skill-specific pattern cards were produced for this snapshot.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {review.skillPatterns.map((skill) => (
                      <article
                        key={`${skill.skillKey}:${skill.skillTitle}`}
                        className="rounded-lg border border-border-hairline bg-surface p-5 sm:p-6"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-hairline pb-3">
                          <div>
                            <p className="text-xs font-semibold text-accent">{skill.sourceLabel}</p>
                            <h4 className="mt-0.5 text-lg font-semibold text-ink">
                              {skill.skillTitle}
                            </h4>
                          </div>
                          <span className="tabular-meta text-xs text-ink-muted">
                            {skill.observedFacts.checkInCount}{' '}
                            {skill.observedFacts.checkInCount === 1 ? 'check-in' : 'check-ins'} ·{' '}
                            {skill.observedFacts.dateSpan}
                          </span>
                        </div>

                        <div className="mt-4 grid gap-5 lg:grid-cols-12">
                          {/* Recorded facts */}
                          <div className="rounded-md border border-border-hairline bg-canvas p-4 lg:col-span-7">
                            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                              Observed facts from your check-ins
                            </p>
                            <dl className="mt-3 space-y-2.5 text-xs">
                              <div>
                                <dt className="font-semibold text-ink">Reported interest</dt>
                                <dd className="mt-0.5 leading-relaxed text-ink-muted">
                                  {skill.observedFacts.reportedInterest}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-ink">Feelings while learning</dt>
                                <dd className="mt-0.5 leading-relaxed text-ink-muted">
                                  {skill.observedFacts.feelingsDuringLearning}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-ink">Work attempted</dt>
                                <dd className="mt-0.5 leading-relaxed text-ink-muted">
                                  {skill.observedFacts.workAttemptedSummary}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-ink">Struggles reported</dt>
                                <dd className="mt-0.5 leading-relaxed text-ink-muted">
                                  {skill.observedFacts.strugglesReported}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-ink">Effort &amp; pacing</dt>
                                <dd className="mt-0.5 leading-relaxed text-ink-muted">
                                  {skill.observedFacts.effortAndPacing}
                                </dd>
                              </div>
                            </dl>
                          </div>

                          {/* Interpretation (distinct from facts) */}
                          <div className="flex flex-col justify-between rounded-md border border-accent/25 bg-accent-soft/65 p-4 lg:col-span-5">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                                Tentative interpretation
                              </p>
                              <p className="mt-2.5 text-sm leading-relaxed text-ink">
                                {skill.patternInterpretation}
                              </p>
                            </div>
                            <p className="mt-4 border-t border-accent/20 pt-2.5 text-[11px] leading-relaxed text-ink-muted">
                              Interpretation only—not a fixed label, diagnosis, or measure of
                              ability.
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 border-t border-border-hairline pt-4">
                          <p className="text-xs font-semibold text-ink">
                            Dated check-ins cited for {skill.skillTitle}
                          </p>
                          {renderEvidenceList(skill.evidence)}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Alternative explanations */}
              <section
                aria-label="Alternative explanations for difficulty or uneven progress"
                className="rounded-lg border border-border-hairline bg-surface-muted/45 p-5 sm:p-6"
              >
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-caution" strokeWidth={1.75} />
                  <div>
                    <h3 className="text-base font-semibold text-ink">
                      Other reasons progress or difficulty can look like this
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Before drawing conclusions from a tough stretch or slow week, consider these
                      practical explanations:
                    </p>
                    <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-ink">
                      {review.alternativeExplanations.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* Possible next steps */}
              <section aria-label="Possible next steps to explore" className="space-y-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-ink">Possible next steps</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Optional ideas grounded in your history. Nothing here updates your Active
                      Learnings or check-ins unless you choose to make a change yourself.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'active-learnings' })}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover whitespace-nowrap"
                  >
                    <span>Manage Active Learnings</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>

                {review.nextStepSuggestions.length === 0 ? (
                  <div className="rounded-lg border border-border-hairline bg-surface p-5 text-sm text-ink-muted">
                    No specific next step stood out yet—continue adding check-ins at your own pace.
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {review.nextStepSuggestions.map((step) => (
                      <article
                        key={step.id}
                        className="flex flex-col justify-between rounded-lg border border-border-hairline bg-surface p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold ${ACTION_BADGE_CLASS[step.actionType]}`}
                            >
                              {step.actionLabel}
                            </span>
                            <span className="text-xs font-semibold text-ink-muted">
                              {step.targetSkillTitle}
                            </span>
                          </div>
                          <p className="mt-3 text-sm font-semibold leading-snug text-ink">
                            {step.suggestion}
                          </p>
                          <div className="mt-3 rounded-md border border-border-hairline bg-surface-muted/40 p-3 text-xs">
                            <p className="font-semibold text-ink">
                              Why this follows from your history
                            </p>
                            <p className="mt-1 leading-relaxed text-ink-muted">
                              {step.whyFromHistory}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 border-t border-border-hairline pt-3">
                          <p className="text-xs font-semibold text-ink">Cited check-ins</p>
                          {renderEvidenceList(step.evidence)}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Accept / Ignore / Correct controls */}
              <section
                aria-label="Your response to this pattern summary"
                className="rounded-lg border border-border-hairline bg-surface p-5 sm:p-6"
              >
                <h3 className="text-base font-semibold text-ink">
                  Does this match your experience?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  You decide what fits. Accept the summary, ignore it, or add a correction note—your
                  Active Learnings never change automatically.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    aria-pressed={decision === 'accepted'}
                    onClick={() => {
                      onAcceptReview();
                      setCorrectEditorOpen(false);
                      setFeedbackNotice(
                        'Marked this pattern summary as accepted. Your Active Learnings remain under your control.',
                      );
                    }}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      decision === 'accepted'
                        ? 'border-accent bg-accent text-white'
                        : 'border-border-hairline bg-canvas text-ink hover:border-accent hover:text-accent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Accept summary</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={decision === 'ignored'}
                    onClick={() => {
                      onIgnoreReview();
                      setCorrectEditorOpen(false);
                      setFeedbackNotice(null);
                    }}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      decision === 'ignored'
                        ? 'border-ink bg-ink text-white'
                        : 'border-border-hairline bg-canvas text-ink hover:border-ink'
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Ignore summary</span>
                  </button>

                  <button
                    type="button"
                    aria-expanded={correctEditorOpen}
                    onClick={() => setCorrectEditorOpen((prev) => !prev)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      decision === 'corrected' || correctEditorOpen
                        ? 'border-caution bg-caution-soft text-caution'
                        : 'border-border-hairline bg-canvas text-ink hover:border-accent hover:text-accent'
                    }`}
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Correct this summary</span>
                  </button>
                </div>

                {correctEditorOpen && (
                  <div className="mt-4 space-y-3 rounded-md border border-border-hairline bg-canvas p-4">
                    <label
                      htmlFor="pattern-correction-note"
                      className="block text-xs font-semibold text-ink"
                    >
                      What feels inaccurate or needs context?
                    </label>
                    <p className="text-xs text-ink-muted">
                      For example: “That slow week was exam week, not losing interest” or “I want to
                      focus on Python before React.” Saved privately so you can optionally re-run the
                      review with this context.
                    </p>
                    <textarea
                      id="pattern-correction-note"
                      rows={3}
                      maxLength={600}
                      value={draftCorrection}
                      onChange={(e) => setDraftCorrection(e.target.value)}
                      placeholder="Write your correction or clarification here..."
                      className="block w-full rounded-md border border-border-hairline bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/65 focus:border-accent focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="tabular-meta text-xs text-ink-muted">
                        {draftCorrection.length}/600
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSaveCorrection(draftCorrection);
                            setCorrectEditorOpen(false);
                            setFeedbackNotice(
                              draftCorrection.trim()
                                ? 'Saved your correction note.'
                                : 'Cleared correction note.',
                            );
                          }}
                          className="inline-flex min-h-[38px] items-center rounded-md border border-border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
                        >
                          Save correction note
                        </button>
                        <button
                          type="button"
                          disabled={!draftCorrection.trim() || reviewLoading}
                          onClick={() => {
                            const note = draftCorrection.trim();
                            onSaveCorrection(note);
                            setCorrectEditorOpen(false);
                            setFeedbackNotice(null);
                            void onRunReview(note);
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-accent px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Save &amp; re-run review</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Boundaries / no-diagnosis reminder */}
              <p className="rounded-md border border-border-hairline bg-surface-muted/40 p-4 text-xs leading-relaxed text-ink-muted">
                {review.cautionBoundariesNote}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
