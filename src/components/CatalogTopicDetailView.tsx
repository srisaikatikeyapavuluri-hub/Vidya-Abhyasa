import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ExternalLink,
  Loader2,
  Map,
  Trash2,
} from 'lucide-react';
import {
  getResourceById,
  getResourceTypeLabel,
  groupResourcesByType,
  LEARNING_RESOURCE_TYPES,
  LEARNING_RESOURCES_DISCLAIMER,
} from '../data/learningResources';
import { getSkillRoadmapByTopicId } from '../data/learningRoadmaps';
import {
  getCatalogCategoryById,
  getCatalogTopicById,
  getTopicLevelLabel,
  getTopicOriginLabel,
} from '../data/sharedCatalog';
import { makeChecklistItemId } from '../lib/explorationChecklist';
import type { SavedResourcesMap } from '../lib/learningResources';
import type {
  AppView,
  ExplorationChecklistItem,
  ExplorationChecklistStatus,
  LearningResource,
  LearningResourceType,
  ResourcePlanStatus,
} from '../types';
import { AddToExplorationCard } from './AddToExplorationCard';

function formatHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

interface CatalogTopicDetailViewProps {
  catalogTopicId: string;
  scrollToResources?: boolean;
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
  checklistItems: ExplorationChecklistItem[];
  checklistLoading: boolean;
  onAddToChecklist: (params: {
    topicType: 'catalog-topic';
    topicId: string;
    chosenTitle: string;
  }) => Promise<{ item: ExplorationChecklistItem; alreadyExists: boolean }>;
  onUpdateChecklistStatus: (itemId: string, status: ExplorationChecklistStatus) => Promise<void>;
  onRemoveChecklistItem: (itemId: string) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function CatalogTopicDetailView({
  catalogTopicId,
  scrollToResources = false,
  user,
  authReady,
  hasProfile,
  savedResources,
  savedResourcesLoading,
  savedResourcesError,
  onRetrySavedResources,
  onSaveResourceStatus,
  onRemoveResourceStatus,
  checklistItems,
  checklistLoading,
  onAddToChecklist,
  onUpdateChecklistStatus,
  onRemoveChecklistItem,
  onNavigate,
}: CatalogTopicDetailViewProps) {
  const [resourceTypeFilter, setResourceTypeFilter] = useState<'all' | LearningResourceType>('all');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<Record<string, string>>({});
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!scrollToResources) return;
    const el = document.getElementById('catalog-learning-resources');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [catalogTopicId, scrollToResources]);

  const topic = getCatalogTopicById(catalogTopicId);

  if (!topic) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-lg border border-border-hairline bg-surface p-8">
          <h1 className="text-2xl font-semibold text-ink">Catalog topic not found</h1>
          <p className="mt-2 text-sm text-ink-muted">
            We couldn’t find that topic in the shared catalog. Return to Exploring paths to search
            or browse all categories.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
            className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to Exploring paths</span>
          </button>
        </div>
      </div>
    );
  }

  const category = getCatalogCategoryById(topic.categoryId);
  const roadmap = getSkillRoadmapByTopicId(topic.id);
  const relatedTopics = topic.relatedTopicIds
    .map((id) => getCatalogTopicById(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const verifiedResources = topic.verifiedResourceIds
    .map((id) => getResourceById(id))
    .filter((item): item is LearningResource => Boolean(item));

  const grouped = groupResourcesByType(verifiedResources);
  const visibleTypes =
    resourceTypeFilter === 'all'
      ? LEARNING_RESOURCE_TYPES
      : LEARNING_RESOURCE_TYPES.filter((t) => t.id === resourceTypeFilter);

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
      await onSaveResourceStatus(resource, status, '');
      setActionNotice(
        status === 'planned'
          ? `Saved “${resource.title}” as Plan to try.`
          : `Recorded “${resource.title}” as Used.`,
      );
    } catch (error) {
      setActionError((prev) => ({
        ...prev,
        [resource.id]:
          error instanceof Error && error.message
            ? error.message
            : 'Could not save your resource choice right now.',
      }));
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
      await onRemoveResourceStatus(resource.id);
      setActionNotice(`Removed “${resource.title}” from your saved learning resources.`);
    } catch (error) {
      setActionError((prev) => ({
        ...prev,
        [resource.id]:
          error instanceof Error && error.message
            ? error.message
            : 'Could not remove that saved resource right now.',
      }));
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
        <span>Back to shared catalog</span>
      </button>

      <header className="mt-4 border-b border-border-hairline pb-7">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span className="font-semibold text-accent">Catalog topic</span>
          <span aria-hidden="true" className="text-ink-muted">
            ·
          </span>
          <span
            className={
              topic.origin === 'external-skill'
                ? 'font-semibold text-caution'
                : 'font-semibold text-ink'
            }
          >
            {getTopicOriginLabel(topic.origin)}
          </span>
          <span aria-hidden="true" className="text-ink-muted">
            ·
          </span>
          <span className="font-semibold text-ink">{getTopicLevelLabel(topic.level)}</span>
        </div>

        <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">{topic.name}</h1>

        {category && (
          <p className="mt-2 text-xs text-ink-muted">
            Category {category.order}: <strong className="text-ink">{category.title}</strong>
          </p>
        )}

        <p className="mt-4 max-w-[66ch] text-base leading-relaxed text-ink-muted">
          {topic.description}
        </p>

        <p className="mt-4 text-xs leading-relaxed text-ink-muted">
          Shared catalog entry visible to all students (not a private student-added topic). Level
          labels ({getTopicLevelLabel(topic.level)}) are general introductory groupings—specialized
          topics are not implied to be part of every student’s core BTech curriculum.
        </p>
      </header>

      <AddToExplorationCard
        topicType="catalog-topic"
        topicId={topic.id}
        defaultTitle={topic.name}
        user={user}
        authReady={authReady}
        hasProfile={hasProfile}
        existingItem={
          checklistItems.find(
            (item) => item.itemId === makeChecklistItemId('catalog-topic', topic.id),
          ) ?? null
        }
        checklistLoading={checklistLoading}
        returnToView={{ page: 'catalog-topic', catalogTopicId: topic.id }}
        onAdd={(chosenTitle) =>
          onAddToChecklist({
            topicType: 'catalog-topic',
            topicId: topic.id,
            chosenTitle,
          })
        }
        onUpdateStatus={onUpdateChecklistStatus}
        onRemove={onRemoveChecklistItem}
        onNavigate={onNavigate}
      />

      {/* Dedicated Learning roadmap section (only shown when a verified roadmap exists) */}
      {roadmap && (
        <section
          aria-label="Learning roadmap"
          className="mt-8 rounded-lg border border-border-hairline bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Map className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
              <h2 className="text-xl font-semibold text-ink">Learning roadmap</h2>
            </div>
            <span className="text-xs text-ink-muted">Separate from tutorials &amp; practice</span>
          </div>

          <div className="mt-4 flex flex-col gap-4 border-t border-border-hairline pt-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span
                  className={
                    roadmap.sourceCategory === 'official'
                      ? 'font-semibold text-accent'
                      : 'font-semibold text-caution'
                  }
                >
                  {roadmap.sourceLabel}
                </span>
                <span aria-hidden="true" className="text-ink-muted">
                  ·
                </span>
                <span className="font-semibold text-ink">{roadmap.provider}</span>
              </div>

              <h3 className="mt-1.5 text-base font-semibold text-ink">{roadmap.title}</h3>
              <p className="mt-1 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
                {roadmap.description}
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Link checked{' '}
                <span className="tabular-nums">{roadmap.lastVerifiedDate}</span> ·{' '}
                {formatHost(roadmap.url)}
              </p>
            </div>

            <a
              href={roadmap.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-accent bg-surface px-4 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft whitespace-nowrap sm:min-h-[38px]"
            >
              <span>Open roadmap</span>
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
            </a>
          </div>
        </section>
      )}

      {/* Related topics */}
      <section aria-label="Related topics" className="mt-8">
        <h2 className="text-xl font-semibold text-ink">Related topics</h2>
        {relatedTopics.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No related catalog topics linked yet.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {relatedTopics.map((rel) => {
              const relCategory = getCatalogCategoryById(rel.categoryId);
              return (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onNavigate({ page: 'catalog-topic', catalogTopicId: rel.id })}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border-hairline bg-surface p-4 text-left transition-colors hover:border-accent"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ink-muted">
                      <span
                        className={
                          rel.origin === 'external-skill' ? 'font-semibold text-caution' : ''
                        }
                      >
                        {getTopicOriginLabel(rel.origin)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{getTopicLevelLabel(rel.level)}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-ink">{rel.name}</p>
                    {relCategory && (
                      <p className="mt-0.5 text-xs text-ink-muted">{relCategory.shortTitle}</p>
                    )}
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Learning resources grouped into the 3 required resource types */}
      <section
        id="catalog-learning-resources"
        aria-label="Learning resources"
        className="mt-10 scroll-mt-6 border-t border-border-hairline pt-8"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold text-ink">Learning resources</h2>
          <span className="tabular-meta text-xs text-ink-muted">
            {verifiedResources.length} verified{' '}
            {verifiedResources.length === 1 ? 'link' : 'links'}
          </span>
        </div>

        <p className="mt-1.5 max-w-[66ch] text-sm leading-relaxed text-ink-muted">
          {LEARNING_RESOURCES_DISCLAIMER}
        </p>

        {savedResourcesError && (
          <div
            role="alert"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
          >
            <span>{savedResourcesError}</span>
            <button
              type="button"
              onClick={onRetrySavedResources}
              className="inline-flex min-h-[36px] items-center rounded border border-danger/30 bg-surface px-2.5 py-1 font-semibold text-danger"
            >
              Retry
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

        {/* Filter tabs across the 3 resource types */}
        <div
          role="group"
          aria-label="Filter learning resources by type"
          className="mt-4 flex flex-wrap items-center gap-1 rounded-lg border border-border-hairline bg-surface-muted p-1"
        >
          <button
            type="button"
            aria-pressed={resourceTypeFilter === 'all'}
            onClick={() => setResourceTypeFilter('all')}
            className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs whitespace-nowrap transition-colors ${
              resourceTypeFilter === 'all'
                ? 'bg-surface font-semibold text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            All types ({verifiedResources.length})
          </button>
          {LEARNING_RESOURCE_TYPES.map((typeMeta) => {
            const count = grouped[typeMeta.id].length;
            const active = resourceTypeFilter === typeMeta.id;
            return (
              <button
                key={typeMeta.id}
                type="button"
                aria-pressed={active}
                onClick={() => setResourceTypeFilter(typeMeta.id)}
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

        <div className="mt-5 space-y-6">
          {visibleTypes.map((typeMeta) => {
            const items = grouped[typeMeta.id];
            return (
              <div key={typeMeta.id} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-hairline pb-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{typeMeta.label}</h3>
                    <p className="mt-0.5 text-xs text-ink-muted">{typeMeta.description}</p>
                  </div>
                  <span className="tabular-meta text-xs text-ink-muted">
                    {items.length} {items.length === 1 ? 'link' : 'links'}
                  </span>
                </div>

                {items.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border-hairline bg-surface-muted/35 p-4 text-xs leading-relaxed text-ink-muted">
                    No verified {typeMeta.emptyLabel} listed for {topic.name} yet. Marked as
                    needing review—no unverified links have been added.
                  </p>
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
                                {resource.isThirdParty && (
                                  <>
                                    <span aria-hidden="true" className="text-ink-muted">
                                      ·
                                    </span>
                                    <span className="font-semibold text-caution">
                                      Third-party (no endorsement implied)
                                    </span>
                                  </>
                                )}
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
                                  {resource.cost === 'Unknown'
                                    ? 'Cost not verified'
                                    : resource.cost}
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

                              <h4 className="mt-1 text-base font-semibold text-ink">
                                {resource.title}
                              </h4>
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

                          {authReady && canSaveToAccount && resource.pathId && (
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
                          {authReady && canSaveToAccount && !resource.pathId && (
                            <p className="mt-3 border-t border-border-hairline pt-2.5 text-xs text-ink-muted">
                              Shared catalog reference — account saving is currently available for
                              guided path resources only.
                            </p>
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
    </div>
  );
}
