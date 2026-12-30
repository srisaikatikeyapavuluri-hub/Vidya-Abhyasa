import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  ProfileLinkFields,
  ProfileLinkPlatform,
  ProfileLinkRecord,
  ProfileLinkVisibility,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

/* Synchronized verbatim with firebase-blueprint.json and firestore.rules */
export const PROFILE_LINK_LIMITS = {
  labelMin: 1,
  labelMax: 40,
  urlMin: 12,
  urlMax: 300,
} as const;

const GENERAL_HTTPS_PATTERN = /^https:\/\/[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(\/[^\s]*)?$/;
const LINKEDIN_PROFILE_PATTERN =
  /^https:\/\/([a-zA-Z0-9-]+\.)?linkedin\.com\/(in|pub)\/[a-zA-Z0-9._%-]+\/?(\?[^\s]*)?$/;
const X_PROFILE_PATTERN = /^https:\/\/(www\.)?(x\.com|twitter\.com)\/[a-zA-Z0-9_]{1,30}\/?(\?[^\s]*)?$/;
const INSTAGRAM_PROFILE_PATTERN =
  /^https:\/\/(www\.)?instagram\.com\/[a-zA-Z0-9._]{1,40}\/?(\?[^\s]*)?$/;

const ALLOWED_PLATFORMS = new Set<string>(['linkedin', 'x', 'instagram', 'other']);
const ALLOWED_VISIBILITIES = new Set<string>(['private', 'signed-in']);

export interface PlatformOptionMeta {
  id: ProfileLinkPlatform;
  defaultLabel: string;
  placeholder: string;
  hint: string;
}

export const PLATFORM_OPTIONS: PlatformOptionMeta[] = [
  {
    id: 'linkedin',
    defaultLabel: 'LinkedIn',
    placeholder: 'https://www.linkedin.com/in/your-handle',
    hint: 'Paste your own LinkedIn profile URL (starts with https://www.linkedin.com/in/...).',
  },
  {
    id: 'x',
    defaultLabel: 'X',
    placeholder: 'https://x.com/yourhandle',
    hint: 'Paste your own X (or twitter.com) profile URL.',
  },
  {
    id: 'instagram',
    defaultLabel: 'Instagram',
    placeholder: 'https://www.instagram.com/yourhandle',
    hint: 'Paste your own Instagram profile URL.',
  },
  {
    id: 'other',
    defaultLabel: 'Portfolio or website',
    placeholder: 'https://example.com/your-page',
    hint: 'Any other HTTPS link to your own public profile, GitHub, or portfolio.',
  },
];

export const PLATFORM_ORDER: ProfileLinkPlatform[] = ['linkedin', 'x', 'instagram', 'other'];

export function getPlatformMeta(platform: ProfileLinkPlatform): PlatformOptionMeta {
  return PLATFORM_OPTIONS.find((opt) => opt.id === platform) ?? PLATFORM_OPTIONS[3];
}

export function getVisibilityLabel(visibility: ProfileLinkVisibility): string {
  return visibility === 'signed-in' ? 'Visible to signed-in students' : 'Private (only you)';
}

export interface PlatformSearchGuide {
  id: 'linkedin' | 'x' | 'instagram' | 'youtube';
  name: string;
  howToSearch: string;
  searchTips: string[];
  whatToLookFor: string;
  buildSearchUrl: (topic: string) => string;
}

export const PLATFORM_SEARCH_GUIDES: PlatformSearchGuide[] = [
  {
    id: 'linkedin',
    name: 'LinkedIn',
    howToSearch:
      'Open LinkedIn search and filter by People or Posts to find students, researchers, or practitioners writing about this skill.',
    searchTips: [
      'Search the skill name plus a role word such as "intern", "research", "project", or "engineer".',
      'Look at recent posts explaining how someone built a small project or started out.',
      'Check if they are open to brief questions before sending a short, respectful message.',
    ],
    whatToLookFor:
      'First-hand work samples, project write-ups, or honest beginner reflections—not just job titles.',
    buildSearchUrl: (topic) => {
      const q = topic.trim();
      return q
        ? `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(q)}`
        : 'https://www.linkedin.com/search/results/people/';
    },
  },
  {
    id: 'x',
    name: 'X',
    howToSearch:
      'Open X search to browse people sharing public notes, demos, threads, or open questions about the skill.',
    searchTips: [
      'Search the skill name along with words like "learning", "project", "demo", or "thread".',
      'Check whether the person answers replies or mentions being open to DMs.',
      'Prefer specific, concrete questions about one step rather than broad career requests.',
    ],
    whatToLookFor:
      'Active learners and practitioners who explain what worked and what felt tricky in their own words.',
    buildSearchUrl: (topic) => {
      const q = topic.trim();
      return q ? `https://x.com/search?q=${encodeURIComponent(q)}&src=typed_query` : 'https://x.com/explore';
    },
  },
  {
    id: 'instagram',
    name: 'Instagram',
    howToSearch:
      'Open Instagram search/explore to find creators, study pages, clubs, or makers posting short demos about this skill.',
    searchTips: [
      'Search the skill name or related hashtags (for example, robotics, design, or coding projects).',
      'Look for bios mentioning student clubs, portfolios, or project reels rather than vague hype.',
      'Pause and verify claims independently before relying on any advice.',
    ],
    whatToLookFor:
      'Clear walkthroughs, behind-the-scenes build notes, and accounts that link to verifiable work.',
    buildSearchUrl: (topic) => {
      const tag = topic
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 40);
      return tag
        ? `https://www.instagram.com/explore/tags/${encodeURIComponent(tag)}/`
        : 'https://www.instagram.com/explore/';
    },
  },
  {
    id: 'youtube',
    name: 'YouTube',
    howToSearch:
      'Open YouTube search to find educators, practitioners, or labs publishing full walkthroughs and project demos on this skill.',
    searchTips: [
      'Search the skill name plus "beginner tutorial", "project walkthrough", or "lecture".',
      'Check the channel About page for links to their official site, repo, or public profile.',
      'Prefer creators who show working steps and clearly state limits or assumptions.',
    ],
    whatToLookFor:
      'Structured tutorials, university talks, and creators whose public work directly matches the skill.',
    buildSearchUrl: (topic) => {
      const q = topic.trim();
      return q
        ? `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
        : 'https://www.youtube.com/';
    },
  },
];

export function buildDefaultOutreachMessage(skillTitle: string, recipientName?: string): string {
  const topic = skillTitle.trim() || 'this skill';
  const greetingName = recipientName?.trim() || '[Name]';
  return `Hi ${greetingName}, I'm a student exploring ${topic} and saw your public work about it. If you ever have a couple of minutes, what is one small beginner task or resource you found most useful when starting out? No worries at all if you're busy—thanks for sharing your work!`;
}

/**
 * Validates that a URL is strictly HTTPS without embedded credentials or unsafe schemes.
 * Returns null if invalid so href attributes never receive untrusted protocols.
 */
export function getSafeHttpsUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!GENERAL_HTTPS_PATTERN.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username !== '' || parsed.password !== '') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface ProfileLinkValidationErrors {
  label?: string;
  url?: string;
  platform?: string;
  visibility?: string;
}

export function validateProfileLinkFields(fields: ProfileLinkFields): ProfileLinkValidationErrors {
  const errors: ProfileLinkValidationErrors = {};
  const label = fields.label.trim();
  const url = fields.url.trim();

  if (!ALLOWED_PLATFORMS.has(fields.platform)) {
    errors.platform = 'Choose LinkedIn, X, Instagram, or Portfolio/website.';
  }

  if (!ALLOWED_VISIBILITIES.has(fields.visibility)) {
    errors.visibility = 'Choose either Private or Visible to signed-in students.';
  }

  if (label.length < PROFILE_LINK_LIMITS.labelMin) {
    errors.label = 'Enter a short label for this link.';
  } else if (label.length > PROFILE_LINK_LIMITS.labelMax) {
    errors.label = `Keep the label under ${PROFILE_LINK_LIMITS.labelMax} characters.`;
  }

  if (!url) {
    errors.url = 'Paste your full profile URL starting with https://';
  } else if (url.length < PROFILE_LINK_LIMITS.urlMin || url.length > PROFILE_LINK_LIMITS.urlMax) {
    errors.url = `Enter an HTTPS URL between ${PROFILE_LINK_LIMITS.urlMin} and ${PROFILE_LINK_LIMITS.urlMax} characters.`;
  } else if (!getSafeHttpsUrl(url)) {
    errors.url = 'Enter a valid https:// URL with no spaces or login credentials.';
  } else if (fields.platform === 'linkedin' && !LINKEDIN_PROFILE_PATTERN.test(url)) {
    errors.url =
      'Enter your LinkedIn profile URL (for example, https://www.linkedin.com/in/your-handle).';
  } else if (fields.platform === 'x' && !X_PROFILE_PATTERN.test(url)) {
    errors.url = 'Enter your X profile URL (for example, https://x.com/yourhandle).';
  } else if (fields.platform === 'instagram' && !INSTAGRAM_PROFILE_PATTERN.test(url)) {
    errors.url =
      'Enter your Instagram profile URL (for example, https://www.instagram.com/yourhandle).';
  }

  return errors;
}

function parseProfileLink(
  docId: string,
  data: Record<string, unknown>,
  fallbackUserId: string,
): ProfileLinkRecord | null {
  const platform =
    typeof data.platform === 'string' && ALLOWED_PLATFORMS.has(data.platform)
      ? (data.platform as ProfileLinkPlatform)
      : ALLOWED_PLATFORMS.has(docId)
        ? (docId as ProfileLinkPlatform)
        : null;
  if (!platform) return null;

  const url = typeof data.url === 'string' ? data.url.trim() : '';
  if (!getSafeHttpsUrl(url)) return null;

  const visibility: ProfileLinkVisibility =
    data.visibility === 'signed-in' ? 'signed-in' : 'private';

  const label =
    typeof data.label === 'string' && data.label.trim()
      ? data.label.trim().slice(0, PROFILE_LINK_LIMITS.labelMax)
      : getPlatformMeta(platform).defaultLabel;

  return {
    id: docId,
    userId: typeof data.userId === 'string' ? data.userId : fallbackUserId,
    linkId: platform,
    platform,
    label,
    url,
    visibility,
    createdAt: (data.createdAt as ProfileLinkRecord['createdAt']) ?? null,
    updatedAt: (data.updatedAt as ProfileLinkRecord['updatedAt']) ?? null,
  };
}

export async function getOwnProfileLinks(userId: string): Promise<ProfileLinkRecord[]> {
  const path = `users/${userId}/profileLinks`;
  try {
    const q = query(
      collection(db, 'users', userId, 'profileLinks'),
      where('userId', '==', userId),
      limit(10),
    );
    const snapshot = await getDocs(q);
    const list: ProfileLinkRecord[] = [];
    snapshot.forEach((docSnap) => {
      const parsed = parseProfileLink(docSnap.id, docSnap.data(), userId);
      if (parsed) list.push(parsed);
    });
    return list.sort(
      (a, b) => PLATFORM_ORDER.indexOf(a.platform) - PLATFORM_ORDER.indexOf(b.platform),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProfileLink(
  userId: string,
  fields: ProfileLinkFields,
  existingRecord: ProfileLinkRecord | undefined,
): Promise<ProfileLinkRecord> {
  const linkId = fields.platform;
  const path = `users/${userId}/profileLinks/${linkId}`;
  const ref = doc(db, 'users', userId, 'profileLinks', linkId);
  const label = fields.label.trim().slice(0, PROFILE_LINK_LIMITS.labelMax);
  const url = fields.url.trim().slice(0, PROFILE_LINK_LIMITS.urlMax);
  // Safety guarantee: default strictly to 'private' unless explicitly opted in to 'signed-in'
  const visibility: ProfileLinkVisibility =
    fields.visibility === 'signed-in' ? 'signed-in' : 'private';

  if (existingRecord) {
    try {
      await updateDoc(ref, {
        label,
        url,
        visibility,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        userId,
        linkId,
        platform: linkId,
        label,
        url,
        visibility,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Could not reload your saved profile link.');
    }
    const parsed = parseProfileLink(snap.id, snap.data(), userId);
    if (!parsed) {
      throw new Error('Saved profile link had an unexpected format.');
    }
    return parsed;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteProfileLink(
  userId: string,
  linkId: ProfileLinkPlatform,
): Promise<void> {
  const path = `users/${userId}/profileLinks/${linkId}`;
  const ref = doc(db, 'users', userId, 'profileLinks', linkId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
