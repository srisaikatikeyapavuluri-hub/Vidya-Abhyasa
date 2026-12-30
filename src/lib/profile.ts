import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type {
  ProfilePathInterest,
  StudentProfile,
  StudentProfileFields,
  WeeklyTimeOption,
  YearOfStudyOption,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

/* Synchronized verbatim with firebase-blueprint.json and firestore.rules */
export const PROFILE_LIMITS = {
  displayName: 80,
  phoneNumber: 20,
  courseOrDegree: 80,
  disciplineOrBranch: 80,
  curiousTopics: 400,
  selectedPathsMax: 5,
} as const;

const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

export const COURSE_SUGGESTIONS: string[] = [
  'BTech / BE',
  'BSc',
  'BCA',
  'BCom',
  'BA',
  'BDes / Design',
  'MTech / ME',
  'MSc',
  'MCA',
  'MBA',
  'Diploma',
];

export const YEAR_OF_STUDY_OPTIONS: YearOfStudyOption[] = [
  '1st year',
  '2nd year',
  '3rd year',
  '4th year',
  '5th year / dual degree',
  'Postgraduate',
  'Recent graduate',
  'Other',
];

export const PROFILE_PATH_OPTIONS: {
  id: ProfilePathInterest;
  label: string;
  description: string;
}[] = [
  {
    id: 'research',
    label: 'Research',
    description: 'Reading papers, comparing methods, and exploring open questions.',
  },
  {
    id: 'startups',
    label: 'Startups',
    description: 'Understanding everyday problems and testing small ideas early.',
  },
  {
    id: 'freelancing',
    label: 'Freelancing',
    description: 'Scoping, estimating, and delivering independent project work.',
  },
  {
    id: 'practical-skills',
    label: 'Practical skills',
    description: 'Building concrete, focused outputs with common tools.',
  },
  {
    id: 'content-creation',
    label: 'Content creation',
    description: 'Explaining concepts through writing, video, or audio (stored as an interest only).',
  },
];

export const WEEKLY_TIME_OPTIONS: { value: WeeklyTimeOption; label: string }[] = [
  { value: 'under-1-hour', label: 'Under 1 hour a week' },
  { value: '1-2-hours', label: '1–2 hours a week' },
  { value: '3-4-hours', label: '3–4 hours a week' },
  { value: '5-plus-hours', label: '5 or more hours a week' },
  { value: 'varies', label: 'It varies week to week' },
];

export const EMPTY_PROFILE_FIELDS: StudentProfileFields = {
  displayName: '',
  phoneNumber: '',
  courseOrDegree: '',
  disciplineOrBranch: '',
  yearOfStudy: '',
  curiousTopics: '',
  selectedPaths: [],
  weeklyTime: '',
};

const ALLOWED_YEARS = new Set<string>(YEAR_OF_STUDY_OPTIONS);
const ALLOWED_PATHS = new Set<string>(PROFILE_PATH_OPTIONS.map((p) => p.id));
const ALLOWED_WEEKLY_TIME = new Set<string>(['', ...WEEKLY_TIME_OPTIONS.map((o) => o.value)]);

export const EMPTY_PATH_INTERESTS_LABEL = 'No path interests selected yet';

export function normalizeSelectedPaths(values: unknown): ProfilePathInterest[] {
  if (!Array.isArray(values)) {
    return [];
  }
  const unique = new Set<ProfilePathInterest>();
  for (const raw of values) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (ALLOWED_PATHS.has(trimmed)) {
      unique.add(trimmed as ProfilePathInterest);
    }
    if (unique.size >= PROFILE_LIMITS.selectedPathsMax) {
      break;
    }
  }
  return Array.from(unique);
}

