import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  Edit3,
  History,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getActivityById, getPathById } from '../data/catalog';
import {
  getLearningFeelingLabel,
  getNextDirectionLabel,
  getSkillTypeLabel,
} from '../lib/checkIns';
import {
  buildAllHistoryTargets,
  buildHighlightedTrackedSkills,
  buildTimelineForSkill,
  summarizeSkillTimeline,
  type TrackedSkillListItem,
} from '../lib/learningHistory';
import type { TrackedSkillsMap } from '../lib/trackedSkills';
import type {
  AppView,
  CheckInSkillTarget,
  CustomTopic,
  ExplorationChecklistItem,
  ReflectionEntry,
  SkillCheckIn,
  SkillTrackingStatus,
  StudentProfile,
} from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface LearningHistoryViewProps {
  initialSkillKey?: string;
  user: User | null;
  authReady: boolean;
  profile: StudentProfile | null;
  customTopics: CustomTopic[];
  checklistItems: ExplorationChecklistItem[];
  checkIns: SkillCheckIn[];
  checkInsLoading: boolean;
  checkInsError: string | null;
  entries: ReflectionEntry[];
  entriesLoading: boolean;
  entriesError: string | null;
  trackedSkills: TrackedSkillsMap;
  trackedSkillsLoading: boolean;
  trackedSkillsError: string | null;
  onRetryAll: () => void;
  onSetTrackingStatus: (
    target: CheckInSkillTarget,
    status: SkillTrackingStatus,
  ) => Promise<void>;
  onDeleteCheckIn: (checkInId: string) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
  onSelectSkillKey: (skillKey: string) => void;
  onReviewPatterns: () => void;
  onNavigate: (view: AppView) => void;
}

type PendingDelete =
  | { kind: 'check-in'; checkIn: SkillCheckIn }
  | { kind: 'entry'; entry: ReflectionEntry };

