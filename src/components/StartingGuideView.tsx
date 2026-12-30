import {
  AlertCircle,
  Check,
  ExternalLink,
  Loader2,
  RefreshCw,
  SkipForward,
} from 'lucide-react';
import type { FirstActivityChoice, GuideBasis, SkillStartingGuide } from '../types';

function formatHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function BasisTag({
  basis,
  sourceName,
  sourceUrl,
}: {
  basis: GuideBasis;
  sourceName?: string;
  sourceUrl?: string;
}) {
  if (basis === 'source-backed' && sourceUrl) {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5 text-xs">
        <span className="font-semibold text-accent">Source-backed</span>
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-ink underline underline-offset-2 hover:text-accent"
        >
          <span>{sourceName || formatHost(sourceUrl)}</span>
          <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.75} />
        </a>
      </span>
    );
  }
  return <span className="text-xs font-semibold text-ink-muted">General suggestion</span>;
}

function formatSourceType(sourceType: 'official-docs' | 'primary-org' | 'authoritative'): string {
  switch (sourceType) {
    case 'official-docs':
      return 'Official documentation';
    case 'primary-org':
      return 'Original organization / platform';
    default:
      return 'Authoritative guide';
  }
}

interface StartingGuideViewProps {
  guide: SkillStartingGuide;
  firstActivityChoice: FirstActivityChoice;
  onFirstActivityChoiceChange?: (choice: FirstActivityChoice) => void;
  activityChoiceDisabled?: boolean;
  activityChoiceBusy?: boolean;
  onRegenerate?: () => void;
  regenerating?: boolean;
}

