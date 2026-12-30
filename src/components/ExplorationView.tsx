import type { User } from 'firebase/auth';
import {
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  CalendarClock,
  Check,
  Compass,
  ExternalLink,
  History,
  Layers,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { EXAMPLE_ACTIVITIES, EXPLORATION_PATHS, getActivitiesByPath } from '../data/catalog';
import { getCatalogTopicById } from '../data/sharedCatalog';
import {
  CHECKLIST_STATUS_OPTIONS,
  getChecklistStatusLabel,
} from '../lib/explorationChecklist';
import {
  buildAllHistoryTargets,
  buildHighlightedTrackedSkills,
} from '../lib/learningHistory';
import {
  formatSelectedPathInterests,
  getAccountDisplayLabel,
  getWeeklyTimeLabel,
} from '../lib/profile';
import type { TrackedSkillsMap } from '../lib/trackedSkills';
import { readSessionDraft } from '../lib/validation';
import type {
  AppView,
  CustomTopic,
  ExplorationChecklistItem,
  ExplorationChecklistStatus,
  ReflectionEntry,
  SkillCheckIn,
  StudentProfile,
  StudentQuestionnaire,
} from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface ExplorationViewProps {
  user: User | null;
  authReady: boolean;
  profile: StudentProfile | null;
  profileLoading: boolean;
  questionnaire: StudentQuestionnaire | null;
  questionnaireLoading: boolean;
  customTopics: CustomTopic[];
  checkIns: SkillCheckIn[];
  checkInsLoading: boolean;
  entries: ReflectionEntry[];
  entriesLoading: boolean;
  trackedSkills: TrackedSkillsMap;
  trackedSkillsLoading: boolean;
  checklistItems: ExplorationChecklistItem[];
  checklistLoading: boolean;
  checklistError: string | null;
  onRetryChecklist: () => void;
  onUpdateChecklistStatus: (itemId: string, status: ExplorationChecklistStatus) => Promise<void>;
  onRemoveChecklistItem: (itemId: string) => Promise<void>;
  onReviewPatterns: () => void;
  onNavigate: (view: AppView) => void;
  showWelcomeGuide?: boolean;
  onDismissWelcomeGuide?: () => void;
  onExploreFromWelcomeGuide?: () => void;
}

export function ExplorationView({
  user,
  authReady,
  profile,
  profileLoading,
  questionnaire,
  questionnaireLoading,
  customTopics,
  checkIns,
  checkInsLoading,
  entries,
  entriesLoading,
  trackedSkills,
  trackedSkillsLoading,
  checklistItems,
  checklistLoading,
  checklistError,
  onRetryChecklist,
  onUpdateChecklistStatus,
  onRemoveChecklistItem,
  onReviewPatterns,
  onNavigate,
  showWelcomeGuide = false,
  onDismissWelcomeGuide,
  onExploreFromWelcomeGuide,
}: ExplorationViewProps) {
  const [busyChecklistId, setBusyChecklistId] = useState<string | null>(null);
  const [checklistActionError, setChecklistActionError] = useState<Record<string, string>>({});
  const [checklistNotice, setChecklistNotice] = useState<string | null>(null);
  const [pendingRemoveItem, setPendingRemoveItem] = useState<ExplorationChecklistItem | null>(null);

  const sessionNoteCount = EXAMPLE_ACTIVITIES.filter((activity) =>
    Boolean(readSessionDraft(`activity:${activity.id}`)),
  ).length;
  const distinctCheckInSkills = new Set(checkIns.map((c) => c.skillKey)).size;
  const historyLoading = checkInsLoading || entriesLoading || trackedSkillsLoading;

  const { activeSkills, pausedSkills } = useMemo(() => {
    const allTargets = buildAllHistoryTargets(
      customTopics,
      checkIns,
      entries,
      trackedSkills,
      checklistItems,
    );
    return buildHighlightedTrackedSkills({
      allTargets,
      profile,
      customTopics,
      checkIns,
      entries,
      trackedSkills,
    });
  }, [customTopics, checkIns, entries, trackedSkills, checklistItems, profile]);

  const activeWithHistory = activeSkills.filter((s) => s.itemCount > 0);
  const pausedWithHistory = pausedSkills;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Workspace header */}
      <header className="border-b border-border-hairline pb-7">
        <p className="text-xs text-ink-muted">
          Student workspace · {authReady ? (user ? 'Signed in' : 'Signed out') : 'Checking session'} · Provisional structure
        </p>
        <div className="mt-2 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold text-ink sm:text-4xl">My exploration</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              A private space to keep track of paths you are trying, pause for check-ins over time,
              and decide on one realistic next step.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'active-learnings' })}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:min-h-[40px]"
            >
              <BookmarkCheck className="h-4 w-4" strokeWidth={1.75} />
              <span>Active Learnings</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
            >
              <span>Exploring paths</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'history' })}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
            >
              <History className="h-4 w-4" strokeWidth={1.75} />
              <span>Learning history</span>
            </button>
          </div>
        </div>

        {authReady && user ? (
          profileLoading ? (
            <div className="mt-5 rounded-md border border-border-hairline bg-surface-muted/55 px-4 py-3">
              <div className="h-3.5 w-52 animate-pulse rounded bg-border-hairline" />
            </div>
          ) : profile ? (
            <div className="mt-5 flex flex-col gap-3 rounded-md border border-accent/25 bg-accent-soft px-4 py-3.5 text-xs leading-relaxed text-ink sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p>
                  <span className="font-semibold text-accent">Profile saved:</span>{' '}
                  <span className="font-semibold">
                    {profile.courseOrDegree} · {profile.disciplineOrBranch} · {profile.yearOfStudy}
                  </span>
                </p>
                <p className="text-ink-muted">
                  Selected path interests: {formatSelectedPathInterests(profile.selectedPaths)}
                  {profile.weeklyTime ? ` · ${getWeeklyTimeLabel(profile.weeklyTime)}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'profile-setup' })}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover whitespace-nowrap"
                >
                  <span>Edit profile</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'questionnaire' })}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 font-semibold text-ink underline underline-offset-4 hover:text-accent whitespace-nowrap"
                >
                  <span>
                    {questionnaireLoading
                      ? 'Questionnaire...'
                      : questionnaire
                        ? 'Edit questionnaire'
                        : 'Interests & About Myself'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-caution/25 bg-caution-soft px-4 py-3 text-xs leading-relaxed text-ink">
              <p>
                <span className="font-semibold text-caution">Next step:</span> Signed in as{' '}
                <span className="font-semibold">
                  {getAccountDisplayLabel(profile, user.displayName)}
                </span>
                . Set up your profile to add your display name and basic education context.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'profile-setup' })}
                className="inline-flex min-h-[40px] items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover whitespace-nowrap"
              >
                <span>Set up profile</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>
          )
        ) : (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-caution/25 bg-caution-soft px-4 py-3 text-xs leading-relaxed text-ink">
            <p>
              <span className="font-semibold text-caution">First-use preview:</span> You can browse
              the guided paths and shared topic catalog without signing in. Sign in to save private
              check-ins, activity reflections, and per-skill learning histories.
            </p>
            {authReady && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'signup' })}
                  className="inline-flex min-h-[40px] items-center font-semibold text-accent underline underline-offset-4 hover:text-accent-hover whitespace-nowrap"
                >
                  Sign up
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'login' })}
                  className="inline-flex min-h-[40px] items-center font-semibold text-ink underline underline-offset-4 hover:text-accent whitespace-nowrap"
                >
                  Log in
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {showWelcomeGuide && user && (
        <section
          aria-label="First-visit welcome guidance"
          className="mt-6 rounded-lg border-2 border-accent bg-surface p-5 sm:p-6"
        >
          <p className="text-xs font-semibold text-ink-muted">Getting started</p>
          <h2 className="mt-1 text-lg font-semibold text-ink sm:text-xl">Welcome to Kalvi Via</h2>
          <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-ink">
            Want to learn something but don’t know where to start? Go to Exploring Paths, search
            for a skill such as Python, then open its topic page to find learning resources and
            roadmap links where available.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (onExploreFromWelcomeGuide) {
                  onExploreFromWelcomeGuide();
                } else {
                  onNavigate({ page: 'paths', pathFilter: 'all' });
                }
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              <span>Explore skills</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
            {onDismissWelcomeGuide && (
              <button
                type="button"
                onClick={onDismissWelcomeGuide}
                className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-canvas px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent sm:min-h-[40px]"
              >
                Dismiss
              </button>
            )}
          </div>
        </section>
      )}

      {/* Main workspace grid */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left/primary column: checklist, active skills, check-ins, paused skills */}
        <div className="space-y-6 lg:col-span-8">
          <section
            aria-label="Active Learnings"
            className="rounded-lg border border-border-hairline bg-surface p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <BookmarkCheck className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
                <h2 className="text-lg font-semibold text-ink">Active Learnings</h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="tabular-nums text-xs text-ink-muted whitespace-nowrap">
                  {!user
                    ? 'Sign-in needed'
                    : checklistLoading
                      ? 'Loading...'
                      : `${checklistItems.length} saved`}
                </span>
                {user && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'active-learnings' })}
                    className="text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover whitespace-nowrap"
                  >
                    Open full view
                  </button>
                )}
              </div>
            </div>

            {!user ? (
              <>
                <p className="mt-3 text-sm font-semibold text-ink">
                  Specific skills you chose to learn, stored privately under your account.
                </p>
                <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
                  Kept separate from broad Exploring paths. Open any shared catalog skill or
                  student-added topic and select <strong>Add to Active Learnings</strong> after
                  signing in.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'login', returnTo: { page: 'exploration' } })}
                    className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[38px]"
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent underline underline-offset-4 transition-colors hover:text-accent-hover sm:min-h-[38px]"
                  >
                    <span>Browse shared catalog</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </>
            ) : checklistError ? (
              <div
                role="alert"
                className="mt-4 rounded-md border border-danger/30 bg-danger-soft p-4 text-xs text-danger"
              >
                <p className="font-semibold">{checklistError}</p>
                <button
                  type="button"
                  onClick={onRetryChecklist}
                  className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 font-semibold text-danger"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Retry loading Active Learnings</span>
                </button>
              </div>
            ) : checklistLoading && checklistItems.length === 0 ? (
              <div className="mt-4 space-y-2" aria-busy="true">
                <div className="h-16 animate-pulse rounded-md bg-surface-muted" />
                <div className="h-16 animate-pulse rounded-md bg-surface-muted" />
              </div>
            ) : checklistItems.length === 0 ? (
              <>
                <p className="mt-3 text-sm font-semibold text-ink">
                  No skills added to Active Learnings yet.
                </p>
                <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
                  Open any specific skill in the shared catalog or one of your private student-added
                  topics and select <strong>Add to Active Learnings</strong>. Broad directions stay
                  under Exploring paths.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
                  className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent underline underline-offset-4 transition-colors hover:text-accent-hover sm:min-h-[40px]"
                >
                  <span>Browse skills in Exploring paths</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </>
            ) : (
              <>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  Specific skills you chose to learn (separate from broad Exploring paths). Removing
                  a skill here does not delete any reflections or check-ins you recorded.
                </p>

                <div aria-live="polite" className="mt-3">
                  {checklistNotice && (
                    <p className="flex items-center gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3 py-2 text-xs font-semibold text-accent">
                      <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      <span>{checklistNotice}</span>
                    </p>
                  )}
                </div>

                <ul className="mt-4 space-y-3">
                  {checklistItems.map((item) => {
                    const catalogTopic =
                      item.topicType === 'catalog-topic' ? getCatalogTopicById(item.topicId) : null;
                    const customTopic =
                      item.topicType === 'custom-topic'
                        ? customTopics.find((t) => t.id === item.topicId) ?? null
                        : null;
                    const originalTitle =
                      catalogTopic?.name ?? customTopic?.title ?? null;
                    const hasDetailTarget =
                      item.topicType === 'catalog-topic'
                        ? Boolean(catalogTopic)
                        : Boolean(customTopic);
                    const isBusy = busyChecklistId === item.itemId;
                    const itemError = checklistActionError[item.itemId];

                    return (
                      <li
                        key={item.itemId}
                        className="rounded-md border border-border-hairline bg-canvas p-4"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                              <span
                                className={
                                  item.topicType === 'catalog-topic'
                                    ? 'font-semibold text-accent'
                                    : 'font-semibold text-caution'
                                }
                              >
                                {item.topicType === 'catalog-topic'
                                  ? 'Catalog topic'
                                  : 'Your topic (private)'}
                              </span>
                              <span aria-hidden="true" className="text-ink-muted">
                                ·
                              </span>
                              <span className="tabular-meta text-ink-muted">
                                Added {item.dateAdded}
                              </span>
                              <span aria-hidden="true" className="text-ink-muted">
                                ·
                              </span>
                              <span className="font-semibold text-ink">
                                {getChecklistStatusLabel(item.status)}
                              </span>
                            </div>

                            <h3 className="mt-1 text-base font-semibold text-ink">
                              {item.chosenTitle}
                            </h3>

                            {originalTitle && originalTitle !== item.chosenTitle && (
                              <p className="mt-0.5 text-xs text-ink-muted">
                                Topic: {originalTitle}
                              </p>
                            )}

                            {!hasDetailTarget && item.topicType === 'custom-topic' && (
                              <p className="mt-1 text-xs text-ink-muted">
                                Note: the underlying private topic was deleted, but your checklist
                                record remains until you remove it.
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setPendingRemoveItem(item)}
                            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 self-start rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-muted hover:text-danger disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Remove</span>
                          </button>
                        </div>

                        <div className="mt-3 flex flex-col gap-3 border-t border-border-hairline pt-3 sm:flex-row sm:items-center sm:justify-between">
                          <div
                            role="group"
                            aria-label={`Status for ${item.chosenTitle}`}
                            className="flex flex-wrap items-center gap-1.5"
                          >
                            {CHECKLIST_STATUS_OPTIONS.map((opt) => {
                              const active = item.status === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  disabled={isBusy || active}
                                  aria-pressed={active}
                                  onClick={async () => {
                                    setBusyChecklistId(item.itemId);
                                    setChecklistNotice(null);
                                    setChecklistActionError((prev) => {
                                      const next = { ...prev };
                                      delete next[item.itemId];
                                      return next;
                                    });
                                    try {
                                      await onUpdateChecklistStatus(item.itemId, opt.value);
                                      setChecklistNotice(
                                        `Updated “${item.chosenTitle}” to ${opt.label}.`,
                                      );
                                    } catch (error) {
                                      setChecklistActionError((prev) => ({
                                        ...prev,
                                        [item.itemId]:
                                          error instanceof Error && error.message
                                            ? error.message
                                            : 'Could not update status right now.',
                                      }));
                                    } finally {
                                      setBusyChecklistId(null);
                                    }
                                  }}
                                  className={`inline-flex min-h-[38px] items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors disabled:cursor-default ${
                                    active
                                      ? 'border-accent bg-accent-soft text-accent'
                                      : 'border-border-hairline bg-surface text-ink-muted hover:border-accent hover:text-ink disabled:opacity-60'
                                  }`}
                                >
                                  {isBusy && !active && (
                                    <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
                                  )}
                                  <span>{opt.label}</span>
                                </button>
                              );
                            })}
                          </div>

                          {hasDetailTarget && (
                            <div className="flex flex-wrap items-center gap-3 text-xs">
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate(
                                    item.topicType === 'catalog-topic'
                                      ? { page: 'catalog-topic', catalogTopicId: item.topicId }
                                      : { page: 'topic', topicId: item.topicId },
                                  )
                                }
                                className="inline-flex min-h-[38px] items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                              >
                                <span>Topic details</span>
                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate(
                                    item.topicType === 'catalog-topic'
                                      ? {
                                          page: 'catalog-topic',
                                          catalogTopicId: item.topicId,
                                          scrollToResources: true,
                                        }
                                      : {
                                          page: 'topic',
                                          topicId: item.topicId,
                                          scrollToResources: true,
                                        },
                                  )
                                }
                                className="inline-flex min-h-[38px] items-center gap-1 font-semibold text-ink underline underline-offset-4 hover:text-accent"
                              >
                                <span>Learning resources</span>
                                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                              </button>
                            </div>
                          )}
                        </div>

                        {itemError && (
                          <p role="alert" className="mt-2 text-xs font-semibold text-danger">
                            {itemError}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>

          <section className="rounded-lg border border-border-hairline bg-surface p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Compass className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
                <h2 className="text-lg font-semibold text-ink">Learning history timelines</h2>
              </div>
              <span className="tabular-meta text-xs text-ink-muted whitespace-nowrap">
                {!user
                  ? 'Sign-in needed'
                  : historyLoading
                    ? 'Loading...'
                    : `${activeSkills.length} active`}
              </span>
            </div>

            {!user ? (
              <>
                <p className="mt-3 text-sm font-semibold text-ink">
                  Track multiple skills or paths at the same time.
                </p>
                <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
                  Sign in to keep a separate dated timeline for each skill you explore, combining
                  only your own weekly check-ins and saved activity reflections.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
                  className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent underline underline-offset-4 transition-colors hover:text-accent-hover sm:min-h-[40px]"
                >
                  <span>Browse the 4 Exploring paths</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </>
            ) : historyLoading ? (
              <div className="mt-4 space-y-2" aria-busy="true">
                <div className="h-12 animate-pulse rounded-md bg-surface-muted" />
                <div className="h-12 animate-pulse rounded-md bg-surface-muted" />
              </div>
            ) : activeSkills.length === 0 ? (
              <>
                <p className="mt-3 text-sm font-semibold text-ink">
                  No active tracked skills yet.
                </p>
                <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
                  Pick a path, starter activity, or private topic and save a check-in or reflection
                  to start its separate dated timeline.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent underline underline-offset-4 transition-colors hover:text-accent-hover sm:min-h-[40px]"
                  >
                    <span>Exploring paths</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'history' })}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-ink underline underline-offset-4 transition-colors hover:text-accent sm:min-h-[40px]"
                  >
                    <span>Open Learning history</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {activeWithHistory.length === 0
                    ? `${activeSkills.length} selected ${activeSkills.length === 1 ? 'skill' : 'skills'} ready for your first saved entry.`
                    : `${activeWithHistory.length} active ${activeWithHistory.length === 1 ? 'skill has' : 'skills have'} saved timeline entries. Each keeps its own separate history.`}
                </p>
                <ul className="mt-4 divide-y divide-border-hairline border-t border-border-hairline">
                  {activeSkills.slice(0, 6).map((item) => (
                    <li key={item.target.skillKey}>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: 'history', skillKey: item.target.skillKey })
                        }
                        className="flex min-h-[48px] w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:text-accent"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink hover:text-accent">
                            {item.target.title}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {item.itemCount === 0
                              ? 'No entries yet'
                              : `${item.itemCount} ${item.itemCount === 1 ? 'entry' : 'entries'}${item.latestDateLabel ? ` · Latest ${item.latestDateLabel}` : ''}`}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'history' })}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent underline underline-offset-4 transition-colors hover:text-accent-hover sm:min-h-[40px]"
                >
                  <span>Open Learning history</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </>
            )}
          </section>

          <section className="rounded-lg border border-border-hairline bg-surface p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <CalendarClock className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
                <h2 className="text-lg font-semibold text-ink">Check-ins</h2>
              </div>
              <span className="tabular-meta text-xs text-ink-muted whitespace-nowrap">
                {!user
                  ? 'Sign-in needed'
                  : checkInsLoading
                    ? 'Loading...'
                    : `${checkIns.length} saved`}
              </span>
            </div>
            <p className="mt-3 text-sm font-semibold text-ink">
              {!user
                ? 'Keep separate dated notes for each skill you explore.'
                : checkIns.length === 0
                  ? 'No check-ins recorded yet.'
                  : `${checkIns.length} ${checkIns.length === 1 ? 'check-in' : 'check-ins'} across ${distinctCheckInSkills} ${distinctCheckInSkills === 1 ? 'skill or path' : 'skills or paths'}.`}
            </p>
            <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
              Record what you tried, what you learned, what felt difficult, and (optionally) how the
              learning experience felt—plus whether you want to continue, change your approach,
              pause, or explore something else. No fixed weekly deadline, reminders, or scores.
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'check-ins' })}
              className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent underline underline-offset-4 transition-colors hover:text-accent-hover sm:min-h-[40px]"
            >
              <span>{checkIns.length === 0 ? 'Start a check-in' : 'Open check-ins'}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </section>

          <section className="rounded-lg border border-border-hairline bg-surface p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-lg font-semibold text-ink">Paused explorations</h2>
              <span className="tabular-meta text-xs text-ink-muted whitespace-nowrap">
                {!user
                  ? 'Sign-in needed'
                  : historyLoading
                    ? 'Loading...'
                    : `${pausedWithHistory.length} paused`}
              </span>
            </div>
            {!user || historyLoading || pausedWithHistory.length === 0 ? (
              <>
                <p className="mt-3 text-sm font-semibold text-ink">No paused explorations.</p>
                <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
                  You can pause tracking any skill from Learning history without deleting its saved
                  check-ins or activity entries. Resume anytime.
                </p>
              </>
            ) : (
              <>
                <ul className="mt-4 divide-y divide-border-hairline border-t border-border-hairline">
                  {pausedWithHistory.map((item) => (
                    <li key={item.target.skillKey}>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: 'history', skillKey: item.target.skillKey })
                        }
                        className="flex min-h-[48px] w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:text-accent"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink hover:text-accent">
                            {item.target.title}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {item.itemCount === 0
                              ? 'History kept (no entries saved yet)'
                              : `${item.itemCount} ${item.itemCount === 1 ? 'entry' : 'entries'} kept${item.latestDateLabel ? ` · Latest ${item.latestDateLabel}` : ''}`}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-caution">Paused</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>

        {/* Right/secondary column: learning pattern review, suggested next step, browser-tab note status, quick path links */}
        <aside className="space-y-6 lg:col-span-4">
          <section className="rounded-lg border border-accent/25 bg-accent-soft/55 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
                <h2 className="text-base font-semibold text-ink">Learning pattern review</h2>
              </div>
              <span className="text-xs text-ink-muted whitespace-nowrap">
                {user ? 'On request' : 'Sign-in needed'}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              Only when you ask, summarize patterns across your own dated check-ins and active
              skills—with citations and optional next steps. Never edits your list automatically.
            </p>
            <button
              type="button"
              onClick={onReviewPatterns}
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Review my learning patterns</span>
            </button>
          </section>

          <section className="rounded-lg border border-border-hairline bg-surface-muted/55 p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">Suggestions to explore</h2>
              <span className="text-xs text-ink-muted whitespace-nowrap">
                {user && profile ? 'Available' : 'Sign-in needed'}
              </span>
            </div>
            <p className="mt-2.5 text-sm font-semibold text-ink">
              {user && profile && questionnaire
                ? 'Optional paths grounded in your saved answers.'
                : 'Uses your own profile & questionnaire.'}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Starts with a few matched curated paths (with a Show more option) and plain-language
              reasons pointing to your saved answers—never a career-fit score, ranking, or automatic
              enrollment.
            </p>
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  user
                    ? { page: 'suggestions' }
                    : { page: 'login' },
                )
              }
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              <span>{user ? 'Open Suggestions to explore' : 'Log in to view suggestions'}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <p className="mt-2 text-xs text-ink-muted">
              Choices (choose, unsure, dismiss) are session-only for now.
            </p>
          </section>

          <section className="rounded-lg border border-border-hairline bg-surface p-5">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-ink">Journal preview</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {sessionNoteCount === 0
                ? 'No temporary notes in this browser tab yet. Saved notes are not connected.'
                : `${sessionNoteCount} temporary ${sessionNoteCount === 1 ? 'note' : 'notes'} in this browser tab only (not saved to an account).`}
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'journal' })}
              className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent underline underline-offset-4 transition-colors hover:text-accent-hover sm:min-h-[40px]"
            >
              <span>Open My journal</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </section>

          <section className="rounded-lg border border-border-hairline bg-surface p-5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-ink">Open paths to browse</h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              {EXPLORATION_PATHS.length} guided starter paths alongside the 8-category shared catalog
              (90 topics). No sign-in required.
            </p>
            <ul className="mt-3 divide-y divide-border-hairline border-t border-border-hairline">
              {EXPLORATION_PATHS.map((path) => (
                <li key={path.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'path', pathId: path.id })}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2 text-left text-sm transition-colors hover:text-accent"
                  >
                    <span className="font-semibold text-ink hover:text-accent">{path.title}</span>
                    <span className="tabular-meta shrink-0 text-xs text-ink-muted">
                      {getActivitiesByPath(path.id).length} tasks
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <p className="mt-10 border-t border-border-hairline pt-6 text-xs leading-relaxed text-ink-muted">
        What this workspace does not do: it never diagnoses talent or career fit, never displays
        rankings, streaks, or fit percentages, never asks for college name, student ID, exact
        location, grades/CGPA, or health details, and does not list external internships or programs
        as currently open.
      </p>

      <ConfirmDialog
        open={Boolean(pendingRemoveItem)}
        title="Remove from Active Learnings?"
        body={
          pendingRemoveItem
            ? `Remove “${pendingRemoveItem.chosenTitle}” from your Active Learnings list? Any reflections or check-ins you saved will not be deleted.`
            : ''
        }
        confirmLabel={busyChecklistId ? 'Removing...' : 'Remove skill'}
        cancelLabel="Keep skill"
        destructive
        onConfirm={async () => {
          if (!pendingRemoveItem) return;
          const target = pendingRemoveItem;
          setBusyChecklistId(target.itemId);
          setChecklistNotice(null);
          setChecklistActionError((prev) => {
            const next = { ...prev };
            delete next[target.itemId];
            return next;
          });
          try {
            await onRemoveChecklistItem(target.itemId);
            setPendingRemoveItem(null);
            setChecklistNotice(
              `Removed “${target.chosenTitle}” from Active Learnings. Saved reflections and check-ins were kept.`,
            );
          } catch (error) {
            setPendingRemoveItem(null);
            setChecklistActionError((prev) => ({
              ...prev,
              [target.itemId]:
                error instanceof Error && error.message
                  ? error.message
                  : 'Could not remove this skill right now.',
            }));
          } finally {
            setBusyChecklistId(null);
          }
        }}
        onCancel={() => setPendingRemoveItem(null)}
      />
    </div>
  );
}
