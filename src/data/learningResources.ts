import type { LearningResource, LearningResourceType, PathId } from '../types';
import { CATALOG_RESOURCES_BIO_TOOLS_EXT } from './catalogResourcesBioToolsExt';
import { CATALOG_RESOURCES_CS_MATH } from './catalogResourcesCsMath';
import { CATALOG_RESOURCES_ENG_SEC } from './catalogResourcesEngSec';
import { CATALOG_RESOURCES_GAP_FILL } from './catalogResourcesGapFill';
import { CATALOG_RESOURCES_ADDITIONS } from './catalogResourcesAdditions';

export interface LearningResourceTypeMeta {
  id: LearningResourceType;
  label: string;
  description: string;
  emptyLabel: string;
}

export const LEARNING_RESOURCE_TYPES: LearningResourceTypeMeta[] = [
  {
    id: 'official-docs',
    label: 'Official documentation',
    description: 'Official help centers, written guides, and primary reference handouts.',
    emptyLabel: 'official documentation',
  },
  {
    id: 'video-tutorial',
    label: 'Video tutorials',
    description: 'Beginner-friendly video lessons and structured walkthroughs.',
    emptyLabel: 'video tutorials',
  },
  {
    id: 'practice-platform',
    label: 'Practice platforms',
    description: 'Interactive environments and hands-on practice platforms.',
    emptyLabel: 'practice platforms',
  },
];

export const LEARNING_RESOURCES_DISCLAIMER =
  'Optional beginner-friendly learning materials grouped by type—not internships, jobs, hackathons, startup programs, or currently open opportunities. No endorsement is claimed. You can continue exploring without selecting any resource.';

/**
 * Every entry below was verified directly via web search and HTTP 200 check on 2026-12-25.
 * Pricing notes reflect only details confirmed from the source page or search verification.
 * No certifications, endorsements, cohort dates, or open programs are claimed here.
 * No links are invented to fill empty resource type buckets.
 */
