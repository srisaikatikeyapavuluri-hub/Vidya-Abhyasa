import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  BookmarkCheck,
  CalendarClock,
  Check,
  ExternalLink,
  Layers,
  Loader2,
  Map,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getSkillRoadmapByTopicId } from '../data/learningRoadmaps';
import { getCatalogTopicById } from '../data/sharedCatalog';
import {
  CHECKLIST_STATUS_OPTIONS,
  getChecklistStatusLabel,
} from '../lib/explorationChecklist';
import type {
  AppView,
  CustomTopic,
  ExplorationChecklistItem,
  ExplorationChecklistStatus,
} from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface ActiveLearningsViewProps {
  user: User | null;
  authReady: boolean;
  customTopics: CustomTopic[];
  checklistItems: ExplorationChecklistItem[];
  checklistLoading: boolean;
  checklistError: string | null;
  onRetryChecklist: () => void;
  onUpdateChecklistStatus: (itemId: string, status: ExplorationChecklistStatus) => Promise<void>;
  onRemoveChecklistItem: (itemId: string) => Promise<void>;
  onReviewPatterns: () => void;
  onNavigate: (view: AppView) => void;
}

type StatusFilter = 'all' | ExplorationChecklistStatus;

export function ActiveLearningsView({
  user,
  authReady,
  customTopics,
  checklistItems,
  checklistLoading,
  checklistError,
  onRetryChecklist,
  onUpdateChecklistStatus,
  onRemoveChecklistItem,
  onReviewPatterns,
  onNavigate,
}: ActiveLearningsViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<ExplorationChecklistItem | null>(null);

  const counts = {
    all: checklistItems.length,
    exploring: checklistItems.filter((item) => item.status === 'exploring').length,
    paused: checklistItems.filter((item) => item.status === 'paused').length,
    finished: checklistItems.filter((item) => item.status === 'finished').length,
  };

  const filteredItems =
    statusFilter === 'all'
      ? checklistItems
      : checklistItems.filter((item) => item.status === statusFilter);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <header className="border-b border-border-hairline pb-7">
        <p className="text-xs text-ink-muted">
          Private student list · Specific skills you chose
        </p>
        <div className="mt-2 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold text-ink sm:text-4xl">Active Learnings</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              Specific skills you chose to learn from the shared catalog or your private added
              topics. Kept separate from <strong className="text-ink">Exploring paths</strong>,
              which holds the 4 broad exploration directions (Research, Startups, Freelancing, and
              Practical Skills) and full catalog browsing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onReviewPatterns}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:min-h-[40px]"
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              <span>Review my learning patterns</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
            >
              <Layers className="h-4 w-4" strokeWidth={1.75} />
              <span>Browse Exploring paths</span>
            </button>
          </div>
        </div>
      </header>

      {/* Distinction banner */}
      <section
        aria-label="How Active Learnings differs from Exploring paths"
        className="mt-6 rounded-lg border border-border-hairline bg-surface-muted/45 p-4 sm:p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold text-accent">Active Learnings (this page)</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Your private checklist of specific skills you decided to work on—each with Active,
              Paused, or Finished status and direct links to its topic page, learning roadmap, and
              learning resources.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-ink">Exploring paths (broad directions)</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Broad starting directions—Research, Startups, Freelancing, and Practical Skills—plus
              the shared topic catalog for browsing before you pick specific skills.
            </p>
          </div>
        </div>
      </section>

      {!authReady ? (
        <div className="mt-8 space-y-3" aria-busy="true">
          <div className="h-24 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-24 animate-pulse rounded-lg bg-surface-muted" />
        </div>
      ) : !user ? (
        <section className="mt-8 rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <BookmarkCheck className="h-5 w-5 shrink-0 text-accent" strokeWidth={1.75} />
            <h2 className="text-xl font-semibold text-ink">
              Sign in to keep your private Active Learnings
            </h2>
          </div>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
            Your Active Learnings list is stored privately under your account. Sign in to add
            specific skills from any shared catalog topic or private topic page, and manage them as
            Active, Paused, or Finished.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login', returnTo: { page: 'active-learnings' } })}
              className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate({ page: 'signup', returnTo: { page: 'active-learnings' } })
              }
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-hover sm:min-h-[40px]"
            >
              <span>Browse Exploring paths</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </section>
      ) : checklistError ? (
        <div
          role="alert"
          className="mt-8 rounded-lg border border-danger/30 bg-danger-soft p-5 text-sm text-danger"
        >
          <p className="font-semibold">{checklistError}</p>
          <button
            type="button"
            onClick={onRetryChecklist}
            className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3.5 py-2 text-xs font-semibold text-danger"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Retry loading Active Learnings</span>
          </button>
        </div>
      ) : checklistLoading && checklistItems.length === 0 ? (
        <div className="mt-8 space-y-3" aria-busy="true">
          <div className="h-24 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-24 animate-pulse rounded-lg bg-surface-muted" />
        </div>
      ) : checklistItems.length === 0 ? (
        <section className="mt-8 rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-ink">No skills in Active Learnings yet</h2>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
            Browse the shared catalog or open one of your student-added topics in{' '}
            <strong className="text-ink">Exploring paths</strong>, then select{' '}
            <strong className="text-ink">Add to Active Learnings</strong> to keep that specific skill
            here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
            className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
          >
            <span>Browse skills in Exploring paths</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </section>
      ) : (
        <section className="mt-8">
          {/* Status filter segmented bar */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Filter Active Learnings by status"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-border-hairline bg-surface-muted p-1"
            >
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'exploring', label: `Active (${counts.exploring})` },
                  { id: 'paused', label: `Paused (${counts.paused})` },
                  { id: 'finished', label: `Finished (${counts.finished})` },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-surface font-semibold text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-ink-muted">
              Removing a skill keeps your saved check-ins and reflections intact.
            </p>
          </div>

          <div aria-live="polite" className="mt-4">
            {notice && (
              <p className="flex items-center gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent">
                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{notice}</span>
              </p>
            )}
          </div>

          {filteredItems.length === 0 ? (
            <div className="mt-4 rounded-lg border border-border-hairline bg-surface p-6 text-sm text-ink-muted">
              No skills currently marked{' '}
              <strong className="text-ink">
                {statusFilter === 'all' ? 'saved' : getChecklistStatusLabel(statusFilter)}
              </strong>
              .
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {filteredItems.map((item) => {
                const catalogTopic =
                  item.topicType === 'catalog-topic' ? getCatalogTopicById(item.topicId) : null;
                const customTopic =
                  item.topicType === 'custom-topic'
                    ? customTopics.find((t) => t.id === item.topicId) ?? null
                    : null;
                const originalTitle = catalogTopic?.name ?? customTopic?.title ?? null;
                const hasDetailTarget =
                  item.topicType === 'catalog-topic' ? Boolean(catalogTopic) : Boolean(customTopic);
                const roadmap =
                  item.topicType === 'catalog-topic' ? getSkillRoadmapByTopicId(item.topicId) : null;
                const isBusy = busyId === item.itemId;
                const itemError = rowError[item.itemId];

                return (
                  <li
                    key={item.itemId}
                    className="rounded-lg border border-border-hairline bg-surface p-5"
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
                              ? 'Catalog skill'
                              : 'Your skill (private)'}
                          </span>
                          <span aria-hidden="true" className="text-ink-muted">
                            ·
                          </span>
                          <span className="tabular-nums text-ink-muted">Added {item.dateAdded}</span>
                          <span aria-hidden="true" className="text-ink-muted">
                            ·
                          </span>
                          <span
                            className={
                              item.status === 'exploring'
                                ? 'font-semibold text-accent'
                                : item.status === 'paused'
                                  ? 'font-semibold text-caution'
                                  : 'font-semibold text-ink'
                            }
                          >
                            {getChecklistStatusLabel(item.status)}
                          </span>
                        </div>

                        <h2 className="mt-1 text-lg font-semibold text-ink">{item.chosenTitle}</h2>

                        {originalTitle && originalTitle !== item.chosenTitle && (
                          <p className="mt-0.5 text-xs text-ink-muted">
                            Original topic: {originalTitle}
                          </p>
                        )}

                        {!hasDetailTarget && item.topicType === 'custom-topic' && (
                          <p className="mt-1 text-xs text-ink-muted">
                            Note: the underlying private topic was deleted, though this saved entry
                            remains until you remove it.
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setPendingRemove(item)}
                        className="inline-flex min-h-[40px] shrink-0 items-center gap-1 self-start rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-muted hover:text-danger disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="mt-4 flex flex-col gap-3 border-t border-border-hairline pt-3 sm:flex-row sm:items-center sm:justify-between">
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
                                setBusyId(item.itemId);
                                setNotice(null);
                                setRowError((prev) => {
                                  const next = { ...prev };
                                  delete next[item.itemId];
                                  return next;
                                });
                                try {
                                  await onUpdateChecklistStatus(item.itemId, opt.value);
                                  setNotice(`Updated “${item.chosenTitle}” to ${opt.label}.`);
                                } catch (error) {
                                  setRowError((prev) => ({
                                    ...prev,
                                    [item.itemId]:
                                      error instanceof Error && error.message
                                        ? error.message
                                        : 'Could not update status right now.',
                                  }));
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className={`inline-flex min-h-[38px] items-center gap-1 rounded-md border px-3 py-1 text-xs font-semibold transition-colors disabled:cursor-default ${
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

                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({ page: 'check-ins', skillKey: item.topicKey })
                          }
                          className="inline-flex min-h-[38px] items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                        >
                          <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Check-ins</span>
                        </button>

                        {hasDetailTarget && (
                          <>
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
                              <span>Skill details</span>
                              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>

                            {roadmap && (
                              <a
                                href={roadmap.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[38px] items-center gap-1 font-semibold text-ink underline underline-offset-4 hover:text-accent"
                              >
                                <Map className="h-3.5 w-3.5" strokeWidth={1.75} />
                                <span>Roadmap</span>
                                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                              </a>
                            )}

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
                            </button>
                          </>
                        )}
                      </div>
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
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        title="Remove from Active Learnings?"
        body={
          pendingRemove
            ? `Remove “${pendingRemove.chosenTitle}” from your Active Learnings list? Any reflections or check-ins you saved will not be deleted.`
            : ''
        }
        confirmLabel={busyId ? 'Removing...' : 'Remove skill'}
        cancelLabel="Keep skill"
        destructive
        onConfirm={async () => {
          if (!pendingRemove) return;
          const target = pendingRemove;
          setBusyId(target.itemId);
          setNotice(null);
          setRowError((prev) => {
            const next = { ...prev };
            delete next[target.itemId];
            return next;
          });
          try {
            await onRemoveChecklistItem(target.itemId);
            setPendingRemove(null);
            setNotice(
              `Removed “${target.chosenTitle}” from Active Learnings. Saved reflections and check-ins were kept.`,
            );
          } catch (error) {
            setPendingRemove(null);
            setRowError((prev) => ({
              ...prev,
              [target.itemId]:
                error instanceof Error && error.message
                  ? error.message
                  : 'Could not remove this skill right now.',
            }));
          } finally {
            setBusyId(null);
          }
        }}
        onCancel={() => setPendingRemove(null)}
      />
    </div>
  );
}
