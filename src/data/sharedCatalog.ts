import type {
  CatalogCategory,
  CatalogCategoryId,
  CatalogTopicLevel,
  CatalogTopicOrigin,
  SharedCatalogTopic,
} from '../types';

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  {
    id: 'core-ai-data-science',
    order: 1,
    title: 'Core AI & Data Science',
    shortTitle: 'AI & Data Science',
    origin: 'btech-syllabus',
    description:
      'Topics from the provided BTech list covering artificial intelligence, statistical learning, perception, language, and large-scale data analysis.',
  },
  {
    id: 'core-cs-programming',
    order: 2,
    title: 'Core Computer Science & Programming',
    shortTitle: 'CS & Programming',
    origin: 'btech-syllabus',
    description:
      'Foundational computing systems, programming paradigms, software engineering, and specialized computing architectures from the provided BTech list.',
  },
  {
    id: 'math-quantitative',
    order: 3,
    title: 'Mathematics & Quantitative Foundations',
    shortTitle: 'Math & Quantitative',
    origin: 'btech-syllabus',
    description:
      'Mathematical tools and quantitative modelling topics from the provided BTech list that support engineering and computing work.',
  },
  {
    id: 'engineering-robotics-physics',
    order: 4,
    title: 'Engineering, Robotics & Physics',
    shortTitle: 'Engineering & Robotics',
    origin: 'btech-syllabus',
    description:
      'Hardware, robotics, control, signal, communication, and physics-based simulation topics from the provided BTech list.',
  },
  {
    id: 'cybersecurity-power-systems',
    order: 5,
    title: 'Cybersecurity & Power Systems',
    shortTitle: 'Security & Power',
    origin: 'btech-syllabus',
    description:
      'Security engineering topics alongside electrical power, grid, and renewable energy topics from the provided BTech list.',
  },
  {
    id: 'bioinformatics-comp-science',
    order: 6,
    title: 'Bioinformatics & Computational Science',
    shortTitle: 'Bioinformatics & Science',
    origin: 'btech-syllabus',
    description:
      'Interdisciplinary life-science, biomedical, materials, chemistry, and nanoscale topics from the provided BTech list.',
  },
  {
    id: 'tools-languages-professional',
    order: 7,
    title: 'Tools, Languages & Professional Skills',
    shortTitle: 'Tools & Languages',
    origin: 'btech-syllabus',
    description:
      'Programming languages, simulation environments, engineering communication, management, and aptitude topics from the provided BTech list.',
  },
  {
    id: 'external-skills',
    order: 8,
    title: 'External Skills',
    shortTitle: 'External Skills',
    origin: 'external-skill',
    description:
      'Practical skills outside the provided BTech syllabus list—including writing, media, design, marketing, client communication, and entrepreneurship.',
  },
];

/**
 * Complete shared catalog derived from the user-provided 7 BTech syllabus groups
 * (80 entries) plus External Skills (10 entries) = 90 total topics.
 *
 * - Exact user-provided names are preserved (only trailing "[1]" citation markers removed).
 * - External skills are explicitly marked origin: 'external-skill' (NOT BTech syllabus topics).
 * - Topics whose exact curriculum scope, definition, or interdisciplinary detail warrants review
 *   are marked descriptionReviewStatus: 'needs-review'.
 * - Only already-verified resource IDs from src/data/learningResources.ts are linked here;
 *   all other topics have resourcesReviewStatus: 'reviewed' with zero invented links.
 */
