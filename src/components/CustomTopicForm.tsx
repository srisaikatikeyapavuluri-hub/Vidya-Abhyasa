import { useState, type FormEvent } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import {
  CUSTOM_TOPIC_LIMITS,
  validateCustomTopicFields,
  type CustomTopicValidationErrors,
} from '../lib/customTopics';
import { generateSkillStartingGuide } from '../lib/skillGuide';
import type {
  AppView,
  CustomTopicExploreStatus,
  CustomTopicFields,
  FirstActivityChoice,
  SkillStartingGuide,
} from '../types';
import { StartingGuideView } from './StartingGuideView';

interface CustomTopicFormProps {
  initialTitle?: string;
  initialLearningGoal?: string;
  initialStatus?: CustomTopicExploreStatus;
  initialGuide?: SkillStartingGuide | null;
  initialFirstActivityChoice?: FirstActivityChoice;
  submitLabel: string;
  submittingLabel?: string;
  canSaveToAccount?: boolean;
  saveBlockedReason?: 'signed-out' | 'missing-profile' | 'unverified-email' | null;
  allowGenerateGuide?: boolean;
  onNavigate?: (view: AppView) => void;
  onSubmit: (fields: CustomTopicFields) => Promise<void>;
  onCancel?: () => void;
}

export function CustomTopicForm({
  initialTitle = '',
  initialLearningGoal = '',
  initialStatus = 'considering',
  initialGuide = null,
  initialFirstActivityChoice = 'none',
  submitLabel,
  submittingLabel = 'Saving...',
  canSaveToAccount = true,
  saveBlockedReason = null,
  allowGenerateGuide = true,
  onNavigate,
  onSubmit,
  onCancel,
}: CustomTopicFormProps) {
  const [title, setTitle] = useState(initialTitle);
  const [learningGoal, setLearningGoal] = useState(initialLearningGoal);
  const [exploreStatus, setExploreStatus] = useState<CustomTopicExploreStatus>(initialStatus);
  const [guide, setGuide] = useState<SkillStartingGuide | null>(initialGuide);
  const [firstActivityChoice, setFirstActivityChoice] =
    useState<FirstActivityChoice>(initialFirstActivityChoice);

  const [errors, setErrors] = useState<CustomTopicValidationErrors>({});
  const [guideError, setGuideError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isGuideOutdated =
    Boolean(guide) && guide?.skillName.trim().toLowerCase() !== title.trim().toLowerCase();

  const handleGenerateGuide = async () => {
    if (generating || submitting) return;
    setGuideError(null);
    setSubmitError(null);

    const validation = validateCustomTopicFields({ title, learningGoal, exploreStatus });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setGenerating(true);
    try {
      const nextGuide = await generateSkillStartingGuide(title, learningGoal);
      setGuide(nextGuide);
      setFirstActivityChoice('none');
    } catch (error) {
      setGuideError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not generate a starting guide right now. Please try again.',
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || generating || !canSaveToAccount) return;

    setSubmitError(null);
    const fields: CustomTopicFields = {
      title,
      learningGoal,
      exploreStatus,
      guide,
      firstActivityChoice,
    };
    const nextErrors = validateCustomTopicFields(fields);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit(fields);
    } catch (error) {
      setSubmitError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not save this topic right now. Your text is still here—please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor="custom-topic-title" className="block text-sm font-semibold text-ink">
          Skill or path name <span className="text-danger">*</span>
        </label>
        <p id="custom-topic-title-help" className="mt-0.5 text-xs text-ink-muted">
          Enter any skill not in the shared catalog. It is saved privately as{' '}
          <strong className="font-semibold text-ink">Your topic</strong> under your own account only
          and is never automatically added to the shared catalog. You can also generate an
          AI-assisted starting guide with verified authoritative links before saving.
        </p>
        <input
          id="custom-topic-title"
          type="text"
          value={title}
          maxLength={CUSTOM_TOPIC_LIMITS.titleMax}
          aria-describedby={
            errors.title
              ? 'custom-topic-title-help custom-topic-title-error'
              : 'custom-topic-title-help'
          }
          aria-invalid={Boolean(errors.title)}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
          }}
          placeholder="For example: PCB soldering, Technical writing, SQL basics, Audio editing..."
          className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface sm:min-h-[40px]"
        />
        {errors.title && (
          <p id="custom-topic-title-error" className="mt-1 text-xs font-semibold text-danger">
            {errors.title}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="custom-topic-goal" className="block text-sm font-semibold text-ink">
          What do you want to learn? <span className="font-normal text-ink-muted">(optional)</span>
        </label>
        <textarea
          id="custom-topic-goal"
          rows={3}
          value={learningGoal}
          maxLength={CUSTOM_TOPIC_LIMITS.learningGoalMax}
          aria-describedby={errors.learningGoal ? 'custom-topic-goal-error' : undefined}
          aria-invalid={Boolean(errors.learningGoal)}
          onChange={(e) => {
            setLearningGoal(e.target.value);
            if (errors.learningGoal) setErrors((prev) => ({ ...prev, learningGoal: undefined }));
          }}
          placeholder="Optional note on what made you curious about this skill or what you want to understand first..."
          className="mt-1.5 w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink transition-colors focus:border-accent focus:bg-surface"
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          {errors.learningGoal ? (
            <p id="custom-topic-goal-error" className="text-xs font-semibold text-danger">
              {errors.learningGoal}
            </p>
          ) : (
            <span className="text-xs text-ink-muted">
              Optional context helps tailor the starting guide.
            </span>
          )}
          <span className="tabular-meta shrink-0 text-xs text-ink-muted">
            {learningGoal.length}/{CUSTOM_TOPIC_LIMITS.learningGoalMax}
          </span>
        </div>
      </div>

      {allowGenerateGuide && (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-border-hairline bg-canvas p-3.5">
          <button
            type="button"
            disabled={generating || submitting}
            onClick={handleGenerateGuide}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-accent bg-surface px-4 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
            ) : (
              <Sparkles className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>
              {generating
                ? 'Searching authoritative sources & drafting guide...'
                : guide
                  ? 'Regenerate starting guide'
                  : 'Generate starting guide'}
            </span>
          </button>

          {isGuideOutdated && !generating && (
            <p className="text-xs font-semibold text-caution">
              Skill name changed — click Regenerate starting guide to update it for “{title.trim()}”.
            </p>
          )}
        </div>
      )}

      {guideError && (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger"
        >
          {guideError}
        </p>
      )}

      {guide && (
        <StartingGuideView
          guide={guide}
          firstActivityChoice={firstActivityChoice}
          onFirstActivityChoiceChange={setFirstActivityChoice}
          onRegenerate={allowGenerateGuide ? handleGenerateGuide : undefined}
          regenerating={generating}
        />
      )}

      <fieldset>
        <legend className="text-sm font-semibold text-ink">Exploration status</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              { value: 'considering', label: 'Just considering' },
              { value: 'chosen', label: 'Choose to explore' },
              { value: 'unsure', label: 'Not sure yet' },
            ] as const
          ).map((option) => {
            const active = exploreStatus === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setExploreStatus(option.value)}
                className={`min-h-[40px] rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border-hairline bg-surface text-ink-muted hover:border-accent/60 hover:text-ink'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {!canSaveToAccount && saveBlockedReason && (
        <div className="rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs leading-relaxed text-ink">
          {saveBlockedReason === 'signed-out' && (
            <>
              You can generate and read the starting guide above right now.{' '}
              {onNavigate ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'login' })}
                    className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
                  >
                    Log in
                  </button>{' '}
                  or{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'signup' })}
                    className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
                  >
                    sign up
                  </button>
                </>
              ) : (
                'Sign in'
              )}{' '}
              to save this skill and guide privately to your account.
            </>
          )}
          {saveBlockedReason === 'missing-profile' && (
            <>
              Complete your{' '}
              {onNavigate ? (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'profile-setup' })}
                  className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
                >
                  profile setup
                </button>
              ) : (
                'profile setup'
              )}{' '}
              first before saving this skill and guide to your private account.
            </>
          )}
          {saveBlockedReason === 'unverified-email' && (
            <>
              Your email address is not verified yet, so saving this topic is blocked by Firestore
              security rules.
            </>
          )}
        </div>
      )}

      {submitError && (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger"
        >
          {submitError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={!canSaveToAccount || submitting || generating}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-55 sm:min-h-[40px]"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />}
          <span>
            {submitting ? submittingLabel : guide ? 'Save skill & guide to account' : submitLabel}
          </span>
        </button>
        {onCancel && (
          <button
            type="button"
            disabled={submitting || generating}
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted disabled:opacity-50 sm:min-h-[40px]"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
