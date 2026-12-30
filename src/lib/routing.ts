import type { AppView, PathId } from '../types';

const VALID_PATH_FILTERS = new Set<string>([
  'all',
  'research',
  'startups',
  'freelancing',
  'practical-skills',
]);

function serializeReturnTo(target: AppView | undefined): string | null {
  if (!target) return null;
  if (
    target.page === 'login' ||
    target.page === 'signup' ||
    target.page === 'signin' ||
    target.page === 'profile-setup'
  ) {
    return null;
  }
  return viewToHash(target).replace(/^#/, '');
}

function parseSafeReturnTo(rawReturnTo: string | null): AppView | undefined {
  if (!rawReturnTo || !rawReturnTo.startsWith('/')) return undefined;
  const parsed = hashToView(`#${rawReturnTo}`);
  if (
    parsed.page === 'login' ||
    parsed.page === 'signup' ||
    parsed.page === 'signin' ||
    parsed.page === 'profile-setup'
  ) {
    return undefined;
  }
  return parsed;
}

export function viewToHash(view: AppView): string {
  switch (view.page) {
    case 'home':
    case 'exploration':
      return '#/exploration';
    case 'active-learnings':
      return '#/active-learnings';
    case 'paths': {
      const filter = view.pathFilter ?? 'all';
      return filter === 'all' ? '#/paths' : `#/paths?filter=${encodeURIComponent(filter)}`;
    }
    case 'path':
      return `#/path/${encodeURIComponent(view.pathId)}`;
    case 'catalog-topic':
      return view.scrollToResources
        ? `#/catalog/${encodeURIComponent(view.catalogTopicId)}?section=resources`
        : `#/catalog/${encodeURIComponent(view.catalogTopicId)}`;
    case 'topic':
      return view.scrollToResources
        ? `#/topic/${encodeURIComponent(view.topicId)}?section=resources`
        : `#/topic/${encodeURIComponent(view.topicId)}`;
    case 'activity':
      return `#/activity/${encodeURIComponent(view.activityId)}`;
    case 'check-ins':
      return view.skillKey
        ? `#/check-ins?skill=${encodeURIComponent(view.skillKey)}`
        : '#/check-ins';
    case 'history':
      return view.skillKey
        ? `#/history?skill=${encodeURIComponent(view.skillKey)}`
        : '#/history';
    case 'patterns':
      return '#/patterns';
    case 'entry':
      return `#/entry/${encodeURIComponent(view.entryId)}`;
    case 'journal':
      return '#/journal';
    case 'how-it-works':
      return '#/how-it-works';
    case 'login':
    case 'signin': {
      const returnPath = serializeReturnTo(view.returnTo);
      return returnPath ? `#/login?returnTo=${encodeURIComponent(returnPath)}` : '#/login';
    }
    case 'signup': {
      const returnPath = serializeReturnTo(view.returnTo);
      return returnPath ? `#/signup?returnTo=${encodeURIComponent(returnPath)}` : '#/signup';
    }
    case 'profile-setup': {
      const returnPath = serializeReturnTo(view.returnTo);
      return returnPath
        ? `#/profile-setup?returnTo=${encodeURIComponent(returnPath)}`
        : '#/profile-setup';
    }
    case 'questionnaire':
      return '#/questionnaire';
    case 'suggestions':
      return '#/suggestions';
    case 'account':
      return '#/account';
  }
}

export function hashToView(hash: string): AppView {
  const cleaned = hash.replace(/^#/, '');
  if (!cleaned || cleaned === '/' || cleaned === '/exploration') {
    return { page: 'exploration' };
  }

  const [rawPath, rawQuery = ''] = cleaned.split('?');
  const segments = rawPath.split('/').filter(Boolean);

  if (segments[0] === 'active-learnings') {
    return { page: 'active-learnings' };
  }

  if (segments[0] === 'paths') {
    const params = new URLSearchParams(rawQuery);
    const filter = params.get('filter') ?? 'all';
    return {
      page: 'paths',
      pathFilter: VALID_PATH_FILTERS.has(filter) ? (filter as PathId | 'all') : 'all',
    };
  }

  if (segments[0] === 'path' && segments[1]) {
    return { page: 'path', pathId: decodeURIComponent(segments[1]) };
  }

  if (segments[0] === 'catalog' && segments[1]) {
    const params = new URLSearchParams(rawQuery);
    return {
      page: 'catalog-topic',
      catalogTopicId: decodeURIComponent(segments[1]),
      scrollToResources: params.get('section') === 'resources',
    };
  }

  if (segments[0] === 'topic' && segments[1]) {
    const params = new URLSearchParams(rawQuery);
    return {
      page: 'topic',
      topicId: decodeURIComponent(segments[1]),
      scrollToResources: params.get('section') === 'resources',
    };
  }

  if (segments[0] === 'activity' && segments[1]) {
    return { page: 'activity', activityId: decodeURIComponent(segments[1]) };
  }

  if (segments[0] === 'check-ins') {
    const params = new URLSearchParams(rawQuery);
    const skillKey = params.get('skill') ?? undefined;
    return { page: 'check-ins', skillKey };
  }

  if (segments[0] === 'history') {
    const params = new URLSearchParams(rawQuery);
    const skillKey = params.get('skill') ?? undefined;
    return { page: 'history', skillKey };
  }

  if (segments[0] === 'patterns') {
    return { page: 'patterns' };
  }

  if (segments[0] === 'entry' && segments[1]) {
    return { page: 'entry', entryId: decodeURIComponent(segments[1]) };
  }

  if (segments[0] === 'journal') {
    return { page: 'journal' };
  }

  if (segments[0] === 'how-it-works') {
    return { page: 'how-it-works' };
  }

  if (segments[0] === 'login' || segments[0] === 'signin') {
    const params = new URLSearchParams(rawQuery);
    return { page: 'login', returnTo: parseSafeReturnTo(params.get('returnTo')) };
  }

  if (segments[0] === 'signup') {
    const params = new URLSearchParams(rawQuery);
    return { page: 'signup', returnTo: parseSafeReturnTo(params.get('returnTo')) };
  }

  if (segments[0] === 'profile-setup') {
    const params = new URLSearchParams(rawQuery);
    return { page: 'profile-setup', returnTo: parseSafeReturnTo(params.get('returnTo')) };
  }

  if (segments[0] === 'questionnaire') {
    return { page: 'questionnaire' };
  }

  if (segments[0] === 'suggestions') {
    return { page: 'suggestions' };
  }

  if (segments[0] === 'account') {
    return { page: 'account' };
  }

  return { page: 'exploration' };
}
