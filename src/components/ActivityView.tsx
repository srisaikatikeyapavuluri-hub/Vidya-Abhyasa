import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Check, Copy, History, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { COPY, getActivityById, getPathById } from '../data/catalog';
import {
  clearSessionDraft,
  FIELD_LIMITS,
  fieldsEqual,
  readSessionDraft,
  validateReflectionFields,
  writeSessionDraft,
  type ValidationErrors,
} from '../lib/validation';
import type { User } from 'firebase/auth';
import type { SavedResourcesMap } from '../lib/learningResources';
import { makeSkillKey } from '../lib/checkIns';
import type {
  AppView,
  EntryStatus,
  ExampleActivity,
  ExplorationPath,
  LearningResource,
  ReflectionEntry,
  ReflectionFields,
  ResourcePlanStatus,
} from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { LearningResourcesSection } from './LearningResourcesSection';

const EMPTY_FIELDS: ReflectionFields = {
  whatITried: '',
  whatFeltClearOrTricky: '',
  nextCuriosity: '',
};

interface ActivityViewProps {
  activityId: string;
  user: User | null;
  authReady: boolean;
  hasProfile: boolean;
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
  entries: ReflectionEntry[];
  entriesLoading: boolean;
  entriesError: string | null;
  onRetryEntries: () => void;
  onSaveActivityEntry: (params: {
    activity: ExampleActivity;
    pathInfo: ExplorationPath;
    fields: ReflectionFields;
    status: EntryStatus;
    existingEntry: ReflectionEntry | null;
  }) => Promise<string>;
  onNavigate: (view: AppView) => void;
}

