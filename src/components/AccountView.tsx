import { useState } from 'react';
import { sendEmailVerification, type User } from 'firebase/auth';
import { ArrowRight, Loader2, LogOut } from 'lucide-react';
import { COPY } from '../data/catalog';
import {
  formatSelectedPathInterests,
  getAccountDisplayLabel,
  getWeeklyTimeLabel,
} from '../lib/profile';
import { countAnsweredQuestions } from '../lib/questionnaire';
import { getResourceById } from '../data/learningResources';
import type { SavedResourcesMap } from '../lib/learningResources';
import { BACKEND_STATUS } from '../lib/storageAdapter';
import type {
  AppView,
  CustomTopic,
  ProfileLinkRecord,
  SkillCheckIn,
  StudentProfile,
  StudentQuestionnaire,
} from '../types';

interface AccountViewProps {
  user: User | null;
  authReady: boolean;
  profile: StudentProfile | null;
  profileLoading: boolean;
  questionnaire: StudentQuestionnaire | null;
  questionnaireLoading: boolean;
  savedResources: SavedResourcesMap;
  savedResourcesLoading: boolean;
  customTopics: CustomTopic[];
  customTopicsLoading: boolean;
  checkIns: SkillCheckIn[];
  checkInsLoading: boolean;
  profileLinks: ProfileLinkRecord[];
  profileLinksLoading: boolean;
  signingOut: boolean;
  signOutError: string | null;
  onRefreshEmailVerification?: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function AccountView({
  user,
  authReady,
  profile,
  profileLoading,
  questionnaire,
  questionnaireLoading,
  savedResources,
  savedResourcesLoading,
  customTopics,
  customTopicsLoading,
  checkIns,
  checkInsLoading,
  profileLinks,
  profileLinksLoading,
  signingOut,
  signOutError,
  onRefreshEmailVerification,
  onSignOut,
  onNavigate,
}: AccountViewProps) {
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyCheckBusy, setVerifyCheckBusy] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [verifyErr, setVerifyErr] = useState<string | null>(null);

  const savedRecords = Object.values(savedResources);
  const plannedCount = savedRecords.filter((r) => r.status === 'planned').length;
  const usedCount = savedRecords.filter((r) => r.status === 'used').length;
  const privateLinksCount = profileLinks.filter((l) => l.visibility === 'private').length;
  const signedInLinksCount = profileLinks.filter((l) => l.visibility === 'signed-in').length;