export function LearningHistoryView({
  initialSkillKey,
  user,
  authReady,
  profile,
  customTopics,
  checklistItems,
  checkIns,
  checkInsLoading,
  checkInsError,
  entries,
  entriesLoading,
  entriesError,
  trackedSkills,
  trackedSkillsLoading,
  trackedSkillsError,
  onRetryAll,
  onSetTrackingStatus,
  onDeleteCheckIn,
  onDeleteEntry,
  onSelectSkillKey,
  onReviewPatterns,
  onNavigate,
}: LearningHistoryViewProps) {
  const hasProfile = profile !== null;
  const canWrite = Boolean(user && hasProfile && user.emailVerified);
  const isLoading = checkInsLoading || entriesLoading || trackedSkillsLoading;

  const allTargets = useMemo(
    () => buildAllHistoryTargets(customTopics, checkIns, entries, trackedSkills, checklistItems),
    [customTopics, checkIns, entries, trackedSkills, checklistItems],
  );

  const countBySkillKey = useMemo(() => {
    const map: Record<string, number> = {};
    for (const target of allTargets) {
      map[target.skillKey] = buildTimelineForSkill(target.skillKey, checkIns, entries).length;
    }
    return map;
  }, [allTargets, checkIns, entries]);

  const { activeSkills, pausedSkills } = useMemo(
    () =>
      buildHighlightedTrackedSkills({
        allTargets,
        profile,
        customTopics,
        checkIns,
        entries,
        trackedSkills,
      }),
    [allTargets, profile, customTopics, checkIns, entries, trackedSkills],
  );

  const [selectedSkillKey, setSelectedSkillKey] = useState<string>(() => initialSkillKey ?? '');
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [trackingFeedback, setTrackingFeedback] = useState<string | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [pendingStatusRetry, setPendingStatusRetry] = useState<SkillTrackingStatus | null>(null);

  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSkillKey) {
      setSelectedSkillKey(initialSkillKey);
      setTrackingFeedback(null);
      setTrackingError(null);
      setPendingStatusRetry(null);
      setActionFeedback(null);
      setActionError(null);
    }
  }, [initialSkillKey]);

  useEffect(() => {
    if (selectedSkillKey && allTargets.some((t) => t.skillKey === selectedSkillKey)) {
      return;
    }
    if (activeSkills.length > 0) {
      setSelectedSkillKey(activeSkills[0].target.skillKey);
      return;
    }
    if (pausedSkills.length > 0) {
      setSelectedSkillKey(pausedSkills[0].target.skillKey);
      return;
    }
    if (allTargets.length > 0) {
      setSelectedSkillKey(allTargets[0].skillKey);
    }
  }, [selectedSkillKey, allTargets, activeSkills, pausedSkills]);

  const selectedTarget = useMemo(
    () => allTargets.find((t) => t.skillKey === selectedSkillKey) ?? allTargets[0] ?? null,
    [allTargets, selectedSkillKey],
  );

  const selectedTimeline = useMemo(() => {
    if (!selectedTarget) return [];
    return buildTimelineForSkill(selectedTarget.skillKey, checkIns, entries);
  }, [selectedTarget, checkIns, entries]);

  const summary = useMemo(() => summarizeSkillTimeline(selectedTimeline), [selectedTimeline]);

  const selectedTrackingRecord = selectedTarget ? trackedSkills[selectedTarget.skillKey] : undefined;
  const selectedStatus: SkillTrackingStatus = selectedTrackingRecord?.trackingStatus ?? 'active';

  const handleChooseSkill = (skillKey: string) => {
    setSelectedSkillKey(skillKey);
    setTrackingFeedback(null);
    setTrackingError(null);
    setPendingStatusRetry(null);
    setActionFeedback(null);
    setActionError(null);
    onSelectSkillKey(skillKey);
  };

  const applyTrackingStatus = async (nextStatus: SkillTrackingStatus) => {
    if (!selectedTarget || !canWrite || trackingBusy) return;
    setTrackingBusy(true);
    setTrackingFeedback(null);
    setTrackingError(null);
    setPendingStatusRetry(null);
    try {
      await onSetTrackingStatus(selectedTarget, nextStatus);
      setTrackingFeedback(
        nextStatus === 'paused'
          ? `Paused tracking for “${selectedTarget.title}”. All saved entries remain intact.`
          : `Resumed tracking for “${selectedTarget.title}”.`,
      );
    } catch (error) {
      setPendingStatusRetry(nextStatus);
      setTrackingError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not update tracking status right now. Please try again.',
      );
    } finally {
      setTrackingBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    setActionError(null);
    setActionFeedback(null);
    try {
      if (pendingDelete.kind === 'check-in') {
        await onDeleteCheckIn(pendingDelete.checkIn.id);
        setActionFeedback('Check-in deleted from this timeline.');
      } else {
        await onDeleteEntry(pendingDelete.entry.id);
        setActionFeedback('Activity entry deleted from this timeline.');
      }
      setPendingDelete(null);
    } catch (error) {
      setPendingDelete(null);
      setActionError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not delete this entry right now. Please try again.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const renderSkillRow = (row: TrackedSkillListItem) => {
    const isSelected = selectedTarget?.skillKey === row.target.skillKey;
    return (
      <li key={row.target.skillKey}>
        <button
          type="button"
          onClick={() => handleChooseSkill(row.target.skillKey)}
          aria-current={isSelected ? 'true' : undefined}
          className={`flex min-h-[48px] w-full flex-col rounded-md border px-3 py-2 text-left transition-colors ${
            isSelected
              ? 'border-accent bg-accent-soft text-accent'
              : 'border-border-hairline bg-canvas text-ink hover:border-accent/50 hover:bg-surface-muted/60'
          }`}
        >
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold leading-snug">{row.target.title}</span>
            <span
              className={`shrink-0 text-[11px] font-semibold ${
                isSelected ? 'text-accent' : row.status === 'paused' ? 'text-caution' : 'text-ink-muted'
              }`}
            >
              {row.status === 'paused' ? 'Paused' : 'Active'}
            </span>
          </span>
          <span className={`mt-0.5 text-xs ${isSelected ? 'text-accent/85' : 'text-ink-muted'}`}>
            {row.itemCount === 0
              ? 'No entries yet'
              : `${row.itemCount} ${row.itemCount === 1 ? 'entry' : 'entries'}${row.latestDateLabel ? ` · Latest ${row.latestDateLabel}` : ''}`}
          </span>
        </button>
      </li>
    );
  };

  const loadErrors = [checkInsError, entriesError, trackedSkillsError].filter(
    (msg): msg is string => Boolean(msg),
  );

  if (!authReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div
          className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8"
          aria-busy="true"
          aria-label="Checking sign-in status"
        >
          <div className="h-4 w-36 animate-pulse rounded bg-surface-muted" />
          <div className="mt-3 h-8 w-64 animate-pulse rounded bg-surface-muted" />
          <div className="mt-6 h-24 w-full animate-pulse rounded bg-surface-muted" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <header className="border-b border-border-hairline pb-6">
          <p className="text-xs font-semibold text-ink-muted">Private learning log</p>
          <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">Learning history</h1>
          <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
            Review a separate dated timeline for each skill or path you explore—combining only your
            own saved weekly check-ins and activity reflections. No scores, rankings, streaks, or
            suitability labels.
          </p>
        </header>

        <section className="mt-8 rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-ink">Sign in to view your learning history</h2>
          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-ink-muted">
            Your check-ins, saved activity reflections, and active or paused skill status are stored
            privately under your account. No other student can view or change them.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login' })}
              className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'signup' })}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-hover sm:min-h-[40px]"
            >
              Browse paths first
            </button>
          </div>
        </section>
      </div>
    );
  }

  const linkedActivity =
    selectedTarget?.skillType === 'activity' ? getActivityById(selectedTarget.skillId) : undefined;
  const linkedPath =
    selectedTarget?.skillType === 'path' ? getPathById(selectedTarget.skillId) : undefined;

  const catalogTopicTargets = allTargets.filter((t) => t.skillType === 'catalog-topic');
  const customTopicTargets = allTargets.filter((t) => t.skillType === 'custom-topic');
  const pathTargets = allTargets.filter((t) => t.skillType === 'path');
  const activityTargets = allTargets.filter((t) => t.skillType === 'activity');

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <header className="border-b border-border-hairline pb-6">
        <p className="text-xs text-ink-muted">
          Private to your account · Separate dated timeline per skill or path · Descriptive only
        </p>
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold text-ink sm:text-4xl">Learning history</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
              Switch between skills and paths to inspect each one’s own dated timeline of saved
              weekly check-ins and activity reflections. Track multiple skills at once, or pause
              tracking on a skill at any time without deleting its history.
            </p>
          </div>
          <button
            type="button"
            onClick={onReviewPatterns}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-md border border-border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
          >
            <Sparkles className="h-4 w-4 text-accent" strokeWidth={1.75} />
            <span>Review my learning patterns</span>
          </button>
        </div>
      </header>

      {!hasProfile && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs leading-relaxed text-ink">
          <p>
            <span className="font-semibold text-caution">Profile needed before saving:</span> Finish
            setting up your profile first so Firestore security rules allow saving check-ins,
            activity entries, and pause/resume status.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'profile-setup' })}
            className="inline-flex min-h-[40px] items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
          >
            <span>Set up profile</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>
      )}

      {hasProfile && !user.emailVerified && (
        <div className="mt-6 rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs leading-relaxed text-ink">
          Your email address is not verified yet, so pausing/resuming skills or adding, editing, and
          deleting entries is paused by Firestore security rules. You can still read any existing
          saved records.
        </div>
      )}

      {loadErrors.length > 0 && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-soft px-4 py-3 text-xs text-danger"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <div className="space-y-1">
              {loadErrors.map((msg) => (
                <p key={msg}>{msg}</p>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryAll}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Retry loading</span>
          </button>
        </div>
      )}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
        {/* Skill / path switcher column */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-lg border border-border-hairline bg-surface p-4">
            <label
              htmlFor="history-skill-picker"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
            >
              Switch skill or path
            </label>
            <select
              id="history-skill-picker"
              value={selectedTarget?.skillKey ?? ''}
              onChange={(e) => handleChooseSkill(e.target.value)}
              className="mt-2 block min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none sm:min-h-[40px]"
            >
              {catalogTopicTargets.length > 0 && (
                <optgroup label="Catalog skills (Active Learnings / history)">
                  {catalogTopicTargets.map((t) => (
                    <option key={t.skillKey} value={t.skillKey}>
                      {t.title} ({countBySkillKey[t.skillKey] ?? 0})
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Curated exploration paths">
                {pathTargets.map((t) => (
                  <option key={t.skillKey} value={t.skillKey}>
                    {t.title} ({countBySkillKey[t.skillKey] ?? 0})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Curated starter activities">
                {activityTargets.map((t) => (
                  <option key={t.skillKey} value={t.skillKey}>
                    {t.title} ({countBySkillKey[t.skillKey] ?? 0})
                  </option>
                ))}
              </optgroup>
              {customTopicTargets.length > 0 && (
                <optgroup label="Your student-added topics">
                  {customTopicTargets.map((t) => (
                    <option key={t.skillKey} value={t.skillKey}>
                      {t.title} ({countBySkillKey[t.skillKey] ?? 0})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              Counts show only actual check-ins and saved activity entries linked to that skill or
              path.
            </p>
          </div>

          <section
            aria-label="Active skills and paths"
            className="rounded-lg border border-border-hairline bg-surface p-4"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Active skills</h2>
              <span className="tabular-meta text-xs text-ink-muted">{activeSkills.length}</span>
            </div>
            {isLoading ? (
              <div className="mt-3 space-y-2" aria-busy="true">
                <div className="h-12 animate-pulse rounded-md bg-surface-muted" />
                <div className="h-12 animate-pulse rounded-md bg-surface-muted" />
              </div>
            ) : activeSkills.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                No active skills with saved entries yet. Pick any skill or path above to view or
                start its timeline.
              </p>
            ) : (
              <ul className="mt-3 space-y-1.5">{activeSkills.map(renderSkillRow)}</ul>
            )}
          </section>

          <section
            aria-label="Paused skills and paths"
            className="rounded-lg border border-border-hairline bg-surface p-4"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Paused skills</h2>
              <span className="tabular-meta text-xs text-ink-muted">{pausedSkills.length}</span>
            </div>
            {isLoading ? (
              <div className="mt-3 space-y-2" aria-busy="true">
                <div className="h-12 animate-pulse rounded-md bg-surface-muted" />
              </div>
            ) : pausedSkills.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                No paused skills. Pausing keeps every saved check-in and activity entry intact.
              </p>
            ) : (
              <ul className="mt-3 space-y-1.5">{pausedSkills.map(renderSkillRow)}</ul>
            )}
          </section>
        </aside>

        {/* Selected skill timeline panel */}
        <section className="space-y-6 lg:col-span-8">
          {selectedTarget ? (
            <div className="rounded-lg border border-border-hairline bg-surface p-5 sm:p-6">
              <div className="flex flex-col gap-4 border-b border-border-hairline pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <span className="font-semibold text-ink-muted">
                      {getSkillTypeLabel(selectedTarget.skillType)}
                    </span>
                    <span aria-hidden="true" className="text-ink-muted">
                      ·
                    </span>
                    <span
                      className={`font-semibold ${
                        selectedStatus === 'paused' ? 'text-caution' : 'text-accent'
                      }`}
                    >
                      {selectedStatus === 'paused' ? 'Tracking paused' : 'Active tracking'}
                    </span>
                  </div>
                  <h2 className="mt-1 text-2xl font-semibold text-ink">{selectedTarget.title}</h2>
                  <p className="mt-1 text-xs text-ink-muted">{selectedTarget.subtitle}</p>
                </div>

                {canWrite && (
                  <button
                    type="button"
                    disabled={trackingBusy}
                    onClick={() =>
                      void applyTrackingStatus(selectedStatus === 'paused' ? 'active' : 'paused')
                    }
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-50 whitespace-nowrap sm:min-h-[38px]"
                  >
                    {trackingBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                    ) : selectedStatus === 'paused' ? (
                      <PlayCircle className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                    ) : (
                      <PauseCircle className="h-3.5 w-3.5 text-caution" strokeWidth={1.75} />
                    )}
                    <span>
                      {trackingBusy
                        ? 'Saving...'
                        : selectedStatus === 'paused'
                          ? 'Resume tracking'
                          : 'Pause tracking'}
                    </span>
                  </button>
                )}
              </div>

              {/* Status feedback */}
              <div aria-live="polite" className="mt-4 space-y-2">
                {trackingFeedback && (
                  <p className="flex items-start gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{trackingFeedback}</span>
                  </p>
                )}
                {trackingError && (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      <span>{trackingError}</span>
                    </div>
                    {pendingStatusRetry && (
                      <button
                        type="button"
                        disabled={trackingBusy}
                        onClick={() => void applyTrackingStatus(pendingStatusRetry)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-danger/30 bg-surface px-2.5 py-1 text-xs font-semibold text-danger hover:bg-danger-soft"
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}
                {actionFeedback && (
                  <p className="flex items-start gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{actionFeedback}</span>
                  </p>
                )}
                {actionError && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{actionError}</span>
                  </p>
                )}
              </div>

              {/* Descriptive-only summary */}
              <div className="mt-4 rounded-md border border-border-hairline bg-surface-muted/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Saved summary
                </p>
                {isLoading ? (
                  <div className="mt-2 h-4 w-64 animate-pulse rounded bg-border-hairline" />
                ) : summary.totalItems === 0 ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    No saved check-ins or activity entries yet for {selectedTarget.title}.
                  </p>
                ) : (
                  <dl className="mt-2 grid gap-3 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-ink-muted">Weekly check-ins</dt>
                      <dd className="tabular-meta mt-0.5 font-semibold text-ink">
                        {summary.checkInCount}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Activity reflections / drafts</dt>
                      <dd className="tabular-meta mt-0.5 font-semibold text-ink">
                        {summary.completedActivityCount} completed · {summary.draftActivityCount}{' '}
                        {summary.draftActivityCount === 1 ? 'draft' : 'drafts'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Date range</dt>
                      <dd className="tabular-meta mt-0.5 font-semibold text-ink">
                        {summary.earliestDateLabel && summary.latestDateLabel
                          ? summary.earliestDateLabel === summary.latestDateLabel
                            ? summary.latestDateLabel
                            : `${summary.earliestDateLabel} – ${summary.latestDateLabel}`
                          : 'Date pending'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Latest chosen next direction</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {summary.latestDirectionLabel ?? 'No check-in recorded yet'}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              {/* Action buttons to add entries using existing flows */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ page: 'check-ins', skillKey: selectedTarget.skillKey })
                  }
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:min-h-[38px]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Add check-in</span>
                </button>
                {linkedActivity && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'activity', activityId: linkedActivity.id })}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[38px]"
                  >
                    <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Open activity reflection</span>
                  </button>
                )}
                {linkedPath && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'path', pathId: linkedPath.id })}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[38px]"
                  >
                    <span>Browse path activities</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                )}
              </div>

              {/* Dated timeline */}
              <div className="mt-6 border-t border-border-hairline pt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-ink">Dated timeline</h3>
                  <span className="tabular-meta text-xs text-ink-muted">
                    {summary.totalItems} {summary.totalItems === 1 ? 'entry' : 'entries'}
                  </span>
                </div>

                {isLoading ? (
                  <div className="mt-4 space-y-3" aria-busy="true">
                    <div className="h-24 animate-pulse rounded-md bg-surface-muted" />
                    <div className="h-24 animate-pulse rounded-md bg-surface-muted" />
                  </div>
                ) : selectedTimeline.length === 0 ? (
                  <div className="mt-4 rounded-md border border-dashed border-border-hairline bg-surface-muted/40 p-5">
                    <div className="flex items-center gap-2">
                      <History className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
                      <p className="text-sm font-semibold text-ink">
                        No timeline entries for {selectedTarget.title} yet
                      </p>
                    </div>
                    <p className="mt-1.5 max-w-[56ch] text-xs leading-relaxed text-ink-muted">
                      Only your own saved weekly check-ins and activity reflections appear here. Add
                      a check-in above—or open a starter activity reflection—whenever you try
                      something.
                    </p>
                  </div>
                ) : (
                  <ol className="mt-4 space-y-4 border-l-2 border-border-hairline pl-5">
                    {selectedTimeline.map((item) => {
                      if (item.kind === 'check-in') {
                        const ci = item.checkIn;
                        return (
                          <li
                            key={item.id}
                            className="relative rounded-md border border-border-hairline bg-canvas p-4"
                          >
                            <span
                              aria-hidden="true"
                              className="absolute -left-[27px] top-5 h-2.5 w-2.5 rounded-full border-2 border-accent bg-surface"
                            />
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                <span className="tabular-meta font-semibold text-ink">
                                  {item.dateLabel}
                                </span>
                                <span aria-hidden="true" className="text-ink-muted">
                                  ·
                                </span>
                                <span className="inline-flex items-center gap-1 font-semibold text-accent">
                                  <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  Weekly check-in
                                </span>
                                <span aria-hidden="true" className="text-ink-muted">
                                  ·
                                </span>
                                <span className="text-ink-muted">
                                  {getNextDirectionLabel(ci.nextDirection)}
                                </span>
                              </div>

                              {canWrite && (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onNavigate({ page: 'check-ins', skillKey: ci.skillKey })
                                    }
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
                                  >
                                    <Edit3 className="h-3 w-3" strokeWidth={1.75} />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingDelete({ kind: 'check-in', checkIn: ci })}
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft"
                                  >
                                    <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              )}
                            </div>

                            <div className="mt-3 space-y-3 text-sm">
                              <div>
                                <p className="text-xs font-semibold text-ink-muted">What I tried</p>
                                <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-ink">
                                  {ci.whatTried}
                                </p>
                              </div>
                              {ci.whatLearned.trim() && (
                                <div>
                                  <p className="text-xs font-semibold text-ink-muted">
                                    What I learned or completed
                                  </p>
                                  <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-ink">
                                    {ci.whatLearned}
                                  </p>
                                </div>
                              )}
                              {(ci.learningFeelings.length > 0 || ci.feelingNote.trim()) && (
                                <div>
                                  <p className="text-xs font-semibold text-ink-muted">
                                    How learning felt (optional note)
                                  </p>
                                  {ci.learningFeelings.length > 0 && (
                                    <p className="mt-0.5 text-xs font-semibold text-ink">
                                      {ci.learningFeelings
                                        .map((f) => getLearningFeelingLabel(f))
                                        .join(' · ')}
                                    </p>
                                  )}
                                  {ci.feelingNote.trim() && (
                                    <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-ink-muted">
                                      {ci.feelingNote}
                                    </p>
                                  )}
                                </div>
                              )}
                              {ci.difficultiesNote.trim() && (
                                <div>
                                  <p className="text-xs font-semibold text-ink-muted">
                                    What felt difficult
                                  </p>
                                  <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-ink-muted">
                                    {ci.difficultiesNote}
                                  </p>
                                </div>
                              )}
                              {ci.nextStepPlan.trim() && (
                                <div>
                                  <p className="text-xs font-semibold text-ink-muted">
                                    Planned next step
                                  </p>
                                  <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-ink-muted">
                                    {ci.nextStepPlan}
                                  </p>
                                </div>
                              )}
                            </div>
                          </li>
                        );
                      }

                      const entry = item.entry;
                      return (
                        <li
                          key={item.id}
                          className="relative rounded-md border border-border-hairline bg-canvas p-4"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute -left-[27px] top-5 h-2.5 w-2.5 rounded-full border-2 border-caution bg-surface"
                          />
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                              <span className="tabular-meta font-semibold text-ink">
                                {item.dateLabel}
                              </span>
                              <span aria-hidden="true" className="text-ink-muted">
                                ·
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  entry.status === 'completed' ? 'text-accent' : 'text-caution'
                                }`}
                              >
                                <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                                {entry.status === 'completed'
                                  ? 'Activity reflection'
                                  : 'Activity draft'}
                              </span>
                              {selectedTarget.skillType === 'path' && (
                                <>
                                  <span aria-hidden="true" className="text-ink-muted">
                                    ·
                                  </span>
                                  <span className="text-ink-muted">
                                    {entry.activityTitleSnapshot}
                                  </span>
                                </>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onNavigate({ page: 'entry', entryId: entry.id })}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
                              >
                                <Edit3 className="h-3 w-3" strokeWidth={1.75} />
                                <span>{canWrite ? 'View / Edit' : 'View'}</span>
                              </button>
                              {canWrite && (
                                <button
                                  type="button"
                                  onClick={() => setPendingDelete({ kind: 'entry', entry })}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft"
                                >
                                  <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="mt-3 space-y-3 text-sm">
                            {entry.whatITried.trim() && (
                              <div>
                                <p className="text-xs font-semibold text-ink-muted">What I tried</p>
                                <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-ink">
                                  {entry.whatITried}
                                </p>
                              </div>
                            )}
                            {entry.whatFeltClearOrTricky.trim() && (
                              <div>
                                <p className="text-xs font-semibold text-ink-muted">
                                  What felt clear or tricky
                                </p>
                                <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-ink-muted">
                                  {entry.whatFeltClearOrTricky}
                                </p>
                              </div>
                            )}
                            {entry.nextCuriosity.trim() && (
                              <div>
                                <p className="text-xs font-semibold text-ink-muted">
                                  Next curiosity or step
                                </p>
                                <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-ink-muted">
                                  {entry.nextCuriosity}
                                </p>
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>

              <p className="mt-6 border-t border-border-hairline pt-4 text-xs leading-relaxed text-ink-muted">
                How entries stay separate: each check-in is saved with a fixed skill key (
                <code className="rounded bg-surface-muted px-1 py-0.5 text-[11px] text-ink">
                  {selectedTarget.skillKey}
                </code>
                ). Saved activity reflections belong to their activity and its parent path only, so
                entries from another skill or path never mix into this timeline.
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-border-hairline bg-surface p-6">
              <p className="text-sm text-ink-muted">
                Pick a skill or path on the left to inspect its dated timeline.
              </p>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={
          pendingDelete?.kind === 'check-in' ? 'Delete this check-in?' : 'Delete this activity entry?'
        }
        body="This permanently removes the saved record from your account and this skill timeline. It cannot be undone."
        confirmLabel="Delete"
        destructive
        busy={deleting}
        busyLabel="Deleting..."
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
