import type { LearningResource } from '../types';

/**
 * Verified shared catalog resources added to close high-priority gaps across previously
 * incomplete topics (including Ghostwriting 0 -> 2 and 6 of 7 single-resource topics).
 * Every URL below was directly fetched and verified HTTP 200 on 2026-12-26 with matching title.
 * Cost is marked 'Unknown' unless explicitly confirmed on the destination page.
 * Third-party educators, courses, and communities are flagged isThirdParty: true.
 */
export const CATALOG_RESOURCES_GAP_FILL: LearningResource[] = [
  // Ghostwriting (0 -> 2; video-tutorial and practice-platform left empty)
  {
    id: 'cat-gh-aog',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Association of Ghostwriters',
    platform: 'Association of Ghostwriters',
    helpsLearn:
      'Primary professional organization site covering ghostwriting standards, industry guidance, and member resources.',
    cost: 'Unknown',
    url: 'https://associationofghostwriters.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-gh-efa-rates',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Editorial Rates',
    platform: 'Editorial Freelancers Association (EFA)',
    helpsLearn:
      'Survey-based reference ranges for freelance editorial and ghostwriting rates published by a major editorial association.',
    cost: 'Unknown',
    url: 'https://www.the-efa.org/rates/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // Mobile Robotics (1 -> 2; practice-platform left empty)
  {
    id: 'cat-mr-stachniss-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Cyrill Stachniss — Mobile Robotics Lectures',
    platform: 'YouTube (@CyrillStachniss)',
    helpsLearn:
      'University lecture playlists on mobile robot kinematics, Bayes filters, localization, mapping, and SLAM.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/@CyrillStachniss',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // Robotics Vision (1 -> 2; practice-platform left empty)
  {
    id: 'cat-rv-petercorke-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Peter Corke — Robot Vision & Robotics Lectures',
    platform: 'YouTube (@PeterCorke)',
    helpsLearn:
      'Recorded lectures and explainers on camera models, image features, robot vision, and visual servoing.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/@PeterCorke',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // Microgrids (1 -> 2; practice-platform left empty)
  {
    id: 'cat-mg-nptel-dc',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'DC Microgrid and Control System',
    platform: 'NPTEL (IIT Roorkee)',
    helpsLearn:
      'Structured university course covering microgrid architectures, renewable interfaces, control strategies, and DC microgrid stability.',
    cost: 'Unknown',
    url: 'https://nptel.ac.in/courses/108107143',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // MATLAB & Simulink (1 -> 2; official-docs left empty due to automated access block on mathworks.com/help)
  {
    id: 'cat-ms-matlab-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'MATLAB Official YouTube Channel',
    platform: 'MathWorks (YouTube)',
    helpsLearn:
      'Official MathWorks video tutorials, walkthroughs, and demonstrations for MATLAB and Simulink workflows.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/@MATLAB',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // Technical Communication (1 -> 3)
  {
    id: 'cat-tc-mit-commlab',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'MIT Communication Lab',
    platform: 'Massachusetts Institute of Technology',
    helpsLearn:
      'Peer-reviewed engineering and science communication guides covering reports, slides, posters, and technical explanations.',
    cost: 'Unknown',
    url: 'https://mitcommlab.mit.edu/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-tc-nptel-effective-writing',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Effective Writing',
    platform: 'NPTEL',
    helpsLearn:
      'Structured academic video course on clear professional and technical writing fundamentals.',
    cost: 'Unknown',
    url: 'https://nptel.ac.in/courses/109107172',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // Content Creation (1 -> 3; practice-platform left empty)
  {
    id: 'cat-cc-hubspot-cm',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Content Marketing Course',
    platform: 'HubSpot Academy',
    helpsLearn:
      'Video lessons on planning content strategy, storytelling, repurposing media, and measuring audience reach.',
    cost: 'Unknown',
    url: 'https://academy.hubspot.com/courses/content-marketing',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-cc-hubspot-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'YouTube Marketing Course',
    platform: 'HubSpot Academy',
    helpsLearn:
      'Structured video training on YouTube SEO, analytics, content formats, and channel growth fundamentals.',
    cost: 'Unknown',
    url: 'https://academy.hubspot.com/courses/youtube-marketing',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // Game Theory (2 -> 3)
  {
    id: 'cat-gt-mit-14126',
    activityIds: [],
    resourceType: 'official-docs',
    title: '14.126 Game Theory (Spring 2016)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Graduate lecture notes and syllabus covering rationalizability, Nash and sequential equilibria, repeated games, and bargaining.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/14-126-game-theory-spring-2016/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // Linear Algebra (2 -> 3)
  {
    id: 'cat-la-immersive-math',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Immersive Math — Interactive Linear Algebra',
    platform: 'Immersive Math',
    helpsLearn:
      'Interactive browser-based diagrams for exploring vectors, matrices, eigenvalues, and geometric linear algebra concepts.',
    cost: 'Unknown',
    url: 'https://immersivemath.com/ila/index.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // Probability & Statistics (2 -> 3)
  {
    id: 'cat-ps-seeing-theory',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Seeing Theory',
    platform: 'Brown University',
    helpsLearn:
      'Interactive visual simulations covering basic probability, distributions, inference, and regression.',
    cost: 'Unknown',
    url: 'https://seeing-theory.brown.edu/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // Operations Research (2 -> 3)
  {
    id: 'cat-or-ortools-examples',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'OR-Tools Examples',
    platform: 'Google for Developers',
    helpsLearn:
      'Official worked coding examples for linear optimization, scheduling, routing, and constraint programming.',
    cost: 'Unknown',
    url: 'https://developers.google.com/optimization/examples',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // Compilers (2 -> 3)
  {
    id: 'cat-co-llvm-kaleidoscope',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'My First Language Frontend with LLVM Tutorial',
    platform: 'LLVM Project',
    helpsLearn:
      'Official step-by-step hands-on tutorial for building a lexer, parser, AST, and IR generator using LLVM.',
    cost: 'Unknown',
    url: 'https://llvm.org/docs/tutorial/MyFirstLanguageFrontend/index.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // Scala (2 -> 3)
  {
    id: 'cat-sc-epfl-coursera',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Functional Programming Principles in Scala',
    platform: 'EPFL on Coursera',
    helpsLearn:
      'Video course taught by Scala creator Martin Odersky introducing recursion, higher-order functions, and immutable data structures.',
    cost: 'Unknown',
    url: 'https://www.coursera.org/learn/scala-functional-programming',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // Graphic Design (2 -> 3)
  {
    id: 'cat-gd-calarts-coursera',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Fundamentals of Graphic Design',
    platform: 'CalArts on Coursera',
    helpsLearn:
      'Introductory video course covering imagemaking, typography, composition, color, and foundational visual communication.',
    cost: 'Unknown',
    url: 'https://www.coursera.org/learn/fundamentals-of-graphic-design',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // ROS2 & Gazebo (2 -> 3)
  {
    id: 'cat-rg-articulated-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Articulated Robotics',
    platform: 'YouTube (@ArticulatedRobotics)',
    helpsLearn:
      'Practical video series walking through building and simulating mobile robots with ROS 2 and Gazebo.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/@ArticulatedRobotics',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // UI Design (2 -> 3)
  {
    id: 'cat-ui-figma-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Figma Official YouTube Channel',
    platform: 'Figma (YouTube)',
    helpsLearn:
      'Official UI design walkthroughs covering layouts, components, prototyping, and design systems in Figma.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/@Figma',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // GPU Programming (2 -> 3)
  {
    id: 'cat-gp-nvidia-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'NVIDIA Developer Official YouTube Channel',
    platform: 'NVIDIA Developer (YouTube)',
    helpsLearn:
      'Official developer talks and technical tutorials on GPU computing, CUDA programming, and parallel workloads.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/@NVIDIADeveloper',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // IoT (2 -> 3)
  {
    id: 'cat-io-arduino-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Arduino Official YouTube Channel',
    platform: 'Arduino (YouTube)',
    helpsLearn:
      'Official project walkthroughs and tutorials on microcontrollers, sensors, and connected IoT prototypes.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/@Arduino',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // Embedded Systems (2 -> 3)
  {
    id: 'cat-es-stm32-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'STMicroelectronics Official YouTube Channel',
    platform: 'STMicroelectronics (YouTube)',
    helpsLearn:
      'Official technical videos and getting-started sessions on STM32 microcontrollers and embedded firmware development.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/@STMicroelectronics',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // Technical Writing (2 -> 3)
  {
    id: 'cat-tw-writethedocs-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Write the Docs YouTube Channel',
    platform: 'Write the Docs (YouTube)',
    helpsLearn:
      'Community conference talks and practical sessions on software documentation, clarity, and information architecture.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/@Writethedocs',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // Biomedical Informatics (2 -> 3)
  {
    id: 'cat-bi-statquest-yt',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'StatQuest with Josh Starmer',
    platform: 'YouTube (@statquest)',
    helpsLearn:
      'Visual video explanations of statistics, genomics/bioinformatics analysis methods, and data modeling concepts.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/@statquest',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
];
