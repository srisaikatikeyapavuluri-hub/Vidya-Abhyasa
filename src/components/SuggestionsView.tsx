import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import type { SavedResourcesMap } from '../lib/learningResources';
import { formatSelectedPathInterests } from '../lib/profile';
import {
  buildExplorationSuggestions,
  readSuggestionChoices,
  writeSuggestionChoices,
  type SuggestionChoiceMap,
  type SuggestionChoiceStatus,
} from '../lib/suggestions';
import type {
  AppView,
  LearningResource,
  PathId,
  ResourcePlanStatus,
  StudentProfile,
  StudentQuestionnaire,
} from '../types';
import { LearningResourcesSection } from './LearningResourcesSection';

interface SuggestionsViewProps {
  user: User | null;
  authReady: boolean;
  profile: StudentProfile | null;
  profileLoading: boolean;
  profileLoadError: string | null;
  onRetryProfileLoad: () => void;
  questionnaire: StudentQuestionnaire | null;
  questionnaireLoading: boolean;
  questionnaireLoadError: string | null;
  onRetryQuestionnaireLoad: () => void;
  savedResources: SavedResourcesMap;
  savedResourcesLoading: boolean;
  savedResourcesError: string | null;
  onRetrySavedResources: () => void;
  onSaveResourceStatus: (
    resource: LearningResource,
    status: ResourcePlanStatus,
    activityIdContext?: string,
  ) => Promise<void>;
  onRemoveResourceStatus: (resourceId: string) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function SuggestionsView({
  user,
  authReady,
  profile,
  profileLoading,
  profileLoadError,
  onRetryProfileLoad,
  questionnaire,
  questionnaireLoading,
  questionnaireLoadError,
  onRetryQuestionnaireLoad,
  savedResources,
  savedResourcesLoading,
  savedResourcesError,
  onRetrySavedResources,
  onSaveResourceStatus,
  onRemoveResourceStatus,
  onNavigate,
}: SuggestionsViewProps) {
  const [choices, setChoices] = useState<SuggestionChoiceMap>(() =>
    user ? readSuggestionChoices(user.uid) : {},
  );
  const [visibleCount, setVisibleCount] = useState(2);
  const [lastActionNotice, setLastActionNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setChoices({});
      setVisibleCount(2);
      setLastActionNotice(null);
      return;
    }
    setChoices(readSuggestionChoices(user.uid));
  }, [user]);

  if (!authReady || (user && (profileLoading || questionnaireLoading))) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div
          className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8"
          aria-busy="true"
          aria-label="Loading suggestions"
        >
          <div className="h-4 w-44 animate-pulse rounded bg-surface-muted" />
          <div className="mt-3 h-8 w-72 animate-pulse rounded bg-surface-muted" />
          <div className="mt-6 space-y-4">
            <div className="h-28 w-full animate-pulse rounded bg-surface-muted" />
            <div className="h-28 w-full animate-pulse rounded bg-surface-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-ink">Sign in required</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Suggestions use only your own saved profile interests and “Interests &amp; About Myself”
            answers. Sign in to view them, or browse all four active paths openly.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'signup' })}
              className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login' })}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-accent sm:min-h-[40px]"
            >
              Exploring paths
            </button>
          </div>
        </div>
      </div>
    );
  }

  const updateChoice = (pathId: PathId, pathTitle: string, nextStatus: SuggestionChoiceStatus | null) => {
    setChoices((prev) => {
      const updated: SuggestionChoiceMap = { ...prev };
      if (nextStatus === null) {
        delete updated[pathId];
      } else {
        updated[pathId] = nextStatus;
      }
      writeSuggestionChoices(user.uid, updated);
      return updated;
    });

    if (nextStatus === 'chosen') {
      setLastActionNotice(
        `Marked “${pathTitle}” as chosen to explore for this browser session (not enrolled automatically, and not saved to Firestore yet).`,
      );
    } else if (nextStatus === 'unsure') {
      setLastActionNotice(
        `Marked “${pathTitle}” as “I’m not sure yet” for this browser session (not saved to Firestore yet).`,
      );
    } else if (nextStatus === 'dismissed') {
      setLastActionNotice(
        `Dismissed “${pathTitle}” for this browser session. You can restore it anytime below.`,
      );
    } else {
      setLastActionNotice(`Cleared your session choice for “${pathTitle}”.`);
    }
  };

  const result = buildExplorationSuggestions(profile, questionnaire);

  const loadErrors = (profileLoadError || questionnaireLoadError) && (
    <div
      role="alert"
      className="mt-6 rounded-md border border-danger/30 bg-danger-soft p-4 text-xs text-danger"
    >
      <p className="flex items-start gap-2 font-semibold">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
        <span>{profileLoadError ?? questionnaireLoadError}</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {profileLoadError && (
          <button
            type="button"
            onClick={onRetryProfileLoad}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Retry loading profile</span>
          </button>
        )}
        {questionnaireLoadError && (
          <button
            type="button"
            onClick={onRetryQuestionnaireLoad}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Retry loading questionnaire</span>
          </button>
        )}
      </div>
    </div>
  );

  const activeSuggestions = result.suggestions.filter((s) => choices[s.id] !== 'dismissed');
  const dismissedSuggestions = result.suggestions.filter((s) => choices[s.id] === 'dismissed');
  const visibleActiveSuggestions = activeSuggestions.slice(0, visibleCount);
  const remainingActiveCount = Math.max(0, activeSuggestions.length - visibleActiveSuggestions.length);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <header className="border-b border-border-hairline pb-6">
        <p className="text-xs text-ink-muted">
          Optional suggestions · Based only on your saved profile &amp; questionnaire
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">
          Suggestions to explore
        </h1>
        <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
          These are optional paths and starter skills already in this workspace, matched strictly to
          your own saved profile interests and “Interests &amp; About Myself” answers.
        </p>
        <p className="mt-2.5 rounded-md border border-border-hairline bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
          <strong className="text-ink">Options, not conclusions:</strong> Nothing here diagnoses
          you, assigns a personality type, scores or ranks you, claims to know your talent, or
          promises career fit. You stay in charge of what to try, set aside, or skip.
        </p>
      </header>

      {loadErrors}

      {/* Incomplete-data / non-match states (no invented personalization) */}
      {result.readiness === 'missing-profile' && (
        <section className="mt-8 rounded-lg border border-border-hairline bg-surface p-6">
          <h2 className="text-lg font-semibold text-ink">Complete your profile first</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            There is no saved profile on your account yet, so suggestions cannot be grounded in your
            own interests. Set up your profile first, then complete the optional “Interests &amp;
            About Myself” questionnaire.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'profile-setup' })}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              <span>Set up profile</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              Browse all 4 paths
            </button>
          </div>
        </section>
      )}

      {result.readiness === 'missing-questionnaire' && profile && (
        <section className="mt-8 rounded-lg border border-caution/30 bg-caution-soft p-6">
          <h2 className="text-lg font-semibold text-ink">
            Complete “Interests &amp; About Myself” to see tailored options
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            You have not saved your “Interests &amp; About Myself” questionnaire yet. Rather than
            guessing or filling in placeholder preferences, suggestions stay paused until you share
            what you want to try.
          </p>
          <div className="mt-4 rounded-md border border-border-hairline bg-surface px-4 py-3 text-xs leading-relaxed">
            <p className="font-semibold text-ink">Currently saved in your profile:</p>
            <p className="mt-1 text-ink-muted">
              Selected path interests: {formatSelectedPathInterests(profile.selectedPaths)}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'questionnaire' })}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              <span>Complete Interests &amp; About Myself</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              Browse all 4 paths
            </button>
          </div>
        </section>
      )}

      {(result.readiness === 'too-little-info' || result.readiness === 'no-direct-match') &&
        profile && (
          <section className="mt-8 rounded-lg border border-caution/30 bg-caution-soft p-6">
            <h2 className="text-lg font-semibold text-ink">
              {result.readiness === 'too-little-info'
                ? 'Not enough saved details yet'
                : 'No direct link found to the four active paths yet'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {result.readiness === 'too-little-info'
                ? 'Your saved profile has no selected path interests and your questionnaire has no answered questions yet. We do not invent personalization when information is blank.'
                : 'Your saved answers did not directly match the interests, activities, or topic keywords for the four existing paths (Research, Startups, Freelancing, Practical skill building). Rather than guessing, you can add more detail or browse all four paths openly.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'questionnaire' })}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
              >
                <span>Update Interests &amp; About Myself</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'profile-setup' })}
                className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
              >
                Edit profile interests
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
                className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-accent sm:min-h-[40px]"
              >
                Browse all 4 paths
              </button>
            </div>
          </section>
        )}

      {/* Ready state: grounded suggestions */}
      {result.readiness === 'ready' && profile && (
        <div className="mt-7 space-y-6">
          {/* Context snapshot + honest session-only storage notice */}
          <div className="rounded-md border border-border-hairline bg-canvas p-4 text-xs leading-relaxed">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold text-ink">Using your saved context</p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'profile-setup' })}
                  className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
                >
                  Edit profile
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'questionnaire' })}
                  className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
                >
                  Edit questionnaire
                </button>
              </div>
            </div>
            <p className="mt-1.5 text-ink-muted">
              Selected path interests: {formatSelectedPathInterests(profile.selectedPaths)} ·{' '}
              Questionnaire answers used: {result.contextSummary.answeredQuestionCount} of 6.
            </p>
            <p className="mt-2 border-t border-border-hairline pt-2 text-caution">
              <strong>Session-only choices:</strong> Choosing, dismissing, or marking “I’m not sure
              yet” is kept in this browser tab only—it is not saved to your Firestore account yet,
              and it never enrolls you in a path.
            </p>
          </div>

          <div aria-live="polite">
            {lastActionNotice && (
              <p className="rounded-md border border-border-hairline bg-surface-muted/65 px-3.5 py-2.5 text-xs text-ink">
                {lastActionNotice}
              </p>
            )}
          </div>

          {/* Active suggestions list */}
          {activeSuggestions.length === 0 ? (
            <section className="rounded-lg border border-border-hairline bg-surface p-6 text-sm text-ink-muted">
              <p className="font-semibold text-ink">
                All current suggestions are dismissed for this session.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed">
                Restore any option below, update your saved profile or questionnaire answers, or
                browse all four active paths openly.
              </p>
            </section>
          ) : (
            <div className="space-y-5">
              {visibleActiveSuggestions.map((item) => {
                const status = choices[item.id] ?? null;
                const isChosen = status === 'chosen';
                const isUnsure = status === 'unsure';

                return (
                  <article
                    key={item.id}
                    aria-labelledby={`suggestion-title-${item.id}`}
                    className={`rounded-lg border bg-surface p-5 sm:p-6 ${
                      isChosen
                        ? 'border-accent ring-1 ring-accent/25'
                        : 'border-border-hairline'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-xs text-ink-muted">Option to explore</p>
                      {isChosen && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                          <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                          <span>Chosen for this session</span>
                        </span>
                      )}
                      {isUnsure && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-caution">
                          <Clock className="h-3.5 w-3.5" strokeWidth={2} />
                          <span>Not sure yet (this session)</span>
                        </span>
                      )}
                    </div>

                    <h2
                      id={`suggestion-title-${item.id}`}
                      className="mt-1 text-2xl font-semibold text-ink"
                    >
                      {item.path.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {item.path.summary}
                    </p>

                    {/* Plain-language reasons directly quoting the student's saved answers */}
                    <div className="mt-4 rounded-md border border-border-hairline bg-canvas p-4">
                      <p className="text-xs font-semibold text-ink">
                        Why this option appeared (from your saved answers)
                      </p>
                      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-ink-muted">
                        {item.reasons.map((reason, idx) => (
                          <li key={idx}>{reason.text}</li>
                        ))}
                      </ul>
                      {item.practicalNote && (
                        <p className="mt-2.5 border-t border-border-hairline pt-2.5 text-xs leading-relaxed text-ink-muted">
                          <strong className="text-ink">Pacing note:</strong> {item.practicalNote}
                        </p>
                      )}
                    </div>

                    {/* Starter existing skill/activity */}
                    <div className="mt-4 border-t border-border-hairline pt-4">
                      <p className="text-xs text-ink-muted">
                        Starter skill to try:{' '}
                        <span className="font-semibold text-ink">
                          {item.starterActivity.namedSkill}
                        </span>
                        <span className="tabular-meta">
                          {' '}
                          · {item.starterActivity.estimatedMinutesLabel}
                        </span>
                      </p>
                      <p className="mt-1 text-sm font-semibold text-ink">
                        {item.starterActivity.title}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({ page: 'activity', activityId: item.starterActivity.id })
                          }
                          className="inline-flex min-h-[40px] items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                        >
                          <span>Open starter activity</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'path', pathId: item.path.id })}
                          className="inline-flex min-h-[40px] items-center font-semibold text-ink underline underline-offset-4 hover:text-accent"
                        >
                          Read path overview
                        </button>
                      </div>
                    </div>

                    {/* Student agency controls: choose / not sure yet / dismiss */}
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-hairline pt-4">
                      <button
                        type="button"
                        aria-pressed={isChosen}
                        onClick={() =>
                          updateChoice(item.id, item.path.title, isChosen ? null : 'chosen')
                        }
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors sm:min-h-[38px] ${
                          isChosen
                            ? 'border-accent bg-accent text-white hover:bg-accent-hover'
                            : 'border-accent bg-surface text-accent hover:bg-accent-soft'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2} />
                        <span>{isChosen ? 'Chosen (undo)' : 'Choose to explore'}</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={isUnsure}
                        onClick={() =>
                          updateChoice(item.id, item.path.title, isUnsure ? null : 'unsure')
                        }
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors sm:min-h-[38px] ${
                          isUnsure
                            ? 'border-caution bg-caution-soft text-caution'
                            : 'border-border-hairline bg-surface text-ink hover:border-caution/60 hover:text-caution'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>{isUnsure ? 'Not sure yet (undo)' : 'I’m not sure yet'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => updateChoice(item.id, item.path.title, 'dismissed')}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink sm:ml-auto sm:min-h-[38px]"
                      >
                        <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Dismiss</span>
                      </button>
                    </div>

                    {/* Show verified Learning resources right after the student chooses this path */}
                    {isChosen && (
                      <div className="mt-5 border-t border-border-hairline pt-5">
                        <LearningResourcesSection
                          pathId={item.path.id}
                          compact
                          headingLevel="h3"
                          user={user}
                          authReady={authReady}
                          hasProfile={profile !== null}
                          savedResources={savedResources}
                          savedResourcesLoading={savedResourcesLoading}
                          savedResourcesError={savedResourcesError}
                          onRetrySavedResources={onRetrySavedResources}
                          onSaveStatus={onSaveResourceStatus}
                          onRemoveStatus={onRemoveResourceStatus}
                          onNavigate={onNavigate}
                        />
                      </div>
                    )}
                  </article>
                );
              })}

              {(remainingActiveCount > 0 || (activeSuggestions.length > 2 && visibleCount > 2)) && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-hairline bg-surface-muted/45 px-4 py-3 text-xs text-ink-muted">
                  <p aria-live="polite">
                    Showing <span className="tabular-meta font-semibold text-ink">{visibleActiveSuggestions.length}</span>{' '}
                    of <span className="tabular-meta font-semibold text-ink">{activeSuggestions.length}</span>{' '}
                    matched suggestions. Search or browse the full catalog anytime in Exploring paths.
                  </p>
                  {remainingActiveCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + 2)}
                      className="inline-flex min-h-[40px] items-center rounded-md border border-border-hairline bg-surface px-4 py-1.5 text-xs font-semibold text-accent hover:border-accent hover:bg-accent-soft"
                    >
                      Show more ({remainingActiveCount} more)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setVisibleCount(2)}
                      className="inline-flex min-h-[40px] items-center font-semibold text-ink underline underline-offset-4 hover:text-accent"
                    >
                      Show fewer
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Dismissed items recovery list */}
          {dismissedSuggestions.length > 0 && (
            <section
              aria-label="Dismissed suggestions in this session"
              className="rounded-lg border border-border-hairline bg-surface-muted/45 p-5"
            >
              <h2 className="text-sm font-semibold text-ink">
                Dismissed in this session ({dismissedSuggestions.length})
              </h2>
              <ul className="mt-3 divide-y divide-border-hairline border-t border-border-hairline">
                {dismissedSuggestions.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <span className="text-ink-muted">{item.path.title}</span>
                    <button
                      type="button"
                      onClick={() => updateChoice(item.id, item.path.title, null)}
                      className="inline-flex min-h-[40px] items-center text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                    >
                      Show again
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <footer className="mt-10 flex flex-wrap items-center gap-3 border-t border-border-hairline pt-6">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
          className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
        >
          Browse all 4 paths
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'exploration' })}
          className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-accent sm:min-h-[40px]"
        >
          Back to My exploration
        </button>
      </footer>
    </div>
  );
}
