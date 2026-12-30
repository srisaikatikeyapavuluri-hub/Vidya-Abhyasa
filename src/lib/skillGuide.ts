import type {
  GuideBasis,
  SkillGuideActivity,
  SkillGuidePlanStep,
  SkillGuideResource,
  SkillGuideSource,
  SkillGuideToolItem,
  SkillStartingGuide,
} from '../types';

export const GUIDE_JSON_MAX_CHARS = 12000;

export function isSafeHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

function asCleanString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

function normalizeBasis(value: unknown, hasVerifiedUrl: boolean): GuideBasis {
  if (!hasVerifiedUrl) return 'general';
  return value === 'source-backed' ? 'source-backed' : 'general';
}

export function sanitizeSkillStartingGuide(raw: unknown): SkillStartingGuide | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const skillName = asCleanString(obj.skillName, 80);
  const plainExplanation = asCleanString(obj.plainExplanation, 1200);
  if (!skillName || !plainExplanation) return null;

  const sources: SkillGuideSource[] = [];
  const seenSourceUrls = new Set<string>();
  if (Array.isArray(obj.sources)) {
    for (const entry of obj.sources) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      if (!isSafeHttpsUrl(e.url)) continue;
      if (seenSourceUrls.has(e.url)) continue;
      seenSourceUrls.add(e.url);
      sources.push({
        name: asCleanString(e.name, 140, new URL(e.url).hostname.replace(/^www\./, '')),
        url: e.url.trim(),
        verifiedAt: asCleanString(e.verifiedAt, 32, new Date().toISOString().slice(0, 10)),
      });
      if (sources.length >= 10) break;
    }
  }

  const resources: SkillGuideResource[] = [];
  const seenResourceUrls = new Set<string>();
  if (Array.isArray(obj.resources)) {
    for (const entry of obj.resources) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      if (!isSafeHttpsUrl(e.url)) continue;
      if (seenResourceUrls.has(e.url)) continue;
      seenResourceUrls.add(e.url);
      const rawType = e.sourceType;
      const sourceType: SkillGuideResource['sourceType'] =
        rawType === 'official-docs' || rawType === 'primary-org' || rawType === 'authoritative'
          ? rawType
          : 'authoritative';
      const title = asCleanString(e.title, 140);
      const whatItTeaches = asCleanString(e.whatItTeaches, 360);
      if (!title || !whatItTeaches) continue;
      resources.push({
        title,
        organization: asCleanString(e.organization, 120, new URL(e.url).hostname.replace(/^www\./, '')),
        url: e.url.trim(),
        whatItTeaches,
        sourceType,
        costNote: asCleanString(e.costNote, 160, 'Pricing not verified — check site directly.'),
        verifiedAt: asCleanString(e.verifiedAt, 32, new Date().toISOString().slice(0, 10)),
      });
      if (resources.length >= 5) break;
    }
  }

  const beginnerActivities: SkillGuideActivity[] = [];
  if (Array.isArray(obj.beginnerActivities)) {
    for (const entry of obj.beginnerActivities) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const title = asCleanString(e.title, 140);
      const description = asCleanString(e.description, 400);
      if (!title || !description) continue;
      const validUrl = isSafeHttpsUrl(e.sourceUrl) ? e.sourceUrl.trim() : undefined;
      beginnerActivities.push({
        title,
        description,
        estimatedTime: asCleanString(e.estimatedTime, 48, '30–45 min (estimate)'),
        basis: normalizeBasis(e.basis, Boolean(validUrl)),
        sourceName: validUrl ? asCleanString(e.sourceName, 120) : undefined,
        sourceUrl: validUrl,
      });
      if (beginnerActivities.length >= 4) break;
    }
  }

  const toolsAndPrerequisites: SkillGuideToolItem[] = [];
  if (Array.isArray(obj.toolsAndPrerequisites)) {
    for (const entry of obj.toolsAndPrerequisites) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const name = asCleanString(e.name, 100);
      const note = asCleanString(e.note, 280);
      if (!name || !note) continue;
      const validUrl = isSafeHttpsUrl(e.sourceUrl) ? e.sourceUrl.trim() : undefined;
      toolsAndPrerequisites.push({
        name,
        note,
        basis: normalizeBasis(e.basis, Boolean(validUrl)),
        sourceName: validUrl ? asCleanString(e.sourceName, 120) : undefined,
        sourceUrl: validUrl,
      });
      if (toolsAndPrerequisites.length >= 6) break;
    }
  }

  const firstLearningPlan: SkillGuidePlanStep[] = [];
  if (Array.isArray(obj.firstLearningPlan)) {
    for (const entry of obj.firstLearningPlan) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const step = asCleanString(e.step, 120);
      const detail = asCleanString(e.detail, 320);
      if (!step || !detail) continue;
      const validUrl = isSafeHttpsUrl(e.sourceUrl) ? e.sourceUrl.trim() : undefined;
      firstLearningPlan.push({
        step,
        detail,
        basis: normalizeBasis(e.basis, Boolean(validUrl)),
        sourceName: validUrl ? asCleanString(e.sourceName, 120) : undefined,
        sourceUrl: validUrl,
      });
      if (firstLearningPlan.length >= 5) break;
    }
  }

  const sourceStatus: SkillStartingGuide['sourceStatus'] =
    obj.sourceStatus === 'verified-sources' && (resources.length > 0 || sources.length > 0)
      ? 'verified-sources'
      : 'no-reliable-sources';

  return {
    skillName,
    generatedAt: asCleanString(obj.generatedAt, 40, new Date().toISOString()),
    sourceStatus,
    plainExplanation,
    beginnerActivities,
    toolsAndPrerequisites,
    firstLearningPlan,
    resources,
    sources,
    limitationsNote: asCleanString(
      obj.limitationsNote,
      400,
      'This AI-generated starting guide is an introductory draft—not a complete or definitive curriculum. Verify details directly at the linked sources.',
    ),
  };
}