export function StartingGuideView({
  guide,
  firstActivityChoice,
  onFirstActivityChoiceChange,
  activityChoiceDisabled = false,
  activityChoiceBusy = false,
  onRegenerate,
  regenerating = false,
}: StartingGuideViewProps) {
  const generatedLabel = (() => {
    const parsed = new Date(guide.generatedAt);
    return Number.isNaN(parsed.getTime())
      ? guide.generatedAt
      : parsed.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  })();

  return (
    <div className="space-y-6 rounded-lg border border-border-hairline bg-surface p-5 sm:p-6">
      {/* Header & clear AI-generated labeling */}
      <header className="border-b border-border-hairline pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="font-semibold text-accent">AI-generated starting guide</span>
            <span aria-hidden="true" className="text-ink-muted">
              ·
            </span>
            <span className="text-ink-muted">Introductory draft (not complete or definitive)</span>
            <span aria-hidden="true" className="text-ink-muted">
              ·
            </span>
            <span className="tabular-meta text-ink-muted">{generatedLabel}</span>
          </div>

          {onRegenerate && (
            <button
              type="button"
              disabled={regenerating}
              onClick={onRegenerate}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-55"
            >
              {regenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span>{regenerating ? 'Regenerating...' : 'Regenerate guide'}</span>
            </button>
          )}
        </div>

        <h3 className="mt-2 text-2xl font-semibold text-ink">{guide.skillName}</h3>
        <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
          {guide.plainExplanation}
        </p>

        {guide.sourceStatus === 'no-reliable-sources' ? (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-caution/30 bg-caution-soft px-3.5 py-2.5 text-xs leading-relaxed text-ink">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-caution" strokeWidth={1.75} />
            <span>
              <strong>No reliable sources verified:</strong> Official or authoritative links could
              not be verified as accessible for this skill right now. Below is a cautious general
              starting guide without fabricated citations.
            </span>
          </div>
        ) : (
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            Separate from personalized path suggestions and carries no career-fit score, talent
            label, or recommendation.
          </p>
        )}
      </header>

      {/* Beginner-sized things to try + choice on first activity */}
      {guide.beginnerActivities.length > 0 && (
        <section>
          <h4 className="text-base font-semibold text-ink">Beginner-sized things you could try</h4>
          <ul className="mt-3 space-y-3">
            {guide.beginnerActivities.map((activity, idx) => {
              const isFirst = idx === 0;
              return (
                <li
                  key={`${activity.title}-${idx}`}
                  className={`rounded-md border p-4 ${
                    isFirst && firstActivityChoice === 'try'
                      ? 'border-accent bg-accent-soft/45'
                      : 'border-border-hairline bg-canvas'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">
                      {isFirst ? 'First activity: ' : ''}
                      {activity.title}
                    </p>
                    <span className="tabular-meta text-xs text-ink-muted">
                      {activity.estimatedTime}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {activity.description}
                  </p>
                  <div className="mt-2">
                    <BasisTag
                      basis={activity.basis}
                      sourceName={activity.sourceName}
                      sourceUrl={activity.sourceUrl}
                    />
                  </div>

                  {isFirst && onFirstActivityChoiceChange && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border-hairline pt-3">
                      <button
                        type="button"
                        disabled={activityChoiceDisabled || activityChoiceBusy}
                        aria-pressed={firstActivityChoice === 'try'}
                        onClick={() =>
                          onFirstActivityChoiceChange(
                            firstActivityChoice === 'try' ? 'none' : 'try',
                          )
                        }
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-55 ${
                          firstActivityChoice === 'try'
                            ? 'border-accent bg-accent text-white hover:bg-accent-hover'
                            : 'border-accent bg-surface text-accent hover:bg-accent-soft'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2} />
                        <span>
                          {firstActivityChoice === 'try'
                            ? 'Planning to try this first activity'
                            : 'Try this first activity'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={activityChoiceDisabled || activityChoiceBusy}
                        aria-pressed={firstActivityChoice === 'skip'}
                        onClick={() =>
                          onFirstActivityChoiceChange(
                            firstActivityChoice === 'skip' ? 'none' : 'skip',
                          )
                        }
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-55 ${
                          firstActivityChoice === 'skip'
                            ? 'border-caution bg-caution-soft text-caution'
                            : 'border-border-hairline bg-surface text-ink-muted hover:border-ink/40 hover:text-ink'
                        }`}
                      >
                        <SkipForward className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>
                          {firstActivityChoice === 'skip' ? 'Skipped for now' : 'Skip for now'}
                        </span>
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Common tools or prerequisites */}
      {guide.toolsAndPrerequisites.length > 0 && (
        <section className="border-t border-border-hairline pt-5">
          <h4 className="text-base font-semibold text-ink">Common tools or prerequisites</h4>
          <ul className="mt-3 divide-y divide-border-hairline rounded-md border border-border-hairline bg-canvas">
            {guide.toolsAndPrerequisites.map((item, idx) => (
              <li key={`${item.name}-${idx}`} className="p-3.5 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-ink">{item.name}</span>
                  <BasisTag
                    basis={item.basis}
                    sourceName={item.sourceName}
                    sourceUrl={item.sourceUrl}
                  />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">{item.note}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Adaptable first learning plan */}
      {guide.firstLearningPlan.length > 0 && (
        <section className="border-t border-border-hairline pt-5">
          <h4 className="text-base font-semibold text-ink">Adaptable first learning plan</h4>
          <p className="mt-1 text-xs text-ink-muted">
            Adjust, reorder, or pause any step to fit your semester schedule.
          </p>
          <ol className="mt-3 space-y-3">
            {guide.firstLearningPlan.map((planItem, idx) => (
              <li key={`${planItem.step}-${idx}`} className="flex gap-3 text-sm">
                <span className="tabular-meta mt-0.5 shrink-0 font-semibold text-accent">
                  {idx + 1}.
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{planItem.step}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{planItem.detail}</p>
                  <div className="mt-1">
                    <BasisTag
                      basis={planItem.basis}
                      sourceName={planItem.sourceName}
                      sourceUrl={planItem.sourceUrl}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Verified official / primary learning resources */}
      <section id="custom-topic-resources" className="scroll-mt-6 border-t border-border-hairline pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-base font-semibold text-ink">Official &amp; primary learning resources</h4>
          {guide.resources.length > 0 && (
            <span className="tabular-meta text-xs text-ink-muted">
              {guide.resources.length} verified {guide.resources.length === 1 ? 'link' : 'links'}
            </span>
          )}
        </div>

        {guide.resources.length === 0 ? (
          <p className="mt-2.5 rounded-md border border-border-hairline bg-canvas p-4 text-xs leading-relaxed text-ink-muted">
            No official or authoritative resource links passed verification for this skill right
            now. Nothing has been fabricated or substituted.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {guide.resources.map((res) => (
              <li
                key={res.url}
                className="flex flex-col gap-3 rounded-md border border-border-hairline bg-canvas p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-semibold text-ink">{res.organization}</span>
                    <span aria-hidden="true" className="text-ink-muted">
                      ·
                    </span>
                    <span className="text-accent font-semibold">
                      {formatSourceType(res.sourceType)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink">{res.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{res.whatItTeaches}</p>
                  <p className="mt-1.5 text-xs text-ink-muted">
                    {res.costNote} · Checked <span className="tabular-meta">{res.verifiedAt}</span>{' '}
                    · {formatHost(res.url)}
                  </p>
                </div>

                <a
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap"
                >
                  <span>Open source</span>
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Sources list & honesty disclaimer */}
      <footer className="space-y-2 border-t border-border-hairline pt-4 text-xs leading-relaxed text-ink-muted">
        <p>{guide.limitationsNote}</p>
        {guide.sources.length > 0 && (
          <div>
            <p className="font-semibold text-ink">Verified sources referenced:</p>
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {guide.sources.map((src) => (
                <li key={src.url}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-accent"
                  >
                    <span>{src.name}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </footer>
    </div>
  );
}
