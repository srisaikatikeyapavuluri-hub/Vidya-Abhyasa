import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { COPY } from '../data/catalog';
import { auth, googleProvider } from '../lib/firebase';

export type AuthMode = 'login' | 'signup';

interface AuthViewProps {
  initialMode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onSuccess: (isNewAccount: boolean) => void;
  onCancel: () => void;
  hideBackToWorkspace?: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_MAX_LENGTH = 80;

interface FieldErrors {
  displayName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

function mapAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const message = error instanceof Error ? error.message : '';

  if (code === 'auth/operation-not-allowed' || message.includes('PASSWORD_LOGIN_DISABLED')) {
    return 'Email & password sign-in is currently turned off in the connected Firebase project. Use Continue with Google, or enable Email/Password in Firebase Console → Authentication → Sign-in method.';
  }

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account already exists for this email address. Switch to Log in instead.';
    case 'auth/weak-password':
      return 'Please choose a password with at least 6 characters.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled before finishing. You can try again whenever you are ready.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This site domain is not authorized for sign-in in the connected Firebase project.';
    case 'auth/account-exists-with-different-credential':
      return 'An account with this email already exists using a different sign-in method.';
    case 'auth/user-disabled':
      return 'This account has been disabled in Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Could not reach Firebase right now. Check your internet connection and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts in a short time. Please wait a few minutes and try again.';
    default:
      return 'Sign-in could not be completed right now. Please try again.';
  }
}