export function getProfileSyncKey(userId: string, profile: StudentProfile): string {
  const updatedMs =
    profile.updatedAt && typeof profile.updatedAt.toMillis === 'function'
      ? String(profile.updatedAt.toMillis())
      : '';
  return [
    userId,
    updatedMs,
    profile.displayName,
    profile.phoneNumber,
    profile.courseOrDegree,
    profile.disciplineOrBranch,
    profile.yearOfStudy,
    profile.curiousTopics,
    normalizeSelectedPaths(profile.selectedPaths).join(','),
    profile.weeklyTime,
  ].join('|');
}

export interface ProfileValidationErrors {
  displayName?: string;
  phoneNumber?: string;
  courseOrDegree?: string;
  disciplineOrBranch?: string;
  yearOfStudy?: string;
  curiousTopics?: string;
  selectedPaths?: string;
}

export function validateProfileFields(fields: StudentProfileFields): ProfileValidationErrors {
  const errors: ProfileValidationErrors = {};
  const name = fields.displayName.trim();
  const phone = fields.phoneNumber.trim();
  const course = fields.courseOrDegree.trim();
  const branch = fields.disciplineOrBranch.trim();
  const topics = fields.curiousTopics.trim();

  if (!name) {
    errors.displayName = 'Enter your name to use as your display name.';
  } else if (name.length > PROFILE_LIMITS.displayName) {
    errors.displayName = `Keep your name under ${PROFILE_LIMITS.displayName} characters.`;
  }

  if (phone) {
    const digitsOnly = phone.replace(/\D/g, '');
    if (
      phone.length > PROFILE_LIMITS.phoneNumber ||
      !PHONE_PATTERN.test(phone) ||
      digitsOnly.length < 7 ||
      digitsOnly.length > 15
    ) {
      errors.phoneNumber =
        'Enter a valid phone number (7–15 digits, optional + or spaces), or leave this blank.';
    }
  }

  if (!course) {
    errors.courseOrDegree = 'Enter your current course or degree (for example, BTech or BSc).';
  } else if (course.length > PROFILE_LIMITS.courseOrDegree) {
    errors.courseOrDegree = `Keep this under ${PROFILE_LIMITS.courseOrDegree} characters.`;
  }

  if (!branch) {
    errors.disciplineOrBranch =
      'Enter your discipline or branch (for example, Computer Science, ECE, or Physics).';
  } else if (branch.length > PROFILE_LIMITS.disciplineOrBranch) {
    errors.disciplineOrBranch = `Keep this under ${PROFILE_LIMITS.disciplineOrBranch} characters.`;
  }

  if (!fields.yearOfStudy || !ALLOWED_YEARS.has(fields.yearOfStudy)) {
    errors.yearOfStudy = 'Select your current year of study.';
  }

  if (topics.length > PROFILE_LIMITS.curiousTopics) {
    errors.curiousTopics = `Keep this note under ${PROFILE_LIMITS.curiousTopics} characters.`;
  }

  const invalidPath = fields.selectedPaths.some((p) => !ALLOWED_PATHS.has(p));
  if (invalidPath || fields.selectedPaths.length > PROFILE_LIMITS.selectedPathsMax) {
    errors.selectedPaths = 'Choose from the listed path options only.';
  }

  return errors;
}

export function sanitizeProfileFields(fields: StudentProfileFields) {
  const uniquePaths = normalizeSelectedPaths(fields.selectedPaths);

  const weeklyTime: WeeklyTimeOption = ALLOWED_WEEKLY_TIME.has(fields.weeklyTime)
    ? fields.weeklyTime
    : '';

  return {
    displayName: fields.displayName.trim().slice(0, PROFILE_LIMITS.displayName),
    phoneNumber: fields.phoneNumber.trim().slice(0, PROFILE_LIMITS.phoneNumber),
    courseOrDegree: fields.courseOrDegree.trim().slice(0, PROFILE_LIMITS.courseOrDegree),
    disciplineOrBranch: fields.disciplineOrBranch.trim().slice(0, PROFILE_LIMITS.disciplineOrBranch),
    yearOfStudy: fields.yearOfStudy as YearOfStudyOption,
    curiousTopics: fields.curiousTopics.trim().slice(0, PROFILE_LIMITS.curiousTopics),
    selectedPaths: uniquePaths,
    weeklyTime,
  };
}

