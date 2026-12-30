import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { ArrowRight, BookmarkCheck, BookmarkPlus, Check, Loader2, Trash2 } from 'lucide-react';
import {
  CHECKLIST_STATUS_OPTIONS,
  EXPLORATION_CHECKLIST_LIMITS,
  getChecklistStatusLabel,
  validateChecklistTitle,
} from '../lib/explorationChecklist';
import type {
  AppView,
  ExplorationChecklistItem,
  ExplorationChecklistStatus,
  ExplorationChecklistTopicType,
} from '../types';

interface AddToExplorationCardProps {
  topicType: ExplorationChecklistTopicType;
  topicId: string;
  defaultTitle: string;
  user: User | null;
  authReady: boolean;
  hasProfile: boolean;
  existingItem: ExplorationChecklistItem | null;
  checklistLoading: boolean;
  returnToView: AppView;
  onAdd: (chosenTitle: string) => Promise<{
    item: ExplorationChecklistItem;
    alreadyExists: boolean;
  }>;
  onUpdateStatus?: (itemId: string, status: ExplorationChecklistStatus) => Promise<void>;
  onRemove?: (itemId: string) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function AddToExplorationCard({
  topicType,
  topicId,
  defaultTitle,
  user,
  authReady,
  hasProfile,
  existingItem,
  checklistLoading,
  returnToView,
  onAdd,
  onUpdateStatus,
  onRemove,
  onNavigate,
}: AddToExplorationCardProps) {
  const [chosenTitle, setChosenTitle] = useState(
    defaultTitle.slice(0, EXPLORATION_CHECKLIST_LIMITS.titleMax),
  );
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmationMsg, setConfirmationMsg] = useState<string | null>(null);

  // Reset form state only when switching to a different topic
  useEffect(() => {
    setChosenTitle(defaultTitle.slice(0, EXPLORATION_CHECKLIST_LIMITS.titleMax));
    setErrorMsg(null);
    setConfirmationMsg(null);
    setConfirmRemove(false);
  }, [topicType, topicId, defaultTitle]);

  if (!authReady) {
    return (
      <section
        aria-label="Add to Active Learnings"
        className="mt-6 rounded-lg border border-border-hairline bg-surface p-5"
        aria-busy="true"
      >
        <div className="h-4 w-40 animate-pulse rounded bg-surface-muted" />
        <div className="mt-3 h-10 w-56 animate-pulse rounded bg-surface-muted" />
      </section>
    );
  }

