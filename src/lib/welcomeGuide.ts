const STORAGE_KEY_PREFIX = 'kalvi_via_welcome_guide:';

type WelcomeGuideStatus = 'pending' | 'dismissed';

function keyForUid(uid: string): string {
  return `${STORAGE_KEY_PREFIX}${uid}`;
}

export function isWelcomeGuidePending(uid: string): boolean {
  try {
    return window.localStorage.getItem(keyForUid(uid)) === 'pending';
  } catch {
    return false;
  }
}

export function markWelcomeGuidePending(uid: string): void {
  try {
    window.localStorage.setItem(keyForUid(uid), 'pending' satisfies WelcomeGuideStatus);
  } catch {
    /* Non-critical UI preference */
  }
}

export function dismissWelcomeGuide(uid: string): void {
  try {
    window.localStorage.setItem(keyForUid(uid), 'dismissed' satisfies WelcomeGuideStatus);
  } catch {
    /* Non-critical UI preference */
  }
}
