import { GoogleGenAI } from '@google/genai';
import dns from 'dns/promises';
import net from 'net';

export interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  ip?: string;
  socket?: { remoteAddress?: string };
}

export interface ApiResponse {
  status(code: number): ApiResponse;
  json(body: unknown): void;
  setHeader(name: string, value: string | string[]): unknown;
}

// Lightweight per-IP rate limit to protect server-side Gemini quota.
// In serverless deployments this throttles per warm function instance.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 20;
const MAX_BODY_BYTES = 32 * 1024;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 1000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (now > v.resetAt) rateBuckets.delete(k);
    }
  }
  const existing = rateBuckets.get(key);
  if (!existing || now > existing.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (existing.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  existing.count += 1;
  return true;
}

function getClientIp(req: ApiRequest): string {
  if (typeof req.ip === 'string' && req.ip) {
    return req.ip;
  }
  const forwarded = req.headers['x-forwarded-for'];
  const firstForwarded = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]
      : undefined;
  if (firstForwarded && firstForwarded.trim()) {
    return firstForwarded.trim();
  }
  const realIp = req.headers['x-real-ip'];
  const firstRealIp = Array.isArray(realIp) ? realIp[0] : realIp;
  if (typeof firstRealIp === 'string' && firstRealIp.trim()) {
    return firstRealIp.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function readJsonBody(
  req: ApiRequest,
): { ok: true; body: Record<string, unknown> } | { ok: false; status: number; error: string } {
  let raw: unknown;
  try {
    raw = req.body;
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON request body.' };
  }

  if (typeof raw === 'string') {
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
      return { ok: false, status: 413, error: 'Request body is too large.' };
    }
    try {
      raw = raw.trim() ? JSON.parse(raw) : {};
    } catch {
      return { ok: false, status: 400, error: 'Invalid JSON request body.' };
    }
  } else if (raw !== undefined && raw !== null) {
    try {
      const serialized = JSON.stringify(raw);
      if (serialized && Buffer.byteLength(serialized, 'utf8') > MAX_BODY_BYTES) {
        return { ok: false, status: 413, error: 'Request body is too large.' };
      }
    } catch {
      return { ok: false, status: 400, error: 'Invalid request body.' };
    }
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: true, body: {} };
  }
  return { ok: true, body: raw as Record<string, unknown> };
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) return true;
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

function isSafeExternalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (!lower) return false;
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === 'metadata.google.internal'
  ) {
    return false;
  }
  if (net.isIP(lower)) {
    return !isPrivateOrReservedIp(lower);
  }
  return true;
}

async function validatePublicHttpsUrl(rawUrl: string): Promise<URL | null> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
    return null;
  }
  if (!isSafeExternalHostname(parsed.hostname)) {
    return null;
  }
  try {
    const lookup = await dns.lookup(parsed.hostname, { all: true });
    if (lookup.length === 0) return null;
    for (const record of lookup) {
      if (isPrivateOrReservedIp(record.address)) {
        return null;
      }
    }
  } catch {
    return null;
  }
  return parsed;
}

interface VerifiedUrlResult {
  ok: boolean;
  finalUrl: string;
  status: number;
  contentType: string;
  pageTitle: string;
  matchedSkill: boolean;
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'how',
  'into',
  'from',
  'your',
  'about',
  'learn',
  'learning',
  'basic',
  'basics',
  'intro',
  'introduction',
  'beginner',
  'beginners',
  'fundamentals',
  'guide',
  'skill',
  'skills',
  'using',
  'make',
  'making',
  'build',
  'building',
]);

