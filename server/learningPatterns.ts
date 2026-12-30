import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  extractUnicodeLetters,
  extractUnicodeWords,
  hasNonLatinWordScript,
  isMeaninglessCheckInText,
} from '../src/lib/textQuality.ts';
import type { ApiRequest, ApiResponse } from './handlers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_BODY_BYTES = 128 * 1024;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

const SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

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
  if (typeof req.ip === 'string' && req.ip) return req.ip;
  const forwarded = req.headers['x-forwarded-for'];
  const firstForwarded = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]
      : undefined;
  if (firstForwarded && firstForwarded.trim()) return firstForwarded.trim();
  const realIp = req.headers['x-real-ip'];
  const firstRealIp = Array.isArray(realIp) ? realIp[0] : realIp;
  if (typeof firstRealIp === 'string' && firstRealIp.trim()) return firstRealIp.trim();
  return req.socket?.remoteAddress || 'unknown';
}

function getFirebaseProjectId(): string {
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(__dirname, '..', 'firebase-applet-config.json'),
  ];
  for (const filePath of candidates) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { projectId?: unknown };
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        return parsed.projectId.trim();
      }
    } catch {
      /* try next */
    }
  }
  return '';
}

function decodeBase64Url(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }

  const response = await fetch(SECURETOKEN_CERTS_URL, {
    method: 'GET',
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new Error(`Could not fetch Firebase verification keys (${response.status}).`);
  }

  const json = (await response.json()) as Record<string, unknown>;
  const nextCerts: Record<string, string> = {};
  for (const [kid, pem] of Object.entries(json)) {
    if (typeof pem === 'string' && pem.includes('BEGIN CERTIFICATE')) {
      nextCerts[kid] = pem;
    }
  }

  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Math.min(86400, Number(maxAgeMatch[1]))) : 3600;
  cachedCerts = nextCerts;
  certsExpiresAt = now + maxAgeSec * 1000;
  return cachedCerts;
}