export function profileToFields(
  profile: StudentProfile,
  fallbackDisplayName = '',
): StudentProfileFields {
  return {
    displayName:
      profile.displayName || fallbackDisplayName.trim().slice(0, PROFILE_LIMITS.displayName),
    phoneNumber: profile.phoneNumber,
    courseOrDegree: profile.courseOrDegree,
    disciplineOrBranch: profile.disciplineOrBranch,
    yearOfStudy: profile.yearOfStudy,
    curiousTopics: profile.curiousTopics,
    selectedPaths: normalizeSelectedPaths(profile.selectedPaths),
    weeklyTime: profile.weeklyTime,
  };
}

export function getAccountDisplayLabel(
  profile: StudentProfile | null,
  authDisplayName?: string | null,
): string {
  const savedName = profile?.displayName?.trim() ?? '';
  if (savedName) return savedName;
  const fallback = authDisplayName?.trim() ?? '';
  if (fallback) return fallback;
  return 'Student account';
}

export function getWeeklyTimeLabel(value: WeeklyTimeOption): string {
  return WEEKLY_TIME_OPTIONS.find((o) => o.value === value)?.label ?? 'Not specified';
}

export function getPathInterestLabel(value: ProfilePathInterest): string {
  return PROFILE_PATH_OPTIONS.find((p) => p.id === value)?.label ?? value;
}

export function formatSelectedPathInterests(paths: ProfilePathInterest[]): string {
  const normalized = normalizeSelectedPaths(paths);
  if (normalized.length === 0) {
    return EMPTY_PATH_INTERESTS_LABEL;
  }
  return normalized.map(getPathInterestLabel).join(', ');
}

export async function getStudentProfile(userId: string): Promise<StudentProfile | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data();
    return {
      userId: String(data.userId ?? userId),
      displayName: typeof data.displayName === 'string' ? data.displayName.trim() : '',
      phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber.trim() : '',
      courseOrDegree: typeof data.courseOrDegree === 'string' ? data.courseOrDegree : '',
      disciplineOrBranch:
        typeof data.disciplineOrBranch === 'string' ? data.disciplineOrBranch : '',
      yearOfStudy: ALLOWED_YEARS.has(String(data.yearOfStudy))
        ? (data.yearOfStudy as YearOfStudyOption)
        : 'Other',
      curiousTopics: typeof data.curiousTopics === 'string' ? data.curiousTopics : '',
      selectedPaths: normalizeSelectedPaths(data.selectedPaths),
      weeklyTime: ALLOWED_WEEKLY_TIME.has(String(data.weeklyTime ?? ''))
        ? ((data.weeklyTime ?? '') as WeeklyTimeOption)
        : '',
      createdAt: data.createdAt ?? null,
      updatedAt: data.updatedAt ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStudentProfile(
  userId: string,
  fields: StudentProfileFields,
  isExisting: boolean,
): Promise<StudentProfile> {
  const clean = sanitizeProfileFields(fields);
  const path = `users/${userId}`;
  const ref = doc(db, 'users', userId);

  try {
    if (isExisting) {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }

  const saved = await getStudentProfile(userId);
  if (!saved) {
    throw new Error('Profile could not be reloaded after saving.');
  }
  return saved;
}

export async function updateProfileSelectedPaths(
  userId: string,
  selectedPaths: ProfilePathInterest[],
): Promise<StudentProfile> {
  const cleanPaths = normalizeSelectedPaths(selectedPaths);
  const path = `users/${userId}`;
  const ref = doc(db, 'users', userId);

  try {
    await updateDoc(ref, {
      selectedPaths: cleanPaths,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  const saved = await getStudentProfile(userId);
  if (!saved) {
    throw new Error('Profile could not be reloaded after updating path interests.');
  }
  return saved;
}