export function AuthView({
  initialMode,
  onModeChange,
  onSuccess,
  onCancel,
  hideBackToWorkspace = false,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyAction, setBusyAction] = useState<'google' | 'email' | 'reset' | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const busy = busyAction !== null;

  useEffect(() => {
    if (mode !== 'reset') {
      setMode(initialMode);
      setFieldErrors({});
      setErrorMsg(null);
      setInfoMsg(null);
      setConfirmPassword('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode]);

  const switchMode = (next: 'login' | 'signup' | 'reset') => {
    if (busy) return;
    setMode(next);
    setFieldErrors({});
    setErrorMsg(null);
    setInfoMsg(null);
    if (next === 'login' || next === 'signup') {
      setConfirmPassword('');
      onModeChange(next);
    }
  };

  const handleGoogle = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setBusyAction('google');
    setFieldErrors({});
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const isNew = Boolean(getAdditionalUserInfo(cred)?.isNewUser);
      onSuccess(isNew);
    } catch (error) {
      setErrorMsg(mapAuthError(error));
    } finally {
      submittingRef.current = false;
      setBusyAction(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();
    const errors: FieldErrors = {};

    if (mode === 'signup') {
      if (!trimmedName) {
        errors.displayName = 'Enter your name to use as your display name.';
      } else if (trimmedName.length > NAME_MAX_LENGTH) {
        errors.displayName = `Keep your name under ${NAME_MAX_LENGTH} characters.`;
      }
    }

    if (!trimmedEmail) {
      errors.email = 'Enter your email address.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address (for example, name@example.com).';
    }

    if (mode !== 'reset') {
      if (!password) {
        errors.password = 'Enter your password.';
      } else if (password.length < 6) {
        errors.password = 'Password must be at least 6 characters long.';
      }

      if (mode === 'signup') {
        if (!confirmPassword) {
          errors.confirmPassword = 'Re-enter your password to confirm it.';
        } else if (confirmPassword !== password) {
          errors.confirmPassword = 'Passwords do not match.';
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setBusyAction(mode === 'reset' ? 'reset' : 'email');

    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setInfoMsg(
          'If an account exists for this email address, a password reset link has been sent.',
        );
        return;
      }

      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        try {
          await updateProfile(cred.user, { displayName: trimmedName });
        } catch {
          /* Display name will also be saved to Firestore during profile setup */
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          /* Verification email can be resent from the next screen */
        }
        onSuccess(true);
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
        onSuccess(false);
      }
    } catch (error) {
      setErrorMsg(mapAuthError(error));
    } finally {
      submittingRef.current = false;
      setBusyAction(null);
    }
  };

  const heading =
    mode === 'signup'
      ? 'Create your student account'
      : mode === 'reset'
        ? 'Reset your password'
        : 'Log in to your workspace';

  const submitLabel =
    mode === 'signup'
      ? 'Sign up with email'
      : mode === 'reset'
        ? 'Send password reset link'
        : 'Log in with email';

  const busyLabel =
    busyAction === 'reset'
      ? 'Sending reset link...'
      : mode === 'signup'
        ? 'Creating account...'
        : 'Logging in...';

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:px-6 sm:py-12">
      {!hideBackToWorkspace && (
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink disabled:opacity-50 sm:min-h-[40px]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span>Back to workspace</span>
        </button>
      )}

      <div className={`${hideBackToWorkspace ? '' : 'mt-4 '}rounded-lg border border-border-hairline bg-surface p-6 sm:p-8`}>
        <p className="text-xs text-ink-muted">Student account · Step 1 of sign-in</p>
        <h1 className="mt-1.5 text-2xl font-semibold text-ink sm:text-3xl">{heading}</h1>
        <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
          {COPY.privacy.signInNotice}
        </p>

        {mode !== 'reset' && (
          <>
            {/* Mode switcher */}
            <div
              role="group"
              aria-label="Choose log in or sign up"
              className="mt-6 flex gap-1 rounded-md border border-border-hairline bg-surface-muted p-1"
            >
              <button
                type="button"
                disabled={busy}
                aria-pressed={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`min-h-[44px] flex-1 rounded px-3 text-sm transition-colors disabled:opacity-50 sm:min-h-[40px] ${
                  mode === 'login'
                    ? 'bg-surface font-semibold text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                disabled={busy}
                aria-pressed={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`min-h-[44px] flex-1 rounded px-3 text-sm transition-colors disabled:opacity-50 sm:min-h-[40px] ${
                  mode === 'signup'
                    ? 'bg-surface font-semibold text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Sign up
              </button>
            </div>

            {/* Enabled provider: Google Sign-In */}
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-border-hairline bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-55"
            >
              {busyAction === 'google' && (
                <Loader2 className="h-4 w-4 animate-spin text-accent" strokeWidth={2} />
              )}
              <span>
                {busyAction === 'google' ? 'Opening Google sign-in...' : 'Continue with Google'}
              </span>
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-ink-muted">
              <div className="h-px flex-1 bg-border-hairline" />
              <span>or use email and password</span>
              <div className="h-px flex-1 bg-border-hairline" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-semibold text-ink">
                Name <span className="text-danger">*</span>
              </label>
              <p id="auth-name-help" className="mt-0.5 text-xs text-ink-muted">
                Shown as your private display name inside your account workspace instead of your
                email address.
              </p>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                maxLength={NAME_MAX_LENGTH}
                disabled={busy}
                value={displayName}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.displayName)}
                aria-describedby={
                  fieldErrors.displayName ? 'auth-name-help auth-name-error' : 'auth-name-help'
                }
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (fieldErrors.displayName) {
                    setFieldErrors((prev) => ({ ...prev, displayName: undefined }));
                  }
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60 sm:min-h-[42px]"
                placeholder="Your name"
              />
              {fieldErrors.displayName && (
                <p id="auth-name-error" className="mt-1 text-xs font-semibold text-danger">
                  {fieldErrors.displayName}
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-semibold text-ink">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              disabled={busy}
              value={email}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60 sm:min-h-[42px]"
              placeholder="you@example.com"
            />
            {fieldErrors.email && (
              <p id="auth-email-error" className="mt-1 text-xs font-semibold text-danger">
                {fieldErrors.email}
              </p>
            )}
          </div>

          {mode !== 'reset' && (
            <div>
              <label htmlFor="auth-password" className="block text-sm font-semibold text-ink">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  disabled={busy}
                  value={password}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password ? 'auth-password-help auth-password-error' : 'auth-password-help'
                  }
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  className="min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas py-2 pl-3 pr-11 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60 sm:min-h-[42px]"
                  placeholder="At least 6 characters"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0.5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:text-ink disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
              <p id="auth-password-help" className="mt-1 text-xs text-ink-muted">
                Minimum 6 characters.
              </p>
              {fieldErrors.password && (
                <p id="auth-password-error" className="mt-1 text-xs font-semibold text-danger">
                  {fieldErrors.password}
                </p>
              )}
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-sm font-semibold text-ink"
              >
                Confirm password
              </label>
              <input
                id="auth-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                disabled={busy}
                value={confirmPassword}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword ? 'auth-confirm-error' : undefined
                }
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface disabled:opacity-60 sm:min-h-[42px]"
                placeholder="Re-enter your password"
              />
              {fieldErrors.confirmPassword && (
                <p id="auth-confirm-error" className="mt-1 text-xs font-semibold text-danger">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>
          )}

          <div aria-live="polite">
            {errorMsg && (
              <p
                role="alert"
                className="rounded-md border border-danger/30 bg-danger-soft p-3 text-xs font-semibold leading-relaxed text-danger"
              >
                {errorMsg}
              </p>
            )}

            {infoMsg && (
              <p className="rounded-md border border-accent/30 bg-accent-soft p-3 text-xs font-semibold leading-relaxed text-accent">
                {infoMsg}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-55"
          >
            {busy && busyAction !== 'google' && (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
            )}
            <span>{busy && busyAction !== 'google' ? busyLabel : submitLabel}</span>
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
          {mode === 'login' ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => switchMode('reset')}
              className="inline-flex min-h-[44px] items-center underline underline-offset-4 hover:text-ink disabled:opacity-50 sm:min-h-[36px]"
            >
              Forgot password?
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => switchMode('login')}
              className="inline-flex min-h-[44px] items-center underline underline-offset-4 hover:text-ink disabled:opacity-50 sm:min-h-[36px]"
            >
              Back to log in
            </button>
          )}

          {!hideBackToWorkspace && (
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="inline-flex min-h-[44px] items-center underline underline-offset-4 hover:text-ink disabled:opacity-50 sm:min-h-[36px]"
            >
              Continue browsing paths
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