async function verifyFirebaseIdToken(token: string, projectId: string): Promise<string | null> {
  if (!projectId) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  let header: { alg?: unknown; kid?: unknown };
  let payload: {
    aud?: unknown;
    iss?: unknown;
    sub?: unknown;
    exp?: unknown;
    iat?: unknown;
    auth_time?: unknown;
  };
  try {
    header = JSON.parse(decodeBase64Url(headerB64).toString('utf8')) as typeof header;
    payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8')) as typeof payload;
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    payload.aud !== projectId ||
    payload.iss !== `https://securetoken.google.com/${projectId}` ||
    typeof payload.sub !== 'string' ||
    !payload.sub ||
    payload.sub.length > 128 ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300
  ) {
    return null;
  }

  let certs = await getGoogleSecureTokenCerts();
  let pem = certs[header.kid];
  if (!pem) {
    certsExpiresAt = 0;
    certs = await getGoogleSecureTokenCerts();
    pem = certs[header.kid];
  }
  if (!pem) return null;

  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signature = decodeBase64Url(sigB64);
    const valid = verifier.verify(pem, signature);
    return valid ? payload.sub : null;
  } catch {
    return null;
  }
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

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanStringList(value: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxItemLen);
    if (trimmed && !out.includes(trimmed)) {
      out.push(trimmed);
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

interface SanitizedCheckIn {
  id: string;
  checkInDate: string;
  skillKey: string;
  skillType: string;
  skillTitle: string;
  whatTried: string;
  whatLearned: string;
  learningFeelings: string[];
  feelingNote: string;
  difficultiesNote: string;
  nextDirection: string;
  nextStepPlan: string;
}

interface SanitizedActiveLearning {
  skillKey: string;
  title: string;
  status: string;
  source: string;
  dateAdded: string;
  learningGoal: string;
}

interface LowQualityCheckInFlag {
  checkInId: string;
  checkInDate: string;
  skillKey: string;
  skillTitle: string;
  reason: string;
}

function assessCheckInQuality(entry: SanitizedCheckIn): LowQualityCheckInFlag | null {
  const combinedNarrative = [entry.whatTried, entry.whatLearned, entry.difficultiesNote]
    .filter(Boolean)
    .join(' ')
    .trim();

  if (!combinedNarrative) {
    return {
      checkInId: entry.id,
      checkInDate: entry.checkInDate,
      skillKey: entry.skillKey,
      skillTitle: entry.skillTitle,
      reason: 'This check-in has no written description of what was tried or encountered.',
    };
  }

  const allFieldsMeaningless =
    isMeaninglessCheckInText(entry.whatTried, { minLetters: 4 }) &&
    isMeaninglessCheckInText(entry.whatLearned, { minLetters: 4 }) &&
    isMeaninglessCheckInText(entry.difficultiesNote, { minLetters: 4 });

  if (allFieldsMeaningless) {
    return {
      checkInId: entry.id,
      checkInDate: entry.checkInDate,
      skillKey: entry.skillKey,
      skillTitle: entry.skillTitle,
      reason:
        'The note looks like repeated characters, random keyboard text, or placeholder text, so it could not be used as learning evidence.',
    };
  }

  const lettersCount = extractUnicodeLetters(combinedNarrative).length;
  const words = extractUnicodeWords(combinedNarrative).filter((w) => w.length >= 2);
  const nonLatinCompact = hasNonLatinWordScript(combinedNarrative);

  // Accept brief meaningful non-Latin/CJK notes (4+ Unicode letters) and
  // brief Latin/space-delimited notes (at least 6 letters and 2+ words, or 1 meaningful 6+ letter word).
  const isTooThin = nonLatinCompact
    ? lettersCount < 4
    : lettersCount < 6 || (words.length < 2 && lettersCount < 8);

  if (isTooThin) {
    return {
      checkInId: entry.id,
      checkInDate: entry.checkInDate,
      skillKey: entry.skillKey,
      skillTitle: entry.skillTitle,
      reason:
        'This entry is too brief to describe what you tried, so it was excluded as evidence until you add a short note.',
    };
  }

  return null;
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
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

const EVIDENCE_SCHEMA = {
  type: 'object',
  properties: {
    checkInId: { type: 'string' },
    checkInDate: { type: 'string' },
    skillKey: { type: 'string' },
    skillTitle: { type: 'string' },
    quoteOrDetail: { type: 'string' },
  },
  required: ['checkInId', 'checkInDate', 'skillKey', 'skillTitle', 'quoteOrDetail'],
};

const SOURCE_ANSWER_SCHEMA = {
  type: 'object',
  properties: {
    sourceType: {
      type: 'string',
      enum: ['profile', 'questionnaire', 'active-learning', 'check-in'],
    },
    label: { type: 'string' },
    detail: { type: 'string' },
    checkInId: { type: 'string' },
  },
  required: ['sourceType', 'label', 'detail'],
};

const PERSPECTIVE_COMPARISON_SCHEMA = {
  type: 'object',
  properties: {
    alignment: {
      type: 'string',
      enum: ['consistent', 'possibly-changing', 'not-enough-evidence'],
    },
    topicOrArea: { type: 'string' },
    whatStudentExplicitlySaid: { type: 'string' },
    tentativeObservation: { type: 'string' },
    possibleNextExperiment: { type: 'string' },
    sourceAnswers: {
      type: 'array',
      items: SOURCE_ANSWER_SCHEMA,
    },
  },
  required: [
    'alignment',
    'topicOrArea',
    'whatStudentExplicitlySaid',
    'tentativeObservation',
    'possibleNextExperiment',
    'sourceAnswers',
  ],
};

const PATTERN_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    analysisStatus: {
      type: 'string',
      enum: ['ready', 'first-observation', 'insufficient-history'],
    },
    headline: { type: 'string' },
    trendCautionNote: { type: 'string' },
    insufficientHistoryReason: { type: 'string' },
    requestedMoreCheckInsPrompt: { type: 'string' },
    startingPerspectiveSummary: {
      type: 'object',
      properties: {
        explicitlySaid: { type: 'string' },
        sourceLabels: {
          type: 'array',
          items: { type: 'string' },
        },
        missingNote: { type: 'string' },
      },
      required: ['explicitlySaid', 'sourceLabels'],
    },
    perspectiveComparisons: {
      type: 'array',
      items: PERSPECTIVE_COMPARISON_SCHEMA,
    },
    skillPatterns: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          skillKey: { type: 'string' },
          skillTitle: { type: 'string' },
          sourceLabel: { type: 'string' },
          observedFacts: {
            type: 'object',
            properties: {
              checkInCount: { type: 'integer' },
              dateSpan: { type: 'string' },
              reportedInterest: { type: 'string' },
              feelingsDuringLearning: { type: 'string' },
              workAttemptedSummary: { type: 'string' },
              strugglesReported: { type: 'string' },
              effortAndPacing: { type: 'string' },
            },
            required: [
              'checkInCount',
              'dateSpan',
              'reportedInterest',
              'feelingsDuringLearning',
              'workAttemptedSummary',
              'strugglesReported',
              'effortAndPacing',
            ],
          },
          patternInterpretation: { type: 'string' },
          evidence: {
            type: 'array',
            items: EVIDENCE_SCHEMA,
          },
        },
        required: [
          'skillKey',
          'skillTitle',
          'sourceLabel',
          'observedFacts',
          'patternInterpretation',
          'evidence',
        ],
      },
    },
    alternativeExplanations: {
      type: 'array',
      items: { type: 'string' },
    },
    nextStepSuggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          actionType: {
            type: 'string',
            enum: [
              'continue',
              'try-different-method',
              'attempt-related-task',
              'pause',
              'explore-another-skill',
            ],
          },
          actionLabel: { type: 'string' },
          targetSkillTitle: { type: 'string' },
          suggestion: { type: 'string' },
          whyFromHistory: { type: 'string' },
          evidence: {
            type: 'array',
            items: EVIDENCE_SCHEMA,
          },
        },
        required: [
          'actionType',
          'actionLabel',
          'targetSkillTitle',
          'suggestion',
          'whyFromHistory',
          'evidence',
        ],
      },
    },
    additionalEntriesNeedingClarification: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          checkInId: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['checkInId', 'reason'],
      },
    },
  },
  required: [
    'analysisStatus',
    'headline',
    'startingPerspectiveSummary',
    'perspectiveComparisons',
    'skillPatterns',
    'alternativeExplanations',
    'nextStepSuggestions',
  ],
};

