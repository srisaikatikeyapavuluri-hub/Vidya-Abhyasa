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
  LearningResource,
  PathId,
  ResourcePlanStatus,
  SavedResourceRecord,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

const MAX_SAVED_RESOURCES = 50;

const ALLOWED_PATH_IDS = new Set<string>([
  'research',
  'startups',
  'freelancing',
  'practical-skills',
]);

const ALLOWED_STATUSES = new Set<string>(['planned', 'used']);

export type SavedResourcesMap = Record<string, SavedResourceRecord>;

function parseRecord(resourceId: string, data: Record<string, unknown>, fallbackUserId: string): SavedResourceRecord | null {
  const pathId = String(data.pathId ?? '');
  const status = String(data.status ?? '');
  if (!ALLOWED_PATH_IDS.has(pathId) || !ALLOWED_STATUSES.has(status)) {
    return null;
  }
  return {
    userId: typeof data.userId === 'string' ? data.userId : fallbackUserId,
    resourceId: typeof data.resourceId === 'string' ? data.resourceId : resourceId,
    pathId: pathId as PathId,
    activityId: typeof data.activityId === 'string' ? data.activityId : '',
    status: status as ResourcePlanStatus,
    createdAt: (data.createdAt as SavedResourceRecord['createdAt']) ?? null,
    updatedAt: (data.updatedAt as SavedResourceRecord['updatedAt']) ?? null,
  };
}

export async function getSavedResourceStatuses(userId: string): Promise<SavedResourcesMap> {
  const path = `users/${userId}/learningResources`;
  try {
    const q = query(
      collection(db, 'users', userId, 'learningResources'),
      where('userId', '==', userId),
      limit(MAX_SAVED_RESOURCES),
    );
    const snapshot = await getDocs(q);
    const map: SavedResourcesMap = {};
    snapshot.forEach((docSnap) => {
      const record = parseRecord(docSnap.id, docSnap.data(), userId);
      if (record) {
        map[record.resourceId] = record;
      }
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveResourceStatus(
  userId: string,
  resource: LearningResource,
  status: ResourcePlanStatus,
  isExisting: boolean,
  activityIdContext?: string,
): Promise<SavedResourceRecord> {
  const path = `users/${userId}/learningResources/${resource.id}`;
  if (!resource.pathId || !ALLOWED_PATH_IDS.has(resource.pathId)) {
    throw new Error('Account tracking is currently available for guided path resources only.');
  }
  const ref = doc(db, 'users', userId, 'learningResources', resource.id);
  const safeActivityId =
    activityIdContext && /^[a-zA-Z0-9_-]{1,80}$/.test(activityIdContext)
      ? activityIdContext
      : '';

  try {
    if (isExisting) {
      await updateDoc(ref, {
        status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId,
        resourceId: resource.id,
        pathId: resource.pathId,
        activityId: safeActivityId,
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Saved resource status could not be reloaded after saving.');
    }
    const parsed = parseRecord(snap.id, snap.data(), userId);
    if (!parsed) {
      throw new Error('Saved resource record had an unexpected format.');
    }
    return parsed;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function removeResourceStatus(userId: string, resourceId: string): Promise<void> {
  const path = `users/${userId}/learningResources/${resourceId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'learningResources', resourceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
