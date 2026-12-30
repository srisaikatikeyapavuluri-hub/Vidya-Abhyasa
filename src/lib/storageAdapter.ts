import type { ReflectionEntry } from '../types';

/**
 * Integration status boundary.
 * Authentication is connected to the existing Firebase project (Google Sign-In enabled;
 * Email/Password currently disabled in Firebase Console).
 * Cloud Firestore entry saving, check-ins, and recommendations are not connected yet.
 */
export interface BackendStatus {
  connected: false;
  label: string;
}

export const BACKEND_STATUS: BackendStatus = {
  connected: false,
  label: 'Sign-in, profile, questionnaire, topics, resources & check-ins are connected · Activity saving & recommendations are not built yet',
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
