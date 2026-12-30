import type { ExampleActivity, ExplorationPath, PathId } from '../types';

export const WORKING_TITLE = 'Kalvi Via';
export const PRODUCT_SUBTITLE = 'Explore skills. Find your way forward.';

export const COPY = {
  reflection: {
    heading: 'Your reflection',
    helperLine: 'Keep notes about the task itself. Please don’t include sensitive personal information.',
    whatITriedLabel: 'What did you try?',
    whatITriedHelper: 'Briefly note what you worked on, even if you didn’t finish every step.',
    whatFeltLabel: 'Which part felt clear, slow, tricky, or unfamiliar?',
    whatFeltHelper: 'Focus on the steps or tools—not a score or judgment of yourself.',
    nextLabel: 'What might you want to try or look into next?',
    nextHelper: 'Optional—leave blank if you’re not sure yet.',
    saveReflectionButton: 'Save reflection',
    saveDraftButton: 'Save draft',
    unsavedTitle: 'Leave without saving?',
    unsavedBody:
      'Your latest changes are only in this browser session and haven’t been saved to your account yet.',
    keepEditingButton: 'Keep editing',
    discardButton: 'Discard changes',
  },
  privacy: {
    signInNotice:
      'Only you can see your saved profile details, activity drafts, and reflections. Any phone number you choose to add is optional and kept strictly private (never used for sign-in, SMS, recommendations, or public display). We do not collect your college name, student ID, exact location, grades/CGPA, health details, or demographics, and we never score, rank, or share your entries.',
    exportNote:
      'Download a private copy of all your saved drafts and reflections to your device.',
    deleteAllTitle: 'Delete all saved entries?',
    deleteAllBody:
      'This permanently deletes all saved activity drafts and reflections from your account. It does not delete your sign-in account. You can download a copy first if you want to keep your notes.',
    deleteAllCheckbox:
      'I understand my saved entries will be permanently deleted; my sign-in account will stay active.',
    deleteAllButton: 'Delete all entries',
    cancelButton: 'Cancel',
  },
} as const;

export const EXPLORATION_PATHS: ExplorationPath[] = [
  {
    id: 'research',
    title: 'Research',
    shortLabel: 'Research',
    summary:
      'Reading technical work closely, comparing methods, spotting limitations, and asking sharper engineering questions.',
    collegeContext:
      'During a BTech degree, research can mean reading papers alongside coursework, assisting a lab when schedules allow, or simply learning how claims are backed by evidence. You do not need a published paper or an elite lab seat to practice how researchers think.',
    considerations: [
      'Progress often feels slow and reading-heavy before anything visible is produced.',
      'Access to equipment, journals, or mentors varies widely across colleges.',
      'Practicing summary and comparison skills works on open handouts or textbooks you already have.',
    ],
    disciplines: ['engineering-btech'],
  },
  {
    id: 'startups',
    title: 'Startups',
    shortLabel: 'Startups',
    summary:
      'Understanding everyday problems clearly, questioning assumptions, and designing small low-cost tests before building.',
    collegeContext:
      'Exploring startup work does not require quitting college, raising money, or pitching on stage. It often starts by noticing how people work around a recurring problem and checking whether an idea solves something real under everyday constraints.',
    considerations: [
      'Most early ideas rely on guesses that only hold up once checked with real observations.',
      'Time, budget, and exam schedules shape what small experiments are realistic during a semester.',
      'There is no guarantee an idea turns into a venture; learning to test assumptions is useful regardless.',
    ],
    disciplines: ['engineering-btech'],
  },
  {
    id: 'freelancing',
    title: 'Freelancing',
    shortLabel: 'Freelancing',
    summary:
      'Turning a vague request into clear scope, realistic boundaries, and honest time estimates for independent work.',
    collegeContext:
      'Independent work means handling the planning and communication around a deliverable—not just the technical task itself. Practicing scoping and estimation privately lets you explore the workflow without cold-pitching or chasing unverified listings.',
    considerations: [
      'Work and income can be uneven, especially alongside labs, internals, and semester exams.',
      'Setup, clarifying questions, revisions, and handover often take longer than expected.',
      'The activities here are pure practice with hypothetical briefs—no outreach or client accounts needed.',
    ],
    disciplines: ['engineering-btech'],
  },
  {
    id: 'practical-skills',
    title: 'Practical skill building',
    shortLabel: 'Practical skills',
    summary:
      'Trying one distinct, concrete skill at a time with common tools to finish a small working output.',
    collegeContext:
      'Many useful skills outside standard syllabus exams are easiest to understand by trying a single focused task—such as organizing data in a spreadsheet or trimming and captioning a short video—rather than picking up broad toolkits all at once.',
    considerations: [
      'Devices, software access, and internet speeds differ, so each example relies on common free tools.',
      'One short attempt only introduces how a skill feels to work on; it does not predict mastery or career fit.',
      'Finishing something small and workable teaches more than reading a long list of tutorials.',
    ],
    disciplines: ['engineering-btech'],
  },
];