export function serializeGuideForFirestore(guide: SkillStartingGuide | null | undefined): string {
  if (!guide) return '';
  const serialized = JSON.stringify(guide);
  if (serialized.length <= GUIDE_JSON_MAX_CHARS) {
    return serialized;
  }
  // Gracefully trim optional source list/notes to fit Firestore bound without losing core guidance
  const trimmed: SkillStartingGuide = {
    ...guide,
    plainExplanation: guide.plainExplanation.slice(0, 800),
    beginnerActivities: guide.beginnerActivities.slice(0, 3).map((a) => ({
      ...a,
      description: a.description.slice(0, 260),
    })),
    toolsAndPrerequisites: guide.toolsAndPrerequisites.slice(0, 4).map((t) => ({
      ...t,
      note: t.note.slice(0, 180),
    })),
    firstLearningPlan: guide.firstLearningPlan.slice(0, 4).map((s) => ({
      ...s,
      detail: s.detail.slice(0, 220),
    })),
    resources: guide.resources.slice(0, 3).map((r) => ({
      ...r,
      whatItTeaches: r.whatItTeaches.slice(0, 220),
    })),
    sources: guide.sources.slice(0, 5),
  };
  const retry = JSON.stringify(trimmed);
  return retry.length <= GUIDE_JSON_MAX_CHARS ? retry : '';
}

export function parseGuideFromFirestore(raw: unknown): SkillStartingGuide | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    return sanitizeSkillStartingGuide(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function generateSkillStartingGuide(
  skillName: string,
  learningGoal = '',
): Promise<SkillStartingGuide> {
  const response = await fetch('/api/skill-guide', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'fetch',
    },
    body: JSON.stringify({
      skillName: skillName.trim(),
      learningGoal: learningGoal.trim(),
    }),
  });

  let payload: { guide?: unknown; error?: string } | null = null;
  try {
    payload = (await response.json()) as { guide?: unknown; error?: string };
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(
      payload?.error ||
        'Could not generate a starting guide right now. Please try again in a moment.',
    );
  }

  const sanitized = sanitizeSkillStartingGuide(payload?.guide);
  if (!sanitized) {
    throw new Error(
      'The generated guide returned an unexpected format. Please try regenerating.',
    );
  }
  return sanitized;
}