  if (!user) {
    return (
      <section
        aria-label="Add to Active Learnings"
        className="mt-6 rounded-lg border border-border-hairline bg-surface p-5 sm:p-6"
      >
        <div className="flex items-center gap-2">
          <BookmarkPlus className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
          <h2 className="text-base font-semibold text-ink">Add to Active Learnings</h2>
        </div>
        <p className="mt-1.5 max-w-[64ch] text-xs leading-relaxed text-ink-muted sm:text-sm">
          Sign in to add this specific skill to your private{' '}
          <strong className="text-ink">Active Learnings</strong> list. Your current page will be
          preserved so you return right back here after signing in.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'login', returnTo: returnToView })}
            className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[38px]"
          >
            Log in to save
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'signup', returnTo: returnToView })}
            className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[38px]"
          >
            Sign up
          </button>
        </div>
      </section>
    );
  }

  if (!hasProfile) {
    return (
      <section
        aria-label="Add to Active Learnings"
        className="mt-6 rounded-lg border border-caution/30 bg-caution-soft p-5 sm:p-6"
      >
        <h2 className="text-base font-semibold text-ink">
          Finish profile setup to add to Active Learnings
        </h2>
        <p className="mt-1.5 max-w-[64ch] text-xs leading-relaxed text-ink-muted">
          Complete your student profile first so your private Active Learnings list can be stored
          under your account. You can return directly to this skill once saved.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'profile-setup', returnTo: returnToView })}
          className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[38px]"
        >
          <span>Set up profile</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </section>
    );
  }

  if (!user.emailVerified) {
    return (
      <section
        aria-label="Add to Active Learnings"
        className="mt-6 rounded-lg border border-caution/30 bg-caution-soft p-5 sm:p-6"
      >
        <h2 className="text-base font-semibold text-ink">Email verification needed to save</h2>
        <p className="mt-1.5 max-w-[64ch] text-xs leading-relaxed text-ink-muted">
          Verify your account email address first so Firestore security rules can save skills to your
          private Active Learnings list.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'account' })}
          className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
        >
          <span>Open account details</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </section>
    );
  }

  if (checklistLoading && !existingItem) {
    return (
      <section
        aria-label="Add to Active Learnings"
        className="mt-6 rounded-lg border border-border-hairline bg-surface p-5"
        aria-busy="true"
      >
        <div className="h-4 w-44 animate-pulse rounded bg-surface-muted" />
        <div className="mt-3 h-10 w-52 animate-pulse rounded bg-surface-muted" />
      </section>
    );
  }

  if (existingItem) {
    const isActive = existingItem.status === 'exploring';
    const busy = updatingStatus || removing;

    return (
      <section
        aria-label="In Active Learnings"
        className="mt-6 rounded-lg border border-accent/35 bg-accent-soft/45 p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BookmarkCheck className="h-4 w-4 shrink-0 text-accent" strokeWidth={2} />
              <h2 className="text-base font-semibold text-ink">In Active Learnings</h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-sm">
              Saved as <strong className="text-ink">{existingItem.chosenTitle}</strong> · Status:{' '}
              <strong className="text-accent">
                {getChecklistStatusLabel(existingItem.status)}
              </strong>{' '}
              · Added <span className="tabular-nums">{existingItem.dateAdded}</span>
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Private to your account. Kept separate from broad Exploring paths.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex min-h-[44px] cursor-default items-center gap-1.5 rounded-md border border-accent/40 bg-surface px-3.5 py-2 text-xs font-semibold text-accent whitespace-nowrap sm:min-h-[38px]"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
              <span>{isActive ? 'Already active' : 'In Active Learnings'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'active-learnings' })}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:min-h-[38px]"
            >
              <span>Open Active Learnings</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {(onUpdateStatus || onRemove) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-accent/20 pt-3">
            {onUpdateStatus && (
              <div
                role="group"
                aria-label="Update Active Learnings status"
                className="flex flex-wrap items-center gap-1.5"
              >
                {CHECKLIST_STATUS_OPTIONS.map((opt) => {
                  const selected = existingItem.status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={busy || selected}
                      aria-pressed={selected}
                      onClick={async () => {
                        setErrorMsg(null);
                        setConfirmationMsg(null);
                        setUpdatingStatus(true);
                        try {
                          await onUpdateStatus(existingItem.itemId, opt.value);
                          setConfirmationMsg(
                            `Updated “${existingItem.chosenTitle}” to ${opt.label}.`,
                          );
                        } catch (error) {
                          setErrorMsg(
                            error instanceof Error && error.message
                              ? error.message
                              : 'Could not update status right now.',
                          );
                        } finally {
                          setUpdatingStatus(false);
                        }
                      }}
                      className={`inline-flex min-h-[36px] items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors disabled:cursor-default ${
                        selected
                          ? 'border-accent bg-surface text-accent'
                          : 'border-border-hairline bg-surface text-ink-muted hover:border-accent hover:text-ink disabled:opacity-60'
                      }`}
                    >
                      {updatingStatus && !selected && (
                        <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
                      )}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {onRemove && (
              <div className="flex flex-wrap items-center gap-2">
                {!confirmRemove ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmRemove(true)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface hover:text-danger disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Remove</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-ink-muted">Remove from Active Learnings?</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setErrorMsg(null);
                        setConfirmationMsg(null);
                        setRemoving(true);
                        try {
                          await onRemove(existingItem.itemId);
                          setConfirmRemove(false);
                        } catch (error) {
                          setConfirmRemove(false);
                          setErrorMsg(
                            error instanceof Error && error.message
                              ? error.message
                              : 'Could not remove from Active Learnings right now.',
                          );
                        } finally {
                          setRemoving(false);
                        }
                      }}
                      className="inline-flex min-h-[34px] items-center rounded-md bg-danger px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      {removing ? 'Removing...' : 'Confirm remove'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmRemove(false)}
                      className="inline-flex min-h-[34px] items-center rounded-md border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-ink"
                    >
                      Keep
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div aria-live="polite">
          {confirmationMsg && (
            <p className="mt-3 flex items-center gap-1.5 rounded-md border border-accent/30 bg-surface px-3 py-2 text-xs font-semibold text-accent">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>{confirmationMsg}</span>
            </p>
          )}
          {errorMsg && (
            <p role="alert" className="mt-2.5 text-xs font-semibold text-danger">
              {errorMsg}
            </p>
          )}
        </div>
      </section>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setErrorMsg(null);
    setConfirmationMsg(null);

    const { validTitle, error } = validateChecklistTitle(chosenTitle);
    if (!validTitle) {
      setErrorMsg(error ?? 'Please enter a valid title.');
      return;
    }

    setSaving(true);
    try {
      const result = await onAdd(validTitle);
      setConfirmationMsg(
        result.alreadyExists
          ? `“${result.item.chosenTitle}” was already in your Active Learnings.`
          : `Added “${result.item.chosenTitle}” to your private Active Learnings.`,
      );
    } catch (error) {
      setErrorMsg(
        error instanceof Error && error.message
          ? error.message
          : 'Could not add this skill to Active Learnings right now. Your title is still in the box—please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const titleInputId = `checklist-title-${topicType}-${topicId}`;

  return (
    <section
      aria-label="Add to Active Learnings"
      className="mt-6 rounded-lg border border-border-hairline bg-surface p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <BookmarkPlus className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
        <h2 className="text-base font-semibold text-ink">Add to Active Learnings</h2>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
        Add this {topicType === 'catalog-topic' ? 'shared catalog skill' : 'private skill'} to your
        personal <strong className="text-ink">Active Learnings</strong> list (separate from broad
        Exploring paths).
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor={titleInputId} className="block text-xs font-semibold text-ink">
              Skill title in Active Learnings
            </label>
            <input
              id={titleInputId}
              type="text"
              maxLength={EXPLORATION_CHECKLIST_LIMITS.titleMax}
              disabled={saving}
              value={chosenTitle}
              onChange={(e) => {
                setErrorMsg(null);
                setChosenTitle(e.target.value);
              }}
              placeholder={defaultTitle}
              className="mt-1 min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60 sm:min-h-[40px]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-55 whitespace-nowrap sm:min-h-[40px]"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
            ) : (
              <BookmarkPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            <span>{saving ? 'Adding...' : 'Add to Active Learnings'}</span>
          </button>
        </div>

        <div aria-live="polite">
          {errorMsg && (
            <p role="alert" className="mt-2.5 text-xs font-semibold text-danger">
              {errorMsg}
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
