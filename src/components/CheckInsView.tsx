import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  CalendarClock,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  PauseCircle,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  buildAllSkillTargets,
  CHECK_IN_LIMITS,
  formatDisplayDate,
  getLearningFeelingLabel,
  getNextDirectionLabel,
  getSkillTypeLabel,
  getTodayDateString,
  groupCheckInsBySkill,
  LEARNING_FEELING_OPTIONS,
  NEXT_DIRECTION_OPTIONS,
  validateCheckInFields,
  type CheckInValidationErrors,
} from '../lib/checkIns';
import { getChecklistStatusLabel } from '../lib/explorationChecklist';
import type {
  AppView,
  CheckInLearningFeeling,
  CheckInNextDirection,
  CheckInSkillTarget,
  CustomTopic,
  ExplorationChecklistItem,
  SkillCheckIn,
  SkillCheckInFields,
  StudentProfile,
} from '../types';
import { ConfirmDialog } from './ConfirmDialog';

function makeEmptyFields(): SkillCheckInFields {
  return {
    checkInDate: getTodayDateString(),
    whatTried: '',
    whatLearned: '',
    learningFeelings: [],
    feelingNote: '',
    difficultiesNote: '',
    nextDirection: 'continue',
    nextStepPlan: '',
  };
}

function entryToFields(entry: SkillCheckIn): SkillCheckInFields {
  return {
    checkInDate: entry.checkInDate,
    whatTried: entry.whatTried,
    whatLearned: entry.whatLearned,
    learningFeelings: [...entry.learningFeelings],
    feelingNote: entry.feelingNote,
    difficultiesNote: entry.difficultiesNote,
    nextDirection: entry.nextDirection,
    nextStepPlan: entry.nextStepPlan,
  };
}

interface CheckInsViewProps {
  initialSkillKey?: string;
  user: User | null;
  authReady: boolean;
  profile: StudentProfile | null;
  customTopics: CustomTopic[];
  checklistItems: ExplorationChecklistItem[];
  checklistLoading: boolean;
  checklistError: string | null;
  onRetryChecklist: () => void;
  checkIns: SkillCheckIn[];
  checkInsLoading: boolean;
  checkInsError: string | null;
  onRetryLoad: () => void;
  onCreateCheckIn: (
    target: CheckInSkillTarget,
    fields: SkillCheckInFields,
  ) => Promise<SkillCheckIn>;
  onUpdateCheckIn: (checkInId: string, fields: SkillCheckInFields) => Promise<SkillCheckIn>;
  onDeleteCheckIn: (checkInId: string) => Promise<void>;
  onSelectSkillKey: (skillKey: string) => void;
  onNavigate: (view: AppView) => void;
}

