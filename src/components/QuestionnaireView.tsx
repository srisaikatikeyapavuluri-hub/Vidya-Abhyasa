import { useEffect, useRef, useState, type FormEvent } from 'react';
import { sendEmailVerification, type User } from 'firebase/auth';
import { AlertCircle, ArrowRight, Check, Loader2, LogOut, RotateCcw } from 'lucide-react';
import {
  formatSelectedPathInterests,
  normalizeSelectedPaths,
  PROFILE_PATH_OPTIONS,
  updateProfileSelectedPaths,
} from '../lib/profile';
import {
  ACTIVITY_TYPE_OPTIONS,
  countAnsweredQuestions,
  EMPTY_QUESTIONNAIRE_FIELDS,
  getActivityTypeLabel,
  getLearningEasierLabel,
  getLearningHarderLabel,
  getQuestionnaireSyncKey,
  getStartingStyleLabel,
  LEARNING_EASIER_OPTIONS,
  LEARNING_HARDER_OPTIONS,
  normalizeActivityTypes,
  normalizeLearningEasier,
  normalizeLearningHarder,
  NOT_ANSWERED_LABEL,
  QUESTIONNAIRE_LIMITS,
  questionnaireToFields,
  saveStudentQuestionnaire,
  STARTING_STYLE_OPTIONS,
  validateQuestionnaireFields,
  type QuestionnaireValidationErrors,
} from '../lib/questionnaire';
import { formatEntryDate, parseFriendlyError } from '../lib/validation';
import type {
  ActivityTypeOption,
  AppView,
  LearningEasierOption,
  LearningHarderOption,
  ProfilePathInterest,
  StartingStyleOption,
  StudentProfile,
  StudentQuestionnaire,
  StudentQuestionnaireFields,
} from '../types';

interface QuestionnaireViewProps {
  user: User | null;
  authReady: boolean;
  profile: StudentProfile | null;
  profileLoading: boolean;
  profileLoadError: string | null;
  onRetryProfileLoad: () => void;
  onProfileSaved: (saved: StudentProfile) => void;
  questionnaire: StudentQuestionnaire | null;
  questionnaireLoading: boolean;
  questionnaireLoadError: string | null;
  onRetryQuestionnaireLoad: () => void;
  onQuestionnaireSaved: (saved: StudentQuestionnaire) => void;
  fromProfileSetup?: boolean;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  signOutError: string | null;
  onNavigate: (view: AppView) => void;
}

function samePathSelection(a: ProfilePathInterest[], b: ProfilePathInterest[]): boolean {
  const left = normalizeSelectedPaths(a).slice().sort().join(',');
  const right = normalizeSelectedPaths(b).slice().sort().join(',');
  return left === right;
}