function extractSkillKeywords(skillName: string): string[] {
  const tokens = skillName
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  // Prefer unique meaningful terms; fall back to all >=2-char tokens if all were stopwords
  if (tokens.length > 0) return Array.from(new Set(tokens));
  return Array.from(
    new Set(
      skillName
        .toLowerCase()
        .split(/[^a-z0-9+#.]+/i)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2),
    ),
  );
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractHtmlTitle(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match || !match[1]) return '';
  return stripHtmlToText(match[1]).slice(0, 180);
}

function extractMetaDescription(html: string): string {
  const match = html.match(
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i,
  );
  if (match && match[1]) return stripHtmlToText(match[1]).slice(0, 300);
  const rev = html.match(
    /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i,
  );
  return rev && rev[1] ? stripHtmlToText(rev[1]).slice(0, 300) : '';
}

function looksLikeErrorPage(title: string, textSample: string): boolean {
  const t = title.toLowerCase();
  if (
    /\b404\b/.test(t) ||
    t.includes('page not found') ||
    t.includes('not found') ||
    t.includes('access denied') ||
    t.includes('forbidden') ||
    t.includes('error 403') ||
    t.includes('just a moment') ||
    t.includes('attention required')
  ) {
    return true;
  }
  const s = textSample.toLowerCase().slice(0, 600);
  if (s.includes('404 not found') && s.length < 400) return true;
  return false;
}

function doesPageMatchSkill(
  skillName: string,
  finalUrl: string,
  pageTitle: string,
  metaDescription: string,
  bodyText: string,
): boolean {
  const keywords = extractSkillKeywords(skillName);
  if (keywords.length === 0) return true;

  const haystack = `${finalUrl} ${pageTitle} ${metaDescription} ${bodyText.slice(0, 2500)}`.toLowerCase();
  const titleAndUrl = `${finalUrl} ${pageTitle} ${metaDescription}`.toLowerCase();

  let matchedCount = 0;
  for (const kw of keywords) {
    // Use loose boundary matching so acronyms like "pcb" or "sql" match reliably
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = kw.length <= 3 ? new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i') : null;
    const hitInHeader = re ? re.test(titleAndUrl) : titleAndUrl.includes(kw);
    const hitInBody = re ? re.test(haystack) : haystack.includes(kw);
    if (hitInHeader) return true;
    if (hitInBody) matchedCount += 1;
  }
  // If multiple keywords exist, require at least half (min 1) in body text
  return matchedCount >= Math.max(1, Math.ceil(keywords.length / 2));
}

async function readBoundedText(res: globalThis.Response, maxBytes = 65536): Promise<string> {
  const body = res.body;
  if (!body) return '';
  const reader = body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let total = 0;
  let result = '';
  try {
    while (total < maxBytes) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      total += value.byteLength;
      result += decoder.decode(value, { stream: true });
      if (total >= maxBytes) break;
    }
    result += decoder.decode();
  } catch {
    /* ignore stream read abort */
  } finally {
    try {
      await reader.cancel();
    } catch {
      /* ignore */
    }
  }
  return result;
}

function getHostnameLabel(urlStr: string): string {
  try {
    return new URL(urlStr).hostname.replace(/^www\./, '');
  } catch {
    return urlStr;
  }
}

async function verifyAccessibleUrl(
  rawUrl: string,
  skillName: string,
): Promise<VerifiedUrlResult> {
  let current = rawUrl.trim();
  const maxHops = 5;

  for (let hop = 0; hop < maxHops; hop += 1) {
    const safeUrl = await validatePublicHttpsUrl(current);
    if (!safeUrl) {
      return { ok: false, finalUrl: current, status: 0, contentType: '', pageTitle: '', matchedSkill: false };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ExplorationNotesLinkCheck/1.0)',
          Accept: 'text/html,application/pdf,application/xhtml+xml;q=0.9,*/*;q=0.5',
          Range: 'bytes=0-65535',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        try {
          await res.body?.cancel();
        } catch {
          /* ignore */
        }
        const location = res.headers.get('location');
        if (!location) {
          return { ok: false, finalUrl: current, status: res.status, contentType: '', pageTitle: '', matchedSkill: false };
        }
        current = new URL(location, safeUrl).toString();
        continue;
      }

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const allowedType =
        !contentType ||
        contentType.includes('text/html') ||
        contentType.includes('application/pdf') ||
        contentType.includes('application/xhtml+xml') ||
        contentType.includes('text/plain');

      const okStatus = res.status >= 200 && res.status < 300;
      if (!okStatus || !allowedType) {
        try {
          await res.body?.cancel();
        } catch {
          /* ignore */
        }
        return { ok: false, finalUrl: safeUrl.toString(), status: res.status, contentType, pageTitle: '', matchedSkill: false };
      }

      const finalUrl = safeUrl.toString();
      if (contentType.includes('application/pdf')) {
        try {
          await res.body?.cancel();
        } catch {
          /* ignore */
        }
        const pdfMatches = doesPageMatchSkill(skillName, finalUrl, '', '', '');
        return { ok: pdfMatches, finalUrl, status: res.status, contentType, pageTitle: getHostnameLabel(finalUrl), matchedSkill: pdfMatches };
      }

      const html = await readBoundedText(res, 65536);
      const pageTitle = extractHtmlTitle(html);
      const metaDescription = extractMetaDescription(html);
      const bodyText = stripHtmlToText(html);

      if (looksLikeErrorPage(pageTitle, bodyText)) {
        return { ok: false, finalUrl, status: res.status, contentType, pageTitle, matchedSkill: false };
      }

      const matchedSkill = doesPageMatchSkill(
        skillName,
        finalUrl,
        pageTitle,
        metaDescription,
        bodyText,
      );

      return {
        ok: matchedSkill,
        finalUrl,
        status: res.status,
        contentType,
        pageTitle,
        matchedSkill,
      };
    } catch {
      return { ok: false, finalUrl: current, status: 0, contentType: '', pageTitle: '', matchedSkill: false };
    } finally {
      clearTimeout(timer);
    }
  }

  return { ok: false, finalUrl: current, status: 0, contentType: '', pageTitle: '', matchedSkill: false };
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    // Strip markdown code fences if the model wrapped its JSON response
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      try {
        return JSON.parse(fenced[1].trim()) as Record<string, unknown>;
      } catch {
        /* fall through */
      }
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

