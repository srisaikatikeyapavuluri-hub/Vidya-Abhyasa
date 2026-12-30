import { ArrowRight } from 'lucide-react';
import { COPY } from '../data/catalog';
import type { AppView } from '../types';

interface HowItWorksViewProps {
  onNavigate: (view: AppView) => void;
}

export function HowItWorksView({ onNavigate }: HowItWorksViewProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <p className="text-xs text-ink-muted">Exploration process · Plain-language overview</p>
      <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">How it works</h1>
      <p className="mt-4 text-base leading-relaxed text-ink-muted">
        This workspace is designed for college students—starting with BTech and engineering
        students in India—to explore options outside the default placement or postgraduate-study
        script gradually over time, rather than through a single quiz or static list.
      </p>

      <div className="mt-10 space-y-10 divide-y divide-border-hairline border-t border-border-hairline">
        <section className="pt-8">
          <h2 className="text-xl font-semibold text-ink">1. Start by exploring a path</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Browse any of the four active paths—<strong>Research</strong>,{' '}
            <strong>Startups</strong>, <strong>Freelancing</strong>, and{' '}
            <strong>Practical skill building</strong>—without signing in. Each path includes
            grounded college context and two self-guided <strong>Example activities</strong> using
            common tools you likely already have on a phone, laptop, lab PC, or notebook.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            These four paths are a practical starting set, not a complete list of valid options,
            and no external internships, fellowships, or programs are listed as open or verified.
          </p>
        </section>

        <section className="pt-8">
          <h2 className="text-xl font-semibold text-ink">
            2. Return for repeated check-ins over time
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            One short activity rarely tells the whole story—it might feel awkward only because exam
            week is busy or a tool is unfamiliar. The workspace is structured around repeated
            check-ins across weeks or semesters so you can revisit what you tried, note what stayed
            interesting or felt slow, and adjust your pace without starting from scratch.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            <strong>Status now:</strong> Check-ins are part of the workspace structure, but
            recording and saving them are <strong>not connected yet</strong>.
          </p>
        </section>

        <section className="pt-8">
          <h2 className="text-xl font-semibold text-ink">
            3. How your own history may inform suggestions later
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            In a future step, once you have your own saved explorations and check-ins, the{' '}
            <strong>Suggested next step</strong> section in <strong>My exploration</strong> may
            point to one small, concrete follow-up grounded in what you personally tried and noted
            you wanted to explore next.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            <strong>Status now:</strong> An initial <strong>Suggestions to explore</strong> page is
            available using only your saved profile interests and “Interests &amp; About Myself”
            answers (choices to choose, dismiss, or mark unsure are session-only for now).
            History-based suggestions from check-ins are <strong>not active yet</strong>. Nothing
            ever diagnoses talent or personality, compares you to other students, or shows
            career-fit scores, rankings, streaks, or percentages.
          </p>
        </section>

        <section className="pt-8">
          <h2 className="text-xl font-semibold text-ink">Privacy and activity safety notes</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">{COPY.privacy.signInNotice}</p>
          <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
            <li>
              Never collected: college name, student ID, exact location, grades/CGPA, health
              information, or demographics.
            </li>
            <li>
              Activity 7 (Spreadsheet) requires fictional or anonymized sample data—never real
              student or other people’s records.
            </li>
            <li>
              Activity 8 (Video editing) requires your own recording or footage you have permission
              to edit.
            </li>
          </ul>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border-hairline pt-8">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'paths', pathFilter: 'all' })}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:min-h-[40px]"
        >
          <span>Exploring paths</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'exploration' })}
          className="inline-flex min-h-[44px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent whitespace-nowrap sm:min-h-[40px]"
        >
          Open My exploration
        </button>
      </div>
    </div>
  );
}
