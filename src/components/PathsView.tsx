import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  EXAMPLE_ACTIVITIES,
  EXPLORATION_PATHS,
  getActivitiesByPath,
  getPathById,
} from '../data/catalog';
import {
  CATALOG_CATEGORIES,
  getTopicLevelLabel,
  getTopicOriginLabel,
  getTopicsByCategory,
  SHARED_CATALOG_TOPICS,
} from '../data/sharedCatalog';
import { getCustomTopicStatusLabel } from '../lib/customTopics';
import {
  matchesCuratedActivity,
  matchesCuratedPath,
  matchesCustomTopic,
  matchesSharedCatalogTopic,
} from '../lib/discovery';
import type { SavedResourcesMap } from '../lib/learningResources';
import {
  readSuggestionChoices,
  writeSuggestionChoices,
  type SuggestionChoiceMap,
  type SuggestionChoiceStatus,
} from '../lib/suggestions';
import { readSessionDraft } from '../lib/validation';
import { makeSkillKey } from '../lib/checkIns';
import type {
  AppView,
  CatalogCategoryId,
  CatalogTopicLevel,
  CustomTopic,
  LearningResource,
  PathId,
  ResourcePlanStatus,
  SkillCheckIn,
} from '../types';
import { LearningResourcesSection } from './LearningResourcesSection';

type DurationFilter = 'all' | 'short' | 'longer';
type SourceFilter = 'all' | 'curated' | 'custom';
type TypeFilter = 'all' | 'catalog-topics' | 'paths' | 'skills';
type CategoryFilter = 'all' | CatalogCategoryId;
type LevelFilter = 'all' | CatalogTopicLevel;

function matchesDuration(estimatedLabel: string, filter: DurationFilter): boolean {
  if (filter === 'all') return true;
  const match = estimatedLabel.match(/^(\d+)/);
  if (!match) return true;
  const startMinutes = Number(match[1]);
  if (filter === 'short') return startMinutes <= 30;
  return startMinutes > 30;
}

interface PathsIndexProps {
  selectedFilter: PathId | 'all';
  onFilterChange: (filter: PathId | 'all') => void;
  user: User | null;
  customTopics: CustomTopic[];
  customTopicsLoading: boolean;
  customTopicsError: string | null;
  onRetryCustomTopics: () => void;
  onNavigate: (view: AppView) => void;
}