  const handleResendVerification = async () => {
    if (!user) return;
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
    if (!user) return;
    setVerifyCheckBusy(true);
    setVerifyMsg(null);
    setVerifyErr(null);
    try {
      const verified = onRefreshEmailVerification
        ? await onRefreshEmailVerification()
        : (await user.reload(), await user.getIdToken(true), user.emailVerified);
      if (verified) {
        setVerifyMsg('Email verified! All saving features are now unlocked.');
      } else {
        setVerifyErr('Your email is not verified yet. Open the verification link in your inbox, then try again.');
      }
    } catch {
      setVerifyErr('Could not check verification status right now. Please try again shortly.');
    } finally {
      setVerifyCheckBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <h1 className="text-3xl font-semibold text-ink sm:text-4xl">Account &amp; privacy</h1>
      <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
        {COPY.privacy.signInNotice}
      </p>

      <section className="mt-8 rounded-lg border border-border-hairline bg-surface p-6">
        <h2 className="text-lg font-semibold text-ink">Current account status</h2>
        {!authReady ? (
          <div className="mt-3 space-y-2">
            <div className="h-4 w-44 animate-pulse rounded bg-surface-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-surface-muted" />
          </div>
        ) : user ? (
          <div className="mt-3 space-y-4">
            <dl className="divide-y divide-border-hairline rounded-md border border-border-hairline bg-canvas text-sm">
              <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs text-ink-muted">Display name</dt>
                <dd className="font-semibold text-ink">
                  {getAccountDisplayLabel(profile, user.displayName)}
                </dd>
              </div>
              <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs text-ink-muted">Phone number (optional)</dt>
                <dd className="text-xs text-ink">
                  {profile?.phoneNumber ? (
                    <span className="tabular-meta font-semibold">{profile.phoneNumber}</span>
                  ) : (
                    <span className="text-ink-muted">Not provided</span>
                  )}
                </dd>
              </div>
              <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs text-ink-muted">Account email (sign-in settings only)</dt>
                <dd className="break-all text-xs font-semibold text-ink">
                  {user.email ?? 'Signed-in account'}
                </dd>
              </div>
              <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs text-ink-muted">Email verification</dt>
                <dd className="text-xs font-semibold">
                  {user.emailVerified ? (
                    <span className="text-accent">Verified</span>
                  ) : (
                    <span className="text-caution">Not verified yet</span>
                  )}
                </dd>
              </div>
              <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
                <dt className="text-xs text-ink-muted">Saved profile</dt>
                <dd className="text-xs text-ink sm:text-right">
                  {profileLoading ? (
                    <span className="text-ink-muted">Loading...</span>
                  ) : profile ? (
                    <div className="space-y-1">
                      <p className="font-semibold">
                        {profile.courseOrDegree} · {profile.disciplineOrBranch} ·{' '}
                        {profile.yearOfStudy}
                      </p>
                      <p className="text-ink-muted">
                        Path interests: {formatSelectedPathInterests(profile.selectedPaths)}
                      </p>
                      {profile.weeklyTime && (
                        <p className="text-ink-muted">{getWeeklyTimeLabel(profile.weeklyTime)}</p>
                      )}
                      {profile.curiousTopics && (
                        <p className="max-w-md text-ink-muted sm:ml-auto">
                          Topics: {profile.curiousTopics}
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="font-semibold text-caution">Not set up yet</span>
                  )}
                </dd>
              </div>
              <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs text-ink-muted">Interests &amp; About Myself</dt>
                <dd className="text-xs text-ink sm:text-right">
                  {questionnaireLoading ? (
                    <span className="text-ink-muted">Loading...</span>
                  ) : questionnaire ? (
                    <span className="font-semibold text-accent">
                      Saved ({countAnsweredQuestions(questionnaire)} of 6 answered)
                    </span>
                  ) : (
                    <span className="text-ink-muted">Not answered yet (optional)</span>
                  )}
                </dd>
              </div>
              <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
                <dt className="text-xs text-ink-muted">Saved learning resources</dt>
                <dd className="text-xs text-ink sm:text-right">
                  {savedResourcesLoading ? (
                    <span className="text-ink-muted">Loading...</span>
                  ) : savedRecords.length > 0 ? (
                    <div className="space-y-1">
                      <p className="font-semibold text-ink">
                        {plannedCount} planned · {usedCount} used
                      </p>
                      <p className="max-w-md text-ink-muted sm:ml-auto">
                        {savedRecords
                          .map((r) => getResourceById(r.resourceId)?.title ?? r.resourceId)
                          .join(', ')}
                      </p>
                    </div>
                  ) : (
                    <span className="text-ink-muted">None saved yet</span>
                  )}
                </dd>
              </div>
              <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
                <dt className="text-xs text-ink-muted">Your topics (private)</dt>
                <dd className="text-xs text-ink sm:text-right">
                  {customTopicsLoading ? (
                    <span className="text-ink-muted">Loading...</span>
                  ) : customTopics.length > 0 ? (
                    <div className="space-y-1">
                      <p className="font-semibold text-ink">
                        {customTopics.length}{' '}
                        {customTopics.length === 1 ? 'private topic' : 'private topics'}
                      </p>
                      <p className="max-w-md text-ink-muted sm:ml-auto">
                        {customTopics.map((t) => t.title).join(', ')}
                      </p>
                    </div>
                  ) : (
                    <span className="text-ink-muted">None added yet</span>
                  )}
                </dd>
              </div>
              <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs text-ink-muted">Saved check-ins</dt>
                <dd className="text-xs text-ink sm:text-right">
                  {checkInsLoading ? (
                    <span className="text-ink-muted">Loading...</span>
                  ) : checkIns.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'check-ins' })}
                      className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                    >
                      {checkIns.length} saved across{' '}
                      {new Set(checkIns.map((c) => c.skillKey)).size}{' '}
                      {new Set(checkIns.map((c) => c.skillKey)).size === 1
                        ? 'skill or path'
                        : 'skills or paths'}
                    </button>
                  ) : (
                    <span className="text-ink-muted">None saved yet</span>
                  )}
                </dd>
              </div>
              <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs text-ink-muted">Optional profile links</dt>
                <dd className="text-xs text-ink sm:text-right">
                  {profileLinksLoading ? (
                    <span className="text-ink-muted">Loading...</span>
                  ) : profileLinks.length > 0 ? (
                    <span>
                      {privateLinksCount} private · {signedInLinksCount} signed-in only
                    </span>
                  ) : (
                    <span className="text-ink-muted">None added</span>
                  )}
                </dd>
              </div>
            </dl>

            {!user.emailVerified && (
              <div className="rounded-md border border-caution/30 bg-caution-soft p-4 text-xs leading-relaxed text-ink">
                <p className="font-semibold text-caution">Email verification required to save</p>
                <p className="mt-1 text-ink-muted">
                  Verify {user.email ?? 'your email address'} so you can save changes to your
                  profile, questionnaire, topics, resources, and check-ins.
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
                    {verifyCheckBusy && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                    )}
                    <span>{verifyCheckBusy ? 'Checking...' : "I've verified my email"}</span>
                  </button>
                </div>
                {verifyMsg && <p className="mt-2 font-semibold text-accent">{verifyMsg}</p>}
                {verifyErr && <p className="mt-2 font-semibold text-danger">{verifyErr}</p>}
              </div>
            )}

            {signOutError && (
              <p
                role="alert"
                className="rounded-md border border-danger/30 bg-danger-soft p-3 text-xs font-semibold text-danger"
              >
                {signOutError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'profile-setup' })}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover sm:min-h-[40px]"
              >
                <span>{profile ? 'Edit profile' : 'Set up profile'}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
              {profile && (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'questionnaire' })}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-[40px]"
                >
                  <span>
                    {questionnaire ? 'Edit questionnaire' : 'Interests & About Myself'}
                  </span>
                </button>
              )}
              <button
                type="button"
                disabled={signingOut}
                onClick={onSignOut}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink-muted transition-colors hover:border-danger hover:text-danger disabled:opacity-50 sm:min-h-[40px]"
              >
                {signingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                ) : (
                  <LogOut className="h-4 w-4" strokeWidth={1.75} />
                )}
                <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            <p className="text-sm font-semibold text-ink">You are currently signed out.</p>
            <p className="text-xs leading-relaxed text-ink-muted">
              Sign in with <strong>Google</strong> or <strong>Email &amp; password</strong>. (If
              email sign-in returns an error, make sure the Email/Password provider is enabled in
              Firebase Console → Authentication → Sign-in method.)
            </p>
            <div className="flex flex-wrap items-center gap-3">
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
            </div>
          </div>
        )}
      </section>

      <section className="mt-6 rounded-lg border border-border-hairline bg-surface p-6">
        <h2 className="text-lg font-semibold text-ink">Feature status</h2>
        <p className="mt-2 text-sm font-semibold text-ink">{BACKEND_STATUS.label}</p>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
          <li>
            <strong>Active now:</strong> Google Sign-In, Email &amp; password sign-up/login (once
            enabled in Firebase Console), logout, per-user profile setup and editing, the optional
            Interests &amp; About Myself questionnaire stored under your private account record,
            full student-led search and grouped catalog browsing with private student-added
            exploration topics (including AI-generated starting guides), Suggestions to explore
            (starting with a few matched options with a Show more control), verified Learning
            resources with per-user Plan to try / Used tracking, saved activity drafts and
            reflections, and private per-skill dated check-ins saved in Firestore.
          </li>
          <li>
            <strong>Not connected yet:</strong> Persisting chosen/dismissed suggestions to
            Firestore, Markdown export (<code>.md</code>), and deleting all saved entries at once.
          </li>
        </ul>
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'exploration' })}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
        >
          <span>Open My exploration</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
          className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
        >
          Exploring paths
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'journal' })}
          className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-accent whitespace-nowrap sm:min-h-[40px]"
        >
          Open My journal preview
        </button>
      </div>
    </div>
  );
}
