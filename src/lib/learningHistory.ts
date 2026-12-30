import type {
  CheckInSkillTarget,
  CustomTopic,
  ExplorationChecklistItem,
  ProfilePathInterest,
  ReflectionEntry,
  SkillCheckIn,
  SkillTrackingStatus,
  StudentProfile,
} from '../types';
import {
  buildAllSkillTargets,
  formatDisplayDate,
  getNextDirectionLabel,
  getSkillTypeLabel,
  makeSkillKey,
} from './checkIns';
import type { TrackedSkillsMap } from './trackedSkills';

export type TimelineItem =
  | {
      kind: 'check-in';
      id: string;
      sortDate: string;
      sortTimestampMs: number;
      dateLabel: string;
      checkIn: SkillCheckIn;
    }
  | {
      kind: 'activity-entry';
      id: string;
      sortDate: string;
      sortTimestampMs: number;
      dateLabel: string;
      entry: ReflectionEntry;
    };

export interface SkillHistorySummary {
  totalItems: number;
  checkInCount: number;
  completedActivityCount: number;
  draftActivityCount: number;
  earliestDateLabel: string | null;
  latestDateLabel: string | null;
  latestDirectionLabel: string | null;
}

function timestampToIsoDate(ts: ReflectionEntry['createdAt']): {
  sortDate: string;
  sortTimestampMs: number;
  dateLabel: string;
} {
  if (ts && typeof ts.toDate === 'function') {
    const d = ts.toDate();
    if (!Number.isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const iso = `${y}-${m}-${day}`;
      return {
        sortDate: iso,
        sortTimestampMs: d.getTime(),
        dateLabel: formatDisplayDate(iso),
      };
    }
  }
  return {
    sortDate: '0000-00-00',
    sortTimestampMs: 0,
    dateLabel: 'Date pending',
  };
}

function checkInTimestampMs(checkIn: SkillCheckIn): number {
  if (checkIn.createdAt && typeof checkIn.createdAt.toMillis === 'function') {
    return checkIn.createdAt.toMillis();
  }
  return 0;
}

/**
 * Returns the canonical skillKey(s) to which a saved activity reflection belongs:
 * - Always belongs to its own activity key: `activity:<entry.activityId>`.
 * - Also appears inside its parent path timeline: `path:<entry.pathId>` (never any other path or skill).
 */
export function getEntrySkillKeys(entry: ReflectionEntry): string[] {
  return [makeSkillKey('activity', entry.activityId), makeSkillKey('path', entry.pathId)];
}

/**
 * Builds the strict, isolated dated timeline for a single skillKey.
 * Uses only actual saved Firestore check-ins and activity entries—never fabricates items.
 */
export function buildTimelineForSkill(
  skillKey: string,
  checkIns: SkillCheckIn[],
  entries: ReflectionEntry[],
): TimelineItem[] {
  const items: TimelineItem[] = [];

  for (const checkIn of checkIns) {
    if (checkIn.skillKey !== skillKey) continue;
    items.push({
      kind: 'check-in',
      id: `ci:${checkIn.id}`,
      sortDate: checkIn.checkInDate,
      sortTimestampMs: checkInTimestampMs(checkIn),
      dateLabel: formatDisplayDate(checkIn.checkInDate),
      checkIn,
    });
  }

  for (const entry of entries) {
    const belongs = getEntrySkillKeys(entry).includes(skillKey);
    if (!belongs) continue;
    const dateInfo = timestampToIsoDate(entry.updatedAt ?? entry.createdAt);
    items.push({
      kind: 'activity-entry',
      id: `ae:${entry.id}`,
      sortDate: dateInfo.sortDate,
      sortTimestampMs: dateInfo.sortTimestampMs,
      dateLabel: dateInfo.dateLabel,
      entry,
    });
  }

  items.sort((a, b) => {
    if (a.sortDate !== b.sortDate) {
      return b.sortDate.localeCompare(a.sortDate);
    }
    if (a.sortTimestampMs !== b.sortTimestampMs) {
      return b.sortTimestampMs - a.sortTimestampMs;
    }
    return b.id.localeCompare(a.id);
  });

  return items;
}

/**
 * Descriptive-only counts and dates for a single skill timeline.
 * No scores, ranks, percentages, streaks, comparisons, or suitability labels.
 */
