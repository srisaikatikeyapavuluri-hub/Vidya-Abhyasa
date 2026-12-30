import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BookmarkCheck,
  BookOpen,
  CalendarClock,
  Compass,
  History,
  Info,
  Layers,
  Loader2,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { PRODUCT_SUBTITLE, WORKING_TITLE } from '../data/catalog';
import type { AppView } from '../types';

interface WorkspaceNavProps {
  currentView: AppView;
  user: User | null;
  authReady: boolean;
  hasProfile: boolean;
  displayName: string;
  signingOut: boolean;
  onSignOut: () => Promise<void>;
  onNavigate: (view: AppView) => void;
}

interface NavItemConfig {
  id: string;
  label: string;
  sublabel?: string;
  icon: typeof Compass;
  view: AppView;
  isActive: boolean;
  primary?: boolean;
  statusTag?: string;
}

export function WorkspaceNav({
  currentView,
  user,
  authReady,
  hasProfile,
  displayName,
  signingOut,
  onSignOut,
  onNavigate,
}: WorkspaceNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [mobileOpen]);

  const go = (view: AppView) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  const isExplorationActive =
    currentView.page === 'exploration' || currentView.page === 'home';
  const isActiveLearningsActive = currentView.page === 'active-learnings';
  const isPathsActive =
    currentView.page === 'paths' ||
    currentView.page === 'path' ||
    currentView.page === 'catalog-topic' ||
    currentView.page === 'topic' ||
    currentView.page === 'activity';
  const isCheckInsActive = currentView.page === 'check-ins';
  const isHistoryActive = currentView.page === 'history' || currentView.page === 'entry';
  const isPatternsActive = currentView.page === 'patterns';
  const isJournalActive = currentView.page === 'journal';
  const isHowItWorksActive = currentView.page === 'how-it-works';
  const isAccountActive = currentView.page === 'account';
  const isLoginActive = currentView.page === 'login' || currentView.page === 'signin';
  const isSignupActive = currentView.page === 'signup';
  const isProfileSetupActive = currentView.page === 'profile-setup';
  const isQuestionnaireActive = currentView.page === 'questionnaire';
  const isSuggestionsActive = currentView.page === 'suggestions';

  const navItems: NavItemConfig[] = [
    {
      id: 'exploration',
      label: 'My exploration',
      sublabel: 'Workspace home',
      icon: Compass,
      view: { page: 'exploration' },
      isActive: isExplorationActive,
      primary: true,
    },
    {
      id: 'active-learnings',
      label: 'Active Learnings',
      sublabel: 'Specific skills you chose',
      icon: BookmarkCheck,
      view: { page: 'active-learnings' },
      isActive: isActiveLearningsActive,
    },
    {
      id: 'paths',
      label: 'Exploring paths',
      sublabel: 'Broad directions & catalog',
      icon: Layers,
      view: { page: 'paths', pathFilter: 'all' },
      isActive: isPathsActive,
    },
    {
      id: 'check-ins',
      label: 'Check-ins',
      sublabel: 'Per-skill dated notes',
      icon: CalendarClock,
      view: { page: 'check-ins' },
      isActive: isCheckInsActive,
    },
    {
      id: 'history',
      label: 'Learning history',
      sublabel: 'Per-skill timelines',
      icon: History,
      view: { page: 'history' },
      isActive: isHistoryActive,
    },
    {
      id: 'patterns',
      label: 'Learning patterns',
      sublabel: 'Review your check-ins',
      icon: Sparkles,
      view: { page: 'patterns' },
      isActive: isPatternsActive,
    },
    {
      id: 'journal',
      label: 'My journal',
      statusTag: 'Preview',
      icon: BookOpen,
      view: { page: 'journal' },
      isActive: isJournalActive,
    },
    {
      id: 'how-it-works',
      label: 'How it works',
      icon: Info,
      view: { page: 'how-it-works' },
      isActive: isHowItWorksActive,
    },
  ];

  const renderNavItem = (item: NavItemConfig, isMobile: boolean) => {
    const Icon = item.icon;
    const minHeight = isMobile ? 'min-h-[48px]' : 'min-h-[42px]';
    const base = `group relative flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${minHeight}`;

    const stateClass = item.isActive
      ? 'bg-accent-soft text-accent'
      : item.primary
        ? 'bg-surface border border-border-hairline text-ink hover:border-accent/50 hover:bg-surface-muted/60'
        : 'text-ink-muted hover:bg-surface-muted hover:text-ink';

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => go(item.view)}
        aria-current={item.isActive ? 'page' : undefined}
        className={`${base} ${stateClass}`}
      >
        <Icon
          className={`mt-0.5 h-4 w-4 shrink-0 ${
            item.isActive
              ? 'text-accent'
              : item.primary
                ? 'text-ink'
                : 'text-ink-muted group-hover:text-ink'
          }`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span
              className={`text-sm leading-snug ${
                item.isActive || item.primary ? 'font-semibold' : 'font-normal'
              }`}
            >
              {item.label}
            </span>
            {item.statusTag && (
              <span className="shrink-0 text-xs font-semibold text-caution">
                {item.statusTag}
              </span>
            )}
          </span>
          {item.sublabel && (
            <span
              className={`mt-0.5 block text-xs leading-tight ${
                item.isActive ? 'text-accent/85' : 'text-ink-muted'
              }`}
            >
              {item.sublabel}
            </span>
          )}
        </span>
      </button>
    );
  };

  const renderAuthBlock = (isMobile: boolean) => {
    const btnHeight = isMobile ? 'min-h-[44px]' : 'min-h-[40px]';

    if (!authReady) {
      return (
        <div className="rounded-md bg-surface-muted/70 px-3 py-3">
          <div className="h-3.5 w-28 animate-pulse rounded bg-border-hairline" />
          <div className="mt-2 h-3 w-full animate-pulse rounded bg-border-hairline/70" />
        </div>
      );
    }

    if (user) {
      return (
        <div className="space-y-2 rounded-md border border-border-hairline bg-surface p-3">
          <p className="text-xs text-ink-muted">Signed in</p>
          <p className="truncate text-xs font-semibold text-ink" title={displayName}>
            {displayName}
          </p>
          <button
            type="button"
            onClick={() => go({ page: 'profile-setup' })}
            aria-current={isProfileSetupActive ? 'page' : undefined}
            className={`flex ${btnHeight} w-full items-center rounded-md px-2.5 text-left text-xs font-semibold transition-colors ${
              isProfileSetupActive
                ? 'bg-accent-soft text-accent'
                : 'bg-canvas text-ink hover:bg-surface-muted'
            }`}
          >
            {hasProfile ? 'Edit profile' : 'Set up profile'}
          </button>
          {hasProfile && (
            <>
              <button
                type="button"
                onClick={() => go({ page: 'questionnaire' })}
                aria-current={isQuestionnaireActive ? 'page' : undefined}
                className={`flex ${btnHeight} w-full items-center rounded-md px-2.5 text-left text-xs font-semibold transition-colors ${
                  isQuestionnaireActive
                    ? 'bg-accent-soft text-accent'
                    : 'bg-canvas text-ink hover:bg-surface-muted'
                }`}
              >
                Interests &amp; About Myself
              </button>
              <button
                type="button"
                onClick={() => go({ page: 'suggestions' })}
                aria-current={isSuggestionsActive ? 'page' : undefined}
                className={`flex ${btnHeight} w-full items-center rounded-md px-2.5 text-left text-xs font-semibold transition-colors ${
                  isSuggestionsActive
                    ? 'bg-accent-soft text-accent'
                    : 'bg-canvas text-ink hover:bg-surface-muted'
                }`}
              >
                Suggestions to explore
              </button>
            </>
          )}
          <button
            type="button"
            disabled={signingOut}
            onClick={async () => {
              setMobileOpen(false);
              await onSignOut();
            }}
            className={`flex ${btnHeight} w-full items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:border-danger hover:text-danger disabled:opacity-50`}
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
            ) : (
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-2 rounded-md bg-surface-muted/70 p-3">
        <p className="text-xs leading-relaxed text-ink-muted">
          Browsing paths is open. Create an account or log in to continue.
        </p>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => go({ page: 'signup' })}
            aria-current={isSignupActive ? 'page' : undefined}
            className={`flex ${btnHeight} w-full items-center justify-center rounded-md bg-accent px-3 text-xs font-semibold text-white transition-colors hover:bg-accent-hover`}
          >
            Sign up
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'login' })}
            aria-current={isLoginActive ? 'page' : undefined}
            className={`flex ${btnHeight} w-full items-center justify-center rounded-md border border-border-hairline bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent`}
          >
            Log in
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop persistent left workspace rail */}
      <aside
        aria-label="Workspace sidebar"
        className="hidden w-64 shrink-0 border-r border-border-hairline bg-surface/80 md:flex md:flex-col"
      >
        <div className="sticky top-0 flex h-screen flex-col overflow-y-auto px-4 py-6">
          <button
            type="button"
            onClick={() => go({ page: 'exploration' })}
            className="px-2 text-left transition-colors hover:text-accent"
          >
            <span className="block font-display text-lg font-semibold tracking-tight text-ink">
              {WORKING_TITLE}
            </span>
            <span className="mt-0.5 block text-xs leading-snug text-ink-muted">
              {PRODUCT_SUBTITLE}
            </span>
          </button>

          <nav aria-label="Primary navigation" className="mt-8 flex flex-1 flex-col gap-1.5">
            {navItems.map((item) => renderNavItem(item, false))}
          </nav>

          <div className="mt-auto space-y-3 border-t border-border-hairline pt-4">
            <button
              type="button"
              onClick={() => go({ page: 'account' })}
              aria-current={isAccountActive ? 'page' : undefined}
              className={`flex min-h-[40px] w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                isAccountActive
                  ? 'bg-accent-soft font-semibold text-accent'
                  : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Account &amp; privacy</span>
            </button>

            {renderAuthBlock(false)}
          </div>
        </div>
      </aside>

      {/* Mobile compact sticky header + collapsible drawer */}
      <header className="sticky top-0 z-40 border-b border-border-hairline bg-canvas/95 backdrop-blur-sm md:hidden">
        <div className="flex h-14 items-center justify-between gap-4 px-4">
          <button
            type="button"
            onClick={() => go({ page: 'exploration' })}
            className="min-h-[44px] shrink-0 text-left font-display text-lg font-semibold tracking-tight text-ink whitespace-nowrap"
          >
            {WORKING_TITLE}
          </button>

          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-workspace-drawer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-ink transition-colors hover:bg-surface-muted"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" strokeWidth={1.75} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {mobileOpen && (
          <nav
            id="mobile-workspace-drawer"
            aria-label="Mobile navigation"
            className="border-t border-border-hairline bg-surface px-4 py-3"
          >
            <div className="flex flex-col gap-1.5">
              {navItems.map((item) => renderNavItem(item, true))}

              <div className="my-2 border-t border-border-hairline" />

              <button
                type="button"
                onClick={() => go({ page: 'account' })}
                aria-current={isAccountActive ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  isAccountActive
                    ? 'bg-accent-soft font-semibold text-accent'
                    : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                }`}
              >
                <Shield className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Account &amp; privacy</span>
              </button>

              <div className="pt-1">{renderAuthBlock(true)}</div>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
