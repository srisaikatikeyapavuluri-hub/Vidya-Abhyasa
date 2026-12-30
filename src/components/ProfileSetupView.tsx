import { useEffect, useRef, useState, type FormEvent } from 'react';
import { sendEmailVerification, updateProfile, type User } from 'firebase/auth';
import { AlertCircle, ArrowRight, Check, Loader2, LogOut, RotateCcw } from 'lucide-react';
import {
  COURSE_SUGGESTIONS,
  EMPTY_PROFILE_FIELDS,
  formatSelectedPathInterests,
  getProfileSyncKey,
  normalizeSelectedPaths,
  PROFILE_LIMITS,
  PROFILE_PATH_OPTIONS,
  profileToFields,
  saveStudentProfile,
  validateProfileFields,
  WEEKLY_TIME_OPTIONS,
  YEAR_OF_STUDY_OPTIONS,
  type ProfileValidationErrors,
} from '../lib/profile';
import { formatEntryDate, parseFriendlyError } from '../lib/validation';
import type {
  AppView,
  ProfilePathInterest,
  StudentProfile,
  StudentProfileFields,
  YearOfStudyOption,
} from '../types';

interface ProfileSetupViewProps {
  user: User | null;
  authReady: boolean;
  profile: StudentProfile | null;
  profileLoading: boolean;
  profileLoadError: string | null;
  returnTo?: AppView;
  onRetryLoad: () => void;
  onProfileSaved: (saved: StudentProfile, isNewProfile: boolean) => void;
  onRefreshEmailVerification?: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  signOutError: string | null;
  onNavigate: (view: AppView) => void;
}