export function PathsIndexView({
  selectedFilter,
  onFilterChange,
  user,
  customTopics,
  customTopicsLoading,
  customTopicsError,
  onRetryCustomTopics,
  onNavigate,
}: PathsIndexProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('all');
  const [collapsedCategories, setCollapsedCategories] = useState<
    Partial<Record<CatalogCategoryId, boolean>>
  >({});
  const [collapsedPaths, setCollapsedPaths] = useState<Partial<Record<PathId, boolean>>>({});
  const [searchFeedbackTick, setSearchFeedbackTick] = useState(0);
  const [emptySubmitNotice, setEmptySubmitNotice] = useState(false);
  const searchResultsRef = useRef<HTMLDivElement>(null);

  const trimmedQuery = searchQuery.trim();
  const isSearching = trimmedQuery.length > 0;

  const toggleCategoryGroup = (categoryId: CatalogCategoryId) => {
    setCollapsedCategories((prev) => ({ ...prev, [categoryId]: !prev[categoryId] }));
  };

  const togglePathGroup = (pathId: PathId) => {
    setCollapsedPaths((prev) => ({ ...prev, [pathId]: !prev[pathId] }));
  };

  const showCurated = sourceFilter === 'all' || sourceFilter === 'curated';
  const showCustom = sourceFilter === 'all' || sourceFilter === 'custom';

  // 1) Shared 8-category catalog (90 topics total, zero result cap)
  const candidateCategories =
    categoryFilter === 'all'
      ? CATALOG_CATEGORIES
      : CATALOG_CATEGORIES.filter((c) => c.id === categoryFilter);

  const catalogGroups =
    showCurated &&
    selectedFilter === 'all' &&
    durationFilter === 'all' &&
    (typeFilter === 'all' || typeFilter === 'catalog-topics')
      ? candidateCategories
          .map((category) => {
            const topics = getTopicsByCategory(category.id).filter((topic) => {
              if (levelFilter !== 'all' && topic.level !== levelFilter) return false;
              return matchesSharedCatalogTopic(topic, category.title, trimmedQuery);
            });
            return { category, topics, visible: topics.length > 0 };
          })
          .filter((g) => g.visible)
      : [];

  const matchedCatalogTopicsCount = catalogGroups.reduce((sum, g) => sum + g.topics.length, 0);

  // 2) Guided starter exploration paths & example activities (preserved, zero result cap)
  const showStarterPaths =
    showCurated &&
    categoryFilter === 'all' &&
    levelFilter === 'all' &&
    (typeFilter === 'all' || typeFilter === 'paths' || typeFilter === 'skills');

  const candidatePaths =
    selectedFilter === 'all'
      ? EXPLORATION_PATHS
      : EXPLORATION_PATHS.filter((p) => p.id === selectedFilter);

  const curatedGroups = showStarterPaths
    ? candidatePaths
        .map((path) => {
          const pathMatches =
            (typeFilter === 'all' || typeFilter === 'paths') &&
            durationFilter === 'all' &&
            matchesCuratedPath(path, trimmedQuery);

          const activities =
            typeFilter === 'all' || typeFilter === 'skills'
              ? getActivitiesByPath(path.id).filter(
                  (a) =>
                    matchesDuration(a.estimatedMinutesLabel, durationFilter) &&
                    matchesCuratedActivity(a, path.title, trimmedQuery),
                )
              : [];

          return {
            path,
            pathMatches,
            activities,
            visible: pathMatches || activities.length > 0,
          };
        })
        .filter((g) => g.visible)
    : [];

  const matchedCuratedPathsCount = curatedGroups.filter((g) => g.pathMatches).length;
  const matchedCuratedSkillsCount = curatedGroups.reduce((sum, g) => sum + g.activities.length, 0);

  // 3) Private student-added exploration topics (strictly per-user, uncapped)
  const matchedCustomTopics =
    showCustom &&
    selectedFilter === 'all' &&
    categoryFilter === 'all' &&
    levelFilter === 'all' &&
    durationFilter === 'all' &&
    typeFilter === 'all'
      ? customTopics.filter((topic) => matchesCustomTopic(topic, trimmedQuery))
      : [];

  const totalMatches =
    matchedCatalogTopicsCount +
    matchedCuratedPathsCount +
    matchedCuratedSkillsCount +
    matchedCustomTopics.length;

  const hasFilters =
    trimmedQuery.length > 0 ||
    sourceFilter !== 'all' ||
    selectedFilter !== 'all' ||
    categoryFilter !== 'all' ||
    levelFilter !== 'all' ||
    typeFilter !== 'all' ||
    durationFilter !== 'all';

  const nonCatalogMatches =
    matchedCuratedPathsCount + matchedCuratedSkillsCount + matchedCustomTopics.length;

  const searchSummaryHeadline =
    totalMatches === 0
      ? `Showing 0 topics for “${trimmedQuery}”`
      : nonCatalogMatches === 0
        ? `Showing ${matchedCatalogTopicsCount} ${matchedCatalogTopicsCount === 1 ? 'topic' : 'topics'} for “${trimmedQuery}”`
        : `Showing ${totalMatches} ${totalMatches === 1 ? 'result' : 'results'} for “${trimmedQuery}”`;

  const handleClearSearch = () => {
    setSearchQuery('');
    setEmptySubmitNotice(false);
    setSearchFeedbackTick(0);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!trimmedQuery) {
      setEmptySubmitNotice(true);
      setSearchFeedbackTick(0);
      return;
    }
    setEmptySubmitNotice(false);
    setSearchFeedbackTick((prev) => prev + 1);
    searchResultsRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setEmptySubmitNotice(false);
    setSearchFeedbackTick(0);
    setSourceFilter('all');
    onFilterChange('all');
    setCategoryFilter('all');
    setLevelFilter('all');
    setTypeFilter('all');
    setDurationFilter('all');
  };

  const canExpandAllCategories = catalogGroups.some((g) => collapsedCategories[g.category.id]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs text-ink-muted">
            Broad exploration directions &amp; shared catalog · Separate from Active Learnings
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-ink sm:text-4xl">
            Exploring paths &amp; catalog
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
            Browse the {EXPLORATION_PATHS.length} broad exploration directions (Research, Startups,
            Freelancing, Practical Skills) and all{' '}
            <strong className="font-semibold text-ink">
              {SHARED_CATALOG_TOPICS.length} shared catalog topics
            </strong>{' '}
            across {CATALOG_CATEGORIES.length} categories. When you decide to learn a specific skill,
            open it and select <strong className="font-semibold text-ink">Add to Active Learnings</strong>{' '}
            to track it separately under{' '}
            <button
              type="button"
              onClick={() => onNavigate({ page: 'active-learnings' })}
              className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
            >
              Active Learnings
            </button>
            . Existing private topics remain accessible under{' '}
            <strong className="font-semibold text-ink">Your topics</strong>.
          </p>
        </div>
      </div>

      {/* Gentle link to personalized suggestions if student doesn't know what to search */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-hairline bg-surface-muted/55 px-4 py-3 text-xs leading-relaxed text-ink-muted">
        <p>
          <strong className="text-ink">Not sure what to search for?</strong> Personalized
          suggestions show a few options at a time based on your saved profile and questionnaire.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: user ? 'suggestions' : 'login' })}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover whitespace-nowrap"
        >
          <span>{user ? 'Open Suggestions to explore' : 'Log in for suggestions'}</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>

      {/* Search bar + category/level/source/review filters */}
      <div className="mt-6 space-y-3">
        <form
          role="search"
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-2 sm:flex-row sm:items-stretch"
        >
          <div className="relative flex-1">
            <label htmlFor="discovery-search" className="sr-only">
              Search catalog topics, skills, paths, or keywords
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              id="discovery-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim()) {
                  setEmptySubmitNotice(false);
                } else {
                  setSearchFeedbackTick(0);
                }
              }}
              placeholder="Search all 90 catalog topics, external skills, paths, or keywords (for example: Python, SQL, robotics)..."
              className="min-h-[46px] w-full rounded-md border border-border-hairline bg-surface pl-10 pr-10 text-sm text-ink transition-colors focus:border-accent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-md bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap"
          >
            <Search className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Search</span>
          </button>
        </form>

        {/* Immediate search feedback right below the search field */}
        <div ref={searchResultsRef} aria-live="polite">
          {isSearching ? (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-md border border-border-hairline border-l-4 border-l-accent bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{searchSummaryHeadline}</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {totalMatches === 0
                    ? 'Try another keyword, check spelling, or clear the search to browse all topics.'
                    : `${matchedCatalogTopicsCount} catalog ${matchedCatalogTopicsCount === 1 ? 'topic' : 'topics'}${matchedCuratedPathsCount > 0 ? ` · ${matchedCuratedPathsCount} starter ${matchedCuratedPathsCount === 1 ? 'path' : 'paths'}` : ''}${matchedCuratedSkillsCount > 0 ? ` · ${matchedCuratedSkillsCount} starter ${matchedCuratedSkillsCount === 1 ? 'activity' : 'activities'}` : ''}${matchedCustomTopics.length > 0 ? ` · ${matchedCustomTopics.length} private ${matchedCustomTopics.length === 1 ? 'topic' : 'topics'}` : ''}`}
                  {searchFeedbackTick > 0 ? ' · Search updated' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearSearch}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 self-start rounded-md border border-border-hairline bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-accent sm:self-center"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Clear search</span>
              </button>
            </div>
          ) : emptySubmitNotice ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-hairline border-l-4 border-l-accent bg-surface px-4 py-3 text-xs text-ink"
            >
              <p>
                Enter a skill or keyword (such as <strong>Python</strong>, <strong>SQL</strong>, or{' '}
                <strong>robotics</strong>) to search, or browse all catalog topics below.
              </p>
              <button
                type="button"
                onClick={() => setEmptySubmitNotice(false)}
                className="inline-flex min-h-[36px] items-center font-semibold underline underline-offset-4 hover:text-accent"
              >
                Dismiss
              </button>
            </div>
          ) : null}
        </div>

        {/* Category pills for quick scanning across all 8 categories */}
        <div
          role="group"
          aria-label="Filter by catalog category"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-border-hairline bg-surface-muted p-1"
        >
          <button
            type="button"
            aria-pressed={categoryFilter === 'all'}
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[38px] rounded-md px-2.5 py-1 text-xs whitespace-nowrap shrink-0 transition-colors ${
              categoryFilter === 'all'
                ? 'bg-surface font-semibold text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            All categories ({SHARED_CATALOG_TOPICS.length})
          </button>
          {CATALOG_CATEGORIES.map((category) => {
            const count = getTopicsByCategory(category.id).length;
            const active = categoryFilter === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCategoryFilter(category.id);
                  if (selectedFilter !== 'all') onFilterChange('all');
                }}
                className={`min-h-[38px] rounded-md px-2.5 py-1 text-xs whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-surface font-semibold text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {category.order}. {category.shortTitle} ({count})
              </button>
            );
          })}
        </div>

        {/* Secondary dropdown filters */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as SourceFilter)}
            className="min-h-[40px] rounded-md border border-border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink sm:text-sm sm:font-normal"
          >
            <option value="all">Shared catalog + your topics</option>
            <option value="curated">Catalog topics only</option>
            <option value="custom">Your topics only</option>
          </select>

          <select
            aria-label="Filter by entry type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
            className="min-h-[40px] rounded-md border border-border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink sm:text-sm sm:font-normal"
          >
            <option value="all">All entry types</option>
            <option value="catalog-topics">Catalog topics (8 categories)</option>
            <option value="paths">Guided starter paths</option>
            <option value="skills">Starter activities only</option>
          </select>

          <select
            aria-label="Filter by level"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as LevelFilter)}
            className="min-h-[40px] rounded-md border border-border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink sm:text-sm sm:font-normal"
          >
            <option value="all">All levels</option>
            <option value="core-foundational">Core / Foundational</option>
            <option value="advanced">Advanced</option>
            <option value="specialized">Specialized</option>
          </select>
        </div>
      </div>

      {/* Live result count + expand/collapse + clear filters */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <p aria-live="polite">
          Showing <span className="tabular-meta font-semibold text-ink">{totalMatches}</span>{' '}
          {totalMatches === 1 ? 'result' : 'results'}
          {isSearching ? (
            <>
              {' '}
              for <span className="font-semibold text-ink">“{trimmedQuery}”</span>
            </>
          ) : null}{' '}
          (
          <span className="tabular-meta">{matchedCatalogTopicsCount}</span> catalog{' '}
          {matchedCatalogTopicsCount === 1 ? 'topic' : 'topics'},{' '}
          <span className="tabular-meta">{matchedCuratedPathsCount}</span> starter{' '}
          {matchedCuratedPathsCount === 1 ? 'path' : 'paths'},{' '}
          <span className="tabular-meta">{matchedCuratedSkillsCount}</span> starter{' '}
          {matchedCuratedSkillsCount === 1 ? 'activity' : 'activities'},{' '}
          <span className="tabular-meta">{matchedCustomTopics.length}</span> of your private{' '}
          {matchedCustomTopics.length === 1 ? 'topic' : 'topics'}) — no result limit applied
        </p>

        <div className="flex flex-wrap items-center gap-4">
          {!isSearching && catalogGroups.length > 1 && (
            <button
              type="button"
              onClick={() => {
                if (canExpandAllCategories) {
                  setCollapsedCategories({});
                } else {
                  const next: Partial<Record<CatalogCategoryId, boolean>> = {};
                  for (const g of catalogGroups) next[g.category.id] = true;
                  setCollapsedCategories(next);
                }
              }}
              className="inline-flex min-h-[36px] items-center font-semibold text-ink underline underline-offset-4 hover:text-accent"
            >
              {canExpandAllCategories ? 'Expand all categories' : 'Collapse all categories'}
            </button>
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex min-h-[36px] items-center font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
            >
              Clear search &amp; filters
            </button>
          )}
        </div>
      </div>

      {/* Load error for private student-added topics */}
      {customTopicsError && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-soft px-4 py-3 text-xs text-danger"
        >
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{customTopicsError}</span>
          </span>
          <button
            type="button"
            onClick={onRetryCustomTopics}
            className="inline-flex min-h-[36px] items-center gap-1 rounded border border-danger/30 bg-surface px-3 py-1 font-semibold text-danger hover:bg-danger-soft"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Empty search / no matches state */}
      {totalMatches === 0 ? (
        <section className="mt-8 rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-ink">
            {trimmedQuery
              ? `No matching entries for “${trimmedQuery}”`
              : 'No entries match the selected filters'}
          </h2>
          <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
            Try a different keyword, clear your search and filters to browse all topics, or open
            personalized suggestions for ideas to explore.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-canvas px-4 py-2 text-sm font-semibold text-ink hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              Clear search &amp; filters
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: user ? 'suggestions' : 'login' })}
              className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-hover sm:min-h-[40px]"
            >
              Try personalized suggestions
            </button>
          </div>
        </section>
      ) : (
        <div className="mt-8 space-y-12">
          {/* GROUP 1: 8-Category Shared Catalog (90 topics, uncapped) */}
          {catalogGroups.length > 0 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-hairline pb-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Shared catalog · 8 categories (available to all students)
                </p>
                <span className="tabular-meta text-xs text-ink-muted">
                  {matchedCatalogTopicsCount}{' '}
                  {matchedCatalogTopicsCount === 1 ? 'topic' : 'topics'} shown
                </span>
              </div>

              {catalogGroups.map(({ category, topics }) => {
                const isCollapsed = !isSearching && Boolean(collapsedCategories[category.id]);
                const isExternal = category.origin === 'external-skill';

                return (
                  <section
                    key={category.id}
                    aria-label={`${category.order}. ${category.title}`}
                    className="rounded-lg border border-border-hairline bg-surface"
                  >
                    <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                          <span className="font-semibold text-accent">Catalog topic group</span>
                          <span aria-hidden="true" className="text-ink-muted">
                            ·
                          </span>
                          <span
                            className={
                              isExternal ? 'font-semibold text-caution' : 'font-semibold text-ink'
                            }
                          >
                            {isExternal
                              ? 'External skill (outside provided BTech list)'
                              : 'From provided BTech list'}
                          </span>
                          <span aria-hidden="true" className="text-ink-muted">
                            ·
                          </span>
                          <span className="tabular-meta text-ink-muted">
                            {topics.length} {topics.length === 1 ? 'entry' : 'entries'}
                          </span>
                        </div>
                        <h2 className="mt-1 text-xl font-semibold text-ink sm:text-2xl">
                          {category.order}. {category.title}
                        </h2>
                        <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
                          {category.description}
                        </p>
                      </div>

                      {!isSearching && (
                        <button
                          type="button"
                          aria-expanded={!isCollapsed}
                          onClick={() => toggleCategoryGroup(category.id)}
                          className="inline-flex min-h-[40px] shrink-0 items-center gap-1 self-start rounded-md border border-border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent whitespace-nowrap"
                        >
                          {isCollapsed ? (
                            <>
                              <span>Expand ({topics.length})</span>
                              <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
                            </>
                          ) : (
                            <>
                              <span>Collapse</span>
                              <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {!isCollapsed && (
                      <div className="grid divide-y divide-border-hairline border-t border-border-hairline sm:grid-cols-2 sm:divide-y-0">
                        {topics.map((topic, idx) => {
                          return (
                            <button
                              key={topic.id}
                              type="button"
                              onClick={() =>
                                onNavigate({ page: 'catalog-topic', catalogTopicId: topic.id })
                              }
                              className={`group flex flex-col justify-between gap-2 p-4 text-left transition-colors hover:bg-surface-muted/45 sm:border-b sm:border-border-hairline ${
                                idx % 2 === 0 ? 'sm:border-r' : ''
                              }`}
                            >
                              <div>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                  <span className="font-semibold text-accent">Catalog topic</span>
                                  <span aria-hidden="true" className="text-ink-muted">
                                    ·
                                  </span>
                                  <span
                                    className={
                                      topic.origin === 'external-skill'
                                        ? 'font-semibold text-caution'
                                        : 'text-ink-muted'
                                    }
                                  >
                                    {getTopicOriginLabel(topic.origin)}
                                  </span>
                                  <span aria-hidden="true" className="text-ink-muted">
                                    ·
                                  </span>
                                  <span
                                    className={
                                      topic.level === 'specialized'
                                        ? 'font-semibold text-ink'
                                        : 'text-ink-muted'
                                    }
                                  >
                                    {getTopicLevelLabel(topic.level)}
                                  </span>
                                </div>
                                <h3 className="mt-1 text-base font-semibold text-ink group-hover:text-accent">
                                  {topic.name}
                                </h3>
                                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                                  {topic.description}
                                </p>
                              </div>
                              <span className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-accent">
                                <span>Open topic details</span>
                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {/* GROUP 2: Guided starter paths & example activities (preserved) */}
          {curatedGroups.length > 0 && (
            <div className="space-y-6">
              <div className="border-b border-border-hairline pb-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Guided exploration paths &amp; example activities (available to all students)
                </p>
              </div>

              {curatedGroups.map(({ path, pathMatches, activities }) => {
                const isCollapsed = !isSearching && Boolean(collapsedPaths[path.id]);
                const groupCount = (pathMatches ? 1 : 0) + activities.length;

                return (
                  <section key={path.id} className="rounded-lg border border-border-hairline bg-surface">
                    <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                          <span className="font-semibold text-accent">Catalog topic</span>
                          <span aria-hidden="true">·</span>
                          <span>Guided starter path</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-meta">
                            {groupCount} {groupCount === 1 ? 'item' : 'items'} shown
                          </span>
                        </div>
                        <h2 className="mt-1 text-2xl font-semibold text-ink">{path.title}</h2>
                        <p className="mt-1.5 max-w-[66ch] text-sm leading-relaxed text-ink-muted">
                          {path.summary}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'path', pathId: path.id })}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent whitespace-nowrap"
                        >
                          <span>Open path overview</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                        {!isSearching && (
                          <button
                            type="button"
                            aria-expanded={!isCollapsed}
                            onClick={() => togglePathGroup(path.id)}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink whitespace-nowrap"
                          >
                            {isCollapsed ? (
                              <>
                                <span>Expand</span>
                                <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
                              </>
                            ) : (
                              <>
                                <span>Collapse</span>
                                <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {!isCollapsed && activities.length > 0 && (
                      <div className="divide-y divide-border-hairline border-t border-border-hairline">
                        {activities.map((activity) => {
                          const hasSessionNote = Boolean(readSessionDraft(`activity:${activity.id}`));
                          return (
                            <div
                              key={activity.id}
                              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                                  <span className="font-semibold text-accent">
                                    Catalog topic
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold text-caution">
                                    Example activity
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-meta">
                                    {activity.estimatedMinutesLabel}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{activity.namedSkill}</span>
                                  {hasSessionNote && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-semibold text-ink">Session note</span>
                                    </>
                                  )}
                                </div>
                                <h3 className="mt-1.5 text-lg font-semibold text-ink">
                                  {activity.title}
                                </h3>
                                <p className="mt-1 max-w-[66ch] text-sm text-ink-muted">
                                  {activity.whatYouWillTry}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate({ page: 'activity', activityId: activity.id })
                                }
                                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
                              >
                                <span>{hasSessionNote ? 'Open note' : 'Open activity'}</span>
                                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {/* GROUP 3: Private student-added exploration topics (strictly separate from shared catalog) */}
          {showCustom && (user || matchedCustomTopics.length > 0) && (
            <section aria-label="Your added exploration topics" className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-hairline pb-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-caution">
                  Your topics · Private to your account · Not in the shared catalog
                </p>
                <span className="tabular-meta text-xs text-ink-muted">
                  {matchedCustomTopics.length}{' '}
                  {matchedCustomTopics.length === 1 ? 'topic' : 'topics'}
                </span>
              </div>

              {customTopicsLoading ? (
                <div className="rounded-lg border border-border-hairline bg-surface p-5">
                  <div className="h-4 w-48 animate-pulse rounded bg-surface-muted" />
                </div>
              ) : matchedCustomTopics.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border-hairline bg-surface-muted/40 p-5 text-sm text-ink-muted">
                  <p>
                    {trimmedQuery ||
                    selectedFilter !== 'all' ||
                    categoryFilter !== 'all' ||
                    levelFilter !== 'all'
                      ? 'No private topics match the current search or filters.'
                      : 'You have not saved any private custom topics.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border-hairline rounded-lg border border-border-hairline bg-surface">
                  {matchedCustomTopics.map((topic) => (
                    <div
                      key={topic.id}
                      className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                          <span className="font-semibold text-caution">Your topic</span>
                          <span aria-hidden="true" className="text-ink-muted">
                            ·
                          </span>
                          <span className="text-ink-muted">Private to your account</span>
                          <span aria-hidden="true" className="text-ink-muted">
                            ·
                          </span>
                          <span className="font-semibold text-ink">
                            {getCustomTopicStatusLabel(topic.exploreStatus)}
                          </span>
                          <span aria-hidden="true" className="text-ink-muted">
                            ·
                          </span>
                          <span className="text-ink-muted">
                            {topic.guide
                              ? 'AI-generated starting guide saved'
                              : 'No starting guide generated yet'}
                          </span>
                        </div>
                        <h3 className="mt-1 text-lg font-semibold text-ink">{topic.title}</h3>
                        {topic.learningGoal && (
                          <p className="mt-1 line-clamp-2 max-w-[66ch] text-sm text-ink-muted">
                            {topic.learningGoal}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'topic', topicId: topic.id })}
                        className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
                      >
                        <span>Open topic</span>
                        <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      <p className="mt-12 border-t border-border-hairline pt-6 text-xs leading-relaxed text-ink-muted">
        <strong>Catalog topic</strong> entries are visible to everyone and organized into 7 groups
        from your provided BTech list plus 1 <strong>External skill</strong> category.{' '}
        <strong>Your topic</strong> entries stay saved only under your own account in Firestore,
        are never visible to other students, and are never automatically added to the shared
        catalog.
      </p>
    </div>
  );
}

interface PathDetailProps {
  pathId: string;
  user: User | null;
  authReady: boolean;
  hasProfile: boolean;
  savedResources: SavedResourcesMap;
  savedResourcesLoading: boolean;
  savedResourcesError: string | null;
  checkIns: SkillCheckIn[];
  onRetrySavedResources: () => void;
  onSaveResourceStatus: (
    resource: LearningResource,
    status: ResourcePlanStatus,
    activityIdContext?: string,
  ) => Promise<void>;
  onRemoveResourceStatus: (resourceId: string) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function PathDetailView({
  pathId,
  user,
  authReady,
  hasProfile,
  savedResources,
  savedResourcesLoading,
  savedResourcesError,
  checkIns,
  onRetrySavedResources,
  onSaveResourceStatus,
  onRemoveResourceStatus,
  onNavigate,
}: PathDetailProps) {
  const path = getPathById(pathId);
  const [choices, setChoices] = useState<SuggestionChoiceMap>(() =>
    user ? readSuggestionChoices(user.uid) : {},
  );
  const [choiceNotice, setChoiceNotice] = useState<string | null>(null);

  useEffect(() => {
    setChoices(user ? readSuggestionChoices(user.uid) : {});
    setChoiceNotice(null);
  }, [user, pathId]);

  if (!path) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-lg border border-border-hairline bg-surface p-8">
          <h1 className="text-2xl font-semibold text-ink">Path not found</h1>
          <p className="mt-2 text-sm text-ink-muted">
            We couldn’t find that exploration path. Choose one of the four active paths below.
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

  const activities = getActivitiesByPath(path.id);
  const currentChoice = choices[path.id] ?? null;
  const isChosen = currentChoice === 'chosen';
  const isUnsure = currentChoice === 'unsure';

  const handleChoice = (next: SuggestionChoiceStatus | null) => {
    if (!user) return;
    const updated: SuggestionChoiceMap = { ...choices };
    if (next === null) {
      delete updated[path.id];
    } else {
      updated[path.id] = next;
    }
    setChoices(updated);
    writeSuggestionChoices(user.uid, updated);
    if (next === 'chosen') {
      setChoiceNotice(
        `Marked “${path.title}” as chosen to explore for this browser session (not enrolled automatically, and not saved to Firestore yet).`,
      );
    } else if (next === 'unsure') {
      setChoiceNotice(
        `Marked “${path.title}” as “I’m not sure yet” for this browser session.`,
      );
    } else {
      setChoiceNotice(`Cleared your session choice for “${path.title}”.`);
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
        <span>All paths</span>
      </button>

      <header className="mt-4 border-b border-border-hairline pb-8">
        <p className="text-xs text-ink-muted">
          <span className="font-semibold text-accent">Catalog topic</span> · Shared starter path ·{' '}
          {activities.length} example activities
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">{path.title}</h1>
        <p className="mt-4 max-w-[66ch] text-base leading-relaxed text-ink-muted">
          {path.collegeContext}
        </p>

        {/* Choose whether to explore */}
        {authReady && user && (
          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={isChosen}
                onClick={() => handleChoice(isChosen ? null : 'chosen')}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold transition-colors sm:min-h-[38px] ${
                  isChosen
                    ? 'border-accent bg-accent text-white hover:bg-accent-hover'
                    : 'border-accent bg-surface text-accent hover:bg-accent-soft'
                }`}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                <span>{isChosen ? 'Chosen for this session (undo)' : 'Choose to explore'}</span>
              </button>
              <button
                type="button"
                aria-pressed={isUnsure}
                onClick={() => handleChoice(isUnsure ? null : 'unsure')}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold transition-colors sm:min-h-[38px] ${
                  isUnsure
                    ? 'border-caution bg-caution-soft text-caution'
                    : 'border-border-hairline bg-surface text-ink hover:border-caution/60 hover:text-caution'
                }`}
              >
                <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{isUnsure ? 'Not sure yet (undo)' : 'I’m not sure yet'}</span>
              </button>
            </div>
            <div aria-live="polite" className="mt-2">
              {choiceNotice && <p className="text-xs text-ink-muted">{choiceNotice}</p>}
            </div>
          </div>
        )}
      </header>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-ink">Things to keep in mind</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
          {path.considerations.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold text-ink">Example activities</h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Self-guided starting tasks using common tools. No external programs or openings are listed
          here.
        </p>

        <div className="mt-5 divide-y divide-border-hairline rounded-lg border border-border-hairline bg-surface">
          {activities.map((activity) => {
            const hasSessionNote = Boolean(readSessionDraft(`activity:${activity.id}`));
            return (
              <div key={activity.id} className="p-6">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                  <span className="font-semibold text-caution">Example activity</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-meta">{activity.estimatedMinutesLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activity.namedSkill}</span>
                  {hasSessionNote && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-ink">Session note</span>
                    </>
                  )}
                </div>

                <h3 className="mt-2 text-xl font-semibold text-ink">{activity.title}</h3>
                <p className="mt-2 max-w-[66ch] text-sm leading-relaxed text-ink-muted">
                  {activity.whatYouWillTry}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-border-hairline pt-4">
                  <p className="max-w-[54ch] text-xs text-ink-muted">
                    <span className="font-semibold text-ink">What you’ll finish:</span>{' '}
                    {activity.whatToFinish}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'activity', activityId: activity.id })}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:min-h-[40px]"
                  >
                    <span>{hasSessionNote ? 'Open note' : 'Start activity'}</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-12 border-t border-border-hairline pt-8">
        <LearningResourcesSection
          pathId={path.id}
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

      {/* Separate dated check-in history link for this curated path */}
      {(() => {
        const pathSkillKey = makeSkillKey('path', path.id);
        const pathCheckInCount = checkIns.filter((c) => c.skillKey === pathSkillKey).length;
        return (
          <section className="mt-8 flex flex-col gap-3 rounded-lg border border-border-hairline bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Check-ins for {path.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {!user
                  ? 'Sign in to keep a separate dated check-in history for this path.'
                  : pathCheckInCount === 0
                    ? 'No check-ins recorded for this path yet. Start whenever you want—no weekly schedule required.'
                    : `${pathCheckInCount} saved ${pathCheckInCount === 1 ? 'check-in' : 'check-ins'} linked privately to ${path.title}.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'check-ins', skillKey: pathSkillKey })}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md border border-accent bg-surface px-4 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft whitespace-nowrap sm:min-h-[38px]"
            >
              {pathCheckInCount === 0 ? 'Add first check-in' : 'Open check-in history'}
            </button>
          </section>
        );
      })()}
    </div>
  );
}