const ACTION_LABELS: Record<string, string> = {
  continue: 'Continue',
  'try-different-method': 'Try a different learning method',
  'attempt-related-task': 'Attempt a related task',
  pause: 'Pause',
  'explore-another-skill': 'Explore another skill',
};

const ALIGNMENT_LABELS: Record<string, string> = {
  consistent: 'Seems consistent',
  'possibly-changing': 'Possibly changing',
  'not-enough-evidence': 'Not enough evidence yet',
};

const DEFAULT_CAUTION_NOTE =
  'This review compares only your own starting answers (profile and “Interests & About Myself”) with your saved Active Learnings and dated check-ins. The initial questionnaire is only a starting perspective—never a test result or permanent label. It is not a diagnosis, personality type, measure of innate talent, career-fit score, or neuropsychology claim, and a single mood report, check-in, or slow week is never treated as a conclusion about you.';

const DEFAULT_ALTERNATIVE_EXPLANATIONS = [
  'Task difficulty or unclear starting steps can make a topic feel heavy even when your underlying interest is real.',
  'Limited weekly time or competing coursework can create uneven pacing without reflecting capability.',
  'Unfamiliar setup/tools or a learning resource style that does not match your preference can slow early momentum.',
];

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function handleLearningPatterns(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  // Enforce authenticated caller via Firebase ID token so analysis is strictly per-student
  const authHeader = req.headers.authorization || req.headers.Authorization;
  const bearerRaw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  const idToken =
    typeof bearerRaw === 'string' && bearerRaw.startsWith('Bearer ')
      ? bearerRaw.slice(7).trim()
      : '';

  if (!idToken) {
    res.status(401).json({
      error: 'Please sign in to review your learning patterns.',
    });
    return;
  }

  const projectId = getFirebaseProjectId();
  let verifiedUid: string | null = null;
  try {
    verifiedUid = await verifyFirebaseIdToken(idToken, projectId);
  } catch (err) {
    console.error('Firebase token verification check failed:', err);
    res.status(503).json({
      error: 'Could not verify your sign-in session right now. Please try again in a moment.',
    });
    return;
  }

  if (!verifiedUid) {
    res.status(401).json({
      error: 'Your sign-in session could not be verified or has expired. Refresh or sign in again.',
    });
    return;
  }

  const clientIp = getClientIp(req);
  if (!checkRateLimit(`learning-patterns:${verifiedUid}:${clientIp}`)) {
    res.status(429).json({
      error:
        'You have run several pattern reviews in a short time. Wait a few minutes before running another review.',
    });
    return;
  }

  const parsedBody = readJsonBody(req);
  if (!parsedBody.ok) {
    res.status(parsedBody.status).json({ error: parsedBody.error });
    return;
  }

  const rawBody = parsedBody.body;
  if (
    typeof rawBody.accountUid === 'string' &&
    rawBody.accountUid.trim() &&
    rawBody.accountUid.trim() !== verifiedUid
  ) {
    res.status(403).json({
      error: 'Account mismatch: you can only review records belonging to your own signed-in account.',
    });
    return;
  }

  // Build strictly non-PII payload containing ONLY the signed-in student's saved data
  const rawProfile =
    rawBody.profile && typeof rawBody.profile === 'object' && !Array.isArray(rawBody.profile)
      ? (rawBody.profile as Record<string, unknown>)
      : null;

  const sanitizedProfile = rawProfile
    ? {
        courseOrDegree: cleanText(rawProfile.courseOrDegree, 80),
        disciplineOrBranch: cleanText(rawProfile.disciplineOrBranch, 80),
        yearOfStudy: cleanText(rawProfile.yearOfStudy, 40),
        curiousTopics: cleanText(rawProfile.curiousTopics, 400),
        selectedPaths: cleanStringList(rawProfile.selectedPaths, 5, 40),
        weeklyTime: cleanText(rawProfile.weeklyTime, 40),
      }
    : null;

  const rawInterests =
    rawBody.interests && typeof rawBody.interests === 'object' && !Array.isArray(rawBody.interests)
      ? (rawBody.interests as Record<string, unknown>)
      : null;

  const sanitizedInterests = rawInterests
    ? {
        topicsToExplore: cleanText(rawInterests.topicsToExplore, 500),
        activityTypesToTry: cleanStringList(rawInterests.activityTypesToTry, 8, 60),
        startingStyle: cleanText(rawInterests.startingStyle, 60),
        makesLearningEasier: cleanStringList(rawInterests.makesLearningEasier, 6, 60),
        makesLearningHarder: cleanStringList(rawInterests.makesLearningHarder, 6, 60),
        learningContextNote: cleanText(rawInterests.learningContextNote, 500),
      }
    : null;

  const rawActiveLearnings = Array.isArray(rawBody.activeLearnings)
    ? rawBody.activeLearnings.slice(0, 50)
    : [];

  const sanitizedActiveLearnings: SanitizedActiveLearning[] = [];
  for (const item of rawActiveLearnings) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = cleanText(obj.title, 120);
    const skillKey = cleanText(obj.skillKey, 160);
    if (!title || !skillKey) continue;
    sanitizedActiveLearnings.push({
      skillKey,
      title,
      status: cleanText(obj.status, 30) || 'active',
      source: cleanText(obj.source, 40) || 'active-learnings',
      dateAdded: cleanText(obj.dateAdded, 10),
      learningGoal: cleanText(obj.learningGoal, 400),
    });
  }

  const rawCheckIns = Array.isArray(rawBody.checkIns) ? rawBody.checkIns.slice(0, 60) : [];
  const sanitizedCheckIns: SanitizedCheckIn[] = [];
  for (const entry of rawCheckIns) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const id = cleanText(obj.id, 128);
    const skillKey = cleanText(obj.skillKey, 160);
    const skillTitle = cleanText(obj.skillTitle, 120);
    const checkInDate = cleanText(obj.checkInDate, 10);
    if (!id || !skillKey || !skillTitle) continue;
    sanitizedCheckIns.push({
      id,
      checkInDate: /^\d{4}-\d{2}-\d{2}$/.test(checkInDate) ? checkInDate : 'unknown-date',
      skillKey,
      skillType: cleanText(obj.skillType, 30),
      skillTitle,
      whatTried: cleanText(obj.whatTried, 1200),
      whatLearned: cleanText(obj.whatLearned, 1200),
      learningFeelings: cleanStringList(obj.learningFeelings, 7, 40),
      feelingNote: cleanText(obj.feelingNote, 600),
      difficultiesNote: cleanText(obj.difficultiesNote, 1200),
      nextDirection: cleanText(obj.nextDirection, 40),
      nextStepPlan: cleanText(obj.nextStepPlan, 600),
    });
  }

  const studentCorrectionNote = cleanText(rawBody.studentCorrectionNote, 600);

  // Separate usable check-ins from empty/low-quality entries before analysis
  const usableCheckIns: SanitizedCheckIn[] = [];
  const lowQualityFlags: LowQualityCheckInFlag[] = [];
  const checkInById = new Map<string, SanitizedCheckIn>();

  for (const entry of sanitizedCheckIns) {
    checkInById.set(entry.id, entry);
    const flag = assessCheckInQuality(entry);
    if (flag) {
      lowQualityFlags.push(flag);
    } else {
      usableCheckIns.push(entry);
    }
  }

  const usableCheckInById = new Map(usableCheckIns.map((c) => [c.id, c]));
  const activeCount = sanitizedActiveLearnings.filter(
    (s) => s.status === 'active' || s.status === 'exploring',
  ).length;

  const hasProfileData = Boolean(
    sanitizedProfile &&
      (sanitizedProfile.courseOrDegree ||
        sanitizedProfile.disciplineOrBranch ||
        sanitizedProfile.curiousTopics ||
        sanitizedProfile.selectedPaths.length > 0),
  );
  const hasProfileInterests = Boolean(
    sanitizedProfile &&
      (sanitizedProfile.curiousTopics || sanitizedProfile.selectedPaths.length > 0),
  );
  const hasInterestsData = Boolean(
    sanitizedInterests &&
      (sanitizedInterests.topicsToExplore ||
        sanitizedInterests.activityTypesToTry.length > 0 ||
        sanitizedInterests.startingStyle ||
        sanitizedInterests.makesLearningEasier.length > 0 ||
        sanitizedInterests.makesLearningHarder.length > 0 ||
        sanitizedInterests.learningContextNote),
  );

  // Build explicit missing-context notes so missing answers are never invented
  const missingContextNotes: string[] = [];
  if (!sanitizedProfile || !hasProfileData) {
    missingContextNotes.push(
      'Profile data (education context, curious topics, and selected paths) is not saved yet.',
    );
  } else {
    if (!sanitizedProfile.curiousTopics) {
      missingContextNotes.push('Profile curious topics are currently blank.');
    }
    if (sanitizedProfile.selectedPaths.length === 0) {
      missingContextNotes.push('No selected paths are saved in your profile yet.');
    }
  }
  if (!hasInterestsData) {
    missingContextNotes.push(
      'Your “Interests & About Myself” questionnaire has not been filled in yet, so this review cannot compare check-ins against those starting answers.',
    );
  }
  if (sanitizedActiveLearnings.length === 0) {
    missingContextNotes.push('No skills are currently listed in Active Learnings.');
  }

  // Only block Gemini when there are ZERO usable check-ins.
  // When there is 1 usable check-in, analyze it honestly as a "first-observation" (no trend claim).
  if (usableCheckIns.length === 0) {
    res.json({
      review: {
        status: 'insufficient-history',
        generatedAt: new Date().toISOString(),
        headline: 'No usable check-ins yet to compare with your starting answers.',
        insufficientHistoryReason:
          sanitizedCheckIns.length > 0
            ? `You have ${sanitizedCheckIns.length} saved ${sanitizedCheckIns.length === 1 ? 'check-in' : 'check-ins'}, but ${sanitizedCheckIns.length === 1 ? 'it needs' : 'they need'} a clearer description of what you tried before ${sanitizedCheckIns.length === 1 ? 'it' : 'they'} can be used as evidence.`
            : 'You do not have any dated skill check-ins recorded yet. Starting answers or Active Learnings alone are not enough to analyze how your learning is going.',
        requestedMoreCheckInsPrompt:
          'Save your first clear dated check-in describing what you tried, what you learned, any struggles, and how it felt—then run Review my learning patterns for a first observation.',
        missingContextNotes,
        dataScopeSummary: {
          usableCheckInsCount: 0,
          flaggedLowQualityCount: lowQualityFlags.length,
          activeLearningsCount: activeCount,
          analyzedSkillCount: 0,
          usedProfile: hasProfileData,
          usedInterests: hasInterestsData,
        },
        skillPatterns: [],
        perspectiveComparisons: [],
        alternativeExplanations: [],
        nextStepSuggestions: [],
        entriesNeedingClarification: lowQualityFlags,
        cautionBoundariesNote: DEFAULT_CAUTION_NOTE,
      },
    });
    return;
  }

  const isFirstObservationOnly = usableCheckIns.length === 1;

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Server-side AI review is not configured yet (missing GEMINI_API_KEY). Your saved data is intact.',
    });
    return;
  }

  const systemInstruction = [
    'You are a careful, grounded learning reflection assistant inside Kalvi Via helping ONE college student compare their own starting perspective with their later learning history.',
    'You receive: profile (education, curiousTopics, selectedPaths, weeklyTime), interests ("Interests & About Myself" answers), activeLearnings, usableCheckIns, excludedLowQualityEntries, missingContextNotes, and analysisMode ("first-observation" when exactly 1 usable check-in exists, or "multi-checkin" when 2+ usable check-ins exist).',
    'Strict evidence and safety boundaries:',
    '1. STARTING PERSPECTIVE VS. LATER CHECK-INS: Treat profile interests/selected paths and “Interests & About Myself” answers strictly as the student’s starting perspective—NEVER as a test result, diagnosis, or permanent label. Compare them cautiously against usableCheckIns (what they tried, what they learned, struggles, and feelings during those activities).',
    '2. THREE-PART TRACEABLE COMPARISONS (perspectiveComparisons): Produce 2 to 4 comparison items (1 to 3 in first-observation mode) noting where starting answers and later check-ins appear "consistent", "possibly-changing", or "not-enough-evidence". Every item MUST clearly separate:',
    '   - whatStudentExplicitlySaid: strict facts/quotes from the student’s saved answers or check-in(s).',
    '   - tentativeObservation: cautious AI interpretation (use hedged words like "may", "appears", "worth checking").',
    '   - possibleNextExperiment: ONE small, optional experiment the student can choose to test next.',
    '   - sourceAnswers: exact references to which saved answers informed this item (sourceType in: "profile", "questionnaire", "active-learning", "check-in"). For sourceType "check-in", include the exact checkInId from usableCheckIns. NEVER fabricate a sourceType that is missing or null in the input.',
    '3. MISSING DATA: Never invent missing profile, questionnaire, or check-in details. If profile or questionnaire data is missing (check missingContextNotes), explicitly state what is missing in startingPerspectiveSummary.missingNote and mark comparisons needing that data as "not-enough-evidence".',
    '4. FIRST OBSERVATION MODE (when analysisMode is "first-observation"): Set analysisStatus to "first-observation". Analyze the single usable check-in cautiously as an initial first observation alongside starting answers, and explicitly state in trendCautionNote that there is only 1 check-in so there is NOT enough history to identify a trend yet.',
    '5. MULTI-CHECK-IN MODE (when analysisMode is "multi-checkin"): Set analysisStatus to "ready". Note in trendCautionNote that comparisons across check-ins may become more useful over time but remain tentative.',
    '6. ACTIVE SKILLS & CITATIONS: Summarize observedFacts strictly from usableCheckIns for each checked-in skill, keeping patternInterpretation separate as tentative interpretation. Every item in skillPatterns and nextStepSuggestions MUST cite real checkInId values from usableCheckIns.',
    '7. NEXT STEPS: Offer 1 to 3 realistic optional experiments/next steps (actionType from: continue, try-different-method, attempt-related-task, pause, explore-another-skill). Explain why each follows from the student’s own answers and history. Never imply Active Learnings were automatically changed.',
    '8. ALTERNATIVE EXPLANATIONS: Always include 2 to 4 grounded alternative explanations (e.g., task difficulty, limited weekly time, unfamiliar tools, or learning method mismatch).',
    '9. LOW-QUALITY ENTRIES: Never use excludedLowQualityEntries as evidence; list any additional vague entries found in usableCheckIns under additionalEntriesNeedingClarification.',
    '10. PROHIBITED CLAIMS: NEVER diagnose conditions, assign personality types, infer innate talent or lack of ability, produce career-fit scores/percentages, rank skills, or claim scientific/neuropsychological validation. NEVER treat a single mood report, check-in, or slow week as a conclusion about the student.',
    '11. Output ONLY valid JSON matching the requested schema.',
  ].join('\n');

  const geminiPayload = {
    analysisMode: isFirstObservationOnly ? 'first-observation' : 'multi-checkin',
    profile: sanitizedProfile,
    interests: sanitizedInterests,
    missingContextNotes,
    activeLearnings: sanitizedActiveLearnings,
    usableCheckIns,
    excludedLowQualityEntries: lowQualityFlags.map((f) => ({
      checkInId: f.checkInId,
      checkInDate: f.checkInDate,
      skillKey: f.skillKey,
      skillTitle: f.skillTitle,
      reason: f.reason,
    })),
    ...(studentCorrectionNote ? { studentCorrectionNote } : {}),
  };

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Analyze this student's own starting perspective and dated learning check-ins, clearly distinguishing what the student explicitly said, what you tentatively notice, and optional next experiments:\n${JSON.stringify(geminiPayload)}`,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: PATTERN_ANALYSIS_SCHEMA,
      },
      store: false,
    });

    const parsed = extractJsonObject(interaction.output_text ?? '');
    if (!parsed || typeof parsed.headline !== 'string') {
      res.status(502).json({
        error:
          'Could not read a valid pattern summary from the AI response. Your saved data is unchanged—please try again.',
      });
      return;
    }

    const resolveCitations = (rawEvidence: unknown) => {
      if (!Array.isArray(rawEvidence)) return [];
      const out: Array<{
        checkInId: string;
        checkInDate: string;
        skillKey: string;
        skillTitle: string;
        quoteOrDetail: string;
      }> = [];
      const seenIds = new Set<string>();
      for (const item of rawEvidence) {
        if (!item || typeof item !== 'object') continue;
        const e = item as Record<string, unknown>;
        const rawId = cleanText(e.checkInId, 128);
        const real = usableCheckInById.get(rawId);
        if (!real || seenIds.has(real.id)) continue;
        seenIds.add(real.id);
        const quoteOrDetail = cleanText(e.quoteOrDetail, 260) || real.whatTried.slice(0, 180);
        out.push({
          checkInId: real.id,
          checkInDate: real.checkInDate,
          skillKey: real.skillKey,
          skillTitle: real.skillTitle,
          quoteOrDetail,
        });
        if (out.length >= 6) break;
      }
      return out;
    };

    // Merge server-flagged low-quality entries + any additional clarification notices from model
    const clarifyMap = new Map<string, LowQualityCheckInFlag>();
    for (const flag of lowQualityFlags) {
      clarifyMap.set(flag.checkInId, flag);
    }
    if (Array.isArray(parsed.additionalEntriesNeedingClarification)) {
      for (const item of parsed.additionalEntriesNeedingClarification) {
        if (!item || typeof item !== 'object') continue;
        const e = item as Record<string, unknown>;
        const cid = cleanText(e.checkInId, 128);
        const real = checkInById.get(cid);
        if (!real || clarifyMap.has(cid)) continue;
        const reason = cleanText(e.reason, 260);
        if (!reason) continue;
        clarifyMap.set(cid, {
          checkInId: real.id,
          checkInDate: real.checkInDate,
          skillKey: real.skillKey,
          skillTitle: real.skillTitle,
          reason,
        });
      }
    }
    const entriesNeedingClarification = Array.from(clarifyMap.values());

    const resolveSourceAnswers = (rawSources: unknown) => {
      if (!Array.isArray(rawSources)) return [];
      const out: Array<{
        sourceType: 'profile' | 'questionnaire' | 'active-learning' | 'check-in';
        label: string;
        detail: string;
        checkInId?: string;
        checkInDate?: string;
        skillKey?: string;
        skillTitle?: string;
      }> = [];
      const seen = new Set<string>();
      for (const item of rawSources) {
        if (!item || typeof item !== 'object') continue;
        const s = item as Record<string, unknown>;
        const rawType = cleanText(s.sourceType, 30);
        const detail = cleanText(s.detail, 260);
        if (!detail) continue;

        if (rawType === 'check-in') {
          const cid = cleanText(s.checkInId, 128);
          const real = usableCheckInById.get(cid);
          if (!real) continue;
          const dedupeKey = `check-in:${real.id}:${detail.slice(0, 40)}`;
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);
          out.push({
            sourceType: 'check-in',
            label: cleanText(s.label, 80) || `Check-in (${real.checkInDate} · ${real.skillTitle})`,
            detail,
            checkInId: real.id,
            checkInDate: real.checkInDate,
            skillKey: real.skillKey,
            skillTitle: real.skillTitle,
          });
        } else if (rawType === 'profile') {
          if (!hasProfileData) continue;
          const label = cleanText(s.label, 80) || 'Profile';
          const dedupeKey = `profile:${label}:${detail.slice(0, 40)}`;
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);
          out.push({ sourceType: 'profile', label, detail });
        } else if (rawType === 'questionnaire') {
          if (!hasInterestsData) continue;
          const label = cleanText(s.label, 80) || 'Interests & About Myself';
          const dedupeKey = `questionnaire:${label}:${detail.slice(0, 40)}`;
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);
          out.push({ sourceType: 'questionnaire', label, detail });
        } else if (rawType === 'active-learning') {
          if (sanitizedActiveLearnings.length === 0) continue;
          const label = cleanText(s.label, 80) || 'Active Learnings';
          const dedupeKey = `active-learning:${label}:${detail.slice(0, 40)}`;
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);
          out.push({ sourceType: 'active-learning', label, detail });
        }
        if (out.length >= 6) break;
      }
      return out;
    };

    const status: 'insufficient-history' | 'first-observation' | 'ready' =
      parsed.analysisStatus === 'insufficient-history'
        ? 'insufficient-history'
        : isFirstObservationOnly || parsed.analysisStatus === 'first-observation'
          ? 'first-observation'
          : 'ready';

    if (status === 'insufficient-history') {
      res.json({
        review: {
          status: 'insufficient-history',
          generatedAt: new Date().toISOString(),
          headline:
            cleanText(parsed.headline, 220) ||
            'Not enough clear history yet to identify reliable patterns.',
          insufficientHistoryReason:
            cleanText(parsed.insufficientHistoryReason, 500) ||
            'Your saved notes do not yet contain enough specific detail to form a grounded observation.',
          requestedMoreCheckInsPrompt:
            cleanText(parsed.requestedMoreCheckInsPrompt, 400) ||
            'Please add a clear dated check-in describing what you tried and what felt clear or tricky, then review again.',
          missingContextNotes,
          dataScopeSummary: {
            usableCheckInsCount: usableCheckIns.length,
            flaggedLowQualityCount: entriesNeedingClarification.length,
            activeLearningsCount: activeCount,
            analyzedSkillCount: new Set(usableCheckIns.map((c) => c.skillKey)).size,
            usedProfile: hasProfileData,
            usedInterests: hasInterestsData,
          },
          skillPatterns: [],
          perspectiveComparisons: [],
          alternativeExplanations: [],
          nextStepSuggestions: [],
          entriesNeedingClarification,
          cautionBoundariesNote: DEFAULT_CAUTION_NOTE,
        },
      });
      return;
    }

    const rawStart =
      parsed.startingPerspectiveSummary && typeof parsed.startingPerspectiveSummary === 'object'
        ? (parsed.startingPerspectiveSummary as Record<string, unknown>)
        : null;

    const fallbackSourceLabels: string[] = [];
    if (hasProfileData) fallbackSourceLabels.push('Profile');
    if (hasInterestsData) fallbackSourceLabels.push('Interests & About Myself');

    const startingPerspectiveSummary = {
      explicitlySaid:
        rawStart && typeof rawStart.explicitlySaid === 'string' && rawStart.explicitlySaid.trim()
          ? cleanText(rawStart.explicitlySaid, 700)
          : hasProfileInterests || hasInterestsData
            ? 'See your saved profile interests, selected paths, and “Interests & About Myself” answers below.'
            : 'No starting profile interests or “Interests & About Myself” answers are saved yet.',
      sourceLabels:
        rawStart && Array.isArray(rawStart.sourceLabels)
          ? cleanStringList(rawStart.sourceLabels, 6, 60).filter((l) => l.length > 0)
          : fallbackSourceLabels,
      ...(missingContextNotes.length > 0
        ? {
            missingNote:
              (rawStart && cleanText(rawStart.missingNote, 400)) || missingContextNotes.join(' '),
          }
        : {}),
    };

    const perspectiveComparisons = Array.isArray(parsed.perspectiveComparisons)
      ? parsed.perspectiveComparisons
          .slice(0, 5)
          .map((entry, idx) => {
            if (!entry || typeof entry !== 'object') return null;
            const e = entry as Record<string, unknown>;
            const rawAlign = cleanText(e.alignment, 40);
            const alignment: 'consistent' | 'possibly-changing' | 'not-enough-evidence' =
              rawAlign === 'consistent' ||
              rawAlign === 'possibly-changing' ||
              rawAlign === 'not-enough-evidence'
                ? rawAlign
                : 'not-enough-evidence';
            const topicOrArea = cleanText(e.topicOrArea, 120);
            const whatStudentExplicitlySaid = cleanText(e.whatStudentExplicitlySaid, 500);
            const tentativeObservation = cleanText(e.tentativeObservation, 500);
            const possibleNextExperiment = cleanText(e.possibleNextExperiment, 400);
            if (!topicOrArea || !whatStudentExplicitlySaid || !tentativeObservation) return null;
            return {
              id: `obs-${idx + 1}`,
              alignment,
              alignmentLabel: ALIGNMENT_LABELS[alignment],
              topicOrArea,
              whatStudentExplicitlySaid,
              tentativeObservation,
              possibleNextExperiment:
                possibleNextExperiment ||
                'Try one small follow-up session and record how it felt in your next check-in.',
              sourceAnswers: resolveSourceAnswers(e.sourceAnswers),
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
      : [];

    const skillPatterns = Array.isArray(parsed.skillPatterns)
      ? parsed.skillPatterns
          .slice(0, 12)
          .map((entry) => {
            if (!entry || typeof entry !== 'object') return null;
            const e = entry as Record<string, unknown>;
            const obs =
              e.observedFacts && typeof e.observedFacts === 'object'
                ? (e.observedFacts as Record<string, unknown>)
                : null;
            const skillTitle = cleanText(e.skillTitle, 120);
            const skillKey = cleanText(e.skillKey, 160);
            if (!skillTitle || !skillKey || !obs) return null;

            const evidence = resolveCitations(e.evidence);
            return {
              skillKey,
              skillTitle,
              sourceLabel: cleanText(e.sourceLabel, 60) || 'Skill history',
              observedFacts: {
                checkInCount:
                  typeof obs.checkInCount === 'number' && obs.checkInCount >= 0
                    ? Math.round(obs.checkInCount)
                    : evidence.length,
                dateSpan: cleanText(obs.dateSpan, 80) || 'Dates in check-ins',
                reportedInterest: cleanText(obs.reportedInterest, 400) || 'Not stated explicitly',
                feelingsDuringLearning:
                  cleanText(obs.feelingsDuringLearning, 400) || 'No feelings logged',
                workAttemptedSummary:
                  cleanText(obs.workAttemptedSummary, 500) || 'See cited check-ins',
                strugglesReported:
                  cleanText(obs.strugglesReported, 500) || 'No difficulties logged',
                effortAndPacing:
                  cleanText(obs.effortAndPacing, 400) || 'Based on saved check-in dates',
              },
              patternInterpretation:
                cleanText(e.patternInterpretation, 600) ||
                'Not enough longitudinal detail yet for a strong interpretation.',
              evidence,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
      : [];

    const alternativeExplanations = cleanStringList(parsed.alternativeExplanations, 5, 300);

    const nextStepSuggestions = Array.isArray(parsed.nextStepSuggestions)
      ? parsed.nextStepSuggestions
          .slice(0, 3)
          .map((entry, idx) => {
            if (!entry || typeof entry !== 'object') return null;
            const e = entry as Record<string, unknown>;
            const rawAction = cleanText(e.actionType, 40);
            const actionType = rawAction in ACTION_LABELS ? rawAction : 'continue';
            const targetSkillTitle = cleanText(e.targetSkillTitle, 120);
            const suggestion = cleanText(e.suggestion, 400);
            const whyFromHistory = cleanText(e.whyFromHistory, 500);
            if (!targetSkillTitle || !suggestion || !whyFromHistory) return null;
            return {
              id: `step-${idx + 1}`,
              actionType,
              actionLabel: cleanText(e.actionLabel, 60) || ACTION_LABELS[actionType],
              targetSkillTitle,
              suggestion,
              whyFromHistory,
              evidence: resolveCitations(e.evidence),
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
      : [];

    const trendCautionNote = isFirstObservationOnly
      ? cleanText(parsed.trendCautionNote, 360) ||
        'This is based on only 1 usable check-in—a first observation only. There is not enough history yet to identify a trend.'
      : cleanText(parsed.trendCautionNote, 360) ||
        'These comparisons are based on your saved entries so far. As you add more check-ins over time, comparisons may become more useful, but they remain tentative.';

    res.json({
      review: {
        status,
        generatedAt: new Date().toISOString(),
        headline:
          cleanText(parsed.headline, 240) ||
          (isFirstObservationOnly
            ? 'First observation from your starting answers and initial check-in.'
            : 'Tentative comparison of your starting answers and saved check-ins.'),
        trendCautionNote,
        missingContextNotes,
        startingPerspectiveSummary,
        perspectiveComparisons,
        dataScopeSummary: {
          usableCheckInsCount: usableCheckIns.length,
          flaggedLowQualityCount: entriesNeedingClarification.length,
          activeLearningsCount: activeCount,
          analyzedSkillCount:
            skillPatterns.length > 0
              ? skillPatterns.length
              : new Set(usableCheckIns.map((c) => c.skillKey)).size,
          usedProfile: hasProfileData,
          usedInterests: hasInterestsData,
        },
        skillPatterns,
        alternativeExplanations:
          alternativeExplanations.length > 0
            ? alternativeExplanations
            : DEFAULT_ALTERNATIVE_EXPLANATIONS,
        nextStepSuggestions,
        entriesNeedingClarification,
        cautionBoundariesNote: DEFAULT_CAUTION_NOTE,
      },
    });
  } catch (error) {
    const errObj = error as { status?: number; message?: string };
    const errStatus = errObj?.status;
    if (errStatus === 429) {
      res.status(429).json({
        error:
          'The AI review service reached a rate or quota limit right now. Your saved data is unchanged—try again shortly.',
      });
      return;
    }
    if (errStatus === 401 || errStatus === 403) {
      res.status(502).json({
        error:
          'The server-side AI request was denied. Check GEMINI_API_KEY in server secrets. Your saved data is unchanged.',
      });
      return;
    }
    console.error('Learning patterns analysis failed:', errObj?.message || error);
    res.status(502).json({
      error:
        'Could not complete your learning patterns review right now. Your saved check-ins and Active Learnings remain unchanged.',
    });
  }
}
