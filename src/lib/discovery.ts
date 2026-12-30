import type {
  CustomTopic,
  ExampleActivity,
  ExplorationPath,
  SharedCatalogTopic,
} from '../types';
import { getTopicLevelLabel, getTopicOriginLabel } from '../data/sharedCatalog';

export function tokenizeQuery(rawQuery: string): string[] {
  return rawQuery
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Checks that every whitespace-separated term in the query appears in the combined haystack.
 * Never imposes a cap on result count so the full catalog stays searchable and browsable.
 */
function matchesAllTerms(haystackParts: string[], terms: string[]): boolean {
  if (terms.length === 0) return true;
  const combined = haystackParts.join(' ').toLowerCase();
  return terms.every((term) => combined.includes(term));
}

export function matchesSharedCatalogTopic(
  topic: SharedCatalogTopic,
  categoryTitle: string,
  rawQuery: string,
): boolean {
  const terms = tokenizeQuery(rawQuery);
  return matchesAllTerms(
    [
      topic.name,
      categoryTitle,
      getTopicOriginLabel(topic.origin),
      getTopicLevelLabel(topic.level),
      topic.description,
    ],
    terms,
  );
}

export function matchesCuratedPath(path: ExplorationPath, rawQuery: string): boolean {
  const terms = tokenizeQuery(rawQuery);
  return matchesAllTerms(
    [path.title, path.shortLabel, path.summary, path.collegeContext, ...path.considerations],
    terms,
  );
}

export function matchesCuratedActivity(
  activity: ExampleActivity,
  parentPathTitle: string,
  rawQuery: string,
): boolean {
  const terms = tokenizeQuery(rawQuery);
  return matchesAllTerms(
    [
      activity.title,
      activity.namedSkill,
      activity.whatYouWillTry,
      activity.toolsNeeded,
      activity.whatToFinish,
      parentPathTitle,
    ],
    terms,
  );
}

export function matchesCustomTopic(topic: CustomTopic, rawQuery: string): boolean {
  const terms = tokenizeQuery(rawQuery);
  return matchesAllTerms([topic.title, topic.learningGoal], terms);
}
