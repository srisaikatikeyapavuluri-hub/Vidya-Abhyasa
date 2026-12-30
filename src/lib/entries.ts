import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { EntryStatus, ExampleActivity, ExplorationPath, ReflectionEntry, ReflectionFields } from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { FIELD_LIMITS, ID_PATTERN, normalizeFields } from './validation';

function entriesCollectionPath(uid: string): string {
  return `users/${uid}/entries`;
}

function makeEntryDocId(activityId: string): string {
  const cleanActivity = ID_PATTERN.test(activityId) ? activityId : 'entry';
  return cleanActivity.slice(0, 80);
}

export async function listUserEntries(uid: string): Promise<ReflectionEntry[]> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return [];
  }
  const path = entriesCollectionPath(uid);
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(100),
    );
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((snap) => ({
      id: snap.id,
      ...(snap.data() as Omit<ReflectionEntry, 'id'>),
    }));
    return items.sort((a, b) => {
      const ta = a.updatedAt && typeof a.updatedAt.toMillis === 'function' ? a.updatedAt.toMillis() : 0;
      const tb = b.updatedAt && typeof b.updatedAt.toMillis === 'function' ? b.updatedAt.toMillis() : 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveActivityEntry(params: {
  uid: string;
  activity: ExampleActivity;
  pathInfo: ExplorationPath;
  fields: ReflectionFields;
  status: EntryStatus;
  existingEntry: ReflectionEntry | null;
}): Promise<string> {
  const { uid, activity, pathInfo, fields, status, existingEntry } = params;
  const clean = normalizeFields(fields);
  const collectionPath = entriesCollectionPath(uid);
  const entryId = existingEntry ? existingEntry.id : makeEntryDocId(activity.id);
  const docPath = `${collectionPath}/${entryId}`;
  const ref = doc(db, collectionPath, entryId);

  if (existingEntry) {
    try {
      await updateDoc(ref, {
        status,
        whatITried: clean.whatITried,
        whatFeltClearOrTricky: clean.whatFeltClearOrTricky,
        nextCuriosity: clean.nextCuriosity,
        updatedAt: serverTimestamp(),
      });
      return entryId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }

  try {
    await setDoc(ref, {
      userId: uid,
      pathId: pathInfo.id,
      pathTitleSnapshot: pathInfo.title.slice(0, FIELD_LIMITS.pathTitleSnapshot),
      activityId: activity.id,
      activityTitleSnapshot: activity.title.slice(0, FIELD_LIMITS.activityTitleSnapshot),
      status,
      whatITried: clean.whatITried,
      whatFeltClearOrTricky: clean.whatFeltClearOrTricky,
      nextCuriosity: clean.nextCuriosity,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return entryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateExistingEntry(params: {
  uid: string;
  entryId: string;
  fields: ReflectionFields;
  status: EntryStatus;
}): Promise<void> {
  const { uid, entryId, fields, status } = params;
  const clean = normalizeFields(fields);
  const docPath = `${entriesCollectionPath(uid)}/${entryId}`;
  const ref = doc(db, entriesCollectionPath(uid), entryId);

  try {
    await updateDoc(ref, {
      status,
      whatITried: clean.whatITried,
      whatFeltClearOrTricky: clean.whatFeltClearOrTricky,
      nextCuriosity: clean.nextCuriosity,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteSingleEntry(uid: string, entryId: string): Promise<void> {
  const docPath = `${entriesCollectionPath(uid)}/${entryId}`;
  const ref = doc(db, entriesCollectionPath(uid), entryId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function deleteAllUserEntries(uid: string): Promise<number> {
  const path = entriesCollectionPath(uid);
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(400));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return 0;

    const batchSize = 200;
    let deleted = 0;
    for (let i = 0; i < snapshot.docs.length; i += batchSize) {
      const batch = writeBatch(db);
      const chunk = snapshot.docs.slice(i, i + batchSize);
      chunk.forEach((snap) => batch.delete(snap.ref));
      await batch.commit();
      deleted += chunk.length;
    }
    return deleted;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