export const SHARED_CATALOG_TOPICS: SharedCatalogTopic[] = [
  // ---------------------------------------------------------------------------
  // 1. Core AI & Data Science (11)
  // ---------------------------------------------------------------------------
  {
    id: 'artificial-intelligence',
    name: 'Artificial Intelligence',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Studying methods that enable software systems to reason, search, plan, perceive, or make decisions in structured and uncertain environments.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['machine-learning', 'neuro-symbolic-ai', 'probability-statistics', 'python'],
    verifiedResourceIds: ['cat-ai-elements-of-ai', 'cat-ai-mit-6034'],
  },
  {
    id: 'machine-learning',
    name: 'Machine Learning',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Building models that learn patterns from data to make predictions or decisions, covering supervised, unsupervised, and evaluation fundamentals.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['deep-learning', 'linear-algebra', 'probability-statistics', 'data-science'],
    verifiedResourceIds: [
      'cat-ml-sklearn-guide',
      'cat-ml-google-crash-course',
      'cat-ml-kaggle-intro',
      'cat-ml-neso',
    ],
  },
  {
    id: 'deep-learning',
    name: 'Deep Learning',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Training multi-layer neural networks on large datasets for tasks involving images, audio, text, and complex representations.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['machine-learning', 'computer-vision', 'nlp', 'gpu-programming'],
    verifiedResourceIds: ['cat-dl-pytorch-tutorials', 'cat-dl-fastai-course'],
  },
  {
    id: 'reinforcement-learning',
    name: 'Reinforcement Learning',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Designing agents that learn sequences of actions through trial, feedback signals, and reward trade-offs in dynamic environments.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['machine-learning', 'control-systems', 'game-theory', 'robotics'],
    verifiedResourceIds: ['cat-rl-gymnasium-docs', 'cat-rl-hf-deep-rl'],
  },
  {
    id: 'neuro-symbolic-ai',
    name: 'Neuro-Symbolic AI',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'An emerging area exploring combinations of neural learning with symbolic logic or structured knowledge. Placeholder description — needs review against your syllabus scope.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['artificial-intelligence', 'deep-learning', 'machine-learning'],
    verifiedResourceIds: ['cat-nsai-arxiv-2305-00813'],
  },
  {
    id: 'computer-vision',
    name: 'Computer Vision',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Enabling computers to interpret images and video—such as recognizing objects, estimating geometry, or tracking motion.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['deep-learning', 'signal-processing', 'robotics-vision', 'linear-algebra'],
    verifiedResourceIds: ['cat-cv-torchvision-docs', 'cat-cv-stanford-cs231n'],
  },
  {
    id: 'nlp',
    name: 'Natural Language Processing (NLP)',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Methods for processing, analyzing, and generating human language text for tasks like classification, search, translation, and summarization.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['deep-learning', 'information-retrieval', 'speech-processing', 'python'],
    verifiedResourceIds: [
      'cat-nlp-jurafsky-slp3',
      'cat-nlp-stanford-cs224n',
      'cat-nlp-hf-llm-course',
    ],
  },
  {
    id: 'speech-processing',
    name: 'Speech Processing',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Working with spoken audio for recognition, synthesis, or analysis. Placeholder description — needs review to confirm exact syllabus depth and prerequisites.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['signal-processing', 'nlp', 'deep-learning'],
    verifiedResourceIds: ['cat-speech-torchaudio-docs', 'cat-speech-hf-audio-unit1'],
  },
  {
    id: 'information-retrieval',
    name: 'Information Retrieval',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Indexing, ranking, and searching large collections of documents or media so relevant items can be found efficiently.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['nlp', 'dsa', 'dbms', 'big-data-analytics'],
    verifiedResourceIds: ['cat-ir-apache-lucene-docs', 'cat-ir-stanford-cs276'],
  },
  {
    id: 'big-data-analytics',
    name: 'Big Data Analytics',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Processing and analyzing datasets that exceed single-machine memory or standard tools using distributed pipelines and storage workflows.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['data-science', 'cloud-computing', 'sql', 'scala'],
    verifiedResourceIds: [
      'cat-bigdata-apache-spark-docs',
      'cat-bigdata-pyspark-getting-started',
    ],
  },
  {
    id: 'data-science',
    name: 'Data Science',
    categoryId: 'core-ai-data-science',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Combining data cleaning, exploratory analysis, statistics, visualization, and basic modelling to answer questions from real-world datasets.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['probability-statistics', 'machine-learning', 'sql', 'python'],
    verifiedResourceIds: [
      'cat-ds-pandas-docs',
      'cat-ds-mit-18650',
      'cat-ds-kaggle-pandas',
    ],
  },

  // ---------------------------------------------------------------------------
  // 2. Core Computer Science & Programming (17)
  // ---------------------------------------------------------------------------
  {
    id: 'dsa',
    name: 'Data Structures & Algorithms (DSA)',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Organizing data and designing step-by-step procedures to solve problems reliably while reasoning about time and memory trade-offs.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['oop', 'c-cpp', 'python', 'java'],
    verifiedResourceIds: [
      'cat-dsa-cp-algorithms',
      'cat-dsa-apna-college-cpp',
      'cat-dsa-hackerrank',
      'cat-dsa-neetcode',
      'cat-dsa-neso-ds',
      'cat-dsa-neso-daa',
    ],
  },
  {
    id: 'oop',
    name: 'Object-Oriented Programming (OOP)',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Structuring software around objects, encapsulation, abstraction, inheritance, and composition to manage growing codebases.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['dsa', 'java', 'c-cpp', 'functional-programming'],
    verifiedResourceIds: [
      'cat-oop-oracle-java',
      'cat-oop-mit-6005',
      'cat-oop-exercism-java',
      'cat-oop-neso-cpp',
    ],
  },
  {
    id: 'functional-programming',
    name: 'Functional Programming',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'A programming paradigm emphasizing pure functions, immutability, and composing transformations instead of mutating shared state.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['scala', 'oop', 'compilers'],
    verifiedResourceIds: [
      'cat-fp-lyah',
      'cat-fp-mit-6001',
      'cat-fp-exercism-haskell',
    ],
  },
  {
    id: 'operating-systems',
    name: 'Operating Systems',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Understanding how an OS manages processes, threads, scheduling, memory, file systems, and hardware resources.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['computer-architecture', 'c-cpp', 'embedded-systems', 'hpc'],
    verifiedResourceIds: [
      'cat-os-ostep',
      'cat-os-mit-61810',
      'cat-os-xv6-lab',
      'cat-os-neso',
    ],
  },
  {
    id: 'dbms',
    name: 'Database Management Systems (DBMS)',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Storing, querying, and protecting structured data reliably using relational schemas, indexing, transactions, and concurrency control.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['sql', 'information-retrieval', 'web-development', 'cloud-computing'],
    verifiedResourceIds: [
      'cat-dbms-postgres-tutorial',
      'cat-dbms-mit-6830',
      'cat-dbms-sqlbolt',
      'cat-dbms-neso',
    ],
  },
  {
    id: 'computer-networks',
    name: 'Computer Networks',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'How devices exchange data across layered protocols, covering addressing, routing, transport reliability, and common network services.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['network-security', 'iot', 'cloud-computing', 'distributed-systems-security'],
    verifiedResourceIds: [
      'cat-cn-systems-approach',
      'cat-cn-kurose-ross',
      'cat-cn-wireshark-docs',
      'cat-cn-neso',
    ],
  },
  {
    id: 'computer-architecture',
    name: 'Computer Architecture',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'How processors, instruction sets, caches, pipelines, and memory hierarchies execute software instructions.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['operating-systems', 'embedded-systems', 'gpu-programming', 'electronics'],
    verifiedResourceIds: [
      'cat-ca-nand2tetris',
      'cat-ca-mit-6004',
      'cat-ca-nand2tetris-software',
      'cat-ca-neso',
    ],
  },
  {
    id: 'compilers',
    name: 'Compilers',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Translating programming languages into executable code through lexing, parsing, semantic analysis, optimization, and code generation.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['functional-programming', 'computer-architecture', 'dsa'],
    verifiedResourceIds: [
      'cat-comp-llvm-tutorial',
      'cat-comp-mit-6035',
      'cat-co-llvm-kaleidoscope',
      'cat-comp-neso',
    ],
  },
  {
    id: 'ui-design',
    name: 'User Interface (UI) Design',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Designing clear, accessible, and consistent interfaces for software and web applications using layout, hierarchy, and interaction patterns.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['web-development', 'graphic-design', 'content-creation'],
    verifiedResourceIds: [
      'cat-ui-material-3',
      'cat-ui-nng-heuristics',
      'cat-ui-figma-yt',
    ],
  },
  {
    id: 'web-development',
    name: 'Web Development',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Building browser-based applications and web services, spanning front-end interfaces, back-end APIs, data storage, and deployment basics.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['ui-design', 'dbms', 'computer-networks', 'cloud-computing'],
    verifiedResourceIds: [
      'cat-web-mdn-learn',
      'cat-web-cwh-sigma',
      'cat-web-odin-project',
    ],
  },
  {
    id: 'cloud-computing',
    name: 'Cloud Computing',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Using virtualized compute, storage, and managed network services to run and scale applications over remote infrastructure.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['web-development', 'computer-networks', 'big-data-analytics', 'distributed-systems-security'],
    verifiedResourceIds: [
      'cat-cloud-google-docs',
      'cat-cloud-aws-skill-builder',
      'cat-cloud-k8s-tutorials',
    ],
  },
  {
    id: 'hpc',
    name: 'High-Performance Computing (HPC)',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Coordinating parallel processors and clusters to run large-scale scientific simulations, numerical solvers, or compute-heavy workloads.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['gpu-programming', 'c-cpp', 'numerical-methods', 'cfd'],
    verifiedResourceIds: [
      'cat-hpc-openmpi-docs',
      'cat-hpc-mit-6172',
      'cat-hpc-wiki',
    ],
  },
  {
    id: 'gpu-programming',
    name: 'GPU Programming',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Writing massively parallel kernels and optimizing memory throughput on graphics processing units for scientific and ML workloads.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['hpc', 'deep-learning', 'computer-architecture', 'c-cpp'],
    verifiedResourceIds: [
      'cat-gpu-cuda-docs',
      'cat-gpu-cuda-toolkit',
      'cat-gp-nvidia-yt',
    ],
  },
  {
    id: 'quantum-computing',
    name: 'Quantum Computing',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Computing models using quantum states, gates, and circuits. Placeholder description — needs review for exact BTech course depth and prerequisites.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['linear-algebra', 'cryptography', 'hpc'],
    verifiedResourceIds: [
      'cat-qc-ibm-docs',
      'cat-qc-ibm-learning',
    ],
  },
  {
    id: 'analog-computing',
    name: 'Analog Computing',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Computing using continuous physical or electrical signals rather than discrete binary logic. Placeholder description — needs review against your syllabus.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['electronics', 'computer-architecture', 'signal-processing'],
    verifiedResourceIds: [
      'cat-ac-wikipedia',
      'cat-el-mit-6012',
    ],
  },
  {
    id: 'iot',
    name: 'Internet of Things (IoT)',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Connecting sensors, microcontrollers, and networked devices to gather telemetry and coordinate physical-world systems.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['embedded-systems', 'computer-networks', 'cloud-computing', 'smart-grids'],
    verifiedResourceIds: [
      'cat-iot-espressif-docs',
      'cat-iot-wokwi',
      'cat-io-arduino-yt',
    ],
  },
  {
    id: 'embedded-systems',
    name: 'Embedded Systems',
    categoryId: 'core-cs-programming',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Developing reliable hardware-coupled firmware on microcontrollers with real-time constraints, peripherals, and low-level interfaces.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['iot', 'electronics', 'c-cpp', 'operating-systems'],
    verifiedResourceIds: [
      'cat-emb-freertos-docs',
      'cat-emb-rust-book',
      'cat-es-stm32-yt',
      'cat-emb-neso-mpmc',
    ],
  },

  // ---------------------------------------------------------------------------
  // 3. Mathematics & Quantitative Foundations (8)
  // ---------------------------------------------------------------------------
  {
    id: 'linear-algebra',
    name: 'Linear Algebra',
    categoryId: 'math-quantitative',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Vectors, matrices, linear transformations, eigenvalues, and decompositions underlying engineering, graphics, and machine learning.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['calculus', 'optimization', 'machine-learning', 'computer-vision'],
    verifiedResourceIds: [
      'cat-la-gatech-ila',
      'cat-la-mit-1806',
      'cat-la-immersive-math',
    ],
  },
  {
    id: 'calculus',
    name: 'Calculus',
    categoryId: 'math-quantitative',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Limits, derivatives, integrals, and multivariable analysis for describing rates of change, accumulation, and continuous systems.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['differential-equations', 'linear-algebra', 'optimization'],
    verifiedResourceIds: [
      'cat-calc-pauls-notes',
      'cat-calc-mit-1801',
    ],
  },
  {
    id: 'differential-equations',
    name: 'Differential Equations (ODEs & PDEs)',
    categoryId: 'math-quantitative',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Formulating and solving ordinary and partial differential equations that model physical, electrical, mechanical, and dynamic processes.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['calculus', 'modelling-simulation', 'control-systems', 'numerical-methods'],
    verifiedResourceIds: [
      'cat-de-pauls-notes',
      'cat-de-mit-1803sc',
    ],
  },
  {
    id: 'optimization',
    name: 'Optimization',
    categoryId: 'math-quantitative',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Finding best-possible decisions or model parameters under mathematical objectives and practical constraints.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['operations-research', 'machine-learning', 'calculus', 'linear-algebra'],
    verifiedResourceIds: [
      'cat-opt-boyd-cvxbook',
      'cat-opt-stanford-ee364a',
      'cat-opt-scipy-optimize',
    ],
  },
  {
    id: 'probability-statistics',
    name: 'Probability & Statistics',
    categoryId: 'math-quantitative',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Random variables, distributions, estimation, hypothesis testing, and statistical inference for data analysis and engineering uncertainty.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['data-science', 'machine-learning', 'probabilistic-graphical-models'],
    verifiedResourceIds: [
      'cat-ps-openintro',
      'cat-ps-mit-6041',
      'cat-ps-seeing-theory',
    ],
  },
  {
    id: 'probabilistic-graphical-models',
    name: 'Probabilistic Graphical Models',
    categoryId: 'math-quantitative',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Representing joint probability distributions with graphs to reason under uncertainty. Placeholder description — needs review for exact syllabus scope.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['probability-statistics', 'machine-learning', 'artificial-intelligence'],
    verifiedResourceIds: [
      'cat-pgm-pgmpy-docs',
      'cat-pgm-stanford-cs228',
    ],
  },
  {
    id: 'game-theory',
    name: 'Game Theory',
    categoryId: 'math-quantitative',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Modelling strategic interactions among rational decision-makers using Nash equilibria, repeated games, and mechanism design.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['reinforcement-learning', 'optimization', 'probability-statistics'],
    verifiedResourceIds: [
      'cat-gt-yale-econ159',
      'cat-gt-nashpy',
      'cat-gt-mit-14126',
    ],
  },
  {
    id: 'numerical-methods',
    name: 'Numerical Methods',
    categoryId: 'math-quantitative',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Approximating solutions to equations, integrals, and differential models on computers while tracking accuracy and stability.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['differential-equations', 'matlab-simulink', 'fem', 'cfd'],
    verifiedResourceIds: [
      'cat-nm-scipy-guide',
      'cat-nm-mit-18085',
      'cat-nm-berkeley-python',
    ],
  },

  // ---------------------------------------------------------------------------
  // 4. Engineering, Robotics & Physics (12)
  // ---------------------------------------------------------------------------
  {
    id: 'robotics',
    name: 'Robotics',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Integrating mechanics, electronics, sensing, kinematics, control, and software so machines can interact with the physical world.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['mobile-robotics', 'robotics-vision', 'control-systems', 'ros2-gazebo'],
    verifiedResourceIds: [
      'cat-rob-ros2-docs',
      'cat-rob-mit-212',
      'cat-rob-gazebo-docs',
    ],
  },
  {
    id: 'mobile-robotics',
    name: 'Mobile Robotics',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Locomotion, kinematics, probabilistic localization, mapping, and autonomous path planning for wheeled and mobile robots.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['robotics', 'robotics-vision', 'ros2-gazebo', 'control-systems'],
    verifiedResourceIds: [
      'cat-mrob-nav2-github',
      'cat-mr-stachniss-yt',
    ],
  },
  {
    id: 'robotics-vision',
    name: 'Robotics Vision',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Camera geometry, visual feature extraction, 3D reconstruction, and visual servoing tailored for robotic perception and control.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['robotics', 'mobile-robotics', 'computer-vision', 'ros2-gazebo'],
    verifiedResourceIds: [
      'cat-rvis-open3d',
      'cat-rv-petercorke-yt',
    ],
  },
  {
    id: 'control-systems',
    name: 'Control Systems',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Using feedback and mathematical models to keep physical or automated systems stable and responsive to target inputs.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['differential-equations', 'matlab-simulink', 'robotics', 'signal-processing'],
    verifiedResourceIds: [
      'cat-ctrl-mit-6241j',
      'cat-ctrl-mit-2004',
      'cat-ctrl-python-control',
      'cat-ctrl-neso',
    ],
  },
  {
    id: 'modelling-simulation',
    name: 'Modelling & Simulation',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Representing engineering systems mathematically or computationally to test behavior before building physical prototypes.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['matlab-simulink', 'differential-equations', 'numerical-methods', 'fem'],
    verifiedResourceIds: [
      'cat-ms-simpy-docs',
      'cat-ms-mit-60002',
    ],
  },
  {
    id: 'computational-mechanics',
    name: 'Computational Mechanics',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Solving solid and structural mechanics problems numerically. Placeholder description — needs review to confirm exact syllabus coverage.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['fem', 'numerical-methods', 'modelling-simulation'],
    verifiedResourceIds: [
      'cat-cm-fenicsx-docs',
      'cat-cm-mit-2092',
    ],
  },
  {
    id: 'fem',
    name: 'Finite Element Method (FEM)',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Breaking complex physical geometries into smaller mesh elements to approximate stress, deformation, heat transfer, or field equations.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['computational-mechanics', 'numerical-methods', 'differential-equations'],
    verifiedResourceIds: [
      'cat-fem-dolfinx-docs',
      'cat-fem-mit-2094',
      'cat-fem-dealii-tutorials',
    ],
  },
  {
    id: 'cfd',
    name: 'Computational Fluid Dynamics (CFD)',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Using numerical algorithms and simulations to analyze fluid flow, heat transfer, and related physical phenomena.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['numerical-methods', 'hpc', 'modelling-simulation', 'differential-equations'],
    verifiedResourceIds: [
      'cat-cfd-openfoam-guide',
      'cat-cfd-python-notebooks',
      'cat-cfd-su2-tutorials',
    ],
  },
  {
    id: 'electrical-engineering',
    name: 'Electrical Engineering',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Fundamentals of circuits, electromagnetism, electrical machines, and energy delivery across engineering systems.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['electronics', 'power-systems', 'control-systems'],
    verifiedResourceIds: [
      'cat-ee-mit-6002',
      'cat-ee-falstad',
      'cat-ee-neso-nt',
    ],
  },
  {
    id: 'electronics',
    name: 'Electronics',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Analog and digital electronic components, semiconductor devices, logic circuits, and hardware prototyping basics.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['electrical-engineering', 'embedded-systems', 'signal-processing', 'analog-computing'],
    verifiedResourceIds: [
      'cat-el-sparkfun-tutorials',
      'cat-el-mit-6012',
      'cat-el-tinkercad',
      'cat-el-neso-analog',
      'cat-el-neso-digital',
    ],
  },
  {
    id: 'signal-processing',
    name: 'Signal Processing',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Analyzing, filtering, transforming, and extracting useful information from time-series, audio, sensor, or image signals.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['communication-systems', 'speech-processing', 'computer-vision', 'matlab-simulink'],
    verifiedResourceIds: [
      'cat-sp-scipy-signal',
      'cat-sp-mit-6003',
      'cat-sp-dspguide',
      'cat-sp-neso-signals',
    ],
  },
  {
    id: 'communication-systems',
    name: 'Communication Systems',
    categoryId: 'engineering-robotics-physics',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Transmitting and receiving information over wired and wireless channels, including modulation, noise, bandwidth, and coding fundamentals.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['signal-processing', 'computer-networks', 'electronics'],
    verifiedResourceIds: [
      'cat-comm-mit-602',
      'cat-comm-pysdr',
    ],
  },

  // ---------------------------------------------------------------------------
  // 5. Cybersecurity & Power Systems (11)
  // ---------------------------------------------------------------------------
  {
    id: 'cryptography',
    name: 'Cryptography',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Mathematical techniques for confidentiality, integrity, authentication, and secure key exchange in digital communications.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['network-security', 'distributed-systems-security', 'quantum-computing'],
    verifiedResourceIds: [
      'cat-cry-pyca-docs',
      'cat-cry-boneh-shoup',
      'cat-cry-cryptohack',
      'cat-cns-neso',
    ],
  },
  {
    id: 'network-security',
    name: 'Network Security',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Protecting network infrastructure and traffic through authentication, firewalls, secure protocols, segmentation, and monitoring.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['computer-networks', 'cryptography', 'intrusion-detection'],
    verifiedResourceIds: [
      'cat-ns-owasp-wstg',
      'cat-ns-mit-6858',
      'cat-ns-overthewire',
      'cat-cns-neso',
    ],
  },
  {
    id: 'intrusion-detection',
    name: 'Intrusion Detection & Prevention',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Detecting and responding to suspicious activity or attacks in networks and hosts. Placeholder description — needs review against your syllabus scope.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['network-security', 'software-vulnerability-analysis', 'digital-forensics'],
    verifiedResourceIds: [
      'cat-ids-suricata-docs',
      'cat-ids-zeek-docs',
    ],
  },
  {
    id: 'software-vulnerability-analysis',
    name: 'Software Vulnerability Analysis',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Examining software code and binaries to identify and fix security flaws safely. Placeholder description — needs review for exact scope and lab guidelines.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['operating-systems', 'c-cpp', 'network-security'],
    verifiedResourceIds: [
      'cat-sva-owasp-top10',
      'cat-sva-portswigger',
    ],
  },
  {
    id: 'digital-forensics',
    name: 'Digital Forensics',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Preserving, inspecting, and reconstructing digital evidence after security incidents. Placeholder description — needs review against syllabus scope.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['operating-systems', 'intrusion-detection', 'network-security'],
    verifiedResourceIds: [
      'cat-df-autopsy-docs',
      'cat-df-volatility3',
    ],
  },
  {
    id: 'distributed-systems-security',
    name: 'Distributed Systems Security',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Securing multi-node services, identity propagation, and consensus under faults or adversaries. Placeholder description — needs review.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['cryptography', 'cloud-computing', 'computer-networks'],
    verifiedResourceIds: [
      'cat-dss-nist-csf',
      'cat-dss-mit-65840',
      'cat-dss-owasp-cheatsheets',
    ],
  },
  {
    id: 'power-systems',
    name: 'Power Systems',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Generation, transmission, distribution, protection, and stability analysis of electrical power networks.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['electrical-engineering', 'smart-grids', 'microgrids', 'renewable-energy'],
    verifiedResourceIds: [
      'cat-pw-pandapower',
      'cat-pw-mit-6061',
    ],
  },
  {
    id: 'smart-grids',
    name: 'Smart Grids',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Modernizing electricity grids with digital sensing, communications, automation, and two-way monitoring to balance supply and demand.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['power-systems', 'iot', 'microgrids', 'energy-management'],
    verifiedResourceIds: [
      'cat-sg-doe-smart-grid',
      'cat-sg-pypsa',
    ],
  },
  {
    id: 'microgrids',
    name: 'Microgrids',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Localized power systems combining distributed generation, storage, and loads capable of operating grid-tied or islanded.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['power-systems', 'smart-grids', 'renewable-energy', 'energy-management'],
    verifiedResourceIds: [
      'cat-mg-opendss',
      'cat-mg-nptel-dc',
    ],
  },
  {
    id: 'renewable-energy',
    name: 'Renewable Energy',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Engineering principles of solar, wind, hydro, and other renewable generation sources, including conversion and grid-integration challenges.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['power-systems', 'energy-management', 'microgrids'],
    verifiedResourceIds: [
      'cat-re-mit-2627',
      'cat-re-mit-22081j',
    ],
  },
  {
    id: 'energy-management',
    name: 'Energy Management',
    categoryId: 'cybersecurity-power-systems',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Planning, monitoring, and optimizing energy consumption across buildings, campuses, or grids. Placeholder description — needs review for exact BTech syllabus focus.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['renewable-energy', 'smart-grids', 'optimization'],
    verifiedResourceIds: [
      'cat-em-doe-50001-ready',
    ],
  },

  // ---------------------------------------------------------------------------
  // 6. Bioinformatics & Computational Science (10)
  // ---------------------------------------------------------------------------
  {
    id: 'bioinformatics',
    name: 'Bioinformatics',
    categoryId: 'bioinformatics-comp-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Applying algorithms, statistics, and databases to store, compare, and interpret biological data such as DNA and protein sequences.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['genomics', 'biomedical-informatics', 'python', 'data-science'],
    verifiedResourceIds: [
      'cat-bio-biopython-docs',
      'cat-bio-mit-6047',
      'cat-bio-rosalind',
    ],
  },
  {
    id: 'biomedical-informatics',
    name: 'Biomedical Informatics',
    categoryId: 'bioinformatics-comp-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Standards, clinical data models, and computational methods for storing, exchanging, and analyzing biomedical and health data.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['bioinformatics', 'genomics', 'data-science'],
    verifiedResourceIds: [
      'cat-bmi-hl7-fhir',
      'cat-bmi-nlm-umls',
      'cat-bi-statquest-yt',
    ],
  },
  {
    id: 'genomics',
    name: 'Genomics',
    categoryId: 'bioinformatics-comp-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Studying genome structure, sequencing data, variation, and function using computational analysis tools.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['bioinformatics', 'omics', 'probability-statistics'],
    verifiedResourceIds: [
      'cat-gen-nhgri',
      'cat-gen-galaxy-training',
    ],
  },
  {
    id: 'omics',
    name: 'Omics (Transcriptomics, Proteomics, Metabolomics)',
    categoryId: 'bioinformatics-comp-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'High-throughput measurement and analysis of RNA transcripts, proteins, and metabolites. Placeholder description — needs review for introductory accuracy.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['genomics', 'systems-biology', 'bioinformatics'],
    verifiedResourceIds: [
      'cat-om-bioconductor',
      'cat-om-usegalaxy',
    ],
  },
  {
    id: 'systems-biology',
    name: 'Systems Biology',
    categoryId: 'bioinformatics-comp-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Modelling interactions across biological networks rather than isolated components. Placeholder description — needs review against syllabus depth.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['omics', 'modelling-simulation', 'differential-equations'],
    verifiedResourceIds: [
      'cat-sb-sbml-docs',
      'cat-sb-cobrapy',
    ],
  },
  {
    id: 'molecular-modelling',
    name: 'Molecular Modelling',
    categoryId: 'bioinformatics-comp-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Using computer simulations to represent molecular structures and interactions. Placeholder description — needs review before finalizing scope.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['computational-chemistry', 'computer-aided-drug-design', 'hpc'],
    verifiedResourceIds: [
      'cat-mm-gromacs-manual',
      'cat-mm-openmm-guide',
    ],
  },
  {
    id: 'computer-aided-drug-design',
    name: 'Computer-Aided Drug Design',
    categoryId: 'bioinformatics-comp-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Applying computational screening and molecular simulation to support early-stage drug discovery. Placeholder description — needs review.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['molecular-modelling', 'computational-chemistry', 'bioinformatics'],
    verifiedResourceIds: [
      'cat-cadd-rdkit-docs',
      'cat-cadd-chembl-docs',
    ],
  },
  {
    id: 'materials-informatics',
    name: 'Materials Informatics',
    categoryId: 'bioinformatics-comp-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Applying data science and machine learning to materials databases and property prediction. Placeholder description — needs review.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['data-science', 'machine-learning', 'computational-chemistry'],
    verifiedResourceIds: [
      'cat-mat-materials-project',
      'cat-mat-pymatgen',
    ],
  },
  {
    id: 'computational-chemistry',
    name: 'Computational Chemistry',
    categoryId: 'bioinformatics-comp-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Using numerical and theoretical computing methods to investigate chemical properties and reactions. Placeholder description — needs review.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['molecular-modelling', 'numerical-methods', 'materials-informatics'],
    verifiedResourceIds: [
      'cat-cc-psi4-manual',
      'cat-cc-ase-docs',
    ],
  },
  {
    id: 'nanotechnology',
    name: 'Nanotechnology',
    categoryId: 'bioinformatics-comp-science',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Engineering and studying materials or devices at the nanoscale across physics, chemistry, biology, and electronics. Placeholder description — needs review for branch focus.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['materials-informatics', 'electronics', 'computational-chemistry'],
    verifiedResourceIds: [
      'cat-nano-nnci',
      'cat-nano-nanohub',
    ],
  },

  // ---------------------------------------------------------------------------
  // 7. Tools, Languages & Professional Skills (11)
  // ---------------------------------------------------------------------------
  {
    id: 'python',
    name: 'Python',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'A general-purpose programming language widely used for scripting, automation, data analysis, web back ends, and AI/ML coursework.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['data-science', 'machine-learning', 'dsa', 'sql'],
    verifiedResourceIds: [
      'cat-py-official-tutorial',
      'cat-py-fcc-video',
      'cat-py-hackerrank',
      'cat-py-cwh-playlist',
      'cat-py-bro-code',
      'cat-py-neso',
    ],
  },
  {
    id: 'java',
    name: 'Java',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'A statically typed object-oriented language commonly taught for OOP, data structures, and large-scale backend software.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['oop', 'dsa', 'scala', 'web-development'],
    verifiedResourceIds: [
      'cat-java-oracle-tutorials',
      'cat-java-dev-java',
      'cat-java-hackerrank',
      'cat-java-bro-code',
      'cat-java-neso',
    ],
  },
  {
    id: 'scala',
    name: 'Scala',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Statically typed JVM language combining object-oriented and functional programming, widely used in data engineering and distributed systems.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['functional-programming', 'big-data-analytics', 'java'],
    verifiedResourceIds: [
      'cat-scala-official-docs',
      'cat-scala-exercism',
      'cat-sc-epfl-coursera',
    ],
  },
  {
    id: 'sql',
    name: 'SQL',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'The standard declarative language for creating tables, filtering, joining, aggregating, and updating relational database records.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['dbms', 'data-science', 'big-data-analytics', 'python'],
    verifiedResourceIds: [
      'cat-sql-postgres-docs',
      'cat-sql-cs50',
      'cat-sql-hackerrank',
      'cat-sql-bro-code',
      'cat-sql-neso-ch4',
    ],
  },
  {
    id: 'c-cpp',
    name: 'C/C++',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Low-level and systems programming languages used for memory-aware data structures, operating systems, embedded firmware, and high-performance code.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['dsa', 'operating-systems', 'embedded-systems', 'hpc'],
    verifiedResourceIds: [
      'cat-cpp-gcc-docs',
      'cat-cpp-learncpp',
      'cat-cpp-hackerrank',
      'cat-c-apna-college',
      'cat-c-bro-code',
      'cat-cpp-bro-code',
      'cat-c-neso',
      'cat-cpp-neso',
    ],
  },
  {
    id: 'matlab-simulink',
    name: 'MATLAB & Simulink',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Numerical computing and block-diagram simulation environment used for control design, signal processing, and engineering modeling.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['control-systems', 'modelling-simulation', 'signal-processing', 'numerical-methods'],
    verifiedResourceIds: [
      'cat-matlab-academy',
      'cat-ms-matlab-yt',
    ],
  },
  {
    id: 'ros2-gazebo',
    name: 'ROS2 & Gazebo',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'specialized',
    description:
      'Robot Operating System 2 middleware and Gazebo physics simulation tools for developing, testing, and integrating robotic software.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['robotics', 'mobile-robotics', 'robotics-vision', 'c-cpp'],
    verifiedResourceIds: [
      'cat-r2g-ros2-tutorials',
      'cat-r2g-gazebo-start',
      'cat-rg-articulated-yt',
    ],
  },
  {
    id: 'technical-communication',
    name: 'Technical Communication',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Clear written, visual, and spoken communication of engineering concepts, reports, proposals, and technical documentation.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['technical-writing', 'project-management', 'life-skills-aptitude'],
    verifiedResourceIds: [
      'cat-tc-google-tech-writing',
      'cat-tc-mit-commlab',
      'cat-tc-nptel-effective-writing',
    ],
  },
  {
    id: 'project-management',
    name: 'Project Management',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Defining clear scope, breaking work into milestones, managing time estimates, and tracking risks across individual or team projects.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['freelancing-client-communication', 'technical-communication', 'entrepreneurship'],
    verifiedResourceIds: ['freelancing-atlassian-project-scope'],
  },
  {
    id: 'operations-research',
    name: 'Operations Research',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'advanced',
    description:
      'Applying mathematical optimization, linear programming, queuing, and scheduling models to support complex operational decisions.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['optimization', 'probability-statistics', 'project-management'],
    verifiedResourceIds: [
      'cat-or-google-ortools',
      'cat-or-mit-15053',
      'cat-or-ortools-examples',
    ],
  },
  {
    id: 'life-skills-aptitude',
    name: 'Life Skills & Aptitude',
    categoryId: 'tools-languages-professional',
    origin: 'btech-syllabus',
    level: 'core-foundational',
    description:
      'Broad reasoning, communication, and workplace readiness topics. Placeholder description — needs review because exact scope varies widely across colleges.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['technical-communication', 'project-management'],
    verifiedResourceIds: [
      'cat-ls-unc-learning',
      'cat-ls-skillsyouneed',
    ],
  },

  // ---------------------------------------------------------------------------
  // 8. External Skills — outside the provided BTech list (10)
  // ---------------------------------------------------------------------------
  {
    id: 'content-writing',
    name: 'Content Writing',
    categoryId: 'external-skills',
    origin: 'external-skill',
    level: 'core-foundational',
    description:
      'Planning and writing clear, informative articles, guides, or web content tailored to a specific reader and purpose.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['technical-writing', 'copywriting', 'content-creation', 'digital-marketing'],
    verifiedResourceIds: [
      'cat-cw-google-helpful',
      'cat-cw-purdue-owl',
    ],
  },
  {
    id: 'technical-writing',
    name: 'Technical Writing',
    categoryId: 'external-skills',
    origin: 'external-skill',
    level: 'core-foundational',
    description:
      'Writing clear user guides, API docs, tutorials, and structured reference manuals that help readers complete technical tasks.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['technical-communication', 'content-writing', 'copywriting'],
    verifiedResourceIds: [
      'cat-tw-google-one',
      'cat-tw-write-the-docs',
      'cat-tw-writethedocs-yt',
    ],
  },
  {
    id: 'copywriting',
    name: 'Copywriting',
    categoryId: 'external-skills',
    origin: 'external-skill',
    level: 'advanced',
    description:
      'Writing concise, audience-focused messaging for product pages, campaigns, emails, or announcements with a clear action in mind.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['content-writing', 'digital-marketing', 'entrepreneurship'],
    verifiedResourceIds: [
      'cat-cp-copyblogger',
      'cat-cp-nng-reading',
    ],
  },
  {
    id: 'ghostwriting',
    name: 'Ghostwriting',
    categoryId: 'external-skills',
    origin: 'external-skill',
    level: 'specialized',
    description:
      'Drafting articles, essays, thought-leadership pieces, or books in a client’s voice under an agreed-upon credit or confidentiality arrangement.',
    descriptionReviewStatus: 'needs-review',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['content-writing', 'copywriting', 'freelancing-client-communication'],
    verifiedResourceIds: [
      'cat-gh-aog',
      'cat-gh-efa-rates',
    ],
  },
  {
    id: 'video-editing',
    name: 'Video Editing',
    categoryId: 'external-skills',
    origin: 'external-skill',
    level: 'core-foundational',
    description:
      'Trimming footage, structuring pacing, balancing audio, adding readable captions, and exporting finished video clips.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['content-creation', 'graphic-design'],
    verifiedResourceIds: ['practical-davinci-resolve-training', 'practical-shotcut-tutorials'],
  },
  {
    id: 'graphic-design',
    name: 'Graphic Design',
    categoryId: 'external-skills',
    origin: 'external-skill',
    level: 'core-foundational',
    description:
      'Communicating ideas visually using typography, color, composition, and image-making for print and digital media.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['ui-design', 'video-editing', 'content-creation'],
    verifiedResourceIds: [
      'cat-gd-gimp-docs',
      'cat-gd-inkscape-tutorials',
      'cat-gd-calarts-coursera',
    ],
  },
  {
    id: 'content-creation',
    name: 'Content Creation',
    categoryId: 'external-skills',
    origin: 'external-skill',
    level: 'core-foundational',
    description:
      'Planning, producing, publishing, and iterating on educational or creative media for an online audience.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['content-writing', 'video-editing', 'digital-marketing', 'graphic-design'],
    verifiedResourceIds: [
      'cat-ccr-youtube-creators',
      'cat-cc-hubspot-cm',
      'cat-cc-hubspot-yt',
    ],
  },
  {
    id: 'digital-marketing',
    name: 'Digital Marketing',
    categoryId: 'external-skills',
    origin: 'external-skill',
    level: 'core-foundational',
    description:
      'Understanding how audiences discover products or content online through search, social channels, email, messaging, and basic analytics.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['copywriting', 'content-creation', 'entrepreneurship'],
    verifiedResourceIds: [
      'cat-dm-seo-guide',
      'cat-dm-hubspot-academy',
      'cat-dm-google-skillshop',
    ],
  },
  {
    id: 'freelancing-client-communication',
    name: 'Freelancing/Client Communication',
    categoryId: 'external-skills',
    origin: 'external-skill',
    level: 'core-foundational',
    description:
      'Clarifying vague requests, writing scope notes, setting revision boundaries, estimating time honestly, and giving structured updates.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['project-management', 'technical-communication', 'entrepreneurship'],
    verifiedResourceIds: ['freelancing-atlassian-project-scope'],
  },
  {
    id: 'entrepreneurship',
    name: 'Entrepreneurship',
    categoryId: 'external-skills',
    origin: 'external-skill',
    level: 'core-foundational',
    description:
      'Identifying everyday problems, questioning assumptions, designing low-cost manual tests, and understanding how small ventures operate.',
    descriptionReviewStatus: 'reviewed',
    resourcesReviewStatus: 'reviewed',
    relatedTopicIds: ['freelancing-client-communication', 'project-management', 'digital-marketing'],
    verifiedResourceIds: ['startups-yc-startup-school', 'startups-yc-library'],
  },
];

export function getCatalogCategoryById(id: string): CatalogCategory | undefined {
  return CATALOG_CATEGORIES.find((c) => c.id === id);
}

export function getCatalogTopicById(id: string): SharedCatalogTopic | undefined {
  return SHARED_CATALOG_TOPICS.find((t) => t.id === id);
}

export function getTopicsByCategory(categoryId: CatalogCategoryId): SharedCatalogTopic[] {
  return SHARED_CATALOG_TOPICS.filter((t) => t.categoryId === categoryId);
}

export function getTopicLevelLabel(level: CatalogTopicLevel): string {
  switch (level) {
    case 'core-foundational':
      return 'Core / Foundational';
    case 'advanced':
      return 'Advanced';
    case 'specialized':
      return 'Specialized';
  }
}

export function getTopicOriginLabel(origin: CatalogTopicOrigin): string {
  return origin === 'external-skill' ? 'External skill' : 'BTech syllabus topic';
}
