import type { ReflectionEntry } from '../types';

/**
 * Integration status boundary.
 * Firebase Authentication (Google Sign-In, Email & Password, and Logout) and Cloud Firestore
 * are connected for profiles, questionnaires, topics, resources, check-ins, and saved entries.
 */
export interface BackendStatus {
  connected: true;
  label: string;
}

export const BACKEND_STATUS: BackendStatus = {
  connected: true,
  label: 'Connected to Firebase · Google Sign-In, Email & password auth, logout, and Cloud Firestore are active for your profile, questionnaire, topics, resources, check-ins, and activity entries',
};

export interface AccountStorageAdapter {
  readonly isConnected: boolean;
  listEntries(): Promise<ReflectionEntry[]>;
}

export const publicOnlyAdapter: AccountStorageAdapter = {
  isConnected: false,
  async listEntries(): Promise<ReflectionEntry[]> {
    return [];
  },
};