export function ProfileSetupView({
  user,
  authReady,
  profile,
  profileLoading,
  profileLoadError,
  returnTo,
  onRetryLoad,
  onProfileSaved,
  onRefreshEmailVerification,
  onSignOut,
  signingOut,
  signOutError,
  onNavigate,
}: ProfileSetupViewProps) {
  const [fields, setFields] = useState<StudentProfileFields>(() =>
    profile
      ? profileToFields(profile, user?.displayName ?? '')
      : {
          ...EMPTY_PROFILE_FIELDS,
          displayName: user?.displayName?.trim().slice(0, PROFILE_LIMITS.displayName) ?? '',
        },
  );
  const [fieldErrors, setFieldErrors] = useState<ProfileValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyCheckBusy, setVerifyCheckBusy] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [verifyErr, setVerifyErr] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const hydratedUidRef = useRef<string | null>(null);

  // Hydrate form fields when saved profile loads for the current user (never wipe mid-edit on save error)
  useEffect(() => {
    if (!user) {
      hydratedUidRef.current = null;
      setFields(EMPTY_PROFILE_FIELDS);
      return;
    }
    if (profileLoading) return;

    if (profile) {
      const nextKey = getProfileSyncKey(user.uid, profile);
      if (hydratedUidRef.current !== nextKey) {
        setFields(profileToFields(profile, user.displayName ?? ''));
        hydratedUidRef.current = nextKey;
      }
    } else {
      const emptyKey = `${user.uid}:empty`;
      if (hydratedUidRef.current !== emptyKey) {
        setFields({
          ...EMPTY_PROFILE_FIELDS,
          displayName: user.displayName?.trim().slice(0, PROFILE_LIMITS.displayName) ?? '',
        });
        hydratedUidRef.current = emptyKey;
      }
    }
  }, [user, profile, profileLoading]);

  if (!authReady || (user && profileLoading)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <div
          className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8"
          aria-busy="true"
          aria-label="Loading profile"
        >
          <div className="h-4 w-32 animate-pulse rounded bg-surface-muted" />
          <div className="mt-3 h-7 w-60 animate-pulse rounded bg-surface-muted" />
          <div className="mt-6 space-y-5">
            <div className="h-11 w-full animate-pulse rounded bg-surface-muted" />
            <div className="h-11 w-full animate-pulse rounded bg-surface-muted" />
            <div className="h-11 w-full animate-pulse rounded bg-surface-muted" />
            <div className="h-24 w-full animate-pulse rounded bg-surface-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-ink">Sign in required</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Create an account or log in first so your profile stays private to your account.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'signup', returnTo })}
              className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login', returnTo })}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-accent sm:min-h-[40px]"
            >
              Exploring paths
            </button>
          </div>
        </div>
      </div>
    );
  }

  const togglePath = (pathId: ProfilePathInterest) => {
    setSaveSuccess(null);
    setSaveError(null);
    setFieldErrors((prev) => ({ ...prev, selectedPaths: undefined }));
    setFields((prev) => {
      const current = normalizeSelectedPaths(prev.selectedPaths);
      const exists = current.includes(pathId);
      const next = exists
        ? current.filter((p) => p !== pathId)
        : normalizeSelectedPaths([...current, pathId]);
      return { ...prev, selectedPaths: next };
    });
  };

  const handleResendVerification = async () => {
    setVerifyBusy(true);
    setVerifyMsg(null);
    setVerifyErr(null);
    try {
      await sendEmailVerification(user);
      setVerifyMsg('Verification email sent. Check your inbox, then click "I’ve verified my email".');
    } catch {
      setVerifyErr('Could not send the verification email right now. Please try again shortly.');
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleCheckVerification = async () => {
    setVerifyCheckBusy(true);
    setVerifyMsg(null);
    setVerifyErr(null);
    try {
      const verified = onRefreshEmailVerification
        ? await onRefreshEmailVerification()
        : (await user.reload(), await user.getIdToken(true), user.emailVerified);
      if (verified) {
        setVerifyMsg('Email verified! You can now save your profile.');
      } else {
        setVerifyErr('Your email is not verified yet. Open the verification link in your inbox, then try again.');
      }
    } catch {
      setVerifyErr('Could not check verification status right now. Please try again shortly.');
    } finally {
      setVerifyCheckBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setSaveError(null);
    setSaveSuccess(null);

    const errors = validateProfileFields(fields);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setSaving(true);

    const isExisting = profile !== null;
    try {
      const saved = await saveStudentProfile(user.uid, fields, isExisting);
      if (user.displayName !== saved.displayName) {
        try {
          await updateProfile(user, { displayName: saved.displayName });
        } catch {
          /* Firestore record is saved and serves as the display name source of truth */
        }
      }
      hydratedUidRef.current = getProfileSyncKey(user.uid, saved);
      setFields(profileToFields(saved, user.displayName ?? ''));
      onProfileSaved(saved, !isExisting);
      if (isExisting) {
        setSaveSuccess('Changes saved to your private account record.');
      }
    } catch (error) {
      setSaveError(
        parseFriendlyError(
          error,
          'Could not save your profile right now. Your answers are still in the form—please try again.',
        ),
      );
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const isEditing = profile !== null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
        <header className="border-b border-border-hairline pb-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xs text-ink-muted">
              {isEditing ? 'Saved profile · Edit anytime' : 'Step 2 of 2 · Profile setup'}
            </p>
            {isEditing && profile.updatedAt && (
              <p className="tabular-meta text-xs text-ink-muted">
                Updated {formatEntryDate(profile.updatedAt)}
              </p>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">
            {isEditing ? 'Edit your profile' : 'Set up your student profile'}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
            Share basic education context and optional exploration preferences so future steps in
            this workspace can stay relevant to you. Only you can see or change this record.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            We do <strong>not</strong> ask for your college name, student ID, exact location,
            grades/CGPA, health details, or other sensitive personal information.
          </p>
          {isEditing && profile && (
            <div className="mt-5 rounded-md border border-border-hairline bg-canvas px-4 py-3 text-xs leading-relaxed">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-ink">Saved path interests</p>
                <span className="tabular-meta text-ink-muted">
                  {normalizeSelectedPaths(profile.selectedPaths).length} of{' '}
                  {PROFILE_PATH_OPTIONS.length} selected
                </span>
              </div>
              <p
                className={`mt-1 ${
                  normalizeSelectedPaths(profile.selectedPaths).length > 0
                    ? 'font-semibold text-accent'
                    : 'text-ink-muted'
                }`}
              >
                {formatSelectedPathInterests(profile.selectedPaths)}
              </p>
            </div>
          )}
        </header>

        {profileLoadError && (
          <div
            role="alert"
            className="mt-6 rounded-md border border-danger/30 bg-danger-soft p-4 text-xs text-danger"
          >
            <p className="flex items-start gap-2 font-semibold">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{profileLoadError}</span>
            </p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Retry loading profile</span>
            </button>
          </div>
        )}

        {!user.emailVerified && (
          <div className="mt-6 rounded-md border border-caution/30 bg-caution-soft p-4 text-xs leading-relaxed text-ink">
            <p className="font-semibold text-caution">Email verification required to save</p>
            <p className="mt-1 text-ink-muted">
              Your account email ({user.email ?? 'current account'}) is not verified yet. Verify it
              first so your profile can be saved securely.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={verifyBusy || verifyCheckBusy}
                onClick={handleResendVerification}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-border-hairline bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent disabled:opacity-50"
              >
                {verifyBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />}
                <span>{verifyBusy ? 'Sending...' : 'Resend verification email'}</span>
              </button>
              <button
                type="button"
                disabled={verifyBusy || verifyCheckBusy}
                onClick={handleCheckVerification}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-accent px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {verifyCheckBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />}
                <span>{verifyCheckBusy ? 'Checking...' : "I've verified my email"}</span>
              </button>
            </div>
            {verifyMsg && <p className="mt-2 font-semibold text-accent">{verifyMsg}</p>}
            {verifyErr && <p className="mt-2 font-semibold text-danger">{verifyErr}</p>}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-8">
          {/* Section 1: Private Identity Details */}
          <fieldset className="space-y-5">
            <legend className="text-base font-semibold text-ink">Your details</legend>
            <p className="!mt-1 text-xs text-ink-muted">
              Kept strictly inside your private account record. Other users cannot see or change
              these details.
            </p>

            <div>
              <label htmlFor="profile-name" className="block text-sm font-semibold text-ink">
                Name <span className="text-danger">*</span>
              </label>
              <p id="profile-name-help" className="mt-0.5 text-xs text-ink-muted">
                Saved as your display name and shown in the signed-in workspace instead of your
                email address.
              </p>
              <input
                id="profile-name"
                type="text"
                autoComplete="name"
                maxLength={PROFILE_LIMITS.displayName}
                disabled={saving}
                value={fields.displayName}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.displayName)}
                aria-describedby={
                  fieldErrors.displayName
                    ? 'profile-name-help profile-name-error'
                    : 'profile-name-help'
                }
                onChange={(e) => {
                  setSaveSuccess(null);
                  setSaveError(null);
                  setFields((prev) => ({ ...prev, displayName: e.target.value }));
                  if (fieldErrors.displayName) {
                    setFieldErrors((prev) => ({ ...prev, displayName: undefined }));
                  }
                }}
                placeholder="Your name"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60 sm:min-h-[42px]"
              />
              {fieldErrors.displayName && (
                <p id="profile-name-error" className="mt-1 text-xs font-semibold text-danger">
                  {fieldErrors.displayName}
                </p>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label htmlFor="profile-phone" className="text-sm font-semibold text-ink">
                  Phone number <span className="font-normal text-ink-muted">(optional)</span>
                </label>
                {fields.phoneNumber && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setSaveSuccess(null);
                      setSaveError(null);
                      setFieldErrors((prev) => ({ ...prev, phoneNumber: undefined }));
                      setFields((prev) => ({ ...prev, phoneNumber: '' }));
                    }}
                    className="text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink disabled:opacity-50"
                  >
                    Clear phone number
                  </button>
                )}
              </div>
              <p id="profile-phone-help" className="mt-0.5 text-xs text-ink-muted">
                Why we ask: optional private contact detail in case you later request account
                support or follow-up. It is <strong>never</strong> used for sign-in, SMS messages,
                recommendations, or shown to other users. You can leave this blank.
              </p>
              <input
                id="profile-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={PROFILE_LIMITS.phoneNumber}
                disabled={saving}
                value={fields.phoneNumber}
                aria-invalid={Boolean(fieldErrors.phoneNumber)}
                aria-describedby={
                  fieldErrors.phoneNumber
                    ? 'profile-phone-help profile-phone-error'
                    : 'profile-phone-help'
                }
                onChange={(e) => {
                  setSaveSuccess(null);
                  setSaveError(null);
                  setFields((prev) => ({ ...prev, phoneNumber: e.target.value }));
                  if (fieldErrors.phoneNumber) {
                    setFieldErrors((prev) => ({ ...prev, phoneNumber: undefined }));
                  }
                }}
                placeholder="e.g., +91 98765 43210 (optional)"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60 sm:min-h-[42px]"
              />
              {fieldErrors.phoneNumber && (
                <p id="profile-phone-error" className="mt-1 text-xs font-semibold text-danger">
                  {fieldErrors.phoneNumber}
                </p>
              )}
            </div>
          </fieldset>

          {/* Section 2: Basic Education Details (Required) */}
          <fieldset className="space-y-5 border-t border-border-hairline pt-7">
            <legend className="text-base font-semibold text-ink">Basic education details</legend>
            <p className="!mt-1 text-xs text-ink-muted">
              Required to complete profile setup. Used solely as broad context for the paths and
              examples shown in your workspace.
            </p>

            <div>
              <label htmlFor="profile-course" className="block text-sm font-semibold text-ink">
                Current course or degree <span className="text-danger">*</span>
              </label>
              <p id="profile-course-help" className="mt-0.5 text-xs text-ink-muted">
                Why we ask: keeps future examples aligned with your degree type (e.g., BTech / BE,
                BSc, BCA, BCom, BA).
              </p>
              <input
                id="profile-course"
                type="text"
                list="course-degree-suggestions"
                maxLength={PROFILE_LIMITS.courseOrDegree}
                disabled={saving}
                value={fields.courseOrDegree}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.courseOrDegree)}
                aria-describedby={
                  fieldErrors.courseOrDegree
                    ? 'profile-course-help profile-course-error'
                    : 'profile-course-help'
                }
                onChange={(e) => {
                  setSaveSuccess(null);
                  setSaveError(null);
                  setFields((prev) => ({ ...prev, courseOrDegree: e.target.value }));
                  if (fieldErrors.courseOrDegree) {
                    setFieldErrors((prev) => ({ ...prev, courseOrDegree: undefined }));
                  }
                }}
                placeholder="e.g., BTech / BE"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60 sm:min-h-[42px]"
              />
              <datalist id="course-degree-suggestions">
                {COURSE_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
              {fieldErrors.courseOrDegree && (
                <p id="profile-course-error" className="mt-1 text-xs font-semibold text-danger">
                  {fieldErrors.courseOrDegree}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="profile-branch" className="block text-sm font-semibold text-ink">
                Discipline or branch <span className="text-danger">*</span>
              </label>
              <p id="profile-branch-help" className="mt-0.5 text-xs text-ink-muted">
                Why we ask: helps tailor broad engineering or subject context later without needing
                your college name.
              </p>
              <input
                id="profile-branch"
                type="text"
                maxLength={PROFILE_LIMITS.disciplineOrBranch}
                disabled={saving}
                value={fields.disciplineOrBranch}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.disciplineOrBranch)}
                aria-describedby={
                  fieldErrors.disciplineOrBranch
                    ? 'profile-branch-help profile-branch-error'
                    : 'profile-branch-help'
                }
                onChange={(e) => {
                  setSaveSuccess(null);
                  setSaveError(null);
                  setFields((prev) => ({ ...prev, disciplineOrBranch: e.target.value }));
                  if (fieldErrors.disciplineOrBranch) {
                    setFieldErrors((prev) => ({ ...prev, disciplineOrBranch: undefined }));
                  }
                }}
                placeholder="e.g., Computer Science, ECE, Mechanical, Economics"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60 sm:min-h-[42px]"
              />
              {fieldErrors.disciplineOrBranch && (
                <p id="profile-branch-error" className="mt-1 text-xs font-semibold text-danger">
                  {fieldErrors.disciplineOrBranch}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="profile-year" className="block text-sm font-semibold text-ink">
                Current year of study <span className="text-danger">*</span>
              </label>
              <p id="profile-year-help" className="mt-0.5 text-xs text-ink-muted">
                Why we ask: early semesters and final-year schedules carry very different pacing and
                commitments.
              </p>
              <select
                id="profile-year"
                disabled={saving}
                value={fields.yearOfStudy}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.yearOfStudy)}
                aria-describedby={
                  fieldErrors.yearOfStudy
                    ? 'profile-year-help profile-year-error'
                    : 'profile-year-help'
                }
                onChange={(e) => {
                  setSaveSuccess(null);
                  setSaveError(null);
                  setFields((prev) => ({
                    ...prev,
                    yearOfStudy: e.target.value as YearOfStudyOption | '',
                  }));
                  if (fieldErrors.yearOfStudy) {
                    setFieldErrors((prev) => ({ ...prev, yearOfStudy: undefined }));
                  }
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60 sm:min-h-[42px]"
              >
                <option value="">Select year of study</option>
                {YEAR_OF_STUDY_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              {fieldErrors.yearOfStudy && (
                <p id="profile-year-error" className="mt-1 text-xs font-semibold text-danger">
                  {fieldErrors.yearOfStudy}
                </p>
              )}
            </div>
          </fieldset>

          {/* Section 2: Interests & Available Time (Optional) */}
          <fieldset className="space-y-6 border-t border-border-hairline pt-7">
            <legend className="text-base font-semibold text-ink">
              Interests and available time <span className="font-normal text-ink-muted">(optional)</span>
            </legend>
            <p className="!mt-1 text-xs text-ink-muted">
              Leave any of these blank if you are not sure yet. You can update them anytime.
            </p>

            <div>
              <label htmlFor="profile-topics" className="block text-sm font-semibold text-ink">
                Areas or topics you are curious about
              </label>
              <p id="profile-topics-help" className="mt-0.5 text-xs text-ink-muted">
                Why we ask: helps future exploration ideas stay relevant to topics you already want
                to look into. Keep this focused on subjects or skills—not sensitive personal info.
              </p>
              <textarea
                id="profile-topics"
                rows={3}
                maxLength={PROFILE_LIMITS.curiousTopics}
                disabled={saving}
                value={fields.curiousTopics}
                aria-invalid={Boolean(fieldErrors.curiousTopics)}
                aria-describedby={
                  fieldErrors.curiousTopics
                    ? 'profile-topics-help profile-topics-error'
                    : 'profile-topics-help'
                }
                onChange={(e) => {
                  setSaveSuccess(null);
                  setSaveError(null);
                  setFields((prev) => ({ ...prev, curiousTopics: e.target.value }));
                  if (fieldErrors.curiousTopics) {
                    setFieldErrors((prev) => ({ ...prev, curiousTopics: undefined }));
                  }
                }}
                placeholder="e.g., data visualization, embedded systems, writing explainers, product design..."
                className="mt-1.5 w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60"
              />
              <div className="mt-1 flex items-center justify-between gap-2">
                {fieldErrors.curiousTopics ? (
                  <p id="profile-topics-error" className="text-xs font-semibold text-danger">
                    {fieldErrors.curiousTopics}
                  </p>
                ) : (
                  <span />
                )}
                {fields.curiousTopics.length > PROFILE_LIMITS.curiousTopics - 80 && (
                  <span className="tabular-meta text-xs text-ink-muted">
                    {fields.curiousTopics.length}/{PROFILE_LIMITS.curiousTopics}
                  </span>
                )}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  What kinds of paths do you want to explore?
                </p>
                {fields.selectedPaths.length > 0 && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setSaveSuccess(null);
                      setSaveError(null);
                      setFieldErrors((prev) => ({ ...prev, selectedPaths: undefined }));
                      setFields((prev) => ({ ...prev, selectedPaths: [] }));
                    }}
                    className="text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink disabled:opacity-50"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Why we ask: helps prioritize which path overviews and skill ideas matter most to
                you later. Select as many as you like; only the options you check are saved to your
                profile.
              </p>
              <div
                className="mt-3 rounded-md border border-border-hairline bg-surface-muted/45 px-3 py-2 text-xs"
                aria-live="polite"
              >
                <span className="font-semibold text-ink">
                  Currently selected ({normalizeSelectedPaths(fields.selectedPaths).length}):
                </span>{' '}
                <span
                  className={
                    normalizeSelectedPaths(fields.selectedPaths).length > 0
                      ? 'font-semibold text-accent'
                      : 'text-ink-muted'
                  }
                >
                  {formatSelectedPathInterests(fields.selectedPaths)}
                </span>
              </div>
              <div className="mt-3 space-y-2">
                {PROFILE_PATH_OPTIONS.map((option) => {
                  const checkboxId = `profile-path-${option.id}`;
                  const checked = fields.selectedPaths.includes(option.id);
                  return (
                    <label
                      key={option.id}
                      htmlFor={checkboxId}
                      className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors ${
                        checked
                          ? 'border-accent bg-accent-soft ring-1 ring-accent/25'
                          : 'border-border-hairline bg-canvas hover:border-accent/50'
                      } ${saving ? 'cursor-not-allowed opacity-60' : ''}`}
                    >
                      <input
                        id={checkboxId}
                        type="checkbox"
                        name="selectedPaths"
                        value={option.id}
                        disabled={saving}
                        checked={checked}
                        onChange={() => togglePath(option.id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-accent"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-ink">{option.label}</span>
                          {checked && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                              <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                              <span>Selected</span>
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {fieldErrors.selectedPaths && (
                <p className="mt-1.5 text-xs font-semibold text-danger">
                  {fieldErrors.selectedPaths}
                </p>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  How much time can you usually spend exploring in a week?
                </p>
                {fields.weeklyTime && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setSaveSuccess(null);
                      setFields((prev) => ({ ...prev, weeklyTime: '' }));
                    }}
                    className="text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink"
                  >
                    Clear choice
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Why we ask: helps keep future exploration suggestions realistic alongside classes,
                labs, and exams.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {WEEKLY_TIME_OPTIONS.map((opt) => {
                  const selected = fields.weeklyTime === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-sm transition-colors ${
                        selected
                          ? 'border-accent bg-accent-soft/60 font-semibold text-ink'
                          : 'border-border-hairline bg-canvas text-ink-muted hover:border-accent/50 hover:text-ink'
                      } ${saving ? 'cursor-not-allowed opacity-60' : ''}`}
                    >
                      <input
                        type="radio"
                        name="weeklyTime"
                        disabled={saving}
                        checked={selected}
                        value={opt.value}
                        onChange={() => {
                          setSaveSuccess(null);
                          setSaveError(null);
                          setFields((prev) => ({ ...prev, weeklyTime: opt.value }));
                        }}
                        className="h-4 w-4 shrink-0 accent-accent"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </fieldset>

          {/* Status & feedback */}
          <div aria-live="polite">
            {saveError && (
              <p
                role="alert"
                className="rounded-md border border-danger/30 bg-danger-soft p-3 text-xs font-semibold leading-relaxed text-danger"
              >
                {saveError}
              </p>
            )}
            {saveSuccess && (
              <div className="rounded-md border border-accent/30 bg-accent-soft p-4 text-xs text-accent">
                <p className="flex items-start gap-2 font-semibold">
                  <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>{saveSuccess}</span>
                </p>
                {profile && (
                  <p className="mt-1.5 pl-6 text-ink">
                    <span className="font-semibold">Saved path interests:</span>{' '}
                    {formatSelectedPathInterests(profile.selectedPaths)}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'questionnaire' })}
                    className="inline-flex min-h-[40px] items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                  >
                    <span>Open Interests &amp; About Myself</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'exploration' })}
                    className="inline-flex min-h-[40px] items-center font-semibold text-ink underline underline-offset-4 hover:text-accent"
                  >
                    Open My exploration
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
                    className="inline-flex min-h-[40px] items-center font-semibold text-ink underline underline-offset-4 hover:text-accent"
                  >
                    Exploring paths
                  </button>
                </div>
              </div>
            )}
          </div>

          {signOutError && (
            <p
              role="alert"
              className="rounded-md border border-danger/30 bg-danger-soft p-3 text-xs font-semibold text-danger"
            >
              {signOutError}
            </p>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 border-t border-border-hairline pt-6">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-55 whitespace-nowrap sm:min-h-[40px]"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />}
              <span>
                {saving
                  ? isEditing
                    ? 'Saving changes...'
                    : 'Saving profile...'
                  : isEditing
                    ? 'Save changes'
                    : 'Save profile'}
              </span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => onNavigate(returnTo ?? { page: 'exploration' })}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-50 whitespace-nowrap sm:min-h-[40px]"
            >
              {returnTo ? 'Return to previous page' : isEditing ? 'Back to My exploration' : 'Continue later'}
            </button>

            <button
              type="button"
              disabled={saving || signingOut}
              onClick={onSignOut}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-ink-muted transition-colors hover:text-danger disabled:opacity-50 whitespace-nowrap sm:ml-auto sm:min-h-[40px]"
            >
              {signingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
              ) : (
                <LogOut className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