export function ActivityView({
  activityId,
  user,
  authReady,
  hasProfile,
  savedResources,
  savedResourcesLoading,
  savedResourcesError,
  onRetrySavedResources,
  onSaveResourceStatus,
  onRemoveResourceStatus,
  entries,
  entriesLoading,
  entriesError,
  onRetryEntries,
  onSaveActivityEntry,
  onNavigate,
}: ActivityViewProps) {
  const activity = getActivityById(activityId);
  const pathInfo = activity ? getPathById(activity.pathId) : undefined;
  const sessionKey = `activity:${activityId}`;
  const existingEntry = user ? (entries.find((e) => e.activityId === activityId) ?? null) : null;
  const canSaveToAccount = Boolean(user && hasProfile && user.emailVerified);

  const [fields, setFields] = useState<ReflectionFields>(() => {
    const draft = readSessionDraft(sessionKey);
    if (draft) return draft;
    if (existingEntry) {
      return {
        whatITried: existingEntry.whatITried,
        whatFeltClearOrTricky: existingEntry.whatFeltClearOrTricky,
        nextCuriosity: existingEntry.nextCuriosity,
      };
    }
    return EMPTY_FIELDS;
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [savingStatus, setSavingStatus] = useState<EntryStatus | null>(null);
  const [pendingRetryStatus, setPendingRetryStatus] = useState<EntryStatus | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    const draft = readSessionDraft(sessionKey);
    if (draft) {
      setFields(draft);
    } else if (existingEntry) {
      setFields({
        whatITried: existingEntry.whatITried,
        whatFeltClearOrTricky: existingEntry.whatFeltClearOrTricky,
        nextCuriosity: existingEntry.nextCuriosity,
      });
    } else {
      setFields(EMPTY_FIELDS);
    }
    setErrors({});
    setSavingStatus(null);
    setPendingRetryStatus(null);
    setStatusMessage(null);
    setErrorMessage(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionKey, existingEntry?.id, existingEntry?.updatedAt?.toMillis?.() ?? 0]);

  const hasContent = !fieldsEqual(fields, EMPTY_FIELDS);

  if (!activity || !pathInfo) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-lg border border-border-hairline bg-surface p-8">
          <h1 className="text-2xl font-semibold text-ink">Activity not found</h1>
          <p className="mt-2 text-sm text-ink-muted">
            We couldn’t find that example activity. Browse all eight approved activities below.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
            className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to explore paths</span>
          </button>
        </div>
      </div>
    );
  }

  const updateField = (key: keyof ReflectionFields, value: string) => {
    const next = { ...fields, [key]: value };
    setFields(next);
    setStatusMessage(null);
    setErrorMessage(null);
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (!fieldsEqual(next, EMPTY_FIELDS)) {
      writeSessionDraft(sessionKey, next);
    } else {
      clearSessionDraft(sessionKey);
    }
  };

  const handleCopyNote = async () => {
    setStatusMessage(null);
    setErrorMessage(null);
    const validation = validateReflectionFields(fields, 'draft');
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    if (!hasContent) {
      setErrorMessage('Write a short note first before copying.');
      return;
    }

    const formatted = [
      `${activity.title} (${pathInfo.title})`,
      '',
      `${COPY.reflection.whatITriedLabel}`,
      fields.whatITried.trim() || '—',
      '',
      `${COPY.reflection.whatFeltLabel}`,
      fields.whatFeltClearOrTricky.trim() || '—',
      '',
      `${COPY.reflection.nextLabel}`,
      fields.nextCuriosity.trim() || '—',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(formatted);
      setStatusMessage('Copied note to your clipboard. It has not been saved to an account.');
    } catch {
      setErrorMessage(
        'Could not copy automatically in this browser. Your note is still in the boxes above so you can select and copy it manually.',
      );
    }
  };

  const handleSaveEntry = async (targetStatus: EntryStatus) => {
    if (!canSaveToAccount || savingStatus !== null) return;
    setStatusMessage(null);
    setErrorMessage(null);
    setPendingRetryStatus(null);
    const validation = validateReflectionFields(fields, targetStatus);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSavingStatus(targetStatus);
    try {
      await onSaveActivityEntry({
        activity,
        pathInfo,
        fields,
        status: targetStatus,
        existingEntry,
      });
      clearSessionDraft(sessionKey);
      setStatusMessage(
        targetStatus === 'completed'
          ? 'Reflection saved to your private learning history.'
          : 'Draft saved to your private learning history.',
      );
    } catch (error) {
      writeSessionDraft(sessionKey, fields);
      setPendingRetryStatus(targetStatus);
      setErrorMessage(
        error instanceof Error && error.message
          ? `${error.message} Your typed answers are still preserved here.`
          : 'Could not save right now. Your typed answers are still preserved here—check your connection and retry.',
      );
    } finally {
      setSavingStatus(null);
    }
  };

  const handleClear = () => {
    clearSessionDraft(sessionKey);
    setFields(EMPTY_FIELDS);
    setErrors({});
    setConfirmClearOpen(false);
    setErrorMessage(null);
    setPendingRetryStatus(null);
    setStatusMessage(
      existingEntry
        ? 'Cleared unsaved text in the boxes. Your saved entry stays intact until you save changes or delete it.'
        : 'Cleared note.',
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'path', pathId: pathInfo.id })}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span>{pathInfo.title}</span>
        </button>

        <a
          href="#reflection-section"
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-accent underline underline-offset-4 lg:hidden"
        >
          Jump to reflection
        </a>
      </div>

      <div className="mt-6 grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left/Main Column: Activity Guide */}
        <article className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <span className="font-semibold text-caution">Example activity</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-meta">{activity.estimatedMinutesLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{activity.namedSkill}</span>
          </div>

          <h1 className="mt-3 text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            {activity.title}
          </h1>

          {activity.importantNote && (
            <div className="mt-6 rounded-lg border border-caution/30 bg-caution-soft p-4 text-sm text-ink">
              <p className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-caution"
                  strokeWidth={1.75}
                />
                <span>{activity.importantNote}</span>
              </p>
            </div>
          )}

          <div className="mt-8 space-y-8">
            <section>
              <h2 className="text-lg font-semibold text-ink">What you’ll try</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {activity.whatYouWillTry}
              </p>
            </section>

            <section className="border-t border-border-hairline pt-6">
              <h2 className="text-lg font-semibold text-ink">Tools you likely already have</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{activity.toolsNeeded}</p>
            </section>

            <section className="border-t border-border-hairline pt-6">
              <h2 className="text-lg font-semibold text-ink">Simple steps</h2>
              <ol className="mt-3 space-y-3 text-sm leading-relaxed text-ink-muted">
                {activity.steps.map((step, index) => (
                  <li key={step} className="flex gap-3">
                    <span className="tabular-meta mt-0.5 shrink-0 font-semibold text-accent">
                      {index + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="border-t border-border-hairline pt-6">
              <h2 className="text-lg font-semibold text-ink">What to finish</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{activity.whatToFinish}</p>
            </section>

            <div className="border-t border-border-hairline pt-6">
              <LearningResourcesSection
                pathId={pathInfo.id}
                activityId={activity.id}
                headingLevel="h2"
                user={user}
                authReady={authReady}
                hasProfile={hasProfile}
                savedResources={savedResources}
                savedResourcesLoading={savedResourcesLoading}
                savedResourcesError={savedResourcesError}
                onRetrySavedResources={onRetrySavedResources}
                onSaveStatus={onSaveResourceStatus}
                onRemoveStatus={onRemoveResourceStatus}
                onNavigate={onNavigate}
              />
            </div>

            <p className="border-t border-border-hairline pt-6 text-xs leading-relaxed text-ink-muted">
              Self-guided example activity only. Finishing or skipping this task does not assign a
              score, rank, or career-fit recommendation, and no external opportunity is linked or
              implied here.
            </p>
          </div>
        </article>

        {/* Right/Secondary Column: Honest Session-Only Reflection Form */}
        <aside
          id="reflection-section"
          className="rounded-lg border border-border-hairline bg-surface p-6 lg:sticky lg:top-20 lg:col-span-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold text-ink">{COPY.reflection.heading}</h2>
            {canSaveToAccount ? (
              <span
                className={`text-xs font-semibold ${
                  existingEntry
                    ? existingEntry.status === 'completed'
                      ? 'text-accent'
                      : 'text-caution'
                    : 'text-ink-muted'
                }`}
              >
                {entriesLoading
                  ? 'Loading...'
                  : existingEntry
                    ? existingEntry.status === 'completed'
                      ? 'Saved reflection'
                      : 'Saved draft'
                    : 'Saves privately'}
              </span>
            ) : hasContent ? (
              <span className="text-xs font-semibold text-caution">Session only</span>
            ) : null}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            {COPY.reflection.helperLine}
          </p>

          {user ? (
            !hasProfile ? (
              <div className="mt-4 rounded-md border border-caution/30 bg-caution-soft p-3 text-xs leading-relaxed text-ink">
                <strong className="text-caution">Profile needed to save:</strong> Finish{' '}
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'profile-setup' })}
                  className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
                >
                  profile setup
                </button>{' '}
                first to save this reflection to your private learning history.
              </div>
            ) : !user.emailVerified ? (
              <div className="mt-4 rounded-md border border-caution/30 bg-caution-soft p-3 text-xs leading-relaxed text-ink">
                Your email address is not verified yet, so saving reflections to your account is
                paused. You can still copy your note below.
              </div>
            ) : entriesError ? (
              <div
                role="alert"
                className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-danger/30 bg-danger-soft p-3 text-xs text-danger"
              >
                <span>{entriesError}</span>
                <button
                  type="button"
                  onClick={onRetryEntries}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-danger/30 bg-surface px-2.5 py-1 text-xs font-semibold text-danger hover:bg-danger-soft"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                  <span>Retry</span>
                </button>
              </div>
            ) : (
              <div className="mt-4 rounded-md border border-border-hairline bg-surface-muted/70 p-3 text-xs leading-relaxed text-ink-muted">
                <strong className="text-ink">Private to your account.</strong> Saving adds this
                activity attempt to both this skill’s timeline and the{' '}
                <span className="font-semibold text-ink">{pathInfo.title}</span> timeline inside{' '}
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      page: 'history',
                      skillKey: makeSkillKey('activity', activity.id),
                    })
                  }
                  className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
                >
                  Learning history
                </button>
                .
              </div>
            )
          ) : (
            <div className="mt-4 rounded-md border border-border-hairline bg-surface-muted/70 p-3 text-xs leading-relaxed text-ink-muted">
              <strong className="text-ink">Preview mode — sign in to save.</strong> Notes stay in
              this browser tab during this visit and appear under{' '}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'journal' })}
                className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
              >
                My journal
              </button>
              . Closing the tab clears them.
            </div>
          )}

          <div className="mt-6 space-y-5">
            <div>
              <label htmlFor="whatITried" className="block text-sm font-semibold text-ink">
                {COPY.reflection.whatITriedLabel}
              </label>
              <p id="whatITried-help" className="mt-0.5 text-xs text-ink-muted">
                {COPY.reflection.whatITriedHelper}
              </p>
              <textarea
                id="whatITried"
                rows={4}
                value={fields.whatITried}
                maxLength={FIELD_LIMITS.whatITried}
                aria-describedby={
                  errors.whatITried ? 'whatITried-help whatITried-error' : 'whatITried-help'
                }
                aria-invalid={Boolean(errors.whatITried)}
                onChange={(e) => updateField('whatITried', e.target.value)}
                className="mt-2 w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface"
                placeholder="Write a brief note on what you worked on..."
              />
              <div className="mt-1 flex items-center justify-between gap-2">
                {errors.whatITried ? (
                  <p id="whatITried-error" className="text-xs font-semibold text-danger">
                    {errors.whatITried}
                  </p>
                ) : (
                  <span />
                )}
                {fields.whatITried.length > FIELD_LIMITS.whatITried - 200 && (
                  <span className="tabular-meta text-xs text-ink-muted">
                    {fields.whatITried.length}/{FIELD_LIMITS.whatITried}
                  </span>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="whatFeltClearOrTricky"
                className="block text-sm font-semibold text-ink"
              >
                {COPY.reflection.whatFeltLabel}
              </label>
              <p id="whatFelt-help" className="mt-0.5 text-xs text-ink-muted">
                {COPY.reflection.whatFeltHelper}
              </p>
              <textarea
                id="whatFeltClearOrTricky"
                rows={4}
                value={fields.whatFeltClearOrTricky}
                maxLength={FIELD_LIMITS.whatFeltClearOrTricky}
                aria-describedby={
                  errors.whatFeltClearOrTricky
                    ? 'whatFelt-help whatFelt-error'
                    : 'whatFelt-help'
                }
                aria-invalid={Boolean(errors.whatFeltClearOrTricky)}
                onChange={(e) => updateField('whatFeltClearOrTricky', e.target.value)}
                className="mt-2 w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface"
                placeholder="Optional note on the steps or tools..."
              />
              <div className="mt-1 flex items-center justify-between gap-2">
                {errors.whatFeltClearOrTricky ? (
                  <p id="whatFelt-error" className="text-xs font-semibold text-danger">
                    {errors.whatFeltClearOrTricky}
                  </p>
                ) : (
                  <span />
                )}
                {fields.whatFeltClearOrTricky.length >
                  FIELD_LIMITS.whatFeltClearOrTricky - 200 && (
                  <span className="tabular-meta text-xs text-ink-muted">
                    {fields.whatFeltClearOrTricky.length}/{FIELD_LIMITS.whatFeltClearOrTricky}
                  </span>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="nextCuriosity" className="block text-sm font-semibold text-ink">
                {COPY.reflection.nextLabel}
              </label>
              <p id="next-help" className="mt-0.5 text-xs text-ink-muted">
                {COPY.reflection.nextHelper}
              </p>
              <textarea
                id="nextCuriosity"
                rows={2}
                value={fields.nextCuriosity}
                maxLength={FIELD_LIMITS.nextCuriosity}
                aria-describedby={errors.nextCuriosity ? 'next-help next-error' : 'next-help'}
                aria-invalid={Boolean(errors.nextCuriosity)}
                onChange={(e) => updateField('nextCuriosity', e.target.value)}
                className="mt-2 w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface"
                placeholder="Optional next step or question..."
              />
              <div className="mt-1 flex items-center justify-between gap-2">
                {errors.nextCuriosity ? (
                  <p id="next-error" className="text-xs font-semibold text-danger">
                    {errors.nextCuriosity}
                  </p>
                ) : (
                  <span />
                )}
                {fields.nextCuriosity.length > FIELD_LIMITS.nextCuriosity - 120 && (
                  <span className="tabular-meta text-xs text-ink-muted">
                    {fields.nextCuriosity.length}/{FIELD_LIMITS.nextCuriosity}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div aria-live="polite" className="mt-5">
            {errorMessage && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-danger/30 bg-danger-soft p-3 text-xs font-semibold text-danger"
              >
                <span>{errorMessage}</span>
                {pendingRetryStatus && (
                  <button
                    type="button"
                    disabled={savingStatus !== null}
                    onClick={() => void handleSaveEntry(pendingRetryStatus)}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-danger/30 bg-surface px-2.5 py-1 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
                  >
                    <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                    <span>Retry save</span>
                  </button>
                )}
              </div>
            )}
            {statusMessage && (
              <p className="flex items-start gap-1.5 rounded-md border border-accent/30 bg-accent-soft p-3 text-xs font-semibold text-accent">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{statusMessage}</span>
              </p>
            )}
          </div>

          {canSaveToAccount ? (
            <div className="mt-5 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={savingStatus !== null}
                  onClick={() => void handleSaveEntry('completed')}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50 whitespace-nowrap sm:min-h-[40px]"
                >
                  {savingStatus === 'completed' && (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                  )}
                  <span>
                    {savingStatus === 'completed'
                      ? 'Saving...'
                      : existingEntry
                        ? 'Update reflection'
                        : 'Save reflection'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={savingStatus !== null}
                  onClick={() => void handleSaveEntry('draft')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-50 whitespace-nowrap sm:min-h-[40px]"
                >
                  {savingStatus === 'draft' && (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                  )}
                  <span>{savingStatus === 'draft' ? 'Saving...' : 'Save draft'}</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyNote}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted whitespace-nowrap"
                >
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Copy note</span>
                </button>
                <button
                  type="button"
                  disabled={!hasContent || savingStatus !== null}
                  onClick={() => setConfirmClearOpen(true)}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Clear boxes</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopyNote}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:min-h-[40px]"
              >
                <Copy className="h-4 w-4" strokeWidth={1.75} />
                <span>Copy note</span>
              </button>
              <button
                type="button"
                disabled={!hasContent}
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap sm:min-h-[40px]"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Clear</span>
              </button>
            </div>
          )}

          <div className="mt-4 space-y-2 border-t border-border-hairline pt-4">
            <button
              type="button"
              onClick={() =>
                onNavigate({ page: 'check-ins', skillKey: makeSkillKey('activity', activity.id) })
              }
              className="inline-flex min-h-[40px] w-full items-center justify-center rounded-md border border-accent bg-surface px-4 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft"
            >
              Log a saved check-in for this skill
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate({ page: 'history', skillKey: makeSkillKey('activity', activity.id) })
              }
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <History className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>View skill timeline</span>
            </button>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear this session note?"
        body="This clears the text you typed in this browser session. It cannot be undone."
        confirmLabel="Clear note"
        cancelLabel={COPY.reflection.keepEditingButton}
        destructive
        onConfirm={handleClear}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
