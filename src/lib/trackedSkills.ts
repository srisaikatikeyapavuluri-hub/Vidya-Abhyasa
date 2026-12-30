import {
  collection,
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
  CheckInSkillTarget,
  CheckInSkillType,
  SkillTrackingStatus,
  TrackedSkillRecord,
} from '../types';
import { makeSkillKey } from './checkIns';
import { db, handleFirestoreError, OperationType } from './firebase';

/* Synchronized verbatim with firebase-blueprint.json and firestore.rules */
export const TRACKED_SKILL_LIMITS = {
  skillKeyMin: 3,
  skillKeyMax: 160,
  skillIdMax: 80,
  skillTitleSnapshotMax: 120,
} as const;

const MAX_LIST_RESULTS = 200;
const ALLOWED_SKILL_TYPES = new Set<string>(['path', 'activity', 'custom-topic', 'catalog-topic']);
const ALLOWED_TRACKING_STATUSES = new Set<string>(['active', 'paused']);
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const SKILL_KEY_PATTERN = /^(path|activity|custom-topic|catalog-topic):[a-zA-Z0-9_-]+$/;

/**
 * Deterministic Firestore document ID for a skillKey.
 * Replaces ":" with "__" so the ID matches ^[a-zA-Z0-9_-]+$.
 */
export function makeTrackedSkillDocId(skillKey: string): string {
  const safe = skillKey.replace(':', '__').replace(/[^a-zA-Z0-9_-]/g, '_');
  return safe.slice(0, 128);
}

function parseTrackedSkill(
  docId: string,
  data: Record<string, unknown>,
  fallbackUserId: string,
): TrackedSkillRecord | null {
  const skillType =
    typeof data.skillType === 'string' && ALLOWED_SKILL_TYPES.has(data.skillType)
      ? (data.skillType as CheckInSkillType)
      : null;
  const skillId =
    typeof data.skillId === 'string' && ID_PATTERN.test(data.skillId) ? data.skillId : '';
  if (!skillType || !skillId) return null;

  const expectedKey = makeSkillKey(skillType, skillId);
  const skillKey =
    typeof data.skillKey === 'string' &&
    SKILL_KEY_PATTERN.test(data.skillKey) &&
    data.skillKey === expectedKey
      ? data.skillKey
      : expectedKey;

  const trackingStatus: SkillTrackingStatus =
    typeof data.trackingStatus === 'string' && ALLOWED_TRACKING_STATUSES.has(data.trackingStatus)
      ? (data.trackingStatus as SkillTrackingStatus)
      : 'active';

  const skillTitleSnapshot =
    typeof data.skillTitleSnapshot === 'string' && data.skillTitleSnapshot.trim()
      ? data.skillTitleSnapshot.trim().slice(0, TRACKED_SKILL_LIMITS.skillTitleSnapshotMax)
      : skillId;

  return {
    id: docId,
    userId: typeof data.userId === 'string' ? data.userId : fallbackUserId,
    skillKey,
    skillType,
    skillId,
    skillTitleSnapshot,
    trackingStatus,
    createdAt: (data.createdAt as TrackedSkillRecord['createdAt']) ?? null,
    updatedAt: (data.updatedAt as TrackedSkillRecord['updatedAt']) ?? null,
  };
}

export type TrackedSkillsMap = Record<string, TrackedSkillRecord>;

export async function getStudentTrackedSkills(userId: string): Promise<TrackedSkillsMap> {
  const path = `users/${userId}/trackedSkills`;
  try {
    const q = query(
      collection(db, 'users', userId, 'trackedSkills'),
      where('userId', '==', userId),
      limit(MAX_LIST_RESULTS),
    );
    const snapshot = await getDocs(q);
    const map: TrackedSkillsMap = {};
    snapshot.forEach((docSnap) => {
      const parsed = parseTrackedSkill(docSnap.id, docSnap.data(), userId);
      if (parsed) {
        map[parsed.skillKey] = parsed;
      }
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setStudentSkillTrackingStatus(
  userId: string,
  target: CheckInSkillTarget,
  trackingStatus: SkillTrackingStatus,
  existingRecord: TrackedSkillRecord | undefined,
): Promise<TrackedSkillRecord> {
  const skillKey = makeSkillKey(target.skillType, target.skillId);
  const docId = existingRecord ? existingRecord.id : makeTrackedSkillDocId(skillKey);
  const path = `users/${userId}/trackedSkills/${docId}`;
  const ref = doc(db, 'users', userId, 'trackedSkills', docId);
  const skillTitleSnapshot = target.title
    .trim()
    .slice(0, TRACKED_SKILL_LIMITS.skillTitleSnapshotMax);

  if (existingRecord) {
    try {
      await updateDoc(ref, {
        trackingStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        userId,
        skillKey,
        skillType: target.skillType,
        skillId: target.skillId,
        skillTitleSnapshot,
        trackingStatus,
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
      throw new Error('Could not reload tracking status after saving.');
    }
    const parsed = parseTrackedSkill(snap.id, snap.data(), userId);
    if (!parsed) {
      throw new Error('Saved tracking status had an unexpected format.');
    }
    return parsed;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
