import { useState } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import { COPY, EXAMPLE_ACTIVITIES, getPathById } from '../data/catalog';
import { clearSessionDraft, readSessionDraft } from '../lib/validation';
import type { AppView } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface JournalViewProps {
  onNavigate: (view: AppView) => void;
}

export function JournalView({ onNavigate }: JournalViewProps) {
  const [, setRefreshKey] = useState(0);
  const [pendingClear, setPendingClear] = useState<{ activityId: string; title: string } | null>(
    null,
  );

  const sessionNotes = EXAMPLE_ACTIVITIES.map((activity) => ({
    activity,
    path: getPathById(activity.pathId),
    draft: readSessionDraft(`activity:${activity.id}`),
  })).filter((item) => item.draft !== null);

  const handleConfirmClear = () => {
    if (!pendingClear) return;
    clearSessionDraft(`activity:${pendingClear.activityId}`);
    setPendingClear(null);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <header className="border-b border-border-hairline pb-6">
        <p className="text-xs font-semibold text-caution">
          Preview · Real saving is not connected yet
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">My journal</h1>
        <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
          This destination will hold your private saved activity notes and reflections once account
          saving is connected. Nothing shown here persists to an account—any notes below live only
          in this browser tab until you clear them or close the tab.
        </p>
      </header>

      {/* Explicitly unavailable saved-journal controls */}
      <div className="mt-6 rounded-md border border-border-hairline bg-surface-muted/55 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" aria-label="Saved entry filters unavailable">
            {['All', 'Draft', 'Completed'].map((label) => (
              <button
                key={label}
                type="button"
                disabled
                className="inline-flex min-h-[40px] items-center rounded-md border border-border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted opacity-55 disabled:cursor-not-allowed"
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-xs text-ink-muted">
            Saved entry filters, editing, and Markdown export are unavailable until account saving
            is connected.
          </p>
        </div>
      </div>

      {sessionNotes.length === 0 ? (
        <div className="mt-6 rounded-lg border border-border-hairline bg-surface p-8">
          <h2 className="text-xl font-semibold text-ink">No notes in this browser tab yet</h2>
          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-ink-muted">
            If you type a reflection while trying an example activity, it will appear here as a
            temporary preview note so you can revisit or copy it before closing your tab. Saved
            history is not connected yet.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:min-h-[40px]"
            >
              <span>Exploring paths</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'exploration' })}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
            >
              Back to My exploration
            </button>
          </div>
        </div>
      ) : (
        <section className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-ink">
              Temporary notes in this browser tab
            </h2>
            <span className="tabular-meta text-xs text-caution">
              {sessionNotes.length} {sessionNotes.length === 1 ? 'note' : 'notes'} · Not saved to
              an account
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Closing this tab clears these notes. Use <strong>Copy note</strong> inside an activity
            if you want to keep a copy elsewhere.
          </p>

          <div className="mt-4 divide-y divide-border-hairline rounded-lg border border-border-hairline bg-surface">
            {sessionNotes.map(({ activity, path, draft }) => (
              <div
                key={activity.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-6"
              >
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">
                    <span>{path?.title ?? 'Path'}</span>
                    <span className="mx-2" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-semibold text-caution">
                      Browser tab only (not saved)
                    </span>
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-ink">{activity.title}</h3>
                  {draft?.whatITried && (
                    <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{draft.whatITried}</p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'activity', activityId: activity.id })}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
                  >
                    <span>Open note</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingClear({ activityId: activity.id, title: activity.title })
                    }
                    aria-label={`Clear temporary note for ${activity.title}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-border-hairline bg-surface px-3.5 py-2 text-sm font-semibold text-ink-muted transition-colors hover:border-danger hover:text-danger whitespace-nowrap sm:min-h-[40px]"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    <span>Clear</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={pendingClear !== null}
        title="Clear this temporary note?"
        body={
          pendingClear
            ? `This clears your browser-tab note for "${pendingClear.title}". It has not been saved to an account, and clearing cannot be undone.`
            : ''
        }
        confirmLabel="Clear note"
        cancelLabel={COPY.privacy.cancelButton}
        destructive
        onConfirm={handleConfirmClear}
        onCancel={() => setPendingClear(null)}
      />
    </div>
  );
}