export const LEARNING_RESOURCES: LearningResource[] = [
  {
    id: 'research-keshav-read-paper',
    pathId: 'research',
    activityIds: ['research-paper-breakdown'],
    resourceType: 'official-docs',
    title: 'How to Read a Paper',
    platform: 'S. Keshav (hosted by Stanford University course handouts)',
    helpsLearn:
      'A three-pass method for scanning, reading, and critically evaluating a technical paper without getting stuck on every detail first.',
    cost: 'Free',
    costNote: 'Publicly accessible PDF handout (no sign-up required).',
    url: 'https://web.stanford.edu/class/ee384m/Handouts/HowtoReadPaper.pdf',
    lastVerifiedDate: '2026-12-25',
  },
  {
    id: 'startups-yc-startup-school',
    pathId: 'startups',
    activityIds: ['startups-problem-map', 'startups-assumption-test'],
    resourceType: 'video-tutorial',
    title: 'Startup School',
    platform: 'Y Combinator',
    helpsLearn:
      'Foundational beginner video lessons on finding and evaluating everyday startup ideas, talking to users, and testing assumptions before building.',
    cost: 'Free',
    costNote:
      'Free online curriculum. Listed here solely as learning material—not as an accelerator, endorsement, or open program recommendation.',
    url: 'https://www.startupschool.org/',
    lastVerifiedDate: '2026-12-25',
  },
  {
    id: 'startups-yc-library',
    pathId: 'startups',
    activityIds: ['startups-problem-map', 'startups-assumption-test'],
    resourceType: 'official-docs',
    title: 'YC Startup Library',
    platform: 'Y Combinator',
    helpsLearn:
      'Short written guides and talks on startup ideas, essential early advice, and talking to users about everyday problems.',
    cost: 'Free',
    costNote: 'Publicly readable library.',
    url: 'https://www.ycombinator.com/library',
    lastVerifiedDate: '2026-12-25',
  },
  {
    id: 'freelancing-atlassian-project-scope',
    pathId: 'freelancing',
    activityIds: ['freelancing-scope-note'],
    resourceType: 'official-docs',
    title: 'What is Project Scope? How to Define & Write',
    platform: 'Atlassian',
    helpsLearn:
      'How to list deliverables, explicit exclusions, and timelines so you can prevent scope creep when drafting a project scope note.',
    cost: 'Free',
    costNote: 'Free web guide (optional software tools linked on the page may have paid plans).',
    url: 'https://www.atlassian.com/work-management/project-management/project-scope',
    lastVerifiedDate: '2026-12-25',
  },
  {
    id: 'practical-google-sheets-help',
    pathId: 'practical-skills',
    activityIds: ['practical-spreadsheet-cleanup'],
    resourceType: 'official-docs',
    title: 'Google Sheets Help Center',
    platform: 'Google Docs Editors Help',
    helpsLearn:
      'Official beginner guides and reference help for formatting tables, cleaning data, and working with formulas in Google Sheets.',
    cost: 'Free',
    costNote: 'Public Google help documentation.',
    url: 'https://support.google.com/docs/topic/9054603',
    lastVerifiedDate: '2026-12-25',
  },
  {
    id: 'practical-davinci-resolve-training',
    pathId: 'practical-skills',
    activityIds: ['practical-video-edit'],
    resourceType: 'video-tutorial',
    title: 'DaVinci Resolve Training',
    platform: 'Blackmagic Design',
    helpsLearn:
      'Official beginner training guides and videos for trimming clips, pacing edits, leveling audio, and adding titles or captions.',
    cost: 'Free',
    costNote:
      'Training materials are free; DaVinci Resolve itself offers both free and paid versions.',
    url: 'https://www.blackmagicdesign.com/products/davinciresolve/training',
    lastVerifiedDate: '2026-12-25',
  },
  {
    id: 'practical-shotcut-tutorials',
    pathId: 'practical-skills',
    activityIds: ['practical-video-edit'],
    resourceType: 'video-tutorial',
    title: 'Shotcut Tutorial Videos',
    platform: 'Shotcut',
    helpsLearn:
      'Official beginner walkthroughs covering getting started, basic timeline editing, text overlays, filters, and exporting video.',
    cost: 'Free',
    costNote: 'Free tutorial library for the free open-source Shotcut video editor.',
    url: 'https://shotcut.org/tutorials/',
    lastVerifiedDate: '2026-12-25',
  },
];

/**
 * Batch 1 shared catalog resources (first 10 catalog topics in order:
 * artificial-intelligence through big-data-analytics).
 * Every URL below was directly fetched and verified HTTP 200 on 2026-12-26.
 * - Pricing is marked 'Free' only where explicitly stated on the destination page;
 *   otherwise 'Unknown' ("Cost not verified").
 * - Third-party courses and tutorials are flagged isThirdParty: true (no endorsement implied).
 * - No pathId is set on these entries so guided path views and Firestore rules stay unchanged.
 */
