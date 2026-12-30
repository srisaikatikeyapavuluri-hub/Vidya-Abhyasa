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
  ExplorationChecklistItem,
  ExplorationChecklistStatus,
  ExplorationChecklistTopicType,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

/* Synchronized verbatim with firebase-blueprint.json and firestore.rules */
export const EXPLORATION_CHECKLIST_LIMITS = {
  titleMin: 2,
  titleMax: 80,
  topicIdMax: 80,
  topicKeyMax: 160,
  itemIdMax: 128,
} as const;

const MAX_LIST_RESULTS = 100;
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_TOPIC_TYPES = new Set<string>(['catalog-topic', 'custom-topic']);
const ALLOWED_STATUSES = new Set<string>(['exploring', 'paused', 'finished']);

export const CHECKLIST_STATUS_OPTIONS: ReadonlyArray<{
  value: ExplorationChecklistStatus;
  label: string;
}> = [
  { value: 'exploring', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'finished', label: 'Finished' },
];

export function getChecklistStatusLabel(status: ExplorationChecklistStatus): string {
  switch (status) {
    case 'exploring':
      return 'Active';
    case 'paused':
      return 'Paused';
    case 'finished':
      return 'Finished';
  }
}

export function makeChecklistItemId(
  topicType: ExplorationChecklistTopicType,
  topicId: string,
): string {
  return `${topicType}_${topicId}`;
}

export function makeChecklistTopicKey(
  topicType: ExplorationChecklistTopicType,
  topicId: string,
): string {
  return `${topicType}:${topicId}`;
}

export function getTodayChecklistDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function validateChecklistTitle(rawTitle: string): {
  validTitle?: string;
  error?: string;
} {
  const trimmed = rawTitle.trim();
  if (trimmed.length < EXPLORATION_CHECKLIST_LIMITS.titleMin) {
    return {
      error: `Please enter a title of at least ${EXPLORATION_CHECKLIST_LIMITS.titleMin} characters.`,
    };
  }
  if (trimmed.length > EXPLORATION_CHECKLIST_LIMITS.titleMax) {
    return {
      error: `Please keep the title under ${EXPLORATION_CHECKLIST_LIMITS.titleMax} characters.`,
    };
  }
  return { validTitle: trimmed };
}

function getMillis(ts: ExplorationChecklistItem['updatedAt']): number {
  if (!ts || typeof ts.toMillis !== 'function') return 0;
  return ts.toMillis();
}

function parseChecklistItem(
  docId: string,
  data: Record<string, unknown>,
  fallbackUserId: string,
): ExplorationChecklistItem | null {
  const topicType =
    typeof data.topicType === 'string' && ALLOWED_TOPIC_TYPES.has(data.topicType)
      ? (data.topicType as ExplorationChecklistTopicType)
      : null;
  const topicId =
    typeof data.topicId === 'string' &&
    ID_PATTERN.test(data.topicId) &&
    data.topicId.length <= EXPLORATION_CHECKLIST_LIMITS.topicIdMax
      ? data.topicId
      : '';

  if (!topicType || !topicId) return null;

  const expectedItemId = makeChecklistItemId(topicType, topicId);
  const expectedTopicKey = makeChecklistTopicKey(topicType, topicId);

  const itemId =
    typeof data.itemId === 'string' && data.itemId === expectedItemId
      ? data.itemId
      : expectedItemId;
  const topicKey =
    typeof data.topicKey === 'string' && data.topicKey === expectedTopicKey
      ? data.topicKey
      : expectedTopicKey;

  const chosenTitle =
    typeof data.chosenTitle === 'string' && data.chosenTitle.trim().length >= 2
      ? data.chosenTitle.trim().slice(0, EXPLORATION_CHECKLIST_LIMITS.titleMax)
      : topicId;

  const dateAdded =
    typeof data.dateAdded === 'string' && DATE_PATTERN.test(data.dateAdded)
      ? data.dateAdded
      : getTodayChecklistDate();

  const status: ExplorationChecklistStatus =
    typeof data.status === 'string' && ALLOWED_STATUSES.has(data.status)
      ? (data.status as ExplorationChecklistStatus)
      : 'exploring';

  return {
    id: docId,
    itemId,
    userId: typeof data.userId === 'string' ? data.userId : fallbackUserId,
    topicType,
    topicId,
    topicKey,
    chosenTitle,
    dateAdded,
    status,
    createdAt: (data.createdAt as ExplorationChecklistItem['createdAt']) ?? null,
    updatedAt: (data.updatedAt as ExplorationChecklistItem['updatedAt']) ?? null,
  };
}

