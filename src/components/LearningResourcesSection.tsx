import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Bookmark,
  Check,
  ExternalLink,
  Loader2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  getResourcesByActivity,
  getResourcesByPath,
  getResourceTypeLabel,
  groupResourcesByType,
  LEARNING_RESOURCE_TYPES,
  LEARNING_RESOURCES_DISCLAIMER,
} from '../data/learningResources';
import type { SavedResourcesMap } from '../lib/learningResources';
import type {
  AppView,
  LearningResource,
  LearningResourceType,
  PathId,
  ResourcePlanStatus,
} from '../types';

function formatHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

interface LearningResourcesSectionProps {
  pathId: PathId;
  activityId?: string;
  compact?: boolean;
  headingLevel?: 'h2' | 'h3';
  user: User | null;
  authReady: boolean;
  hasProfile: boolean;
  savedResources: SavedResourcesMap;
  savedResourcesLoading: boolean;
  savedResourcesError: string | null;
  onRetrySavedResources: () => void;
  onSaveStatus: (
    resource: LearningResource,
    status: ResourcePlanStatus,
    activityIdContext?: string,
  ) => Promise<void>;
  onRemoveStatus: (resourceId: string) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function LearningResourcesSection({
  pathId,
  activityId,
  compact = false,
  headingLevel = 'h2',
  user,
  authReady,
  hasProfile,
  savedResources,
  savedResourcesLoading,
  savedResourcesError,
  onRetrySavedResources,
  onSaveStatus,
  onRemoveStatus,
  onNavigate,
}: LearningResourcesSectionProps) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<Record<string, string>>({});
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | LearningResourceType>('all');

  const pathResources = getResourcesByPath(pathId);
  const resources = activityId ? getResourcesByActivity(activityId) : pathResources;
  const grouped = groupResourcesByType(resources);
  const visibleTypes =
    typeFilter === 'all'
      ? LEARNING_RESOURCE_TYPES
      : LEARNING_RESOURCE_TYPES.filter((t) => t.id === typeFilter);
  const HeadingTag = headingLevel;
  const SubHeadingTag = headingLevel === 'h2' ? 'h3' : 'h4';
  const ItemHeadingTag = headingLevel === 'h2' ? 'h4' : 'h5';

  const canSaveToAccount = Boolean(user && hasProfile && user.emailVerified);

  const handleSetStatus = async (resource: LearningResource, status: ResourcePlanStatus) => {
    setPendingId(resource.id);
    setActionNotice(null);
    setActionError((prev) => {
      const next = { ...prev };
      delete next[resource.id];
      return next;
    });

    try {
      await onSaveStatus(resource, status, activityId);
      setActionNotice(
        status === 'planned'
          ? `Saved “${resource.title}” as Plan to try.`
          : `Recorded “${resource.title}” as Used.`,
      );
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Could not save your resource choice right now. Please try again.';
      setActionError((prev) => ({ ...prev, [resource.id]: message }));
    } finally {
      setPendingId(null);
    }
  };

  const handleRemove = async (resource: LearningResource) => {
    setPendingId(resource.id);
    setActionNotice(null);
    setActionError((prev) => {
      const next = { ...prev };
      delete next[resource.id];
      return next;
    });

    try {
      await onRemoveStatus(resource.id);
      setActionNotice(`Removed “${resource.title}” from your saved learning resources.`);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Could not remove that saved resource right now. Please try again.';
      setActionError((prev) => ({ ...prev, [resource.id]: message }));
    } finally {
      setPendingId(null);
    }
  };

