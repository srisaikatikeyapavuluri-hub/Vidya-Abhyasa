import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowLeft, Check, Clock, Edit3, Loader2, Sparkles, Trash2 } from 'lucide-react';
import { makeSkillKey } from '../lib/checkIns';
import { getCustomTopicStatusLabel } from '../lib/customTopics';
import { makeChecklistItemId } from '../lib/explorationChecklist';
import { generateSkillStartingGuide } from '../lib/skillGuide';
import type {
  AppView,
  CustomTopic,
  CustomTopicExploreStatus,
  CustomTopicFields,
  ExplorationChecklistItem,
  ExplorationChecklistStatus,
  FirstActivityChoice,
  SkillCheckIn,
} from '../types';
import { AddToExplorationCard } from './AddToExplorationCard';
import { ConfirmDialog } from './ConfirmDialog';
import { CustomTopicForm } from './CustomTopicForm';
import { StartingGuideView } from './StartingGuideView';

interface CustomTopicDetailViewProps {
  topicId: string;
  scrollToResources?: boolean;
  user: User | null;
  authReady: boolean;
  hasProfile: boolean;
  customTopics: CustomTopic[];
  customTopicsLoading: boolean;
  checkIns: SkillCheckIn[];
  checklistItems: ExplorationChecklistItem[];
  checklistLoading: boolean;
  onAddToChecklist: (params: {
    topicType: 'custom-topic';
    topicId: string;
    chosenTitle: string;
  }) => Promise<{ item: ExplorationChecklistItem; alreadyExists: boolean }>;
  onUpdateChecklistStatus: (itemId: string, status: ExplorationChecklistStatus) => Promise<void>;
  onRemoveChecklistItem: (itemId: string) => Promise<void>;
  onUpdateTopic: (topicId: string, fields: CustomTopicFields) => Promise<CustomTopic>;
  onDeleteTopic: (topicId: string) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function CustomTopicDetailView({
  topicId,
  scrollToResources = false,
  user,
  authReady,
  hasProfile,
  customTopics,
  customTopicsLoading,
  checkIns,
  checklistItems,
  checklistLoading,
  onAddToChecklist,
  onUpdateChecklistStatus,
  onRemoveChecklistItem,
  onUpdateTopic,
  onDeleteTopic,
  onNavigate,
}: CustomTopicDetailViewProps) {
  const [editing, setEditing] = useState(false);
  const [busyStatus, setBusyStatus] = useState(false);
  const [busyActivityChoice, setBusyActivityChoice] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!scrollToResources || !authReady || !user || customTopicsLoading) return;
    const el = document.getElementById('custom-topic-resources');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [topicId, scrollToResources, authReady, user, customTopicsLoading]);

  if (!authReady || (user && customTopicsLoading)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div
          className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8"
          aria-busy="true"
          aria-label="Loading topic"
        >
          <div className="h-4 w-40 animate-pulse rounded bg-surface-muted" />
          <div className="mt-3 h-8 w-64 animate-pulse rounded bg-surface-muted" />
          <div className="mt-6 h-20 w-full animate-pulse rounded bg-surface-muted" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-border-hairline bg-surface p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-ink">Sign in to view your saved topic</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Student-added exploration topics and your Active Learnings list are private to the
            account that saved them. Sign in to view this topic or add it to Active Learnings—your
            current page will be preserved.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'login',
                  returnTo: { page: 'topic', topicId, scrollToResources },
                })
              }
              className="inline-flex min-h-[44px] items-center rounded-md bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover sm:min-h-[40px]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'signup',
                  returnTo: { page: 'topic', topicId, scrollToResources },
                })
              }
              className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink hover:border-accent hover:text-accent sm:min-h-[40px]"
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
              className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-accent sm:min-h-[40px]"
            >
              Back to Exploring paths
            </button>
          </div>
        </div>
      </div>
    );
  }

  const topic = customTopics.find((t) => t.id === topicId);

  if (!topic) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-lg border border-border-hairline bg-surface p-8">
          <h1 className="text-2xl font-semibold text-ink">Topic not found</h1>
          <p className="mt-2 text-sm text-ink-muted">
            We couldn’t find that student-added topic under your account. It may have been deleted.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
            className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to Exploring paths</span>
          </button>
        </div>
      </div>
    );
  }

  const canModify = Boolean(user.emailVerified);

  const handleQuickStatus = async (nextStatus: CustomTopicExploreStatus) => {
    setBusyStatus(true);
    setActionError(null);
    setStatusNotice(null);
    try {
      await onUpdateTopic(topic.id, {
        title: topic.title,
        learningGoal: topic.learningGoal,
        exploreStatus: nextStatus,
        guide: topic.guide,
        firstActivityChoice: topic.firstActivityChoice,
      });
      setStatusNotice(`Saved status: ${getCustomTopicStatusLabel(nextStatus)}.`);
    } catch (error) {
      setActionError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not update this topic right now. Please try again.',
      );
    } finally {
      setBusyStatus(false);
    }
  };

  const handleFirstActivityChoice = async (nextChoice: FirstActivityChoice) => {
    setBusyActivityChoice(true);
    setActionError(null);
    setStatusNotice(null);
    try {
      await onUpdateTopic(topic.id, {
        title: topic.title,
        learningGoal: topic.learningGoal,
        exploreStatus: topic.exploreStatus,
        guide: topic.guide,
        firstActivityChoice: nextChoice,
      });
      setStatusNotice(
        nextChoice === 'try'
          ? 'Saved: planning to try the first activity.'
          : nextChoice === 'skip'
            ? 'Saved: skipped the first activity for now.'
            : 'Cleared your first-activity choice.',
      );
    } catch (error) {
      setActionError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not save your first-activity choice right now.',
      );
    } finally {
      setBusyActivityChoice(false);
    }
  };

  const handleGenerateOrRegenerate = async () => {
    if (regenerating || !canModify) return;
    setRegenerating(true);
    setActionError(null);
    setStatusNotice(null);
    try {
      const freshGuide = await generateSkillStartingGuide(topic.title, topic.learningGoal);
      await onUpdateTopic(topic.id, {
        title: topic.title,
        learningGoal: topic.learningGoal,
        exploreStatus: topic.exploreStatus,
        guide: freshGuide,
        firstActivityChoice: 'none',
      });
      setStatusNotice(
        freshGuide.sourceStatus === 'verified-sources'
          ? 'Generated and saved an updated starting guide with verified source links.'
          : 'Generated and saved a cautious general starting guide (no reliable sources could be verified right now).',
      );
    } catch (error) {
      setActionError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not generate a starting guide right now. Please try again.',
      );
    } finally {
      setRegenerating(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    setActionError(null);
    try {
      await onDeleteTopic(topic.id);
      setConfirmDeleteOpen(false);
      onNavigate({ page: 'paths', pathFilter: 'all' });
    } catch (error) {
      setConfirmDeleteOpen(false);
      setActionError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not delete this topic right now. Please try again.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const isChosen = topic.exploreStatus === 'chosen';
  const isUnsure = topic.exploreStatus === 'unsure';
  const topicSkillKey = makeSkillKey('custom-topic', topic.id);
  const topicCheckInCount = checkIns.filter((c) => c.skillKey === topicSkillKey).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
        <span>Back to Exploring paths</span>
      </button>

      <header className="mt-4 border-b border-border-hairline pb-7">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span className="font-semibold text-caution">Your topic</span>
          <span aria-hidden="true" className="text-ink-muted">
            ·
          </span>
          <span className="text-ink-muted">Private to your account</span>
          <span aria-hidden="true" className="text-ink-muted">
            ·
          </span>
          <span className="text-ink-muted">Not in shared catalog</span>
          <span aria-hidden="true" className="text-ink-muted">
            ·
          </span>
          <span className="font-semibold text-ink">
            {getCustomTopicStatusLabel(topic.exploreStatus)}
          </span>
        </div>

        <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">{topic.title}</h1>
        {topic.learningGoal ? (
          <p className="mt-3 max-w-[64ch] whitespace-pre-line text-base leading-relaxed text-ink-muted">
            {topic.learningGoal}
          </p>
        ) : (
          <p className="mt-3 text-sm italic text-ink-muted">
            No learning note added yet. Use Edit topic if you want to describe what you want to
            learn.
          </p>
        )}
      </header>

      <AddToExplorationCard
        topicType="custom-topic"
        topicId={topic.id}
        defaultTitle={topic.title}
        user={user}
        authReady={authReady}
        hasProfile={hasProfile}
        existingItem={
          checklistItems.find(
            (item) => item.itemId === makeChecklistItemId('custom-topic', topic.id),
          ) ?? null
        }
        checklistLoading={checklistLoading}
        returnToView={{ page: 'topic', topicId: topic.id }}
        onAdd={(chosenTitle) =>
          onAddToChecklist({
            topicType: 'custom-topic',
            topicId: topic.id,
            chosenTitle,
          })
        }
        onUpdateStatus={onUpdateChecklistStatus}
        onRemove={onRemoveChecklistItem}
        onNavigate={onNavigate}
      />

      {!canModify && (
        <p className="mt-5 rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs leading-relaxed text-ink">
          Your email address is not verified yet, so editing or saving a regenerated guide is
          blocked by Firestore security rules.
        </p>
      )}

      <div aria-live="polite" className="mt-5">
        {statusNotice && (
          <p className="flex items-center gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent">
            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>{statusNotice}</span>
          </p>
        )}
        {actionError && (
          <p
            role="alert"
            className="rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger"
          >
            {actionError}
          </p>
        )}
      </div>

      {/* Exploration controls or full edit form */}
      {!editing ? (
        <section className="mt-6 rounded-lg border border-border-hairline bg-surface p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink">Your exploration choice</h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            Choose whether you want to explore this topic, mark it as unsure, or edit the name and
            note. Saved only under your account—never shown to other students and never
            automatically added to the shared catalog.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canModify || busyStatus}
              aria-pressed={isChosen}
              onClick={() => handleQuickStatus(isChosen ? 'considering' : 'chosen')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 sm:min-h-[38px] ${
                isChosen
                  ? 'border-accent bg-accent text-white hover:bg-accent-hover'
                  : 'border-accent bg-surface text-accent hover:bg-accent-soft'
              }`}
            >
              {busyStatus ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
              ) : (
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
              )}
              <span>{isChosen ? 'Chosen to explore (undo)' : 'Choose to explore'}</span>
            </button>

            <button
              type="button"
              disabled={!canModify || busyStatus}
              aria-pressed={isUnsure}
              onClick={() => handleQuickStatus(isUnsure ? 'considering' : 'unsure')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 sm:min-h-[38px] ${
                isUnsure
                  ? 'border-caution bg-caution-soft text-caution'
                  : 'border-border-hairline bg-surface text-ink hover:border-caution/60 hover:text-caution'
              }`}
            >
              <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{isUnsure ? 'Not sure yet (undo)' : 'I’m not sure yet'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <button
                type="button"
                disabled={!canModify}
                onClick={() => {
                  setEditing(true);
                  setStatusNotice(null);
                  setActionError(null);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent disabled:opacity-50 sm:min-h-[38px]"
              >
                <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Edit skill &amp; guide</span>
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-ink-muted hover:bg-surface-muted hover:text-danger disabled:opacity-50 sm:min-h-[38px]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="mt-6 rounded-lg border border-border-hairline bg-surface p-5 sm:p-6">
          <h2 className="mb-4 text-base font-semibold text-ink">Edit student-added skill</h2>
          <CustomTopicForm
            initialTitle={topic.title}
            initialLearningGoal={topic.learningGoal}
            initialStatus={topic.exploreStatus}
            initialGuide={topic.guide}
            initialFirstActivityChoice={topic.firstActivityChoice}
            submitLabel="Save changes"
            canSaveToAccount={canModify}
            saveBlockedReason={!canModify ? 'unverified-email' : null}
            onNavigate={onNavigate}
            onSubmit={async (fields) => {
              await onUpdateTopic(topic.id, fields);
              setEditing(false);
              setStatusNotice('Saved your topic updates.');
            }}
            onCancel={() => setEditing(false)}
          />
        </section>
      )}

      {/* AI-generated starting guide section */}
      {!editing && (
        <section className="mt-6">
          {topic.guide ? (
            <StartingGuideView
              guide={topic.guide}
              firstActivityChoice={topic.firstActivityChoice}
              onFirstActivityChoiceChange={handleFirstActivityChoice}
              activityChoiceDisabled={!canModify}
              activityChoiceBusy={busyActivityChoice}
              onRegenerate={canModify ? handleGenerateOrRegenerate : undefined}
              regenerating={regenerating}
            />
          ) : (
            <div
              id="custom-topic-resources"
              className="scroll-mt-6 rounded-lg border border-border-hairline bg-surface-muted/45 p-5 sm:p-6"
            >
              <h2 className="text-base font-semibold text-ink">No starting guide generated yet</h2>
              <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
                This student-added topic is outside the curated catalog, so it does not have vetted
                catalog activities. You can generate an{' '}
                <strong className="text-ink">AI-generated starting guide</strong> with
                server-verified authoritative links to help you start exploring.
              </p>
              <button
                type="button"
                disabled={!canModify || regenerating}
                onClick={handleGenerateOrRegenerate}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-55 sm:min-h-[40px]"
              >
                {regenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                ) : (
                  <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                )}
                <span>
                  {regenerating
                    ? 'Searching authoritative sources & drafting guide...'
                    : 'Generate starting guide'}
                </span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* Separate dated check-in history link for this student-added topic */}
      {!editing && (
        <section className="mt-6 flex flex-col gap-3 rounded-lg border border-border-hairline bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">Check-ins for this topic</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {topicCheckInCount === 0
                ? 'No check-ins recorded for this topic yet. Start a separate dated history whenever you’re ready.'
                : `${topicCheckInCount} saved ${topicCheckInCount === 1 ? 'check-in' : 'check-ins'} linked privately to “${topic.title}”.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'check-ins', skillKey: topicSkillKey })}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md border border-accent bg-surface px-4 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft whitespace-nowrap sm:min-h-[38px]"
          >
            {topicCheckInCount === 0 ? 'Add first check-in' : 'Open check-in history'}
          </button>
        </section>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border-hairline pt-6">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
          className="inline-flex min-h-[40px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
        >
          Browse curated catalog
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'suggestions' })}
          className="inline-flex min-h-[40px] items-center text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
        >
          Open Suggestions to explore
        </button>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete this student-added topic?"
        body={`“${topic.title}” will be permanently removed from your private account. This cannot be undone.`}
        confirmLabel={deleting ? 'Deleting...' : 'Delete topic'}
        cancelLabel="Keep topic"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