export function summarizeSkillTimeline(items: TimelineItem[]): SkillHistorySummary {
  let checkInCount = 0;
  let completedActivityCount = 0;
  let draftActivityCount = 0;
  let latestDirectionLabel: string | null = null;

  const datedItems = items.filter((i) => i.sortDate !== '0000-00-00');
  const latestItem = datedItems[0] ?? null;
  const earliestItem = datedItems.length > 0 ? datedItems[datedItems.length - 1] : null;

  for (const item of items) {
    if (item.kind === 'check-in') {
      checkInCount++;
      if (latestDirectionLabel === null) {
        latestDirectionLabel = getNextDirectionLabel(item.checkIn.nextDirection);
      }
    } else if (item.entry.status === 'completed') {
      completedActivityCount++;
    } else {
      draftActivityCount++;
    }
  }

  return {
    totalItems: items.length,
    checkInCount,
    completedActivityCount,
    draftActivityCount,
    earliestDateLabel: earliestItem ? earliestItem.dateLabel : null,
    latestDateLabel: latestItem ? latestItem.dateLabel : null,
    latestDirectionLabel,
  };
}

export interface TrackedSkillListItem {
  target: CheckInSkillTarget;
  status: SkillTrackingStatus;
  itemCount: number;
  latestDateLabel: string | null;
}

/**
 * Lists all skills/paths the student can switch between, preserving historical entries
 * even if a custom topic was deleted, and partitioning tracked skills into Active vs Paused.
 */
export function buildAllHistoryTargets(
  customTopics: CustomTopic[],
  checkIns: SkillCheckIn[],
  entries: ReflectionEntry[],
  trackedSkills: TrackedSkillsMap,
  checklistItems: ExplorationChecklistItem[] = [],
): CheckInSkillTarget[] {
  const base = buildAllSkillTargets(customTopics, checkIns, checklistItems);
  const byKey = new Map(base.map((t) => [t.skillKey, t]));

  for (const entry of entries) {
    const actKey = makeSkillKey('activity', entry.activityId);
    if (!byKey.has(actKey)) {
      byKey.set(actKey, {
        skillKey: actKey,
        skillType: 'activity',
        skillId: entry.activityId,
        title: entry.activityTitleSnapshot,
        subtitle: `Saved activity · ${entry.pathTitleSnapshot}`,
      });
    }
  }

  for (const record of Object.values(trackedSkills)) {
    if (!byKey.has(record.skillKey)) {
      byKey.set(record.skillKey, {
        skillKey: record.skillKey,
        skillType: record.skillType,
        skillId: record.skillId,
        title: record.skillTitleSnapshot,
        subtitle: `${getSkillTypeLabel(record.skillType)} (saved history)`,
      });
    }
  }

  return Array.from(byKey.values());
}

export function buildHighlightedTrackedSkills(params: {
  allTargets: CheckInSkillTarget[];
  profile: StudentProfile | null;
  customTopics: CustomTopic[];
  checkIns: SkillCheckIn[];
  entries: ReflectionEntry[];
  trackedSkills: TrackedSkillsMap;
}): {
  activeSkills: TrackedSkillListItem[];
  pausedSkills: TrackedSkillListItem[];
} {
  const { allTargets, profile, customTopics, checkIns, entries, trackedSkills } = params;
  const profilePathSet = new Set<ProfilePathInterest>(profile?.selectedPaths ?? []);
  const chosenCustomIds = new Set(
    customTopics.filter((t) => t.exploreStatus === 'chosen').map((t) => t.id),
  );

  const activeSkills: TrackedSkillListItem[] = [];
  const pausedSkills: TrackedSkillListItem[] = [];

  for (const target of allTargets) {
    const items = buildTimelineForSkill(target.skillKey, checkIns, entries);
    const tracked = trackedSkills[target.skillKey];
    const hasHistory = items.length > 0;
    const isChosenCustom = target.skillType === 'custom-topic' && chosenCustomIds.has(target.skillId);
    const isSelectedPath =
      target.skillType === 'path' && profilePathSet.has(target.skillId as ProfilePathInterest);
    const isInChecklist = Boolean(target.isInActiveLearnings);

    if (!hasHistory && !tracked && !isChosenCustom && !isSelectedPath && !isInChecklist) {
      continue;
    }

    const status: SkillTrackingStatus =
      tracked?.trackingStatus ?? (target.checklistStatus === 'paused' ? 'paused' : 'active');
    const dated = items.find((i) => i.sortDate !== '0000-00-00');
    const row: TrackedSkillListItem = {
      target,
      status,
      itemCount: items.length,
      latestDateLabel: dated ? dated.dateLabel : null,
    };

    if (status === 'paused') {
      pausedSkills.push(row);
    } else {
      activeSkills.push(row);
    }
  }

  return { activeSkills, pausedSkills };
}
