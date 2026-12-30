import type { EntryStatus, ReflectionFields } from '../types';

/* Synchronized verbatim with firebase-blueprint.json and firestore.rules */
export const FIELD_LIMITS = {
  whatITried: 1200,
  whatFeltClearOrTricky: 1200,
  nextCuriosity: 600,
  pathTitleSnapshot: 80,
  activityTitleSnapshot: 120,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export interface ValidationErrors {
  whatITried?: string;
  whatFeltClearOrTricky?: string;
  nextCuriosity?: string;
}

export function validateReflectionFields(
  fields: ReflectionFields,
  targetStatus: EntryStatus,
): ValidationErrors {
  const errors: ValidationErrors = {};
  const tried = fields.whatITried.trim();
  const felt = fields.whatFeltClearOrTricky.trim();
  const next = fields.nextCuriosity.trim();

  if (targetStatus === 'completed' && tried.length === 0) {
    errors.whatITried =
      'Add a short note on what you tried before saving as completed, or use Save draft.';
  } else if (tried.length > FIELD_LIMITS.whatITried) {
    errors.whatITried = `Please keep this note under ${FIELD_LIMITS.whatITried} characters.`;
  }

  if (felt.length > FIELD_LIMITS.whatFeltClearOrTricky) {
    errors.whatFeltClearOrTricky = `Please keep this note under ${FIELD_LIMITS.whatFeltClearOrTricky} characters.`;
  }

  if (next.length > FIELD_LIMITS.nextCuriosity) {
    errors.nextCuriosity = `Please keep this note under ${FIELD_LIMITS.nextCuriosity} characters.`;
  }

  return errors;
}

export function normalizeFields(fields: ReflectionFields): ReflectionFields {
  return {
    whatITried: fields.whatITried.trim().slice(0, FIELD_LIMITS.whatITried),
    whatFeltClearOrTricky: fields.whatFeltClearOrTricky
      .trim()
      .slice(0, FIELD_LIMITS.whatFeltClearOrTricky),
    nextCuriosity: fields.nextCuriosity.trim().slice(0, FIELD_LIMITS.nextCuriosity),
  };
}

export function fieldsEqual(a: ReflectionFields, b: ReflectionFields): boolean {
  return (
    a.whatITried === b.whatITried &&
    a.whatFeltClearOrTricky === b.whatFeltClearOrTricky &&
    a.nextCuriosity === b.nextCuriosity
  );
}

/* Session-only draft persistence (never touches Firestore until explicit Save click) */
const SESSION_PREFIX = 'exploration_notes_draft_v1:';

export function readSessionDraft(key: string): ReflectionFields | null {
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ReflectionFields>;
    return {
      whatITried: typeof parsed.whatITried === 'string' ? parsed.whatITried : '',
      whatFeltClearOrTricky:
        typeof parsed.whatFeltClearOrTricky === 'string' ? parsed.whatFeltClearOrTricky : '',
      nextCuriosity: typeof parsed.nextCuriosity === 'string' ? parsed.nextCuriosity : '',
    };
  } catch {
    return null;
  }
}

export function writeSessionDraft(key: string, fields: ReflectionFields): void {
  try {
    const isEmpty =
      fields.whatITried.trim().length === 0 &&
      fields.whatFeltClearOrTricky.trim().length === 0 &&
      fields.nextCuriosity.trim().length === 0;
    if (isEmpty) {
      window.sessionStorage.removeItem(`${SESSION_PREFIX}${key}`);
      return;
    }
    window.sessionStorage.setItem(`${SESSION_PREFIX}${key}`, JSON.stringify(fields));
  } catch {
    /* Ignore storage quota errors in restricted browsing modes */
  }
}

export function clearSessionDraft(key: string): void {
  try {
    window.sessionStorage.removeItem(`${SESSION_PREFIX}${key}`);
  } catch {
    /* Ignore */
  }
}

export function clearAllSessionDrafts(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(SESSION_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    /* Ignore */
  }
}

export function hasAnySessionDraft(): boolean {
  try {
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(SESSION_PREFIX)) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function formatEntryDate(
  timestamp: { toDate?: () => Date } | null | undefined,
): string {
  if (!timestamp || typeof timestamp.toDate !== 'function') {
    return 'Just saved';
  }
  const date = timestamp.toDate();
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function parseFriendlyError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error);
  let detail = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed.error) detail = parsed.error;
  } catch {
    /* Not JSON */
  }

  const lower = detail.toLowerCase();
  if (lower.includes('quota exceeded')) {
    return 'Daily database quota has been reached. Quota resets the next day (midnight Pacific). Your text is still on this page so you can retry later.';
  }
  if (lower.includes('offline') || lower.includes('network')) {
    return 'Couldn’t reach the server right now. Check your connection and try again—your text is still on this page.';
  }
  if (lower.includes('permission') || lower.includes('insufficient')) {
    return 'We couldn’t save because your session may have expired or your email isn’t verified yet. Your text is still on this page.';
  }
  return fallback;
}