  return (
    <section
      aria-label="Learning resources"
      className={compact ? 'rounded-md border border-border-hairline bg-canvas p-4' : ''}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <HeadingTag
          className={
            compact ? 'text-sm font-semibold text-ink' : 'text-xl font-semibold text-ink'
          }
        >
          Learning resources
        </HeadingTag>
        {resources.length > 0 && (
          <span className="tabular-meta text-xs text-ink-muted">
            {resources.length} verified {resources.length === 1 ? 'link' : 'links'}
          </span>
        )}
      </div>

      <p
        className={`mt-1.5 leading-relaxed text-ink-muted ${
          compact ? 'text-xs' : 'max-w-[66ch] text-sm'
        }`}
      >
        {LEARNING_RESOURCES_DISCLAIMER}
      </p>

      {/* Account-saving context notices (never block browsing or external links) */}
      {authReady && !user && (
        <p className="mt-3 rounded-md border border-border-hairline bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
          You can open any link below openly.{' '}
          <button
            type="button"
            onClick={() => onNavigate({ page: 'login' })}
            className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            Log in
          </button>{' '}
          or{' '}
          <button
            type="button"
            onClick={() => onNavigate({ page: 'signup' })}
            className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            sign up
          </button>{' '}
          if you want to save which resources you plan to try or have used.
        </p>
      )}

      {authReady && user && !hasProfile && (
        <p className="mt-3 rounded-md border border-caution/30 bg-caution-soft px-3.5 py-2.5 text-xs leading-relaxed text-ink">
          Finish your{' '}
          <button
            type="button"
            onClick={() => onNavigate({ page: 'profile-setup' })}
            className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            profile setup
          </button>{' '}
          before saving learning resources to your account. Links below work right away.
        </p>
      )}

      {authReady && user && hasProfile && !user.emailVerified && (
        <p className="mt-3 rounded-md border border-caution/30 bg-caution-soft px-3.5 py-2.5 text-xs leading-relaxed text-ink">
          Your account email is not verified yet, so saving resource choices is blocked by security
          rules. You can still open all links below.
        </p>
      )}

      {savedResourcesError && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
        >
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>{savedResourcesError}</span>
          </span>
          <button
            type="button"
            onClick={onRetrySavedResources}
            className="inline-flex min-h-[36px] items-center gap-1 rounded border border-danger/30 bg-surface px-2.5 py-1 font-semibold text-danger hover:bg-danger-soft"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
            <span>Retry</span>
          </button>
        </div>
      )}

      <div aria-live="polite" className="mt-3">
        {actionNotice && (
          <p className="flex items-center gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3 py-2 text-xs font-semibold text-accent">
            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>{actionNotice}</span>
          </p>
        )}
      </div>