const GUIDE_SCHEMA = {
  type: 'object',
  properties: {
    plainExplanation: { type: 'string' },
    beginnerActivities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          estimatedTime: { type: 'string' },
          sourceName: { type: 'string' },
          sourceUrl: { type: 'string' },
        },
        required: ['title', 'description', 'estimatedTime'],
      },
    },
    toolsAndPrerequisites: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          note: { type: 'string' },
          sourceName: { type: 'string' },
          sourceUrl: { type: 'string' },
        },
        required: ['name', 'note'],
      },
    },
    firstLearningPlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          step: { type: 'string' },
          detail: { type: 'string' },
          sourceName: { type: 'string' },
          sourceUrl: { type: 'string' },
        },
        required: ['step', 'detail'],
      },
    },
    resources: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          organization: { type: 'string' },
          url: { type: 'string' },
          whatItTeaches: { type: 'string' },
          sourceType: {
            type: 'string',
            enum: ['official-docs', 'primary-org', 'authoritative'],
          },
          costNote: { type: 'string' },
        },
        required: ['title', 'organization', 'url', 'whatItTeaches', 'sourceType', 'costNote'],
      },
    },
    limitationsNote: { type: 'string' },
  },
  required: [
    'plainExplanation',
    'beginnerActivities',
    'toolsAndPrerequisites',
    'firstLearningPlan',
    'resources',
    'limitationsNote',
  ],
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function handleSkillGuide(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    res.status(429).json({
      error: 'Too many starting-guide requests in a short time. Please wait a few minutes and try again.',
    });
    return;
  }

  const parsedBody = readJsonBody(req);
  if (!parsedBody.ok) {
    res.status(parsedBody.status).json({ error: parsedBody.error });
    return;
  }

  const body = parsedBody.body as { skillName?: unknown; learningGoal?: unknown };
  const skillName = typeof body?.skillName === 'string' ? body.skillName.trim() : '';
  const learningGoal = typeof body?.learningGoal === 'string' ? body.learningGoal.trim() : '';

  if (skillName.length < 2 || skillName.length > 80) {
    res.status(400).json({ error: 'Enter a skill name between 2 and 80 characters.' });
    return;
  }
  if (learningGoal.length > 500) {
    res.status(400).json({ error: 'Keep your learning note under 500 characters.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Server-side AI generation is not configured yet (missing GEMINI_API_KEY). Add it in Settings → Secrets before generating starting guides.',
    });
    return;
  }

  const systemInstruction = [
    'You are creating a cautious, beginner-friendly, AI-generated starting guide for a college student exploring a skill that is NOT in the app’s curated catalog.',
    'Strict honesty and accuracy rules:',
    '1. Never claim the guide is complete or definitive.',
    '2. Never evaluate career fit, diagnose, score, rank, or claim the student has or lacks talent.',
    '3. For resources, include ONLY stable, canonical, official documentation, original platform/organization pages, or widely established university/standards guides that you are highly confident exist and directly match the exact skill. If you are not confident in an exact official URL (or the topic is obscure/fictional), return an empty resources array rather than guessing.',
    '4. Never invent URLs, official resources, courses, prices, credentials, prerequisites, or availability.',
    '5. For costNote, write "Check site for current pricing/access." unless you are certain the official page itself is free open documentation (in which case write "Free documentation (verify on site)" or "Free (verify on site)").',
    '6. Include toolsAndPrerequisites ONLY when genuinely relevant and reliable for a beginner.',
    '7. For beginnerActivities, firstLearningPlan, and toolsAndPrerequisites, populate sourceName and sourceUrl ONLY when that specific claim is directly backed by one of the official URLs in your resources array. Leave sourceName and sourceUrl empty ("") for general beginner suggestions.',
    '8. Keep every string concise, clear, and plain-language.',
    '9. Output ONLY valid JSON matching the requested schema (no markdown prose outside JSON).',
  ].join('\n');

  const promptLines = [
    `Skill to explore: "${skillName}"`,
    learningGoal ? `What the student noted they want to learn: "${learningGoal}"` : '',
    'Provide:',
    '- plainExplanation: 2–3 sentences explaining what the skill involves in plain language.',
    '- beginnerActivities: 2–3 small, concrete beginner-sized things the student could try (first one should be approachable in one sitting).',
    '- toolsAndPrerequisites: 2–4 common tools or prerequisites (only reliable/standard ones; note when optional).',
    '- firstLearningPlan: 3–4 short, adaptable first steps.',
    '- resources: 0–4 canonical official documentation, original organization, or authoritative beginner learning resources with exact direct HTTPS URLs (omit any URL you are unsure about).',
    '- limitationsNote: 1 concise sentence noting that this is an introductory draft and flagging anything that varies or could not be verified.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: promptLines,
      system_instruction: systemInstruction,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: GUIDE_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text ?? '';
    const parsed = extractJsonObject(rawText);
    if (!parsed || typeof parsed.plainExplanation !== 'string') {
      res.status(502).json({
        error: 'Could not read a valid starting guide from the AI response. Please try regenerating.',
      });
      return;
    }

    // Collect grounded citations returned directly by Google Search
    const citedMap = new Map<string, { url: string; title: string }>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !citedMap.has(ann.url)) {
                citedMap.set(ann.url, {
                  url: ann.url,
                  title:
                    typeof ann.title === 'string' && ann.title.trim()
                      ? ann.title.trim()
                      : getHostnameLabel(ann.url),
                });
              }
            }
          }
        }
      }
    }

    const today = new Date().toISOString().slice(0, 10);

    // Verify candidate URLs from model resources + grounded citations concurrently (SSRF-safe)
    const urlCandidates = new Set<string>();
    if (Array.isArray(parsed.resources)) {
      for (const r of parsed.resources) {
        if (r && typeof r === 'object' && typeof (r as { url?: unknown }).url === 'string') {
          urlCandidates.add((r as { url: string }).url.trim());
        }
      }
    }
    for (const listKey of ['beginnerActivities', 'toolsAndPrerequisites', 'firstLearningPlan'] as const) {
      const arr = parsed[listKey];
      if (Array.isArray(arr)) {
        for (const item of arr) {
          if (item && typeof item === 'object' && typeof (item as { sourceUrl?: unknown }).sourceUrl === 'string') {
            const u = (item as { sourceUrl: string }).sourceUrl.trim();
            if (u) urlCandidates.add(u);
          }
        }
      }
    }
    for (const citedUrl of Array.from(citedMap.keys()).slice(0, 8)) {
      urlCandidates.add(citedUrl);
    }

    const verifiedByInput = new Map<string, { finalUrl: string; title: string }>();
    const checkEntries = Array.from(urlCandidates).slice(0, 14);
    await Promise.all(
      checkEntries.map(async (candidate) => {
        const check = await verifyAccessibleUrl(candidate, skillName);
        if (check.ok) {
          const citedInfo = citedMap.get(candidate);
          verifiedByInput.set(candidate, {
            finalUrl: check.finalUrl,
            title: citedInfo?.title || check.pageTitle || getHostnameLabel(check.finalUrl),
          });
        }
      }),
    );

    // Helper to resolve a claim's optional sourceUrl strictly against verified reachable links
    const resolveVerifiedSource = (
      rawUrl: unknown,
      rawName: unknown,
    ): { basis: 'source-backed' | 'general'; sourceName?: string; sourceUrl?: string } => {
      if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
        return { basis: 'general' };
      }
      const match = verifiedByInput.get(rawUrl.trim());
      if (!match) {
        return { basis: 'general' };
      }
      const cleanName =
        typeof rawName === 'string' && rawName.trim()
          ? rawName.trim().slice(0, 120)
          : match.title.slice(0, 120);
      return {
        basis: 'source-backed',
        sourceName: cleanName,
        sourceUrl: match.finalUrl,
      };
    };

    const verifiedResources: Array<{
      title: string;
      organization: string;
      url: string;
      whatItTeaches: string;
      sourceType: 'official-docs' | 'primary-org' | 'authoritative';
      costNote: string;
      verifiedAt: string;
    }> = [];
    const seenFinalResourceUrls = new Set<string>();

    if (Array.isArray(parsed.resources)) {
      for (const entry of parsed.resources) {
        if (!entry || typeof entry !== 'object') continue;
        const e = entry as Record<string, unknown>;
        const rawUrl = typeof e.url === 'string' ? e.url.trim() : '';
        const match = verifiedByInput.get(rawUrl);
        if (!match || seenFinalResourceUrls.has(match.finalUrl)) continue;
        seenFinalResourceUrls.add(match.finalUrl);

        const rawType = e.sourceType;
        const sourceType =
          rawType === 'official-docs' || rawType === 'primary-org' || rawType === 'authoritative'
            ? rawType
            : 'authoritative';

        const title = typeof e.title === 'string' ? e.title.trim().slice(0, 140) : '';
        const whatItTeaches =
          typeof e.whatItTeaches === 'string' ? e.whatItTeaches.trim().slice(0, 360) : '';
        if (!title || !whatItTeaches) continue;

        verifiedResources.push({
          title,
          organization:
            typeof e.organization === 'string' && e.organization.trim()
              ? e.organization.trim().slice(0, 120)
              : getHostnameLabel(match.finalUrl),
          url: match.finalUrl,
          whatItTeaches,
          sourceType,
          costNote:
            typeof e.costNote === 'string' && e.costNote.trim()
              ? e.costNote.trim().slice(0, 160)
              : 'Check site for current pricing/access.',
          verifiedAt: today,
        });
        if (verifiedResources.length >= 4) break;
      }
    }

    // Build unified verified sources list from both verified resources and verified grounded citations
    const sourcesMap = new Map<string, { name: string; url: string; verifiedAt: string }>();
    for (const r of verifiedResources) {
      if (!sourcesMap.has(r.url)) {
        sourcesMap.set(r.url, { name: `${r.title} (${r.organization})`, url: r.url, verifiedAt: today });
      }
    }
    for (const [inputUrl, cited] of citedMap.entries()) {
      const verified = verifiedByInput.get(inputUrl);
      if (verified && !sourcesMap.has(verified.finalUrl)) {
        sourcesMap.set(verified.finalUrl, {
          name: cited.title || getHostnameLabel(verified.finalUrl),
          url: verified.finalUrl,
          verifiedAt: today,
        });
      }
    }

    const beginnerActivities = Array.isArray(parsed.beginnerActivities)
      ? parsed.beginnerActivities
          .slice(0, 3)
          .map((entry) => {
            if (!entry || typeof entry !== 'object') return null;
            const e = entry as Record<string, unknown>;
            const title = typeof e.title === 'string' ? e.title.trim().slice(0, 140) : '';
            const description =
              typeof e.description === 'string' ? e.description.trim().slice(0, 400) : '';
            if (!title || !description) return null;
            const src = resolveVerifiedSource(e.sourceUrl, e.sourceName);
            return {
              title,
              description,
              estimatedTime:
                typeof e.estimatedTime === 'string' && e.estimatedTime.trim()
                  ? e.estimatedTime.trim().slice(0, 48)
                  : '30–45 min (estimate)',
              ...src,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
      : [];

    const toolsAndPrerequisites = Array.isArray(parsed.toolsAndPrerequisites)
      ? parsed.toolsAndPrerequisites
          .slice(0, 5)
          .map((entry) => {
            if (!entry || typeof entry !== 'object') return null;
            const e = entry as Record<string, unknown>;
            const name = typeof e.name === 'string' ? e.name.trim().slice(0, 100) : '';
            const note = typeof e.note === 'string' ? e.note.trim().slice(0, 280) : '';
            if (!name || !note) return null;
            const src = resolveVerifiedSource(e.sourceUrl, e.sourceName);
            return { name, note, ...src };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
      : [];

    const firstLearningPlan = Array.isArray(parsed.firstLearningPlan)
      ? parsed.firstLearningPlan
          .slice(0, 4)
          .map((entry) => {
            if (!entry || typeof entry !== 'object') return null;
            const e = entry as Record<string, unknown>;
            const step = typeof e.step === 'string' ? e.step.trim().slice(0, 120) : '';
            const detail = typeof e.detail === 'string' ? e.detail.trim().slice(0, 320) : '';
            if (!step || !detail) return null;
            const src = resolveVerifiedSource(e.sourceUrl, e.sourceName);
            return { step, detail, ...src };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
      : [];

    const verifiedSourcesList = Array.from(sourcesMap.values()).slice(0, 8);
    const hasVerifiedSources = verifiedResources.length > 0 || verifiedSourcesList.length > 0;

    const baseLimitation =
      typeof parsed.limitationsNote === 'string' && parsed.limitationsNote.trim()
        ? parsed.limitationsNote.trim().slice(0, 320)
        : 'This AI-generated starting guide is an introductory draft—not a complete or definitive curriculum.';

    const guide = {
      skillName,
      generatedAt: new Date().toISOString(),
      sourceStatus: hasVerifiedSources ? 'verified-sources' : 'no-reliable-sources',
      plainExplanation: parsed.plainExplanation.trim().slice(0, 1200),
      beginnerActivities,
      toolsAndPrerequisites,
      firstLearningPlan,
      resources: verifiedResources,
      sources: verifiedSourcesList,
      limitationsNote: hasVerifiedSources
        ? `${baseLimitation} Every displayed link passed a server-side reachability and page-title/topic check on ${today}; unverified or mismatched links were omitted. Confirm current pricing, prerequisites, and details directly on each linked site.`
        : 'No official or authoritative links could be verified as accessible and matching this skill right now. Below is a cautious general starting guide without fabricated citations.',
    };

    res.json({ guide });
  } catch (error) {
    const errObj = error as { status?: number; message?: string };
    const status = errObj?.status;
    if (status === 429) {
      res.status(429).json({
        error:
          'The AI service reached a rate or quota limit right now. Please try again shortly (or check your API tier in Settings → Secrets).',
      });
      return;
    }
    if (status === 401 || status === 403) {
      res.status(502).json({
        error:
          'The server-side AI request was denied. Check GEMINI_API_KEY in Settings → Secrets.',
      });
      return;
    }
    console.error('Skill guide generation failed:', errObj?.message || error);
    res.status(502).json({
      error: 'Could not generate a starting guide right now. Please try again.',
    });
  }
}