export const EXAMPLE_ACTIVITIES: ExampleActivity[] = [
  {
    id: 'research-paper-breakdown',
    pathId: 'research',
    number: 1,
    title: 'Break down one short technical paper or article',
    namedSkill: 'Reading & summarizing a technical paper',
    estimatedMinutesLabel: '40–50 min',
    toolsNeeded:
      'Phone or laptop with one article/PDF you already have (from class, library, or an open handout), plus notebook or basic document editor',
    whatYouWillTry:
      'Read one short technical paper, lab handout, or engineering article you already have access to and translate it into a plain-language one-page summary without copying jargon.',
    steps: [
      'Pick one short paper or technical article (4–8 pages or a section of a longer one).',
      'Read only the title, abstract/introduction, section headings, and conclusion first.',
      'Write three short bullets: the question being asked, the approach used, and the main result claimed.',
      'Note one assumption or limitation the authors mention—or one gap you noticed.',
      'Write one plain-English question you would ask the author if you met them.',
    ],
    whatToFinish:
      'A one-page plain summary with one limitation and one follow-up question (saved on your own device or notebook).',
  },
  {
    id: 'research-compare-approaches',
    pathId: 'research',
    number: 2,
    title: 'Compare two approaches to one engineering problem',
    namedSkill: 'Structured technical comparison',
    estimatedMinutesLabel: '35–45 min',
    toolsNeeded: 'Notebook and pen, or a simple table in any document/spreadsheet app',
    whatYouWillTry:
      'Take one familiar engineering or computing problem from coursework and compare two different ways people solve it side-by-side.',
    steps: [
      'Pick one small problem from your syllabus or lab (e.g., sorting/indexing data, sensor noise filtering, or heat dissipation).',
      'Choose two common approaches covered in your notes or reference material.',
      'Draw a two-column comparison listing: main idea, required inputs/setup, obvious trade-off, and where each breaks down.',
      'Write 2–3 sentences stating what kind of evidence you would need to decide between them in a real setup.',
      'Mark one term or claim you would double-check in a textbook or datasheet.',
    ],
    whatToFinish: 'A side-by-side comparison table and short evidence note.',
  },
  {
    id: 'startups-problem-map',
    pathId: 'startups',
    number: 3,
    title: 'Map an everyday problem before jumping to a solution',
    namedSkill: 'Problem discovery framing & questioning',
    estimatedMinutesLabel: '30–40 min',
    toolsNeeded: 'Notebook and pen, or any notes app (works on phone or laptop)',
    whatYouWillTry:
      'Practice slowing down to understand one recurring annoyance around college or daily life before brainstorming an app or product.',
    steps: [
      'Choose one recurring frustration students actually run into (avoid broad topics like "fix education").',
      'Write who experiences it most often and what workaround they currently use.',
      'List what makes the workaround inconvenient, slow, or costly.',
      'Draft three neutral, non-leading questions you could ask someone to check how often this happens (no pitching a solution).',
      'Note one guess you made that could turn out to be completely wrong.',
    ],
    whatToFinish: 'A half-page problem map with three neutral discovery questions.',
  },
  {
    id: 'startups-assumption-test',
    pathId: 'startups',
    number: 4,
    title: 'Design a zero-budget test for one assumption',
    namedSkill: 'Assumption testing design',
    estimatedMinutesLabel: '30–45 min',
    toolsNeeded: 'Notebook and pen, or any basic document editor',
    whatYouWillTry:
      'Take one simple product or service idea and strip it down to a single assumption you could test manually without writing code or spending money.',
    steps: [
      'Write a one-sentence idea and circle the biggest assumption it depends on (e.g., people will update a form weekly).',
      'Rewrite that assumption so it can be observed as a clear yes/no or count.',
      'Sketch the smallest manual test using ordinary tools (e.g., a simple message, paper sheet, or shared doc).',
      'Define what outcome would encourage another small step—and what outcome would tell you to drop or rethink it.',
      'List one practical constraint (time during exams, permissions, or access) that affects running the test.',
    ],
    whatToFinish:
      'A one-page test plan stating the assumption, manual steps, and change-your-mind signal.',
  },
  {
    id: 'freelancing-scope-note',
    pathId: 'freelancing',
    number: 5,
    title: 'Write a clear scope note for a hypothetical client brief',
    namedSkill: 'Project scoping',
    estimatedMinutesLabel: '30–40 min',
    toolsNeeded: 'Basic document editor or notebook and pen',
    whatYouWillTry:
      'Practice turning a vague example request (such as "clean up this event spreadsheet" or "make a simple page for our club") into a clear one-page scope note so expectations stay realistic.',
    steps: [
      'Imagine a short, vague 2-line request from a small local business, teacher, or college club.',
      'Write a short list of what is included (specific deliverables, not vague promises).',
      'Write an explicit list of what is not included (things that would count as extra work).',
      'Set one practical revision boundary (e.g., one round of minor edits) and rough milestone steps.',
      'Add 3 clarifying questions you would ask before agreeing to start.',
    ],
    whatToFinish:
      'A one-page hypothetical scope note with deliverables, exclusions, and clarifying questions.',
    importantNote: 'Pure practice using a hypothetical brief—no pitching or client outreach assumed.',
  },
  {
    id: 'freelancing-time-estimates',
    pathId: 'freelancing',
    number: 6,
    title: 'Break a small hypothetical task into honest time estimates',
    namedSkill: 'Task breakdown & estimation',
    estimatedMinutesLabel: '35–45 min',
    toolsNeeded: 'Notebook or any free spreadsheet/notes app',
    whatYouWillTry:
      'Practice spotting hidden work (setup, formatting, revisions, communication) by breaking one small hypothetical task into realistic steps with time ranges.',
    steps: [
      'Pick one small task matching a skill you already know slightly (e.g., formatting notes, building a simple form, cleaning a CSV, or drafting slides).',
      'List every step from first message to final handover—including setup, testing, fixes, and final check.',
      'Give each step a rough low-to-high time range rather than one optimistic number.',
      'Add a simple buffer note for interruptions (classes, exams, power/internet drops) and revise the total.',
      'Highlight the one step whose time feels hardest to guess.',
    ],
    whatToFinish:
      'A task breakdown list or sheet showing subtasks, honest time ranges, and one uncertainty to watch.',
  },
  {
    id: 'practical-spreadsheet-cleanup',
    pathId: 'practical-skills',
    number: 7,
    title: 'Clean and summarize a messy table in a spreadsheet',
    namedSkill: 'Spreadsheet cleanup & basic formulas',
    estimatedMinutesLabel: '35–45 min',
    toolsNeeded:
      'Any free spreadsheet app (Google Sheets, LibreOffice Calc, Excel, or a phone spreadsheet app)',
    whatYouWillTry:
      'Take one small messy table made with fictional or anonymized sample data (15–20 invented rows—never real student, hostel, or other people’s records) and turn it into a clean sheet with working summary formulas.',
    steps: [
      'Invent or copy 15–20 fictional or anonymized sample rows into a spreadsheet (do not use real classmates’ names, attendance, expenses, or other people’s records), including at least one blank cell, one inconsistent label/date format, and one duplicate row.',
      'Standardize column headers, fix inconsistent labels/dates, and remove or mark the duplicate row.',
      'Freeze the header row and apply consistent number or date formatting.',
      'Add a small summary block with three basic formulas: a count (COUNT/COUNTA), a total or average (SUM/AVERAGE), and one conditional summary (COUNTIF/SUMIF).',
      'Change one input row and confirm the summary values recalculate automatically.',
    ],
    whatToFinish:
      'One cleaned spreadsheet file using fictional or anonymized sample data, containing a working 3-formula summary block.',
    importantNote:
      'Use only fictional or anonymized sample data—do not enter real student, hostel, or other people’s records.',
  },
  {
    id: 'practical-video-edit',
    pathId: 'practical-skills',
    number: 8,
    title: 'Cut and caption a short explainer clip',
    namedSkill: 'Short-form video editing & captioning',
    estimatedMinutesLabel: '40–55 min',
    toolsNeeded:
      'Any free phone or desktop video editor, plus your own short recording or footage you have permission to edit',
    whatYouWillTry:
      'Practice basic pacing, trimming pauses, and adding readable on-screen captions by editing one 30–45 second clip using your own recording or footage you have permission to edit.',
    steps: [
      'Record your own quick 60–90 second clip explaining one small concept, shortcut, or setup step—or use footage you explicitly have permission to edit.',
      'Import the clip into a free video editor and trim pauses, false starts, and repeated lines to reach 30–45 seconds.',
      'Even out basic audio volume so speech stays easy to follow (trim or lower sudden background noise bursts).',
      'Add a plain 3-second title text and clear on-screen captions for the key steps or terms.',
      'Export one playable video file and watch it once with sound muted to check that the main message still reads clearly.',
    ],
    whatToFinish:
      'One exported 30–45 second video clip made from your own recording or permitted footage, with trimmed pacing and readable on-screen captions.',
    importantNote:
      'Use only your own recording or footage you explicitly have permission to edit.',
  },
];

export function getPathById(pathId: string): ExplorationPath | undefined {
  return EXPLORATION_PATHS.find((p) => p.id === pathId);
}

export function getActivitiesByPath(pathId: PathId): ExampleActivity[] {
  return EXAMPLE_ACTIVITIES.filter((a) => a.pathId === pathId);
}

export function getActivityById(activityId: string): ExampleActivity | undefined {
  return EXAMPLE_ACTIVITIES.find((a) => a.id === activityId);
}