export const CATALOG_BATCH1_RESOURCES: LearningResource[] = [
  // 1. Artificial Intelligence
  {
    id: 'cat-ai-elements-of-ai',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Elements of AI',
    platform: 'University of Helsinki & MinnaLearn',
    helpsLearn:
      'Introduces core artificial intelligence concepts, search, probability, and societal implications in plain language for beginners.',
    cost: 'Free',
    costNote: 'Page title describes it as a free online introduction to artificial intelligence.',
    url: 'https://www.elementsofai.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-ai-mit-6034',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Artificial Intelligence (6.034, Fall 2010)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Recorded university lectures, recitation videos, and readings covering classical AI search, reasoning, and learning methods.',
    cost: 'Unknown',
    costNote: 'Pricing not explicitly confirmed in the extracted page summary; open course site.',
    url: 'https://ocw.mit.edu/courses/6-034-artificial-intelligence-fall-2010/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 2. Machine Learning
  {
    id: 'cat-ml-sklearn-guide',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'scikit-learn User Guide',
    platform: 'scikit-learn',
    helpsLearn:
      'Official reference guide covering supervised and unsupervised learning algorithms, preprocessing, and model evaluation in Python.',
    cost: 'Unknown',
    url: 'https://scikit-learn.org/stable/user_guide.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-ml-google-crash-course',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Machine Learning Crash Course',
    platform: 'Google for Developers',
    helpsLearn:
      'Structured modules with videos and interactive exercises covering regression, classification, data preparation, overfitting, and neural networks.',
    cost: 'Unknown',
    url: 'https://developers.google.com/machine-learning/crash-course?hl=en',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-ml-kaggle-intro',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Intro to Machine Learning',
    platform: 'Kaggle',
    helpsLearn:
      'Hands-on beginner tutorial series practicing basic machine learning model building and validation workflows.',
    cost: 'Unknown',
    url: 'https://www.kaggle.com/learn/intro-to-machine-learning',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 3. Deep Learning
  {
    id: 'cat-dl-pytorch-tutorials',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'PyTorch Tutorials',
    platform: 'PyTorch',
    helpsLearn:
      'Official step-by-step documentation and code tutorials for building and training neural networks with PyTorch.',
    cost: 'Unknown',
    url: 'https://docs.pytorch.org/tutorials/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-dl-fastai-course',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Practical Deep Learning for Coders',
    platform: 'fast.ai',
    helpsLearn:
      'Code-first video course introducing practical deep learning model training for learners with basic programming experience.',
    cost: 'Free',
    costNote: 'Course page describes it as a free course.',
    url: 'https://course.fast.ai/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 4. Reinforcement Learning
  {
    id: 'cat-rl-gymnasium-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Gymnasium Documentation',
    platform: 'Farama Foundation',
    helpsLearn:
      'Official documentation for the standard Python API and environments used to experiment with reinforcement learning agents.',
    cost: 'Unknown',
    url: 'https://gymnasium.farama.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-rl-hf-deep-rl',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Deep Reinforcement Learning Course',
    platform: 'Hugging Face',
    helpsLearn:
      'Hands-on guided units with exercises introducing reinforcement learning concepts, environments, and agent training.',
    cost: 'Free',
    costNote: 'Course page states it is free and open-source.',
    url: 'https://huggingface.co/learn/deep-rl-course/en/unit0/introduction',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 5. Neuro-Symbolic AI
  {
    id: 'cat-nsai-arxiv-2305-00813',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Neurosymbolic AI — Why, What, and How (arXiv:2305.00813)',
    platform: 'Amit Sheth, Kaushik Roy & Manas Gaur (arXiv)',
    helpsLearn:
      'Primary academic survey preprint introducing motivations and core ideas behind combining neural perception with symbolic knowledge.',
    cost: 'Unknown',
    costNote: 'Academic preprint hosted on arXiv (not vendor or syllabus official documentation).',
    url: 'https://arxiv.org/abs/2305.00813',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 6. Computer Vision
  {
    id: 'cat-cv-torchvision-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'torchvision Documentation',
    platform: 'PyTorch',
    helpsLearn:
      'Official reference for image datasets, transforms, and vision model utilities in the PyTorch ecosystem.',
    cost: 'Unknown',
    url: 'https://docs.pytorch.org/vision/stable/index.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-cv-stanford-cs231n',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'CS231n: Deep Learning for Computer Vision',
    platform: 'Stanford University',
    helpsLearn:
      'University course page providing notes, assignments, and lecture video links covering neural networks for visual recognition.',
    cost: 'Unknown',
    url: 'https://cs231n.stanford.edu/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 7. Natural Language Processing (NLP)
  {
    id: 'cat-nlp-jurafsky-slp3',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Speech and Language Processing (3rd ed. draft)',
    platform: 'Dan Jurafsky & James H. Martin (Stanford University)',
    helpsLearn:
      'Primary textbook draft covering language modelling, transformers, linguistic foundations, and speech processing topics.',
    cost: 'Free',
    costNote: 'Authors state draft chapters and slides are free to use.',
    url: 'https://web.stanford.edu/~jurafsky/slp3/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-nlp-stanford-cs224n',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'CS224N: Natural Language Processing with Deep Learning',
    platform: 'Stanford University',
    helpsLearn:
      'University course site linking schedule, coursework, and recorded lectures on deep learning methods for human language.',
    cost: 'Free',
    costNote:
      'Course page notes lecture videos are available free on YouTube; separate Stanford enrollment options may be paid.',
    url: 'https://web.stanford.edu/class/cs224n/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-nlp-hf-llm-course',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Hugging Face LLM Course',
    platform: 'Hugging Face',
    helpsLearn:
      'Hands-on chapters and coding exercises introducing natural language processing workflows and transformer language models.',
    cost: 'Free',
    costNote: 'Course page states it is free and without ads.',
    url: 'https://huggingface.co/learn/llm-course/en/chapter1/1',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 8. Speech Processing
  {
    id: 'cat-speech-torchaudio-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Torchaudio Documentation',
    platform: 'PyTorch',
    helpsLearn:
      'Official API and guide documentation for audio loading, transforms, feature extraction, and speech processing in PyTorch.',
    cost: 'Unknown',
    url: 'https://docs.pytorch.org/audio/stable/index.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-speech-hf-audio-unit1',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Audio Course — Unit 1: Working with audio data',
    platform: 'Hugging Face',
    helpsLearn:
      'Hands-on unit introducing audio waveforms, sampling, spectrograms, and dataset preparation for speech and audio models.',
    cost: 'Unknown',
    url: 'https://huggingface.co/learn/audio-course/en/chapter1/introduction',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 9. Information Retrieval
  {
    id: 'cat-ir-apache-lucene-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Apache Lucene Release Docs',
    platform: 'Apache Software Foundation',
    helpsLearn:
      'Official documentation portal for an open-source full-text indexing and search library.',
    cost: 'Unknown',
    url: 'https://lucene.apache.org/core/documentation.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-ir-stanford-cs276',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'CS 276: Information Retrieval and Web Search',
    platform: 'Stanford University',
    helpsLearn:
      'University course page linking syllabus, slides, and past lecture video resources for indexing, ranking, and web search.',
    cost: 'Unknown',
    costNote: 'Course page notes some slides and video links come from a prior offering.',
    url: 'https://web.stanford.edu/class/cs276/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 10. Big Data Analytics
  {
    id: 'cat-bigdata-apache-spark-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Apache Spark Documentation',
    platform: 'Apache Software Foundation',
    helpsLearn:
      'Official overview and technical reference for distributed data processing with Apache Spark.',
    cost: 'Unknown',
    url: 'https://spark.apache.org/docs/latest/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-bigdata-pyspark-getting-started',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'PySpark Getting Started',
    platform: 'Apache Software Foundation',
    helpsLearn:
      'Hands-on quickstart guides with DataFrame examples and live notebook options for practicing distributed processing in Python.',
    cost: 'Unknown',
    url: 'https://spark.apache.org/docs/latest/api/python/getting_started/index.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
];

const ALL_RESOURCES: LearningResource[] = [
  ...LEARNING_RESOURCES,
  ...CATALOG_BATCH1_RESOURCES,
  ...CATALOG_RESOURCES_CS_MATH,
  ...CATALOG_RESOURCES_ENG_SEC,
  ...CATALOG_RESOURCES_BIO_TOOLS_EXT,
  ...CATALOG_RESOURCES_GAP_FILL,
  ...CATALOG_RESOURCES_ADDITIONS,
];

export function getResourceTypeLabel(resourceType: LearningResourceType): string {
  const match = LEARNING_RESOURCE_TYPES.find((t) => t.id === resourceType);
  return match ? match.label : resourceType;
}

export function groupResourcesByType(
  resources: LearningResource[],
): Record<LearningResourceType, LearningResource[]> {
  return {
    'official-docs': resources.filter((r) => r.resourceType === 'official-docs'),
    'video-tutorial': resources.filter((r) => r.resourceType === 'video-tutorial'),
    'practice-platform': resources.filter((r) => r.resourceType === 'practice-platform'),
  };
}

export function getResourcesByPath(pathId: PathId): LearningResource[] {
  return LEARNING_RESOURCES.filter((item) => item.pathId === pathId);
}

export function getResourcesByActivity(activityId: string): LearningResource[] {
  return LEARNING_RESOURCES.filter((item) => item.activityIds.includes(activityId));
}

export function getResourceById(resourceId: string): LearningResource | undefined {
  return ALL_RESOURCES.find((item) => item.id === resourceId);
}