export function CheckInsView({
  initialSkillKey,
  user,
  authReady,
  profile,
  customTopics,
  checklistItems,
  checklistLoading,
  checklistError,
  onRetryChecklist,
  checkIns,
  checkInsLoading,
  checkInsError,
  onRetryLoad,
  onCreateCheckIn,
  onUpdateCheckIn,
  onDeleteCheckIn,
  onSelectSkillKey,
  onNavigate,
}: CheckInsViewProps) {
  const allTargets = useMemo(
    () => buildAllSkillTargets(customTopics, checkIns, checklistItems),
    [customTopics, checkIns, checklistItems],
  );
  const groupedBySkill = useMemo(() => groupCheckInsBySkill(checkIns), [checkIns]);

  const activeChecklistTargets = useMemo(
    () => allTargets.filter((t) => t.isInActiveLearnings && t.checklistStatus === 'exploring'),
    [allTargets],
  );
  const pausedOrFinishedChecklistTargets = useMemo(
    () =>
      allTargets.filter(
        (t) =>
          t.isInActiveLearnings &&
          (t.checklistStatus === 'paused' || t.checklistStatus === 'finished'),
      ),
    [allTargets],
  );
  const activeLearningTargets = useMemo(
    () => [...activeChecklistTargets, ...pausedOrFinishedChecklistTargets],
    [activeChecklistTargets, pausedOrFinishedChecklistTargets],
  );
  const legacyHistoryTargets = useMemo(
    () =>
      allTargets.filter(
        (t) => !t.isInActiveLearnings && (groupedBySkill[t.skillKey]?.length ?? 0) > 0,
      ),
    [allTargets, groupedBySkill],
  );
  const otherTargets = useMemo(
    () =>
      allTargets.filter(
        (t) => !t.isInActiveLearnings && (groupedBySkill[t.skillKey]?.length ?? 0) === 0,
      ),
    [allTargets, groupedBySkill],
  );

  const [selectedSkillKey, setSelectedSkillKey] = useState<string>(() => {
    if (initialSkillKey) return initialSkillKey;
    return '';
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [fields, setFields] = useState<SkillCheckInFields>(() => makeEmptyFields());
  const [errors, setErrors] = useState<CheckInValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SkillCheckIn | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Sync URL-supplied skill key when navigating directly from Active Learnings, a topic, path, or history
  useEffect(() => {
    if (initialSkillKey) {
      setSelectedSkillKey(initialSkillKey);
      setEditingEntryId(null);
      setErrors({});
      setSaveSuccess(null);
      setSaveError(null);
      setDeleteError(null);
    }
  }, [initialSkillKey]);

  // Default to the student's actual Active Learnings (or existing history) once loaded
  useEffect(() => {
    if (selectedSkillKey && allTargets.some((t) => t.skillKey === selectedSkillKey)) {
      return;
    }
    if (checklistLoading || checkInsLoading) {
      return;
    }
    if (activeChecklistTargets.length > 0) {
      setSelectedSkillKey(activeChecklistTargets[0].skillKey);
    } else if (pausedOrFinishedChecklistTargets.length > 0) {
      setSelectedSkillKey(pausedOrFinishedChecklistTargets[0].skillKey);
    } else if (legacyHistoryTargets.length > 0) {
      setSelectedSkillKey(legacyHistoryTargets[0].skillKey);
    }
  }, [
    selectedSkillKey,
    allTargets,
    checklistLoading,
    checkInsLoading,
    activeChecklistTargets,
    pausedOrFinishedChecklistTargets,
    legacyHistoryTargets,
  ]);

  const selectedTarget = selectedSkillKey
    ? allTargets.find((t) => t.skillKey === selectedSkillKey)
    : undefined;
  const selectedHistory = selectedTarget ? (groupedBySkill[selectedTarget.skillKey] ?? []) : [];

  const hasProfile = profile !== null;
  const canSave = Boolean(user && hasProfile && user.emailVerified);
  const checklistStatus = selectedTarget?.checklistStatus;
  const isPausedSkill = Boolean(
    selectedTarget?.isInActiveLearnings && checklistStatus === 'paused',
  );
  const isFinishedSkill = Boolean(
    selectedTarget?.isInActiveLearnings && checklistStatus === 'finished',
  );
  const canCreateNewCheckIn =
    canSave && Boolean(selectedTarget) && !isPausedSkill && !isFinishedSkill;

  const handleChooseSkill = (nextKey: string, options?: { keepFormOpen?: boolean }) => {
    if (nextKey === selectedTarget?.skillKey) return;
    setSelectedSkillKey(nextKey);
    setEditingEntryId(null);
    setFormOpen(Boolean(options?.keepFormOpen));
    if (!options?.keepFormOpen) {
      setFields(makeEmptyFields());
    }
    setErrors({});
    setSaveSuccess(null);
    setSaveError(null);
    setDeleteError(null);
    if (nextKey) {
      onSelectSkillKey(nextKey);
    }
  };

  const openNewForm = () => {
    if (!canCreateNewCheckIn) return;
    setEditingEntryId(null);
    setFields(makeEmptyFields());
    setErrors({});
    setSaveSuccess(null);
    setSaveError(null);
    setFormOpen(true);
  };

  const openEditForm = (entry: SkillCheckIn) => {
    setEditingEntryId(entry.id);
    setFields(entryToFields(entry));
    setErrors({});
    setSaveSuccess(null);
    setSaveError(null);
    setFormOpen(true);
  };

  const cancelForm = () => {
    setEditingEntryId(null);
    setFields(makeEmptyFields());
    setErrors({});
    setSaveError(null);
    setFormOpen(false);
  };

  const toggleFeeling = (feeling: CheckInLearningFeeling) => {
    setSaveSuccess(null);
    setSaveError(null);
    setFields((prev) => {
      const exists = prev.learningFeelings.includes(feeling);
      return {
        ...prev,
        learningFeelings: exists
          ? prev.learningFeelings.filter((f) => f !== feeling)
          : [...prev.learningFeelings, feeling],
      };
    });
  };

  const updateField = <K extends keyof SkillCheckInFields>(
    key: K,
    value: SkillCheckInFields[K],
  ) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    setSaveSuccess(null);
    setSaveError(null);
    if (errors[key as keyof CheckInValidationErrors]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const persistCurrentForm = async () => {
    if (!selectedTarget || !canSave || saving) return;
    if (!editingEntryId && !canCreateNewCheckIn) return;
    const validation = validateCheckInFields(fields);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setSaveSuccess(null);
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);
    setErrors({});
    try {
      if (editingEntryId) {
        await onUpdateCheckIn(editingEntryId, fields);
        setSaveSuccess('Check-in changes saved.');
        setEditingEntryId(null);
        setFields(makeEmptyFields());
        setFormOpen(false);
      } else {
        await onCreateCheckIn(selectedTarget, fields);
        setSaveSuccess(`Check-in saved for “${selectedTarget.title}”.`);
        setFields(makeEmptyFields());
        setFormOpen(false);
      }
    } catch (error) {
      // Preserve every typed field so the student can retry without losing notes
      setSaveError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not save your check-in right now. Your answers are still here—check your connection and retry.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await persistCurrentForm();
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    setSaveSuccess(null);
    try {
      await onDeleteCheckIn(pendingDelete.id);
      if (editingEntryId === pendingDelete.id) {
        setEditingEntryId(null);
        setFields(makeEmptyFields());
        setFormOpen(false);
      }
      setPendingDelete(null);
      setSaveSuccess('Check-in deleted.');
    } catch (error) {
      setPendingDelete(null);
      setDeleteError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not delete this check-in right now. Please try again.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const showForm = editingEntryId
    ? canSave
    : canCreateNewCheckIn &&
      (formOpen || (selectedHistory.length === 0 && !checkInsLoading && !checklistLoading));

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
          <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">Check-ins</h1>
          <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
            Record dated notes on each skill or path you are exploring—what you tried, what felt
            clear or tricky, and whether you want to continue, adjust, or pause. There is no fixed
            weekly schedule and no scoring.
          </p>
        </header>

        <section className="mt-8 rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-ink">Sign in to save your check-ins</h2>
          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-ink-muted">
            Each skill keeps a separate dated check-in history stored privately under your own
            account. No one else can read or edit your entries.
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <header className="border-b border-border-hairline pb-6">
        <p className="text-xs text-ink-muted">
          Private to your account · Separate dated history per skill or path · No schedule required
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">Check-ins</h1>
        <p className="mt-2.5 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
          Pause whenever you want to note what you tried on a skill or path. You can explore more
          than one skill at the same time—each keeps its own dated history. Missing a week is never
          treated as a failure, and there are no reminders, streaks, scores, or automated
          recommendations here.
        </p>
      </header>

      {!hasProfile && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs leading-relaxed text-ink">
          <p>
            <span className="font-semibold text-caution">Profile needed before saving:</span> Finish
            setting up your profile first so Firestore security rules allow saving check-ins to your
            account.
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
          Your email address is not verified yet, so saving, editing, or adding new check-ins is
          paused by Firestore security rules. You can still read any existing saved entries.
        </div>
      )}

      {checklistError && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-soft px-4 py-3 text-xs text-danger"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{checklistError}</span>
          </div>
          <button
            type="button"
            onClick={onRetryChecklist}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Retry loading Active Learnings</span>
          </button>
        </div>
      )}

      {checkInsError && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-soft px-4 py-3 text-xs text-danger"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{checkInsError}</span>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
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
              htmlFor="checkin-skill-picker"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
            >
              Switch or pick a skill
            </label>
            <select
              id="checkin-skill-picker"
              value={selectedTarget?.skillKey ?? ''}
              onChange={(e) => {
                if (e.target.value) handleChooseSkill(e.target.value);
              }}
              className="mt-2 block min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none sm:min-h-[40px]"
            >
              {!selectedTarget && (
                <option value="">Choose a skill or add to Active Learnings...</option>
              )}
              {activeChecklistTargets.length > 0 && (
                <optgroup label="Your Active Learnings — Active">
                  {activeChecklistTargets.map((t) => (
                    <option key={t.skillKey} value={t.skillKey}>
                      {t.title} ({groupedBySkill[t.skillKey]?.length ?? 0})
                    </option>
                  ))}
                </optgroup>
              )}
              {pausedOrFinishedChecklistTargets.length > 0 && (
                <optgroup label="Active Learnings — Paused / Finished (history kept)">
                  {pausedOrFinishedChecklistTargets.map((t) => (
                    <option key={t.skillKey} value={t.skillKey}>
                      {t.title} — {getChecklistStatusLabel(t.checklistStatus!)} (
                      {groupedBySkill[t.skillKey]?.length ?? 0})
                    </option>
                  ))}
                </optgroup>
              )}
              {legacyHistoryTargets.length > 0 && (
                <optgroup label="Saved check-in history (other skills)">
                  {legacyHistoryTargets.map((t) => (
                    <option key={t.skillKey} value={t.skillKey}>
                      {t.title} ({groupedBySkill[t.skillKey]?.length ?? 0})
                    </option>
                  ))}
                </optgroup>
              )}
              {otherTargets.some((t) => t.skillType === 'path') && (
                <optgroup label="Curated exploration paths">
                  {otherTargets
                    .filter((t) => t.skillType === 'path')
                    .map((t) => (
                      <option key={t.skillKey} value={t.skillKey}>
                        {t.title} ({groupedBySkill[t.skillKey]?.length ?? 0})
                      </option>
                    ))}
                </optgroup>
              )}
              {otherTargets.some((t) => t.skillType === 'activity') && (
                <optgroup label="Curated starter activities">
                  {otherTargets
                    .filter((t) => t.skillType === 'activity')
                    .map((t) => (
                      <option key={t.skillKey} value={t.skillKey}>
                        {t.title} ({groupedBySkill[t.skillKey]?.length ?? 0})
                      </option>
                    ))}
                </optgroup>
              )}
              {otherTargets.some((t) => t.skillType === 'custom-topic') && (
                <optgroup label="Other student-added topics">
                  {otherTargets
                    .filter((t) => t.skillType === 'custom-topic')
                    .map((t) => (
                      <option key={t.skillKey} value={t.skillKey}>
                        {t.title} ({groupedBySkill[t.skillKey]?.length ?? 0})
                      </option>
                    ))}
                </optgroup>
              )}
            </select>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              Your Active Learnings appear first. Each skill saves check-ins under its own stable ID
              and keeps a separate dated history.
            </p>
          </div>

          <section
            aria-label="Your Active Learnings"
            className="rounded-lg border border-border-hairline bg-surface p-4"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Your Active Learnings</h2>
              <span className="tabular-meta text-xs text-ink-muted">
                {activeLearningTargets.length}{' '}
                {activeLearningTargets.length === 1 ? 'skill' : 'skills'}
              </span>
            </div>

            {checklistLoading || checkInsLoading ? (
              <div className="mt-3 space-y-2" aria-busy="true">
                <div className="h-12 animate-pulse rounded-md bg-surface-muted" />
                <div className="h-12 animate-pulse rounded-md bg-surface-muted" />
              </div>
            ) : activeLearningTargets.length === 0 ? (
              <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-ink-muted">
                <p>
                  You haven’t added any skills to <strong className="text-ink">Active Learnings</strong>{' '}
                  yet. Add a skill to track its check-ins here.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
                    className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                  >
                    <span>Browse skills to add</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'active-learnings' })}
                    className="inline-flex min-h-[36px] items-center font-semibold text-ink underline underline-offset-4 hover:text-accent"
                  >
                    <span>Open Active Learnings</span>
                  </button>
                </div>
              </div>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {activeLearningTargets.map((target) => {
                  const entries = groupedBySkill[target.skillKey] ?? [];
                  const isActive = selectedTarget?.skillKey === target.skillKey;
                  const latest = entries[0];
                  const statusLabel = target.checklistStatus
                    ? getChecklistStatusLabel(target.checklistStatus)
                    : 'Active';
                  return (
                    <li key={target.skillKey}>
                      <button
                        type="button"
                        onClick={() => handleChooseSkill(target.skillKey)}
                        aria-current={isActive ? 'true' : undefined}
                        className={`flex min-h-[48px] w-full flex-col rounded-md border px-3 py-2 text-left transition-colors ${
                          isActive
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-border-hairline bg-canvas text-ink hover:border-accent/50 hover:bg-surface-muted/60'
                        }`}
                      >
                        <span className="flex w-full items-baseline justify-between gap-2">
                          <span className="text-xs font-semibold leading-snug">{target.title}</span>
                          <span
                            className={`shrink-0 text-[11px] font-semibold ${
                              isActive
                                ? 'text-accent'
                                : target.checklistStatus === 'paused'
                                  ? 'text-caution'
                                  : target.checklistStatus === 'finished'
                                    ? 'text-ink-muted'
                                    : 'text-accent'
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </span>
                        <span
                          className={`mt-0.5 text-xs ${
                            isActive ? 'text-accent/85' : 'text-ink-muted'
                          }`}
                        >
                          {entries.length === 0
                            ? 'No check-ins yet'
                            : `${entries.length} ${entries.length === 1 ? 'check-in' : 'check-ins'} · Latest ${formatDisplayDate(latest.checkInDate)}`}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {legacyHistoryTargets.length > 0 && (
              <div className="mt-4 border-t border-border-hairline pt-3">
                <h3 className="text-xs font-semibold text-ink-muted">
                  Other saved check-in histories
                </h3>
                <ul className="mt-2 space-y-1.5">
                  {legacyHistoryTargets.map((target) => {
                    const entries = groupedBySkill[target.skillKey] ?? [];
                    const isActive = selectedTarget?.skillKey === target.skillKey;
                    const latest = entries[0];
                    return (
                      <li key={target.skillKey}>
                        <button
                          type="button"
                          onClick={() => handleChooseSkill(target.skillKey)}
                          aria-current={isActive ? 'true' : undefined}
                          className={`flex min-h-[48px] w-full flex-col rounded-md border px-3 py-2 text-left transition-colors ${
                            isActive
                              ? 'border-accent bg-accent-soft text-accent'
                              : 'border-border-hairline bg-canvas text-ink hover:border-accent/50 hover:bg-surface-muted/60'
                          }`}
                        >
                          <span className="text-xs font-semibold leading-snug">{target.title}</span>
                          <span
                            className={`mt-0.5 text-xs ${
                              isActive ? 'text-accent/85' : 'text-ink-muted'
                            }`}
                          >
                            {entries.length} {entries.length === 1 ? 'check-in' : 'check-ins'} · Latest{' '}
                            {formatDisplayDate(latest.checkInDate)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate({ page: 'active-learnings' })}
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
            >
              <span>Manage Active Learnings</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </section>
        </aside>

        {/* Active skill check-in panel & dated history */}
        <section className="space-y-6 lg:col-span-8">
          {!checklistLoading && !checkInsLoading && activeLearningTargets.length === 0 && (
            <div className="rounded-lg border border-border-hairline bg-surface p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <BookmarkCheck className="h-5 w-5 shrink-0 text-accent" strokeWidth={1.75} />
                <h2 className="text-lg font-semibold text-ink">No Active Learnings yet</h2>
              </div>
              <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
                Add one or more skills from the shared catalog or your private topics to{' '}
                <strong className="text-ink">Active Learnings</strong> so you can pick a skill here
                and keep dated check-ins under it.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
                >
                  <span>Browse skills to add</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'active-learnings' })}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
                >
                  <span>Open Active Learnings</span>
                </button>
              </div>
            </div>
          )}

          {selectedTarget && (
            <div className="rounded-lg border border-border-hairline bg-surface p-5 sm:p-6">
              <div className="flex flex-col gap-3 border-b border-border-hairline pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-ink-muted">
                    {selectedTarget.subtitle}
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold text-ink">{selectedTarget.title}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ page: 'history', skillKey: selectedTarget.skillKey })
                    }
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[38px]"
                  >
                    <span>View full timeline</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                  {canCreateNewCheckIn && selectedHistory.length > 0 && !showForm && (
                    <button
                      type="button"
                      onClick={openNewForm}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:min-h-[38px]"
                    >
                      <Plus className="h-4 w-4" strokeWidth={2} />
                      <span>New check-in</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Status banners */}
              <div aria-live="polite" className="mt-4 space-y-2">
                {saveSuccess && (
                  <p className="flex items-center gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent">
                    <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{saveSuccess}</span>
                  </p>
                )}
                {deleteError && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{deleteError}</span>
                  </p>
                )}
              </div>

              {/* Explicit policy banner when an Active Learning is paused or finished */}
              {isPausedSkill && (
                <div className="mt-4 flex flex-col gap-3 rounded-md border border-caution/30 bg-caution-soft p-4 text-xs leading-relaxed text-ink sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <PauseCircle className="mt-0.5 h-4 w-4 shrink-0 text-caution" strokeWidth={1.75} />
                    <div>
                      <p className="font-semibold text-ink">
                        Paused skill — new check-ins are paused
                      </p>
                      <p className="mt-0.5 text-ink-muted">
                        Your past check-ins below are kept intact. Change this skill’s status back
                        to <strong className="text-ink">Active</strong> in Active Learnings whenever
                        you want to record new check-ins for it.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'active-learnings' })}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1 self-start rounded-md border border-border-hairline bg-surface px-3 py-1.5 font-semibold text-ink hover:border-accent hover:text-accent sm:self-center"
                  >
                    <span>Manage status</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              )}

              {isFinishedSkill && (
                <div className="mt-4 flex flex-col gap-3 rounded-md border border-border-hairline bg-surface-muted/45 p-4 text-xs leading-relaxed text-ink sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
                    <div>
                      <p className="font-semibold text-ink">
                        Finished skill — new check-ins are closed
                      </p>
                      <p className="mt-0.5 text-ink-muted">
                        Your saved check-ins below remain preserved. If you decide to revisit this
                        skill later, set its status back to <strong className="text-ink">Active</strong>{' '}
                        in Active Learnings to add new check-ins.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'active-learnings' })}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1 self-start rounded-md border border-border-hairline bg-surface px-3 py-1.5 font-semibold text-ink hover:border-accent hover:text-accent sm:self-center"
                  >
                    <span>Manage status</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              )}

              {/* First check-in state when this skill has no saved history yet */}
              {!checkInsLoading && selectedHistory.length === 0 && !isPausedSkill && !isFinishedSkill && (
                <div className="mt-4 rounded-md border border-dashed border-border-hairline bg-surface-muted/45 p-4">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
                    <p className="text-sm font-semibold text-ink">
                      First check-in for {selectedTarget.title}
                    </p>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    There are no prior check-ins for this skill yet. Note what you tried whenever
                    you’re ready—even a short first attempt is useful to look back on.
                  </p>
                </div>
              )}

              {/* Add / Edit check-in form */}
              {showForm && canSave && (
                <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-ink">
                      {editingEntryId
                        ? `Edit check-in for ${selectedTarget.title}`
                        : selectedHistory.length === 0
                          ? 'Record your first check-in'
                          : 'Record a check-in'}
                    </h3>
                    <span className="text-xs text-ink-muted">
                      About learning this skill—you can skip any feeling question.
                    </span>
                  </div>

                  {!editingEntryId && (
                    <div className="rounded-md border border-border-hairline bg-surface-muted/35 p-3.5">
                      <label
                        htmlFor="checkin-form-skill-select"
                        className="block text-xs font-semibold text-ink"
                      >
                        Which skill is this check-in about?
                      </label>
                      {activeChecklistTargets.length > 0 ? (
                        <select
                          id="checkin-form-skill-select"
                          value={selectedTarget.skillKey}
                          onChange={(e) => {
                            if (e.target.value) {
                              handleChooseSkill(e.target.value, { keepFormOpen: true });
                            }
                          }}
                          className="mt-1.5 block min-h-[42px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none sm:min-h-[38px]"
                        >
                          <optgroup label="Your Active Learnings (Active)">
                            {activeChecklistTargets.map((t) => (
                              <option key={t.skillKey} value={t.skillKey}>
                                {t.title} ({getSkillTypeLabel(t.skillType)})
                              </option>
                            ))}
                          </optgroup>
                          {!selectedTarget.isInActiveLearnings && (
                            <optgroup label="Selected other skill / path">
                              <option value={selectedTarget.skillKey}>
                                {selectedTarget.title} ({getSkillTypeLabel(selectedTarget.skillType)})
                              </option>
                            </optgroup>
                          )}
                        </select>
                      ) : (
                        <p className="mt-1 text-xs font-semibold text-ink">{selectedTarget.title}</p>
                      )}
                      <p className="mt-1.5 text-xs text-ink-muted">
                        Saved with stable reference{' '}
                        <code className="rounded bg-surface-muted px-1 py-0.5 text-[11px] text-ink">
                          {selectedTarget.skillKey}
                        </code>
                        , so this check-in stays attached to the right skill even if its title
                        changes.
                      </p>
                    </div>
                  )}

                  {saveError && (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-3 text-xs text-danger"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                        <span>
                          {saveError} Your typed answers are still here so nothing was lost.
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={persistCurrentForm}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Retry save</span>
                      </button>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="checkin-date"
                      className="block text-sm font-semibold text-ink"
                    >
                      Check-in date
                    </label>
                    <input
                      id="checkin-date"
                      type="date"
                      value={fields.checkInDate}
                      onChange={(e) => updateField('checkInDate', e.target.value)}
                      className="mt-1.5 block min-h-[44px] w-full max-w-[220px] rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none sm:min-h-[40px]"
                    />
                    {errors.checkInDate && (
                      <p className="mt-1 text-xs font-semibold text-danger">{errors.checkInDate}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkin-what-tried"
                      className="block text-sm font-semibold text-ink"
                    >
                      What did you try since the last check-in?{' '}
                      <span className="text-danger" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Briefly note the activity, resource, or small task you worked on—even if you
                      stopped partway.
                    </p>
                    <textarea
                      id="checkin-what-tried"
                      rows={3}
                      maxLength={CHECK_IN_LIMITS.whatTriedMax}
                      value={fields.whatTried}
                      onChange={(e) => updateField('whatTried', e.target.value)}
                      aria-invalid={Boolean(errors.whatTried)}
                      placeholder="Example: Read the first two sections of the official docs and tried two small practice examples."
                      className="mt-1.5 block w-full rounded-md border border-border-hairline bg-canvas px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/65 focus:border-accent focus:outline-none"
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                      {errors.whatTried ? (
                        <span className="font-semibold text-danger">{errors.whatTried}</span>
                      ) : (
                        <span className="text-ink-muted">Required</span>
                      )}
                      <span className="tabular-meta text-ink-muted">
                        {fields.whatTried.length}/{CHECK_IN_LIMITS.whatTriedMax}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="checkin-what-learned"
                      className="block text-sm font-semibold text-ink"
                    >
                      What did you learn or manage to complete?{' '}
                      <span className="font-normal text-ink-muted">(optional)</span>
                    </label>
                    <textarea
                      id="checkin-what-learned"
                      rows={3}
                      maxLength={CHECK_IN_LIMITS.whatLearnedMax}
                      value={fields.whatLearned}
                      onChange={(e) => updateField('whatLearned', e.target.value)}
                      aria-invalid={Boolean(errors.whatLearned)}
                      placeholder="Example: Finished a rough summary table and figured out how one formula works."
                      className="mt-1.5 block w-full rounded-md border border-border-hairline bg-canvas px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/65 focus:border-accent focus:outline-none"
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                      {errors.whatLearned ? (
                        <span className="font-semibold text-danger">{errors.whatLearned}</span>
                      ) : (
                        <span className="text-ink-muted">Optional</span>
                      )}
                      <span className="tabular-meta text-ink-muted">
                        {fields.whatLearned.length}/{CHECK_IN_LIMITS.whatLearnedMax}
                      </span>
                    </div>
                  </div>

                  <fieldset className="rounded-md border border-border-hairline bg-surface-muted/35 p-4">
                    <legend className="px-1 text-sm font-semibold text-ink">
                      How did you feel while learning or doing the activity?{' '}
                      <span className="font-normal text-ink-muted">(optional — skip anytime)</span>
                    </legend>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      These choices are only about your experience while learning this skill—not a
                      mental-health assessment, diagnosis, or personality test. A single difficult
                      check-in or mood never reflects your talent or career fit.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {LEARNING_FEELING_OPTIONS.map((opt) => {
                        const selected = fields.learningFeelings.includes(opt.value);
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleFeeling(opt.value)}
                            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-[36px] ${
                              selected
                                ? 'border-accent bg-accent text-white'
                                : 'border-border-hairline bg-surface text-ink hover:border-accent hover:text-accent'
                            }`}
                          >
                            {selected && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {fields.learningFeelings.length > 0 && (
                      <button
                        type="button"
                        onClick={() => updateField('learningFeelings', [])}
                        className="mt-2 text-xs font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
                      >
                        Clear / skip feeling choices
                      </button>
                    )}

                    <label
                      htmlFor="checkin-feeling-note"
                      className="mt-4 block text-xs font-semibold text-ink"
                    >
                      Optional note about how it felt{' '}
                      <span className="font-normal text-ink-muted">(skip if you prefer)</span>
                    </label>
                    <textarea
                      id="checkin-feeling-note"
                      rows={2}
                      maxLength={CHECK_IN_LIMITS.feelingNoteMax}
                      value={fields.feelingNote}
                      onChange={(e) => updateField('feelingNote', e.target.value)}
                      aria-invalid={Boolean(errors.feelingNote)}
                      placeholder="Optional—leave blank to skip."
                      className="mt-1.5 block w-full rounded-md border border-border-hairline bg-surface px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-muted/65 focus:border-accent focus:outline-none"
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                      {errors.feelingNote ? (
                        <span className="font-semibold text-danger">{errors.feelingNote}</span>
                      ) : (
                        <span className="text-ink-muted">Optional — safe to leave blank</span>
                      )}
                      <span className="tabular-meta text-ink-muted">
                        {fields.feelingNote.length}/{CHECK_IN_LIMITS.feelingNoteMax}
                      </span>
                    </div>
                  </fieldset>

                  <div>
                    <label
                      htmlFor="checkin-difficulties-note"
                      className="block text-sm font-semibold text-ink"
                    >
                      What felt difficult or caused you to struggle?{' '}
                      <span className="font-normal text-ink-muted">(optional)</span>
                    </label>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Note any step, concept, tool, or constraint that slowed you down—struggling is
                      part of exploring something unfamiliar.
                    </p>
                    <textarea
                      id="checkin-difficulties-note"
                      rows={3}
                      maxLength={CHECK_IN_LIMITS.difficultiesNoteMax}
                      value={fields.difficultiesNote}
                      onChange={(e) => updateField('difficultiesNote', e.target.value)}
                      aria-invalid={Boolean(errors.difficultiesNote)}
                      placeholder="Example: Setting up the local tool took longer than expected, and the documentation assumed prior terms."
                      className="mt-1.5 block w-full rounded-md border border-border-hairline bg-canvas px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/65 focus:border-accent focus:outline-none"
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                      {errors.difficultiesNote ? (
                        <span className="font-semibold text-danger">{errors.difficultiesNote}</span>
                      ) : (
                        <span className="text-ink-muted">Optional</span>
                      )}
                      <span className="tabular-meta text-ink-muted">
                        {fields.difficultiesNote.length}/{CHECK_IN_LIMITS.difficultiesNoteMax}
                      </span>
                    </div>
                  </div>

                  <fieldset>
                    <legend className="text-sm font-semibold text-ink">
                      What would you like to do with this skill or path next?{' '}
                      <span className="text-danger" aria-hidden="true">
                        *
                      </span>
                    </legend>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Your own choice—saved strictly as your note, with no automatic enrollment or
                      recommendation.
                    </p>
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                      {NEXT_DIRECTION_OPTIONS.map((opt) => {
                        const selected = fields.nextDirection === opt.value;
                        return (
                          <label
                            key={opt.value}
                            className={`flex min-h-[56px] cursor-pointer items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-left transition-colors ${
                              selected
                                ? 'border-accent bg-accent-soft'
                                : 'border-border-hairline bg-canvas hover:border-accent/50'
                            }`}
                          >
                            <input
                              type="radio"
                              name="nextDirection"
                              value={opt.value}
                              checked={selected}
                              onChange={() =>
                                updateField('nextDirection', opt.value as CheckInNextDirection)
                              }
                              className="mt-1 h-4 w-4 accent-accent"
                            />
                            <span className="min-w-0">
                              <span
                                className={`block text-xs font-semibold ${
                                  selected ? 'text-accent' : 'text-ink'
                                }`}
                              >
                                {opt.label}
                              </span>
                              <span className="mt-0.5 block text-xs leading-snug text-ink-muted">
                                {opt.helper}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    {errors.nextDirection && (
                      <p className="mt-1 text-xs font-semibold text-danger">
                        {errors.nextDirection}
                      </p>
                    )}
                  </fieldset>

                  <div>
                    <label
                      htmlFor="checkin-next-step"
                      className="block text-sm font-semibold text-ink"
                    >
                      What do you plan to try next, if you know?{' '}
                      <span className="font-normal text-ink-muted">(optional)</span>
                    </label>
                    <textarea
                      id="checkin-next-step"
                      rows={2}
                      maxLength={CHECK_IN_LIMITS.nextStepPlanMax}
                      value={fields.nextStepPlan}
                      onChange={(e) => updateField('nextStepPlan', e.target.value)}
                      aria-invalid={Boolean(errors.nextStepPlan)}
                      placeholder="Leave blank if you aren’t sure yet."
                      className="mt-1.5 block w-full rounded-md border border-border-hairline bg-canvas px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/65 focus:border-accent focus:outline-none"
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                      {errors.nextStepPlan ? (
                        <span className="font-semibold text-danger">{errors.nextStepPlan}</span>
                      ) : (
                        <span className="text-ink-muted">Optional</span>
                      )}
                      <span className="tabular-meta text-ink-muted">
                        {fields.nextStepPlan.length}/{CHECK_IN_LIMITS.nextStepPlanMax}
                      </span>
                    </div>
                  </div>

                  {Object.values(errors).some(Boolean) && (
                    <p
                      role="alert"
                      className="rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger"
                    >
                      Please update the highlighted note before saving. All of your text has been
                      kept.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 border-t border-border-hairline pt-4">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-55 sm:min-h-[40px]"
                    >
                      {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />}
                      <span>
                        {saving
                          ? 'Saving...'
                          : editingEntryId
                            ? 'Save changes'
                            : 'Save check-in'}
                      </span>
                    </button>
                    {(selectedHistory.length > 0 || editingEntryId) && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={cancelForm}
                        className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink hover:border-accent hover:text-accent disabled:opacity-50 sm:min-h-[40px]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              )}

              {/* Dated history list strictly for the selected skill/path */}
              <div className="mt-6 border-t border-border-hairline pt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-ink">
                    Dated history for {selectedTarget.title}
                  </h3>
                  <span className="tabular-meta text-xs text-ink-muted">
                    {selectedHistory.length}{' '}
                    {selectedHistory.length === 1 ? 'check-in' : 'check-ins'}
                  </span>
                </div>

                {checkInsLoading ? (
                  <div className="mt-4 space-y-3" aria-busy="true">
                    <div className="h-24 animate-pulse rounded-md bg-surface-muted" />
                    <div className="h-24 animate-pulse rounded-md bg-surface-muted" />
                  </div>
                ) : selectedHistory.length === 0 ? (
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                    No saved check-ins yet for this skill. Your entries will appear here by date—no
                    charts, streaks, or scores are generated.
                  </p>
                ) : (
                  <ol className="mt-4 space-y-4">
                    {selectedHistory.map((entry) => (
                      <li
                        key={entry.id}
                        className="rounded-md border border-border-hairline bg-canvas p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <span className="tabular-meta font-semibold text-ink">
                              {formatDisplayDate(entry.checkInDate)}
                            </span>
                            <span aria-hidden="true" className="text-ink-muted">
                              ·
                            </span>
                            <span className="font-semibold text-accent">
                              {getNextDirectionLabel(entry.nextDirection)}
                            </span>
                            <span aria-hidden="true" className="text-ink-muted">
                              ·
                            </span>
                            <span className="text-ink-muted">
                              {getSkillTypeLabel(entry.skillType)}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!canSave || deleting}
                              onClick={() => openEditForm(entry)}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-ink hover:border-accent hover:text-accent disabled:opacity-50"
                            >
                              <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={deleting}
                              onClick={() => setPendingDelete(entry)}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-ink-muted hover:bg-surface-muted hover:text-danger disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>

                        <dl className="mt-4 space-y-3 text-sm leading-relaxed">
                          <div>
                            <dt className="text-xs font-semibold text-ink-muted">
                              What I tried
                            </dt>
                            <dd className="mt-0.5 whitespace-pre-line text-ink">
                              {entry.whatTried}
                            </dd>
                          </div>

                          {entry.whatLearned && (
                            <div>
                              <dt className="text-xs font-semibold text-ink-muted">
                                What I learned or completed
                              </dt>
                              <dd className="mt-0.5 whitespace-pre-line text-ink">
                                {entry.whatLearned}
                              </dd>
                            </div>
                          )}

                          {(entry.learningFeelings.length > 0 || entry.feelingNote) && (
                            <div>
                              <dt className="text-xs font-semibold text-ink-muted">
                                How it felt while learning
                              </dt>
                              <dd className="mt-1 space-y-1.5">
                                {entry.learningFeelings.length > 0 && (
                                  <p className="text-xs font-semibold text-ink">
                                    {entry.learningFeelings.map(getLearningFeelingLabel).join(' · ')}
                                  </p>
                                )}
                                {entry.feelingNote && (
                                  <p className="whitespace-pre-line text-ink">
                                    {entry.feelingNote}
                                  </p>
                                )}
                              </dd>
                            </div>
                          )}

                          {entry.difficultiesNote && (
                            <div>
                              <dt className="text-xs font-semibold text-ink-muted">
                                What felt difficult
                              </dt>
                              <dd className="mt-0.5 whitespace-pre-line text-ink">
                                {entry.difficultiesNote}
                              </dd>
                            </div>
                          )}

                          {entry.nextStepPlan && (
                            <div>
                              <dt className="text-xs font-semibold text-ink-muted">
                                Plan to try next
                              </dt>
                              <dd className="mt-0.5 whitespace-pre-line text-ink">
                                {entry.nextStepPlan}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          )}

          <p className="text-xs leading-relaxed text-ink-muted">
            Check-ins are stored strictly under your own private account and linked permanently to
            the skill or path you chose when recording them. Feeling questions are always optional
            and reflect only your experience while learning that skill—never a mental-health
            assessment, diagnosis, personality test, or measure of talent or career fit. No progress
            scores, missed check-in penalties, or automated recommendations are generated.
          </p>
        </section>
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this check-in?"
        body={
          pendingDelete
            ? `Your check-in from ${formatDisplayDate(pendingDelete.checkInDate)} for “${pendingDelete.skillTitleSnapshot}” will be permanently deleted from your account. This cannot be undone.`
            : ''
        }
        confirmLabel={deleting ? 'Deleting...' : 'Delete check-in'}
        cancelLabel="Keep check-in"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