export function QuestionnaireView({
  user,
  authReady,
  profile,
  profileLoading,
  profileLoadError,
  onRetryProfileLoad,
  onProfileSaved,
  questionnaire,
  questionnaireLoading,
  questionnaireLoadError,
  onRetryQuestionnaireLoad,
  onQuestionnaireSaved,
  fromProfileSetup = false,
  onSignOut,
  signingOut,
  signOutError,
  onNavigate,
}: QuestionnaireViewProps) {
  const [fields, setFields] = useState<StudentQuestionnaireFields>(() =>
    questionnaire ? questionnaireToFields(questionnaire) : EMPTY_QUESTIONNAIRE_FIELDS,
  );
  const [pathDraft, setPathDraft] = useState<ProfilePathInterest[]>(() =>
    profile ? normalizeSelectedPaths(profile.selectedPaths) : [],
  );
  const [editingPaths, setEditingPaths] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<QuestionnaireValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [savedPathsUpdated, setSavedPathsUpdated] = useState(false);

  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [verifyErr, setVerifyErr] = useState<string | null>(null);

  const submittingRef = useRef(false);
  const hydratedQuestionnaireRef = useRef<string | null>(null);
  const hydratedPathsRef = useRef<string | null>(null);

  // Hydrate questionnaire fields when saved answers load or change for the current user
  useEffect(() => {
    if (!user) {
      hydratedQuestionnaireRef.current = null;
      setFields(EMPTY_QUESTIONNAIRE_FIELDS);
      return;
    }
    if (questionnaireLoading) return;

    if (questionnaire) {
      const nextKey = getQuestionnaireSyncKey(user.uid, questionnaire);
      if (hydratedQuestionnaireRef.current !== nextKey) {
        setFields(questionnaireToFields(questionnaire));
        hydratedQuestionnaireRef.current = nextKey;
      }
    } else {
      const emptyKey = `${user.uid}:empty`;
      if (hydratedQuestionnaireRef.current !== emptyKey) {
        setFields(EMPTY_QUESTIONNAIRE_FIELDS);
        hydratedQuestionnaireRef.current = emptyKey;
      }
    }
  }, [user, questionnaire, questionnaireLoading]);

  // Keep path-interest draft in sync with the student's actual saved profile selections
  useEffect(() => {
    if (!user || !profile) {
      hydratedPathsRef.current = null;
      setPathDraft([]);
      return;
    }
    if (profileLoading) return;

    const normalized = normalizeSelectedPaths(profile.selectedPaths);
    const updatedMs =
      profile.updatedAt && typeof profile.updatedAt.toMillis === 'function'
        ? String(profile.updatedAt.toMillis())
        : '';
    const nextKey = `${user.uid}|${updatedMs}|${normalized.join(',')}`;
    if (hydratedPathsRef.current !== nextKey) {
      setPathDraft(normalized);
      hydratedPathsRef.current = nextKey;
    }
  }, [user, profile, profileLoading]);

  if (!authReady || (user && (profileLoading || questionnaireLoading))) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <div
          className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8"
          aria-busy="true"
          aria-label="Loading questionnaire"
        >
          <div className="h-4 w-44 animate-pulse rounded bg-surface-muted" />
          <div className="mt-3 h-7 w-72 animate-pulse rounded bg-surface-muted" />
          <div className="mt-6 space-y-5">
            <div className="h-24 w-full animate-pulse rounded bg-surface-muted" />
            <div className="h-28 w-full animate-pulse rounded bg-surface-muted" />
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
            Sign in first so your Interests &amp; About Myself answers stay private to your account.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'signup' })}
              className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login' })}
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

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-ink">Complete profile setup first</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            This questionnaire reuses your saved profile interests as context and stores your
            answers under your student record. Finish profile setup first, then return here.
          </p>
          {profileLoadError && (
            <div
              role="alert"
              className="mt-5 rounded-md border border-danger/30 bg-danger-soft p-4 text-xs text-danger"
            >
              <p className="flex items-start gap-2 font-semibold">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{profileLoadError}</span>
              </p>
              <button
                type="button"
                onClick={onRetryProfileLoad}
                className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Retry loading profile</span>
              </button>
            </div>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'profile-setup' })}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
            >
              <span>Set up profile</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'exploration' })}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              Back to My exploration
            </button>
          </div>
        </div>
      </div>
    );
  }

  const toggleProfilePath = (pathId: ProfilePathInterest) => {
    setSaveSuccess(null);
    setSaveError(null);
    setSavedPathsUpdated(false);
    setPathDraft((prev) => {
      const current = normalizeSelectedPaths(prev);
      const exists = current.includes(pathId);
      return exists
        ? current.filter((p) => p !== pathId)
        : normalizeSelectedPaths([...current, pathId]);
    });
  };

  const toggleActivityType = (id: ActivityTypeOption) => {
    setSaveSuccess(null);
    setSaveError(null);
    setFieldErrors((prev) => ({ ...prev, activityTypesToTry: undefined }));
    setFields((prev) => {
      const current = normalizeActivityTypes(prev.activityTypesToTry);
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : normalizeActivityTypes([...current, id]);
      return { ...prev, activityTypesToTry: next };
    });
  };

  const toggleEasier = (id: LearningEasierOption) => {
    setSaveSuccess(null);
    setSaveError(null);
    setFieldErrors((prev) => ({ ...prev, makesLearningEasier: undefined }));
    setFields((prev) => {
      const current = normalizeLearningEasier(prev.makesLearningEasier);
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : normalizeLearningEasier([...current, id]);
      return { ...prev, makesLearningEasier: next };
    });
  };

  const toggleHarder = (id: LearningHarderOption) => {
    setSaveSuccess(null);
    setSaveError(null);
    setFieldErrors((prev) => ({ ...prev, makesLearningHarder: undefined }));
    setFields((prev) => {
      const current = normalizeLearningHarder(prev.makesLearningHarder);
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : normalizeLearningHarder([...current, id]);
      return { ...prev, makesLearningHarder: next };
    });
  };

  const handleResendVerification = async () => {
    setVerifyBusy(true);
    setVerifyMsg(null);
    setVerifyErr(null);
    try {
      await sendEmailVerification(user);
      setVerifyMsg('Verification email sent. Verify your email, then refresh this page before saving.');
    } catch {
      setVerifyErr('Could not send the verification email right now. Please try again shortly.');
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setSaveError(null);
    setSaveSuccess(null);
    setSavedPathsUpdated(false);

    const errors = validateQuestionnaireFields(fields);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setSaving(true);

    const pathsChanged = !samePathSelection(pathDraft, profile.selectedPaths);
    let pathsWereUpdated = false;

    try {
      // Save updated profile path interests only if the student actually changed them
      if (pathsChanged) {
        const updatedProfile = await updateProfileSelectedPaths(user.uid, pathDraft);
        const normalizedSavedPaths = normalizeSelectedPaths(updatedProfile.selectedPaths);
        const updatedMs =
          updatedProfile.updatedAt && typeof updatedProfile.updatedAt.toMillis === 'function'
            ? String(updatedProfile.updatedAt.toMillis())
            : '';
        hydratedPathsRef.current = `${user.uid}|${updatedMs}|${normalizedSavedPaths.join(',')}`;
        setPathDraft(normalizedSavedPaths);
        onProfileSaved(updatedProfile);
        pathsWereUpdated = true;
      }

      const isExisting = questionnaire !== null;
      const saved = await saveStudentQuestionnaire(user.uid, fields, isExisting);
      hydratedQuestionnaireRef.current = getQuestionnaireSyncKey(user.uid, saved);
      setFields(questionnaireToFields(saved));
      onQuestionnaireSaved(saved);
      setSavedPathsUpdated(pathsWereUpdated);
      setEditingPaths(false);
      setSaveSuccess(
        isExisting
          ? 'Your updated answers are saved to your private account record.'
          : 'Your answers are saved to your private account record.',
      );
    } catch (error) {
      const baseMsg = parseFriendlyError(
        error,
        'Could not save your answers right now. Everything you entered is still in the form—please try again.',
      );
      setSaveError(
        pathsWereUpdated
          ? `Your updated path interests were saved, but your questionnaire answers could not be saved yet: ${baseMsg}`
          : baseMsg,
      );
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const isEditing = questionnaire !== null;
  const savedProfilePaths = normalizeSelectedPaths(profile.selectedPaths);
  const draftProfilePaths = normalizeSelectedPaths(pathDraft);
  const answeredSavedCount = questionnaire ? countAnsweredQuestions(questionnaire) : 0;
  const pathsDiffer = !samePathSelection(draftProfilePaths, savedProfilePaths);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
        <header className="border-b border-border-hairline pb-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xs text-ink-muted">
              {isEditing
                ? 'Saved questionnaire · Optional · Edit anytime'
                : 'Optional step after profile setup'}
            </p>
            {isEditing && questionnaire.updatedAt && (
              <p className="tabular-meta text-xs text-ink-muted">
                Updated {formatEntryDate(questionnaire.updatedAt)}
              </p>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">
            Interests &amp; About Myself
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
            Use these optional questions to note what you are curious about, what kinds of work you
            want to try, and what helps or slows you down when learning a new task.
          </p>
          <p className="mt-2 rounded-md border border-border-hairline bg-canvas px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
            <strong className="text-ink">What this is (and is not):</strong> Your answers are kept
            privately as context for future exploration suggestions. This is{' '}
            <strong>not</strong> a validated psychological or neuropsychological test, diagnosis,
            personality assessment, or measure of innate talent, and it does not produce a
            career-fit score or label. We do not ask about mental health, diagnoses, trauma, grades,
            or family finances.
          </p>
        </header>

        {fromProfileSetup && !isEditing && (
          <div className="mt-6 rounded-md border border-accent/25 bg-accent-soft px-4 py-3 text-xs leading-relaxed text-accent">
            <span className="font-semibold">Profile saved.</span> You can fill out as many or as few
            of these optional questions as you like, or skip for now and return anytime.
          </div>
        )}

        {(profileLoadError || questionnaireLoadError) && (
          <div
            role="alert"
            className="mt-6 rounded-md border border-danger/30 bg-danger-soft p-4 text-xs text-danger"
          >
            <p className="flex items-start gap-2 font-semibold">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{questionnaireLoadError ?? profileLoadError}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {questionnaireLoadError && (
                <button
                  type="button"
                  onClick={onRetryQuestionnaireLoad}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Retry loading answers</span>
                </button>
              )}
              {profileLoadError && (
                <button
                  type="button"
                  onClick={onRetryProfileLoad}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Retry loading profile</span>
                </button>
              )}
            </div>
          </div>
        )}

        {!user.emailVerified && (
          <div className="mt-6 rounded-md border border-caution/30 bg-caution-soft p-4 text-xs leading-relaxed text-ink">
            <p className="font-semibold text-caution">Email verification required to save</p>
            <p className="mt-1 text-ink-muted">
              Your account email ({user.email ?? 'current account'}) is not verified yet. Verify it
              first so your answers can be saved securely.
            </p>
            <button
              type="button"
              disabled={verifyBusy}
              onClick={handleResendVerification}
              className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-md border border-border-hairline bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent disabled:opacity-50"
            >
              {verifyBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />}
              <span>{verifyBusy ? 'Sending...' : 'Resend verification email'}</span>
            </button>
            {verifyMsg && <p className="mt-2 font-semibold text-accent">{verifyMsg}</p>}
            {verifyErr && <p className="mt-2 font-semibold text-danger">{verifyErr}</p>}
          </div>
        )}

        {/* Saved answers summary (only shown when returning to saved answers) */}
        {isEditing && questionnaire && (
          <section
            aria-label="Saved questionnaire summary"
            className="mt-6 rounded-md border border-border-hairline bg-canvas p-4 text-xs leading-relaxed"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-ink">Saved summary</h2>
              <span className="tabular-meta text-ink-muted">
                {answeredSavedCount} of 6 questions answered
              </span>
            </div>
            <dl className="mt-3 space-y-2 text-ink-muted">
              <div>
                <dt className="font-semibold text-ink">Topics to explore:</dt>
                <dd>{questionnaire.topicsToExplore || NOT_ANSWERED_LABEL}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Activities to try:</dt>
                <dd>
                  {questionnaire.activityTypesToTry.length > 0
                    ? questionnaire.activityTypesToTry.map(getActivityTypeLabel).join('; ')
                    : NOT_ANSWERED_LABEL}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Starting an unfamiliar task:</dt>
                <dd>{getStartingStyleLabel(questionnaire.startingStyle)}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Makes learning easier:</dt>
                <dd>
                  {questionnaire.makesLearningEasier.length > 0
                    ? questionnaire.makesLearningEasier.map(getLearningEasierLabel).join('; ')
                    : NOT_ANSWERED_LABEL}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Makes learning harder:</dt>
                <dd>
                  {questionnaire.makesLearningHarder.length > 0
                    ? questionnaire.makesLearningHarder.map(getLearningHarderLabel).join('; ')
                    : NOT_ANSWERED_LABEL}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Additional note:</dt>
                <dd>{questionnaire.learningContextNote || NOT_ANSWERED_LABEL}</dd>
              </div>
            </dl>
          </section>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-8">
          {/* Context from profile: Selected path interests (only selected shown; editable on demand) */}
          <section
            aria-labelledby="profile-interests-context-heading"
            className="rounded-md border border-border-hairline bg-canvas p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="profile-interests-context-heading"
                  className="text-base font-semibold text-ink"
                >
                  Your selected path interests
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  From your profile ({profile.courseOrDegree} · {profile.disciplineOrBranch} ·{' '}
                  {profile.yearOfStudy}). Only the options you selected are shown below.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditingPaths((prev) => !prev)}
                className="inline-flex min-h-[36px] shrink-0 items-center text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover disabled:opacity-50"
              >
                {editingPaths ? 'Hide options' : 'Review or update'}
              </button>
            </div>

            <div className="mt-3 text-xs">
              <p
                className={
                  draftProfilePaths.length > 0 ? 'font-semibold text-accent' : 'text-ink-muted'
                }
              >
                {formatSelectedPathInterests(draftProfilePaths)}
              </p>
              {pathsDiffer && (
                <p className="mt-1 text-caution">
                  Unsaved change to path interests — saved when you click Save below.
                </p>
              )}
            </div>

            {editingPaths && (
              <div className="mt-4 border-t border-border-hairline pt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-ink-muted">
                    Check or uncheck options to update your profile interests. Nothing is selected
                    for you automatically.
                  </p>
                  {draftProfilePaths.length > 0 && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        setSaveSuccess(null);
                        setSaveError(null);
                        setPathDraft([]);
                      }}
                      className="text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink disabled:opacity-50"
                    >
                      Clear all
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {PROFILE_PATH_OPTIONS.map((option) => {
                    const checkboxId = `q-profile-path-${option.id}`;
                    const checked = draftProfilePaths.includes(option.id);
                    return (
                      <label
                        key={option.id}
                        htmlFor={checkboxId}
                        className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors ${
                          checked
                            ? 'border-accent bg-accent-soft ring-1 ring-accent/25'
                            : 'border-border-hairline bg-surface hover:border-accent/50'
                        } ${saving ? 'cursor-not-allowed opacity-60' : ''}`}
                      >
                        <input
                          id={checkboxId}
                          type="checkbox"
                          name="profileSelectedPaths"
                          value={option.id}
                          disabled={saving}
                          checked={checked}
                          onChange={() => toggleProfilePath(option.id)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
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
                          <span className="mt-0.5 block text-xs text-ink-muted">
                            {option.description}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Q1: Topics to explore */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label htmlFor="q-topics" className="text-sm font-semibold text-ink">
                1. Topics, problems, or subjects you want to explore{' '}
                <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              {profile.curiousTopics && !fields.topicsToExplore.trim() && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setSaveSuccess(null);
                    setSaveError(null);
                    setFields((prev) => ({
                      ...prev,
                      topicsToExplore: profile.curiousTopics.slice(
                        0,
                        QUESTIONNAIRE_LIMITS.topicsToExplore,
                      ),
                    }));
                  }}
                  className="text-xs font-semibold text-accent underline underline-offset-2 hover:text-accent-hover disabled:opacity-50"
                >
                  Copy from profile
                </button>
              )}
            </div>
            <p id="q-topics-help" className="mt-1 text-xs text-ink-muted">
              Which topics, questions, or practical subjects feel worth looking into right now?
              {profile.curiousTopics ? ` Profile note: “${profile.curiousTopics}”.` : ''}
            </p>
            <textarea
              id="q-topics"
              rows={3}
              maxLength={QUESTIONNAIRE_LIMITS.topicsToExplore}
              disabled={saving}
              value={fields.topicsToExplore}
              aria-invalid={Boolean(fieldErrors.topicsToExplore)}
              aria-describedby={
                fieldErrors.topicsToExplore ? 'q-topics-help q-topics-error' : 'q-topics-help'
              }
              onChange={(e) => {
                setSaveSuccess(null);
                setSaveError(null);
                setFields((prev) => ({ ...prev, topicsToExplore: e.target.value }));
                if (fieldErrors.topicsToExplore) {
                  setFieldErrors((prev) => ({ ...prev, topicsToExplore: undefined }));
                }
              }}
              placeholder="e.g., energy data analysis, explaining concepts clearly, small web tools, hardware testing..."
              className="mt-2 w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60"
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              {fieldErrors.topicsToExplore ? (
                <p id="q-topics-error" className="text-xs font-semibold text-danger">
                  {fieldErrors.topicsToExplore}
                </p>
              ) : (
                <span />
              )}
              {fields.topicsToExplore.length > QUESTIONNAIRE_LIMITS.topicsToExplore - 100 && (
                <span className="tabular-meta text-xs text-ink-muted">
                  {fields.topicsToExplore.length}/{QUESTIONNAIRE_LIMITS.topicsToExplore}
                </span>
              )}
            </div>
          </div>

          {/* Q2: Activities / kinds of work to try */}
          <fieldset className="border-t border-border-hairline pt-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <legend className="text-sm font-semibold text-ink">
                2. Kinds of work or activities you enjoy or want to try{' '}
                <span className="font-normal text-ink-muted">(optional)</span>
              </legend>
              {fields.activityTypesToTry.length > 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setSaveSuccess(null);
                    setSaveError(null);
                    setFields((prev) => ({ ...prev, activityTypesToTry: [] }));
                  }}
                  className="text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink disabled:opacity-50"
                >
                  Clear choices
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Select any that sound interesting to try right now, or leave all blank.
            </p>
            <div className="mt-3 space-y-2">
              {ACTIVITY_TYPE_OPTIONS.map((option) => {
                const checkboxId = `q-activity-${option.id}`;
                const checked = fields.activityTypesToTry.includes(option.id);
                return (
                  <label
                    key={option.id}
                    htmlFor={checkboxId}
                    className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors ${
                      checked
                        ? 'border-accent bg-accent-soft text-ink ring-1 ring-accent/25'
                        : 'border-border-hairline bg-canvas text-ink hover:border-accent/50'
                    } ${saving ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <input
                      id={checkboxId}
                      type="checkbox"
                      name="activityTypesToTry"
                      value={option.id}
                      disabled={saving}
                      checked={checked}
                      onChange={() => toggleActivityType(option.id)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                    />
                    <span className="min-w-0 flex-1 leading-snug">{option.label}</span>
                  </label>
                );
              })}
            </div>
            {fieldErrors.activityTypesToTry && (
              <p className="mt-1.5 text-xs font-semibold text-danger">
                {fieldErrors.activityTypesToTry}
              </p>
            )}
          </fieldset>

          {/* Q3: Starting style */}
          <fieldset className="border-t border-border-hairline pt-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <legend className="text-sm font-semibold text-ink">
                3. When starting something unfamiliar, what usually feels most natural?{' '}
                <span className="font-normal text-ink-muted">(optional)</span>
              </legend>
              {fields.startingStyle && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setSaveSuccess(null);
                    setSaveError(null);
                    setFields((prev) => ({ ...prev, startingStyle: '' }));
                  }}
                  className="text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink disabled:opacity-50"
                >
                  Clear choice
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              A practical preference for structuring activities—not a fixed label or learning type.
            </p>
            <div className="mt-3 space-y-2">
              {STARTING_STYLE_OPTIONS.map((option) => {
                const radioId = `q-start-${option.value}`;
                const selected = fields.startingStyle === option.value;
                return (
                  <label
                    key={option.value}
                    htmlFor={radioId}
                    className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors ${
                      selected
                        ? 'border-accent bg-accent-soft font-semibold text-ink ring-1 ring-accent/25'
                        : 'border-border-hairline bg-canvas text-ink hover:border-accent/50'
                    } ${saving ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <input
                      id={radioId}
                      type="radio"
                      name="startingStyle"
                      value={option.value}
                      disabled={saving}
                      checked={selected}
                      onChange={() => {
                        setSaveSuccess(null);
                        setSaveError(null);
                        setFieldErrors((prev) => ({ ...prev, startingStyle: undefined }));
                        setFields((prev) => ({
                          ...prev,
                          startingStyle: option.value as StartingStyleOption,
                        }));
                      }}
                      className="h-4 w-4 shrink-0 accent-accent"
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </div>
            {fieldErrors.startingStyle && (
              <p className="mt-1.5 text-xs font-semibold text-danger">
                {fieldErrors.startingStyle}
              </p>
            )}
          </fieldset>

          {/* Q4: Makes learning easier */}
          <fieldset className="border-t border-border-hairline pt-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <legend className="text-sm font-semibold text-ink">
                4. What tends to make learning a task easier for you?{' '}
                <span className="font-normal text-ink-muted">(optional)</span>
              </legend>
              {fields.makesLearningEasier.length > 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setSaveSuccess(null);
                    setSaveError(null);
                    setFields((prev) => ({ ...prev, makesLearningEasier: [] }));
                  }}
                  className="text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink disabled:opacity-50"
                >
                  Clear choices
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-muted">Select any that apply, or leave blank.</p>
            <div className="mt-3 space-y-2">
              {LEARNING_EASIER_OPTIONS.map((option) => {
                const checkboxId = `q-easier-${option.id}`;
                const checked = fields.makesLearningEasier.includes(option.id);
                return (
                  <label
                    key={option.id}
                    htmlFor={checkboxId}
                    className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors ${
                      checked
                        ? 'border-accent bg-accent-soft text-ink ring-1 ring-accent/25'
                        : 'border-border-hairline bg-canvas text-ink hover:border-accent/50'
                    } ${saving ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <input
                      id={checkboxId}
                      type="checkbox"
                      name="makesLearningEasier"
                      value={option.id}
                      disabled={saving}
                      checked={checked}
                      onChange={() => toggleEasier(option.id)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                    />
                    <span className="min-w-0 flex-1 leading-snug">{option.label}</span>
                  </label>
                );
              })}
            </div>
            {fieldErrors.makesLearningEasier && (
              <p className="mt-1.5 text-xs font-semibold text-danger">
                {fieldErrors.makesLearningEasier}
              </p>
            )}
          </fieldset>

          {/* Q5: Makes learning harder */}
          <fieldset className="border-t border-border-hairline pt-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <legend className="text-sm font-semibold text-ink">
                5. What tends to make a new task feel slower or harder?{' '}
                <span className="font-normal text-ink-muted">(optional)</span>
              </legend>
              {fields.makesLearningHarder.length > 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setSaveSuccess(null);
                    setSaveError(null);
                    setFields((prev) => ({ ...prev, makesLearningHarder: [] }));
                  }}
                  className="text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink disabled:opacity-50"
                >
                  Clear choices
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-muted">Select any that apply, or leave blank.</p>
            <div className="mt-3 space-y-2">
              {LEARNING_HARDER_OPTIONS.map((option) => {
                const checkboxId = `q-harder-${option.id}`;
                const checked = fields.makesLearningHarder.includes(option.id);
                return (
                  <label
                    key={option.id}
                    htmlFor={checkboxId}
                    className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors ${
                      checked
                        ? 'border-accent bg-accent-soft text-ink ring-1 ring-accent/25'
                        : 'border-border-hairline bg-canvas text-ink hover:border-accent/50'
                    } ${saving ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <input
                      id={checkboxId}
                      type="checkbox"
                      name="makesLearningHarder"
                      value={option.id}
                      disabled={saving}
                      checked={checked}
                      onChange={() => toggleHarder(option.id)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                    />
                    <span className="min-w-0 flex-1 leading-snug">{option.label}</span>
                  </label>
                );
              })}
            </div>
            {fieldErrors.makesLearningHarder && (
              <p className="mt-1.5 text-xs font-semibold text-danger">
                {fieldErrors.makesLearningHarder}
              </p>
            )}
          </fieldset>

          {/* Q6: Open note */}
          <div className="border-t border-border-hairline pt-7">
            <label htmlFor="q-note" className="block text-sm font-semibold text-ink">
              6. Anything else about how you learn or what you want to try?{' '}
              <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <p id="q-note-help" className="mt-1 text-xs text-ink-muted">
              Keep this focused on learning and activities. Please skip sensitive personal details,
              health information, grades, or family finances.
            </p>
            <textarea
              id="q-note"
              rows={3}
              maxLength={QUESTIONNAIRE_LIMITS.learningContextNote}
              disabled={saving}
              value={fields.learningContextNote}
              aria-invalid={Boolean(fieldErrors.learningContextNote)}
              aria-describedby={
                fieldErrors.learningContextNote ? 'q-note-help q-note-error' : 'q-note-help'
              }
              onChange={(e) => {
                setSaveSuccess(null);
                setSaveError(null);
                setFields((prev) => ({ ...prev, learningContextNote: e.target.value }));
                if (fieldErrors.learningContextNote) {
                  setFieldErrors((prev) => ({ ...prev, learningContextNote: undefined }));
                }
              }}
              placeholder="e.g., I do better with 45-minute tasks during weekdays than open-ended weekend projects..."
              className="mt-2 w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60"
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              {fieldErrors.learningContextNote ? (
                <p id="q-note-error" className="text-xs font-semibold text-danger">
                  {fieldErrors.learningContextNote}
                </p>
              ) : (
                <span />
              )}
              {fields.learningContextNote.length > QUESTIONNAIRE_LIMITS.learningContextNote - 100 && (
                <span className="tabular-meta text-xs text-ink-muted">
                  {fields.learningContextNote.length}/{QUESTIONNAIRE_LIMITS.learningContextNote}
                </span>
              )}
            </div>
          </div>

          {/* Save feedback */}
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
                {savedPathsUpdated && (
                  <p className="mt-1.5 pl-6 text-ink">
                    <span className="font-semibold">Updated profile path interests:</span>{' '}
                    {formatSelectedPathInterests(profile.selectedPaths)}
                  </p>
                )}
                <p className="mt-1.5 pl-6 text-ink-muted">
                  Saved answers will be used only as context in future steps—not as a test or
                  verdict.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3 pl-6">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'suggestions' })}
                    className="inline-flex min-h-[40px] items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                  >
                    <span>View suggestions to explore</span>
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
                  ? 'Saving answers...'
                  : isEditing
                    ? 'Save updated answers'
                    : 'Save answers'}
              </span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => onNavigate({ page: 'exploration' })}
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-50 whitespace-nowrap sm:min-h-[40px]"
            >
              {isEditing ? 'Back to My exploration' : 'Skip for now'}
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