export async function getUserExplorationChecklist(
  userId: string,
): Promise<ExplorationChecklistItem[]> {
  const path = `users/${userId}/explorationChecklist`;
  try {
    const q = query(
      collection(db, 'users', userId, 'explorationChecklist'),
      where('userId', '==', userId),
      limit(MAX_LIST_RESULTS),
    );
    const snapshot = await getDocs(q);
    const items: ExplorationChecklistItem[] = [];
    snapshot.forEach((docSnap) => {
      const parsed = parseChecklistItem(docSnap.id, docSnap.data(), userId);
      if (parsed) items.push(parsed);
    });
    return items.sort((a, b) => {
      if (a.dateAdded !== b.dateAdded) return b.dateAdded.localeCompare(a.dateAdded);
      return getMillis(b.updatedAt) - getMillis(a.updatedAt);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addTopicToExplorationChecklist(
  userId: string,
  params: {
    topicType: ExplorationChecklistTopicType;
    topicId: string;
    chosenTitle: string;
    status?: ExplorationChecklistStatus;
  },
): Promise<{ item: ExplorationChecklistItem; alreadyExists: boolean }> {
  if (!ID_PATTERN.test(params.topicId) || params.topicId.length > EXPLORATION_CHECKLIST_LIMITS.topicIdMax) {
    throw new Error('This topic reference could not be saved because its ID is invalid.');
  }

  const { validTitle, error: titleError } = validateChecklistTitle(params.chosenTitle);
  if (!validTitle) {
    throw new Error(titleError ?? 'Please enter a valid title.');
  }

  const itemId = makeChecklistItemId(params.topicType, params.topicId);
  if (itemId.length > EXPLORATION_CHECKLIST_LIMITS.itemIdMax || !ID_PATTERN.test(itemId)) {
    throw new Error('This topic reference exceeds the allowed identifier limit.');
  }

  const topicKey = makeChecklistTopicKey(params.topicType, params.topicId);
  const status: ExplorationChecklistStatus =
    params.status && ALLOWED_STATUSES.has(params.status) ? params.status : 'exploring';
  const dateAdded = getTodayChecklistDate();

  const path = `users/${userId}/explorationChecklist/${itemId}`;
  const ref = doc(db, 'users', userId, 'explorationChecklist', itemId);

  // Prevent duplicates by checking the deterministic doc first
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingParsed = parseChecklistItem(existingSnap.id, existingSnap.data(), userId);
      if (existingParsed) {
        return { item: existingParsed, alreadyExists: true };
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    await setDoc(ref, {
      userId,
      itemId,
      topicType: params.topicType,
      topicId: params.topicId,
      topicKey,
      chosenTitle: validTitle,
      dateAdded,
      status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  try {
    const createdSnap = await getDoc(ref);
    if (!createdSnap.exists()) {
      throw new Error('Could not confirm saved checklist item.');
    }
    const parsed = parseChecklistItem(createdSnap.id, createdSnap.data(), userId);
    if (!parsed) {
      throw new Error('Saved checklist item had an unexpected format.');
    }
    return { item: parsed, alreadyExists: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateExplorationChecklistItem(
  userId: string,
  itemId: string,
  updates: {
    status?: ExplorationChecklistStatus;
    chosenTitle?: string;
  },
): Promise<ExplorationChecklistItem> {
  const path = `users/${userId}/explorationChecklist/${itemId}`;
  const ref = doc(db, 'users', userId, 'explorationChecklist', itemId);

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.status !== undefined) {
    if (!ALLOWED_STATUSES.has(updates.status)) {
      throw new Error('Please choose Active, Paused, or Finished.');
    }
    payload.status = updates.status;
  }

  if (updates.chosenTitle !== undefined) {
    const { validTitle, error: titleError } = validateChecklistTitle(updates.chosenTitle);
    if (!validTitle) {
      throw new Error(titleError ?? 'Please enter a valid title.');
    }
    payload.chosenTitle = validTitle;
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Could not reload checklist item after updating.');
    }
    const parsed = parseChecklistItem(snap.id, snap.data(), userId);
    if (!parsed) {
      throw new Error('Updated checklist item had an unexpected format.');
    }
    return parsed;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Deletes only the checklist item at /users/{userId}/explorationChecklist/{itemId}.
 * Does not touch reflections, check-ins, or custom topics.
 */
export async function removeExplorationChecklistItem(
  userId: string,
  itemId: string,
): Promise<void> {
  const path = `users/${userId}/explorationChecklist/${itemId}`;
  const ref = doc(db, 'users', userId, 'explorationChecklist', itemId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
