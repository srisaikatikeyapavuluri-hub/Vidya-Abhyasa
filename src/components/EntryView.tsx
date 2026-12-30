import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowLeft, Check, Pencil, Trash2 } from 'lucide-react';
import { COPY } from '../data/catalog';
import { makeSkillKey } from '../lib/checkIns';
import { deleteSingleEntry, updateExistingEntry } from '../lib/entries';
import {
  clearSessionDraft,
  FIELD_LIMITS,
  fieldsEqual,
  formatEntryDate,
  parseFriendlyError,
  readSessionDraft,
  validateReflectionFields,
  writeSessionDraft,
  type ValidationErrors,
} from '../lib/validation';
import type { AppView, EntryStatus, ReflectionEntry, ReflectionFields } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface EntryViewProps {
  entry: ReflectionEntry | null;
  user: User | null;
  onDirtyChange: (dirty: boolean, clearFn: () => void) => void;
  onUpdated: () => Promise<void>;
  onDeleted: () => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function EntryView({
  entry,
  user,
  onDirtyChange,
  onUpdated,
  onDeleted,
  onNavigate,
}: EntryViewProps) {
  const sessionKey = entry ? `entry:${entry.id}` : 'entry:none';
  const [editing, setEditing] = useState(false);
  const [fields, setFields] = useState<ReflectionFields>({
    whatITried: entry?.whatITried ?? '',
    whatFeltClearOrTricky: entry?.whatFeltClearOrTricky ?? '',
    nextCuriosity: entry?.nextCuriosity ?? '',
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [busy, setBusy] = useState<EntryStatus | 'delete' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const baseline: ReflectionFields = entry
    ? {
        whatITried: entry.whatITried,
        whatFeltClearOrTricky: entry.whatFeltClearOrTricky,
        nextCuriosity: entry.nextCuriosity,
      }
    : { whatITried: '', whatFeltClearOrTricky: '', nextCuriosity: '' };

  useEffect(() => {
    if (!entry) return;
    const draft = readSessionDraft(sessionKey);
    if (draft) {
      setFields(draft);
      setEditing(true);
    } else {
      setFields(baseline);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.id]);

  const isDirty = editing && !fieldsEqual(fields, baseline);

  useEffect(() => {
    onDirtyChange(isDirty, () => {
      clearSessionDraft(sessionKey);
      setFields(baseline);
      setEditing(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDirty, sessionKey]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <p className="text-ink-muted">Sign in to view your saved entry.</p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'signin', returnTo: { page: 'journal' } })}
          className="mt-4 inline-flex min-h-[40px] items-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white"
        >
          Sign in
        </button>
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <p className="text-ink-muted">Entry not found.</p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'history' })}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to Learning history
        </button>
      </div>
    );
  }

  const updateField = (key: keyof ReflectionFields, value: string) => {
    const next = { ...fields, [key]: value };
    setFields(next);
    setErrorMsg(null);
    setFeedback(null);
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (!fieldsEqual(next, baseline)) {
      writeSessionDraft(sessionKey, next);
    } else {
      clearSessionDraft(sessionKey);
    }
  };

  const handleSave = async (targetStatus: EntryStatus) => {
    setErrorMsg(null);
    setFeedback(null);
    const validation = validateReflectionFields(fields, targetStatus);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setBusy(targetStatus);
    try {
      await updateExistingEntry({
        uid: user.uid,
        entryId: entry.id,
        fields,
        status: targetStatus,
      });
      clearSessionDraft(sessionKey);
      setEditing(false);
      setFeedback('Changes saved.');
      await onUpdated();
    } catch (error) {
      writeSessionDraft(sessionKey, fields);
      setErrorMsg(
        parseFriendlyError(
          error,
          'Couldn’t save changes right now. Your text is still on this page—please try again.',
        ),
      );
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    setBusy('delete');
    setErrorMsg(null);
    try {
      await deleteSingleEntry(user.uid, entry.id);
      clearSessionDraft(sessionKey);
      setConfirmDeleteOpen(false);
      await onDeleted();
    } catch (error) {
      setConfirmDeleteOpen(false);
      setErrorMsg(parseFriendlyError(error, 'Couldn’t delete this entry right now. Please try again.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <button
        type="button"
        onClick={() =>
          onNavigate({ page: 'history', skillKey: makeSkillKey('activity', entry.activityId) })
        }
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
        <span>Back to Learning history</span>
      </button>

      <header className="mt-4 border-b border-border-hairline pb-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
          <span>{entry.pathTitleSnapshot}</span>
          <span aria-hidden="true">·</span>
          <span
            className={`inline-flex items-center gap-1 font-semibold ${
              entry.status === 'completed' ? 'text-accent' : 'text-caution'
            }`}
          >
            {entry.status === 'completed' && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
            {entry.status === 'completed' ? 'Completed' : 'Draft'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-meta">Saved {formatEntryDate(entry.createdAt)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-meta">Updated {formatEntryDate(entry.updatedAt)}</span>
        </div>

        <h1 className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">
          {entry.activityTitleSnapshot}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setFields(baseline);
                setEditing(true);
                setFeedback(null);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border-hairline bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              <Pencil className="h-4 w-4" strokeWidth={1.75} />
              <span>Edit entry</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border-hairline bg-surface px-3.5 py-2 text-sm font-semibold text-danger transition-colors hover:bg-danger-soft"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
            <span>Delete entry</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'activity', activityId: entry.activityId })}
            className="text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            View activity guide
          </button>
        </div>
      </header>

      <div aria-live="polite" className="mt-5">
        {feedback && (
          <div className="rounded-md border border-accent/30 bg-accent-soft p-3 text-sm font-semibold text-accent">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4" strokeWidth={2} />
              {feedback}
            </span>
          </div>
        )}
        {errorMsg && (
          <div className="rounded-md border border-danger/30 bg-danger-soft p-3 text-sm font-semibold text-danger">
            {errorMsg}
          </div>
        )}
      </div>

      {editing ? (
        <div className="mt-6 rounded-lg border border-border-hairline bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-ink">Edit saved note</h2>
            {isDirty && (
              <span className="text-xs font-semibold text-caution">Unsaved changes</span>
            )}
          </div>
          <p className="mt-1 text-xs text-ink-muted">{COPY.reflection.helperLine}</p>

          <div className="mt-5 space-y-5">
            <div>
              <label htmlFor="edit-whatITried" className="block text-sm font-semibold text-ink">
                {COPY.reflection.whatITriedLabel}
              </label>
              <textarea
                id="edit-whatITried"
                rows={4}
                value={fields.whatITried}
                maxLength={FIELD_LIMITS.whatITried}
                onChange={(e) => updateField('whatITried', e.target.value)}
                className="mt-2 w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:bg-surface"
              />
              {errors.whatITried && (
                <p className="mt-1 text-xs font-semibold text-danger">{errors.whatITried}</p>
              )}
            </div>

            <div>
              <label htmlFor="edit-whatFelt" className="block text-sm font-semibold text-ink">
                {COPY.reflection.whatFeltLabel}
              </label>
              <textarea
                id="edit-whatFelt"
                rows={4}
                value={fields.whatFeltClearOrTricky}
                maxLength={FIELD_LIMITS.whatFeltClearOrTricky}
                onChange={(e) => updateField('whatFeltClearOrTricky', e.target.value)}
                className="mt-2 w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:bg-surface"
              />
            </div>

            <div>
              <label htmlFor="edit-next" className="block text-sm font-semibold text-ink">
                {COPY.reflection.nextLabel}
              </label>
              <textarea
                id="edit-next"
                rows={2}
                value={fields.nextCuriosity}
                maxLength={FIELD_LIMITS.nextCuriosity}
                onChange={(e) => updateField('nextCuriosity', e.target.value)}
                className="mt-2 w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:bg-surface"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => handleSave('completed')}
              className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50 sm:min-h-[40px]"
            >
              {busy === 'completed' ? 'Saving...' : 'Save reflection'}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => handleSave('draft')}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-50 sm:min-h-[40px]"
            >
              {busy === 'draft' ? 'Saving...' : 'Save draft'}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                clearSessionDraft(sessionKey);
                setFields(baseline);
                setErrors({});
                setEditing(false);
              }}
              className="inline-flex min-h-[44px] items-center px-3 text-sm text-ink-muted hover:text-ink sm:min-h-[40px]"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-8 rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <section>
            <h2 className="text-sm font-semibold text-ink">
              {COPY.reflection.whatITriedLabel}
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
              {entry.whatITried.trim() || 'Not added yet.'}
            </p>
          </section>

          <section className="border-t border-border-hairline pt-6">
            <h2 className="text-sm font-semibold text-ink">{COPY.reflection.whatFeltLabel}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
              {entry.whatFeltClearOrTricky.trim() || 'Not added.'}
            </p>
          </section>

          <section className="border-t border-border-hairline pt-6">
            <h2 className="text-sm font-semibold text-ink">{COPY.reflection.nextLabel}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
              {entry.nextCuriosity.trim() || 'Not added.'}
            </p>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete this entry?"
        body="This permanently removes this draft or reflection from your learning history. It cannot be undone."
        confirmLabel="Delete entry"
        destructive
        busy={busy === 'delete'}
        busyLabel="Deleting..."
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