      {/* Resource type filter tabs */}
      <div
        role="group"
        aria-label="Filter learning resources by type"
        className="mt-4 flex flex-wrap items-center gap-1 rounded-lg border border-border-hairline bg-surface-muted p-1"
      >
        <button
          type="button"
          aria-pressed={typeFilter === 'all'}
          onClick={() => setTypeFilter('all')}
          className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs whitespace-nowrap transition-colors ${
            typeFilter === 'all'
              ? 'bg-surface font-semibold text-ink shadow-xs'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          All types ({resources.length})
        </button>
        {LEARNING_RESOURCE_TYPES.map((typeMeta) => {
          const count = grouped[typeMeta.id].length;
          const active = typeFilter === typeMeta.id;
          return (
            <button
              key={typeMeta.id}
              type="button"
              aria-pressed={active}
              onClick={() => setTypeFilter(typeMeta.id)}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs whitespace-nowrap transition-colors ${
                active
                  ? 'bg-surface font-semibold text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {typeMeta.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Three separate resource-type sections */}
      <div className={`mt-5 space-y-6 ${compact ? '' : 'max-w-4xl'}`}>
        {visibleTypes.map((typeMeta) => {
          const items = grouped[typeMeta.id];
          return (
            <div key={typeMeta.id} className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-hairline pb-2">
                <div>
                  <SubHeadingTag className="text-sm font-semibold text-ink">
                    {typeMeta.label}
                  </SubHeadingTag>
                  <p className="mt-0.5 text-xs text-ink-muted">{typeMeta.description}</p>
                </div>
                <span className="tabular-meta text-xs text-ink-muted">
                  {items.length} {items.length === 1 ? 'link' : 'links'}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="rounded-md border border-dashed border-border-hairline bg-surface-muted/35 p-4 text-xs leading-relaxed text-ink-muted">
                  <p>
                    No verified {typeMeta.emptyLabel} listed for this{' '}
                    {activityId ? 'activity' : 'path'} yet. Nothing has been invented or added as an
                    endorsement.
                  </p>
                  {activityId &&
                    typeFilter === 'all' &&
                    resources.length === 0 &&
                    pathResources.length > 0 &&
                    typeMeta.id === 'official-docs' && (
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'path', pathId })}
                        className="mt-2 inline-flex min-h-[36px] items-center font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                      >
                        View learning resources for this path ({pathResources.length})
                      </button>
                    )}
                </div>
              ) : (
                <ul className="space-y-3">
                  {items.map((resource) => {
                    const savedRecord = savedResources[resource.id];
                    const status = savedRecord?.status ?? null;
                    const isPlanned = status === 'planned';
                    const isUsed = status === 'used';
                    const isBusy = pendingId === resource.id;
                    const rowError = actionError[resource.id];

                    return (
                      <li
                        key={resource.id}
                        className="rounded-lg border border-border-hairline bg-surface p-4 sm:p-5"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                              <span className="font-semibold text-accent">
                                {getResourceTypeLabel(resource.resourceType)}
                              </span>
                              <span aria-hidden="true" className="text-ink-muted">
                                ·
                              </span>
                              <span className="font-semibold text-ink">{resource.platform}</span>
                              <span aria-hidden="true" className="text-ink-muted">
                                ·
                              </span>
                              <span
                                className={
                                  resource.cost === 'Free'
                                    ? 'font-semibold text-accent'
                                    : resource.cost === 'Paid'
                                      ? 'font-semibold text-caution'
                                      : 'font-semibold text-ink-muted'
                                }
                              >
                                {resource.cost === 'Unknown' ? 'Cost not verified' : resource.cost}
                              </span>
                              {isPlanned && (
                                <>
                                  <span aria-hidden="true" className="text-ink-muted">
                                    ·
                                  </span>
                                  <span className="font-semibold text-accent">
                                    Saved: Plan to try
                                  </span>
                                </>
                              )}
                              {isUsed && (
                                <>
                                  <span aria-hidden="true" className="text-ink-muted">
                                    ·
                                  </span>
                                  <span className="font-semibold text-ink">Saved: Used</span>
                                </>
                              )}
                            </div>

                            <ItemHeadingTag className="mt-1 text-base font-semibold text-ink">
                              {resource.title}
                            </ItemHeadingTag>
                            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                              {resource.helpsLearn}
                            </p>
                            {resource.costNote && (
                              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                                {resource.costNote}
                              </p>
                            )}
                            <p className="mt-1.5 text-xs text-ink-muted">
                              Link checked{' '}
                              <span className="tabular-meta">{resource.lastVerifiedDate}</span> ·{' '}
                              {formatHost(resource.url)}
                            </p>
                          </div>

                          <a
                            href={resource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[38px]"
                          >
                            <span>Open resource</span>
                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </a>
                        </div>

                        {canSaveToAccount && (
                          <div className="mt-4 border-t border-border-hairline pt-3">
                            {savedResourcesLoading && !savedRecord ? (
                              <p className="text-xs text-ink-muted">Loading saved status...</p>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy || isPlanned}
                                  aria-pressed={isPlanned}
                                  onClick={() => handleSetStatus(resource, 'planned')}
                                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed sm:min-h-[36px] ${
                                    isPlanned
                                      ? 'border-accent bg-accent-soft text-accent'
                                      : 'border-border-hairline bg-surface text-ink hover:border-accent hover:text-accent disabled:opacity-60'
                                  }`}
                                >
                                  {isBusy && !isPlanned ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                                  ) : (
                                    <Bookmark className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  )}
                                  <span>{isPlanned ? 'Plan to try' : 'Save: Plan to try'}</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={isBusy || isUsed}
                                  aria-pressed={isUsed}
                                  onClick={() => handleSetStatus(resource, 'used')}
                                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed sm:min-h-[36px] ${
                                    isUsed
                                      ? 'border-ink bg-surface-muted text-ink'
                                      : 'border-border-hairline bg-surface text-ink hover:border-accent hover:text-accent disabled:opacity-60'
                                  }`}
                                >
                                  {isBusy && !isUsed ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                                  ) : (
                                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                                  )}
                                  <span>{isUsed ? 'Marked as used' : 'Mark as used'}</span>
                                </button>

                                {status && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleRemove(resource)}
                                    className="inline-flex min-h-[44px] items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-muted hover:text-danger disabled:opacity-50 sm:ml-auto sm:min-h-[36px]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                    <span>Remove</span>
                                  </button>
                                )}
                              </div>
                            )}

                            {rowError && (
                              <p role="alert" className="mt-2 text-xs font-semibold text-danger">
                                {rowError}
                              </p>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
