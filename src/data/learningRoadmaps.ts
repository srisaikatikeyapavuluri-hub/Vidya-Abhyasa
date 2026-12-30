export type RoadmapSourceCategory = 'official' | 'third-party-community';

export interface SkillRoadmapEntry {
  topicId: string;
  title: string;
  provider: string;
  sourceCategory: RoadmapSourceCategory;
  sourceLabel: string;
  url: string;
  description: string;
  lastVerifiedDate: string;
}

/**
 * Verified learning roadmaps keyed by shared catalog topic ID.
 *
 * Rules followed for every entry:
 * 1. Every direct URL below was checked via live HTTP GET (status 200) and title/content
 *    verification on 2026-12-26.
 * 2. Official roadmaps, curricula, or official learning paths are preferred whenever available.
 * 3. Third-party / community-created roadmaps (such as roadmap.sh or open courses) are explicitly
 *    labeled as third-party / community-created, never official.
 * 4. Links are kept separate from tutorials and practice resources in learningResources.ts.
 * 5. Topics without a verified, matching learning roadmap are intentionally omitted so the UI
 *    displays "No verified roadmap added yet." instead of guessing or inventing links.
 */
export const SKILL_ROADMAPS: SkillRoadmapEntry[] = [
  {
    topicId: 'web-development',
    title: 'MDN Curriculum',
    provider: 'Mozilla (MDN Web Docs)',
    sourceCategory: 'official',
    sourceLabel: 'Official curriculum / roadmap',
    url: 'https://developer.mozilla.org/en-US/curriculum/',
    description:
      'Structured front-end and core web standards curriculum covering setup, web standards, HTML, CSS, JavaScript, accessibility, and core developer tooling.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'machine-learning',
    title: 'Machine Learning Learning Path',
    provider: 'Google for Developers',
    sourceCategory: 'official',
    sourceLabel: 'Official learning path',
    url: 'https://developers.google.com/machine-learning?hl=en',
    description:
      'Official progression through foundational machine learning concepts, problem framing, data preparation, and model evaluation.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'technical-writing',
    title: 'Technical Writing Curriculum',
    provider: 'Google for Developers',
    sourceCategory: 'official',
    sourceLabel: 'Official learning path',
    url: 'https://developers.google.com/tech-writing',
    description:
      'Structured technical writing curriculum moving from core clarity, grammar, and audience framing to editing, diagrams, and documentation structure.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'software-vulnerability-analysis',
    title: 'Web Security Academy Learning Paths',
    provider: 'PortSwigger',
    sourceCategory: 'official',
    sourceLabel: 'Official learning path',
    url: 'https://portswigger.net/web-security/learning-paths',
    description:
      'Guided vulnerability analysis learning paths progressing from server-side vulnerabilities to client-side and advanced exploitation concepts.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'gpu-programming',
    title: 'CUDA Programming Guide',
    provider: 'NVIDIA',
    sourceCategory: 'official',
    sourceLabel: 'Official documentation roadmap',
    url: 'https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html',
    description:
      'Official NVIDIA progression covering GPU execution models, memory hierarchy, thread blocks, and parallel optimization concepts.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'scala',
    title: 'Scala Guides and Overviews',
    provider: 'Scala Documentation (EPFL)',
    sourceCategory: 'official',
    sourceLabel: 'Official documentation roadmap',
    url: 'https://docs.scala-lang.org/overviews/',
    description:
      'Official structured overview map across Scala language features, collections, functional constructs, and tooling.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'quantum-computing',
    title: 'Quantum Computing Fundamentals Learning Path',
    provider: 'Microsoft Learn',
    sourceCategory: 'official',
    sourceLabel: 'Official learning path',
    url: 'https://learn.microsoft.com/en-us/training/paths/quantum-computing-fundamentals/',
    description:
      'Structured introductory path covering qubits, superposition, quantum gates, and basic quantum algorithms.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'data-science',
    title: 'AI and Data Scientist Roadmap',
    provider: 'roadmap.sh (Community)',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created roadmap (not official)',
    url: 'https://roadmap.sh/ai-data-scientist',
    description:
      'Community-curated step-by-step map linking mathematics, statistics, Python, data analysis, machine learning, and deployment concepts.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'dsa',
    title: 'Data Structures & Algorithms Roadmap',
    provider: 'roadmap.sh (Community)',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created roadmap (not official)',
    url: 'https://roadmap.sh/datastructures-and-algorithms',
    description:
      'Community-created topic sequence covering complexity analysis, linear structures, trees, graphs, sorting, and algorithmic paradigms.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'python',
    title: 'Python Developer Roadmap',
    provider: 'roadmap.sh (Community)',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created roadmap (not official)',
    url: 'https://roadmap.sh/python',
    description:
      'Community-created progression from Python syntax and data structures to environments, testing, and ecosystem tracks.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'java',
    title: 'Java Developer Roadmap',
    provider: 'roadmap.sh (Community)',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created roadmap (not official)',
    url: 'https://roadmap.sh/java',
    description:
      'Community-created step-by-step map covering core Java syntax, OOP, collections, JVM fundamentals, and build tooling.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'c-cpp',
    title: 'C++ Developer Roadmap',
    provider: 'roadmap.sh (Community)',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created roadmap (not official)',
    url: 'https://roadmap.sh/cpp',
    description:
      'Community-created path covering C++ fundamentals, memory management, pointers, standard template library, and build tools.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'sql',
    title: 'SQL Roadmap',
    provider: 'roadmap.sh (Community)',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created roadmap (not official)',
    url: 'https://roadmap.sh/sql',
    description:
      'Community-created sequence from relational basics and SELECT queries to joins, aggregations, indexing, and transactions.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'cloud-computing',
    title: 'Cloud Computing Roadmap',
    provider: 'roadmap.sh (Community)',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created roadmap (not official)',
    url: 'https://roadmap.sh/cloud-computing',
    description:
      'Community-created vendor-neutral map covering networking, Linux basics, virtualization, containers, cloud services, and infrastructure.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'network-security',
    title: 'Cyber Security Roadmap',
    provider: 'roadmap.sh (Community)',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created roadmap (not official)',
    url: 'https://roadmap.sh/cyber-security',
    description:
      'Community-created sequence spanning networking fundamentals, operating system security, network defenses, and incident concepts.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'big-data-analytics',
    title: 'Data Engineer Roadmap',
    provider: 'roadmap.sh (Community)',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created roadmap (not official)',
    url: 'https://roadmap.sh/data-engineer',
    description:
      'Community-created overview of data storage, distributed batch/stream processing, pipelines, and analytical warehousing.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'deep-learning',
    title: 'Dive into Deep Learning Curriculum',
    provider: 'Dive into Deep Learning Authors',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created curriculum (not official)',
    url: 'https://d2l.ai/index.html',
    description:
      'Open interactive deep learning progression moving from linear neural networks and CNNs to RNNs, attention, and optimization.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'reinforcement-learning',
    title: 'Spinning Up in Deep RL Learning Path',
    provider: 'OpenAI',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created guide (not official)',
    url: 'https://spinningup.openai.com/en/latest/',
    description:
      'Structured deep reinforcement learning curriculum mapping key terminology, algorithm taxonomy, and ordered reading steps.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'nlp',
    title: 'LLM & Modern NLP Course Path',
    provider: 'Hugging Face',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / community-created learning path (not official)',
    url: 'https://huggingface.co/learn/llm-course/chapter1/1',
    description:
      'Structured chapter sequence covering transformer architectures, tokenization, fine-tuning, and applied language tasks.',
    lastVerifiedDate: '2026-12-26',
  },
  {
    topicId: 'calculus',
    title: 'Single Variable Calculus Course Roadmap',
    provider: 'MIT OpenCourseWare',
    sourceCategory: 'third-party-community',
    sourceLabel: 'Third-party / university open courseware (not official)',
    url: 'https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/',
    description:
      'Ordered university study sequence across differentiation, applications of derivatives, integration, and infinite series.',
    lastVerifiedDate: '2026-12-26',
  },
];

const ROADMAP_BY_TOPIC_ID = new Map<string, SkillRoadmapEntry>(
  SKILL_ROADMAPS.map((entry) => [entry.topicId, entry]),
);

export function getSkillRoadmapByTopicId(topicId: string): SkillRoadmapEntry | null {
  return ROADMAP_BY_TOPIC_ID.get(topicId) ?? null;
}
