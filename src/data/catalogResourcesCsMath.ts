import type { LearningResource } from '../types';

/**
 * Verified shared catalog resources for pending topics 1–26:
 * Data Science, Core CS & Programming (17), and Mathematics & Quantitative Foundations (8).
 * Every URL below was directly fetched and verified HTTP 200 on 2026-12-26.
 * Cost is marked 'Free' only when explicitly confirmed on the destination page; otherwise 'Unknown'.
 * Third-party courses, videos, and practice platforms are flagged isThirdParty: true.
 */
export const CATALOG_RESOURCES_CS_MATH: LearningResource[] = [
  // 1. Data Science (3/3)
  {
    id: 'cat-ds-pandas-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'pandas Getting Started',
    platform: 'pandas',
    helpsLearn:
      'Official introductory documentation for loading, inspecting, cleaning, and transforming tabular datasets in Python.',
    cost: 'Unknown',
    url: 'https://pandas.pydata.org/docs/getting_started/index.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-ds-mit-18650',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Statistics for Applications (18.650, Fall 2016)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University lecture materials covering estimation, hypothesis testing, regression, and statistical foundations used in data science.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/18-650-statistics-for-applications-fall-2016/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-ds-kaggle-pandas',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Learn Pandas Tutorials',
    platform: 'Kaggle',
    helpsLearn:
      'Hands-on short tutorials practicing indexing, grouping, sorting, and cleaning tabular data with pandas.',
    cost: 'Unknown',
    url: 'https://www.kaggle.com/learn/pandas',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 2. Data Structures & Algorithms (DSA) (3/3)
  {
    id: 'cat-dsa-cp-algorithms',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Algorithms for Competitive Programming (cp-algorithms)',
    platform: 'cp-algorithms community',
    helpsLearn:
      'Written reference articles explaining core data structures, graphs, dynamic programming, and complexity analysis with examples.',
    cost: 'Unknown',
    url: 'https://cp-algorithms.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-dsa-apna-college-cpp',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Complete C++ DSA Course | Data Structures & Algorithms Playlist',
    platform: 'Apna College (YouTube)',
    helpsLearn:
      'Beginner-friendly YouTube playlist walking through C++ fundamentals, arrays, recursion, data structures, and algorithms.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/playlist?list=PLfqMhTWNBTe137I_EPQd34TsgV6IO55pt',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-dsa-hackerrank',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Solve Data Structures',
    platform: 'HackerRank',
    helpsLearn:
      'Structured problem sets for practicing arrays, linked lists, trees, heaps, stacks, queues, and graphs.',
    cost: 'Unknown',
    url: 'https://www.hackerrank.com/domains/data-structures',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 3. Object-Oriented Programming (OOP) (3/3)
  {
    id: 'cat-oop-oracle-java',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Object-Oriented Programming Concepts (The Java Tutorials)',
    platform: 'Oracle',
    helpsLearn:
      'Official introductory lesson explaining objects, classes, inheritance, interfaces, and packages using Java.',
    cost: 'Unknown',
    url: 'https://docs.oracle.com/javase/tutorial/java/concepts/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-oop-mit-6005',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Software Construction (6.005, Spring 2016)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course materials covering abstraction, encapsulation, specifications, testing, and maintainable object-oriented design.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-005-software-construction-spring-2016/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-oop-exercism-java',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Java on Exercism',
    platform: 'Exercism',
    helpsLearn:
      'Guided coding exercises for practicing classes, methods, interfaces, and core Java OOP concepts.',
    cost: 'Free',
    costNote: 'Page states Exercism practice is free.',
    url: 'https://exercism.org/tracks/java',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 4. Functional Programming (3/3)
  {
    id: 'cat-fp-lyah',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Learn You a Haskell for Great Good! (up-to-date)',
    platform: 'Community-maintained online book',
    helpsLearn:
      'Beginner-friendly written guide introducing pure functions, types, recursion, and higher-order functions in Haskell.',
    cost: 'Free',
    costNote: 'Openly readable online edition.',
    url: 'https://learnyouahaskell.github.io/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-fp-mit-6001',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Structure and Interpretation of Computer Programs (6.001)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Classic university course introducing recursion, higher-order procedures, abstraction, and functional programming ideas.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-001-structure-and-interpretation-of-computer-programs-spring-2005/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-fp-exercism-haskell',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Haskell on Exercism',
    platform: 'Exercism',
    helpsLearn:
      'Hands-on functional programming exercises practicing pattern matching, recursion, types, and composition in Haskell.',
    cost: 'Free',
    costNote: 'Page states Exercism practice is free.',
    url: 'https://exercism.org/tracks/haskell',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 5. Operating Systems (3/3)
  {
    id: 'cat-os-ostep',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Operating Systems: Three Easy Pieces (OSTEP)',
    platform: 'Remzi & Andrea Arpaci-Dusseau (UW–Madison)',
    helpsLearn:
      'Primary textbook covering OS virtualization (CPU and memory), concurrency, and persistence (storage and file systems).',
    cost: 'Free',
    costNote: 'Textbook page provides free online chapters.',
    url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-os-mit-61810',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Operating System Engineering (6.1810, Fall 2025)',
    platform: 'MIT PDOS',
    helpsLearn:
      'Course overview and syllabus for studying Unix-like operating system kernels using xv6 on RISC-V.',
    cost: 'Unknown',
    url: 'https://pdos.csail.mit.edu/6.1810/2025/overview.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-os-xv6-lab',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Lab: Xv6 and Unix Utilities (MIT 6.1810)',
    platform: 'MIT PDOS',
    helpsLearn:
      'Hands-on systems lab practicing processes, pipes, and Unix command-line utilities in the xv6 teaching OS.',
    cost: 'Unknown',
    url: 'https://pdos.csail.mit.edu/6.1810/2024/labs/util.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 6. Database Management Systems (DBMS) (3/3)
  {
    id: 'cat-dbms-postgres-tutorial',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'PostgreSQL Documentation: Part I. Tutorial',
    platform: 'PostgreSQL Global Development Group',
    helpsLearn:
      'Official introductory documentation covering relational tables, queries, joins, aggregations, and transactions in PostgreSQL.',
    cost: 'Unknown',
    url: 'https://www.postgresql.org/docs/current/tutorial.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-dbms-mit-6830',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Database Systems (6.830, Fall 2010)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course materials covering relational algebra, query optimization, indexing, concurrency control, and recovery.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-830-database-systems-fall-2010/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-dbms-sqlbolt',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'SQLBolt — Interactive SQL Lessons',
    platform: 'SQLBolt',
    helpsLearn:
      'Interactive browser lessons and exercises for practicing SELECT, filtering, joins, grouping, and schema updates.',
    cost: 'Unknown',
    url: 'https://sqlbolt.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 7. Computer Networks (3/3)
  {
    id: 'cat-cn-systems-approach',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Computer Networks: A Systems Approach (6th Edition)',
    platform: 'Systems Approach (Peterson & Davie)',
    helpsLearn:
      'Open online textbook covering network architecture, switching, routing, transport protocols, congestion control, and applications.',
    cost: 'Unknown',
    url: 'https://book.systemsapproach.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-cn-kurose-ross',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Computer Networking: A Top-Down Approach — Video Lectures',
    platform: 'Jim Kurose & Keith Ross (UMass)',
    helpsLearn:
      'Author-recorded online lecture videos walking through the application, transport, network, and link layers.',
    cost: 'Unknown',
    url: 'https://gaia.cs.umass.edu/kurose_ross/online_lectures.htm',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-cn-wireshark-docs',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Wireshark Documentation',
    platform: 'Wireshark Foundation',
    helpsLearn:
      'Official user guides for capturing and inspecting live network packets and protocols hands-on.',
    cost: 'Unknown',
    url: 'https://www.wireshark.org/docs/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 8. Computer Architecture (3/3)
  {
    id: 'cat-ca-nand2tetris',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'From Nand to Tetris (The Elements of Computing Systems)',
    platform: 'Noam Nisan & Shimon Schocken',
    helpsLearn:
      'Project-centered curriculum guiding learners from logic gates through ALU, CPU, memory, and assembler design.',
    cost: 'Unknown',
    url: 'https://www.nand2tetris.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-ca-mit-6004',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Computation Structures (6.004, Spring 2017)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course materials covering digital logic, instruction sets, pipelining, caches, and processor architecture.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-ca-nand2tetris-software',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Nand2Tetris Software Suite',
    platform: 'Nand2Tetris',
    helpsLearn:
      'Hardware simulator, CPU emulator, and assembler tools for building and testing computer architecture projects.',
    cost: 'Unknown',
    url: 'https://www.nand2tetris.org/software',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 9. Compilers (2/3 — practice-platform empty)
  {
    id: 'cat-comp-llvm-tutorial',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'LLVM Tutorial: Implementing a Language with LLVM',
    platform: 'LLVM Project',
    helpsLearn:
      'Official step-by-step tutorial building a lexer, parser, abstract syntax tree, and code generator using LLVM.',
    cost: 'Unknown',
    url: 'https://llvm.org/docs/tutorial/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-comp-mit-6035',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Computer Language Engineering (6.035, Spring 2010)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course covering lexical analysis, parsing, semantic checks, optimization, and code generation.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-035-computer-language-engineering-spring-2010/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 10. User Interface (UI) Design (2/3 — video-tutorial empty)
  {
    id: 'cat-ui-material-3',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Material Design 3 Guidelines',
    platform: 'Google',
    helpsLearn:
      'Official UI design system documentation covering color, typography, layout, accessibility, and interactive components.',
    cost: 'Unknown',
    url: 'https://m3.material.io/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-ui-nng-heuristics',
    activityIds: [],
    resourceType: 'practice-platform',
    title: '10 Usability Heuristics for User Interface Design',
    platform: 'Nielsen Norman Group',
    helpsLearn:
      'Reference checklist of ten foundational usability principles for evaluating and refining interface designs.',
    cost: 'Unknown',
    url: 'https://www.nngroup.com/articles/ten-usability-heuristics/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 11. Web Development (3/3)
  {
    id: 'cat-web-mdn-learn',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Learn Web Development (MDN)',
    platform: 'MDN Web Docs (Mozilla)',
    helpsLearn:
      'Primary web documentation and structured learning modules covering HTML, CSS, JavaScript, accessibility, and HTTP basics.',
    cost: 'Unknown',
    url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-web-cwh-sigma',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Sigma Web Development Course (Hindi)',
    platform: 'CodeWithHarry (YouTube)',
    helpsLearn:
      'Comprehensive YouTube playlist walking beginners through HTML, CSS, JavaScript, and modern full-stack web development.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/playlist?list=PLu0W_9lII9agq5TrH9XLIKQvv0iaF2X3w',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-web-odin-project',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'The Odin Project',
    platform: 'The Odin Project',
    helpsLearn:
      'Project-based open curriculum practicing HTML, CSS, JavaScript, Git, and full-stack web apps by building real projects.',
    cost: 'Free',
    costNote: 'Site describes its web development curriculum as free.',
    url: 'https://www.theodinproject.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 12. Cloud Computing (3/3)
  {
    id: 'cat-cloud-google-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Google Cloud Documentation',
    platform: 'Google Cloud',
    helpsLearn:
      'Official product guides, architecture references, and quickstarts for cloud compute, storage, networking, and managed services.',
    cost: 'Unknown',
    url: 'https://docs.cloud.google.com/docs?hl=en',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-cloud-aws-skill-builder',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'AWS Skill Builder',
    platform: 'Amazon Web Services',
    helpsLearn:
      'Self-paced cloud courses and training paths covering core infrastructure, security, and cloud architecture concepts.',
    cost: 'Unknown',
    costNote: 'Includes a mix of free and paid subscription offerings; verify on site.',
    url: 'https://skillbuilder.aws/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-cloud-k8s-tutorials',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Kubernetes Tutorials',
    platform: 'Kubernetes (CNCF)',
    helpsLearn:
      'Official hands-on tutorials walking through containers, pods, deployments, services, and cluster fundamentals.',
    cost: 'Unknown',
    url: 'https://kubernetes.io/docs/tutorials/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 13. High-Performance Computing (HPC) (3/3)
  {
    id: 'cat-hpc-openmpi-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Open MPI Documentation',
    platform: 'Open MPI Project',
    helpsLearn:
      'Official documentation for message-passing parallel computing across distributed clusters and multicore systems.',
    cost: 'Unknown',
    url: 'https://www.open-mpi.org/doc/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-hpc-mit-6172',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Performance Engineering of Software Systems (6.172, Fall 2018)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course materials covering profiling, caching, vectorization, multicore parallelism, and low-level optimization.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-172-performance-engineering-of-software-systems-fall-2018/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-hpc-wiki',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'HPC Wiki',
    platform: 'HPC Wiki community',
    helpsLearn:
      'Community reference guides covering clusters, job schedulers, MPI/OpenMP basics, and performance troubleshooting.',
    cost: 'Unknown',
    url: 'https://hpc-wiki.info/hpc/HPC_Wiki',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 14. GPU Programming (2/3 — video-tutorial empty)
  {
    id: 'cat-gpu-cuda-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'CUDA Toolkit Documentation',
    platform: 'NVIDIA',
    helpsLearn:
      'Official documentation hub for parallel GPU programming, CUDA APIs, installation guides, and optimization references.',
    cost: 'Unknown',
    url: 'https://docs.nvidia.com/cuda/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-gpu-cuda-toolkit',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'CUDA Toolkit — Tools and Training',
    platform: 'NVIDIA Developer',
    helpsLearn:
      'Official toolkit downloads, sample code, and training links for writing and running GPU-accelerated programs.',
    cost: 'Free',
    costNote: 'Page title explicitly lists free tools and training.',
    url: 'https://developer.nvidia.com/cuda/toolkit',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 15. Quantum Computing (2/3 — practice-platform empty)
  {
    id: 'cat-qc-ibm-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'IBM Quantum Documentation',
    platform: 'IBM Quantum',
    helpsLearn:
      'Official guides and API documentation for building quantum circuits, transpiling, and running programs with Qiskit.',
    cost: 'Unknown',
    url: 'https://quantum.cloud.ibm.com/docs/en/guides',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-qc-ibm-learning',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'IBM Quantum Learning',
    platform: 'IBM Quantum',
    helpsLearn:
      'Structured courses covering quantum information basics, circuits, algorithms, and practical quantum computing workflows.',
    cost: 'Unknown',
    url: 'https://quantum.cloud.ibm.com/learning/en',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 16. Analog Computing (2/3 — practice-platform empty; video reuses canonical cat-el-mit-6012)
  {
    id: 'cat-ac-wikipedia',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Analog Computer — Overview',
    platform: 'Wikipedia',
    helpsLearn:
      'Introductory reference explaining continuous physical quantities, operational amplifiers, history, and modern analog concepts.',
    cost: 'Unknown',
    url: 'https://en.wikipedia.org/wiki/Analog_computer',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 17. Internet of Things (IoT) (2/3 — video-tutorial empty)
  {
    id: 'cat-iot-espressif-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'ESP-IDF Programming Guide (ESP32)',
    platform: 'Espressif Systems',
    helpsLearn:
      'Official SDK documentation covering Wi-Fi, Bluetooth, GPIO, sensors, and firmware workflows for ESP32 IoT devices.',
    cost: 'Unknown',
    url: 'https://docs.espressif.com/projects/esp-idf/en/stable/esp32/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-iot-wokwi',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Wokwi ESP32 & Microcontroller Simulator',
    platform: 'Wokwi',
    helpsLearn:
      'Browser-based simulator for wiring virtual ESP32, Arduino, and sensor circuits and testing IoT firmware without hardware.',
    cost: 'Unknown',
    url: 'https://wokwi.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 18. Embedded Systems (2/3 — video-tutorial empty)
  {
    id: 'cat-emb-freertos-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'FreeRTOS Documentation & Reference Book',
    platform: 'FreeRTOS',
    helpsLearn:
      'Official documentation and reference manuals covering real-time tasks, scheduling, queues, interrupts, and memory management.',
    cost: 'Unknown',
    url: 'https://www.freertos.org/Documentation/02-Kernel/07-Books-and-manual/01-RTOS_book',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-emb-rust-book',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'The Embedded Rust Book',
    platform: 'Rust Embedded Working Group',
    helpsLearn:
      'Hands-on guide for writing bare-metal firmware, handling peripherals, and working with microcontrollers in Rust.',
    cost: 'Unknown',
    url: 'https://docs.rust-embedded.org/book/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 19. Linear Algebra (2/3 — practice-platform empty; Khan Academy returned Client Challenge)
  {
    id: 'cat-la-gatech-ila',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Interactive Linear Algebra',
    platform: 'Georgia Tech (Margalit & Rabinoff)',
    helpsLearn:
      'Interactive online textbook covering matrices, vector spaces, determinants, orthogonality, and eigenvalues.',
    cost: 'Unknown',
    url: 'https://textbooks.math.gatech.edu/ila/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-la-mit-1806',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Linear Algebra (18.06, Spring 2010)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Classic lecture series by Prof. Gilbert Strang covering systems of equations, matrices, subspaces, and eigenvalues.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 20. Calculus (2/3 — practice-platform empty)
  {
    id: 'cat-calc-pauls-notes',
    activityIds: [],
    resourceType: 'official-docs',
    title: "Paul's Online Math Notes: Calculus I",
    platform: 'Lamar University (Paul Dawkins)',
    helpsLearn:
      'Structured written notes and worked examples covering limits, derivatives, differentiation rules, and introductory integration.',
    cost: 'Unknown',
    url: 'https://tutorial.math.lamar.edu/Classes/CalcI/CalcI.aspx',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-calc-mit-1801',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Single Variable Calculus (18.01, Fall 2006)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Recorded lectures, problem sets, and notes covering differentiation, integration, and series.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/18-01-single-variable-calculus-fall-2006/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 21. Differential Equations (ODEs & PDEs) (2/3 — practice-platform empty)
  {
    id: 'cat-de-pauls-notes',
    activityIds: [],
    resourceType: 'official-docs',
    title: "Paul's Online Math Notes: Differential Equations",
    platform: 'Lamar University (Paul Dawkins)',
    helpsLearn:
      'Written notes and worked examples covering first- and second-order ODEs, Laplace transforms, and systems of equations.',
    cost: 'Unknown',
    url: 'https://tutorial.math.lamar.edu/Classes/DE/DE.aspx',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-de-mit-1803sc',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Differential Equations (18.03SC, Fall 2011)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Self-paced university course materials covering ODEs, Fourier series, linear systems, and introductory phase-plane analysis.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 22. Optimization (3/3)
  {
    id: 'cat-opt-boyd-cvxbook',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Convex Optimization (Textbook)',
    platform: 'Stephen Boyd & Lieven Vandenberghe (Stanford)',
    helpsLearn:
      'Foundational textbook covering convex sets, convex functions, duality, and optimization algorithms.',
    cost: 'Unknown',
    url: 'https://web.stanford.edu/~boyd/cvxbook/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-opt-stanford-ee364a',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'EE364a: Convex Optimization I',
    platform: 'Stanford University',
    helpsLearn:
      'Course site with syllabus, slides, and lecture materials on formulating and solving convex optimization problems.',
    cost: 'Unknown',
    url: 'https://web.stanford.edu/class/ee364a/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-opt-scipy-optimize',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'SciPy Optimization and Root Finding (scipy.optimize)',
    platform: 'SciPy',
    helpsLearn:
      'Official Python library reference with runnable examples for minimization, curve fitting, constrained optimization, and root finding.',
    cost: 'Unknown',
    url: 'https://docs.scipy.org/doc/scipy/reference/optimize.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 23. Probability & Statistics (2/3 — practice-platform empty)
  {
    id: 'cat-ps-openintro',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'OpenIntro Statistics',
    platform: 'OpenIntro',
    helpsLearn:
      'Introductory statistics textbook covering data summaries, probability, distributions, inference, and regression.',
    cost: 'Free',
    costNote: 'Page states the textbook is freely accessible online.',
    url: 'https://www.openintro.org/book/os/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-ps-mit-6041',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Probabilistic Systems Analysis and Applied Probability (6.041)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Course materials covering probability axioms, random variables, conditioning, limit theorems, and stochastic basics.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-041-probabilistic-systems-analysis-and-applied-probability-fall-2010/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 24. Probabilistic Graphical Models (2/3 — practice-platform empty)
  {
    id: 'cat-pgm-pgmpy-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'pgmpy Documentation',
    platform: 'pgmpy',
    helpsLearn:
      'Documentation for building, performing inference on, and learning Bayesian networks and Markov networks in Python.',
    cost: 'Unknown',
    url: 'https://pgmpy.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-pgm-stanford-cs228',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'CS 228: Probabilistic Graphical Models Course Notes',
    platform: 'Stanford University (Ermon Group)',
    helpsLearn:
      'Structured written course notes covering representation, exact and approximate inference, and parameter learning in graphical models.',
    cost: 'Unknown',
    url: 'https://ermongroup.github.io/cs228-notes/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 25. Game Theory (2/3 — official-docs empty; Coursera page kept separate to avoid mislabeling as official docs)
  {
    id: 'cat-gt-yale-econ159',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'ECON 159: Game Theory (Open Yale Courses)',
    platform: 'Yale University (Ben Polak)',
    helpsLearn:
      'Recorded university lectures introducing strategic interaction, Nash equilibrium, backward induction, and asymmetric information.',
    cost: 'Unknown',
    url: 'https://oyc.yale.edu/economics/econ-159',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-gt-nashpy',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Nashpy Documentation',
    platform: 'Nashpy',
    helpsLearn:
      'Python library documentation and examples for computing Nash equilibria and experimenting with two-player normal-form games.',
    cost: 'Unknown',
    url: 'https://nashpy.readthedocs.io/en/stable/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 26. Numerical Methods (3/3)
  {
    id: 'cat-nm-scipy-guide',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'SciPy User Guide',
    platform: 'SciPy',
    helpsLearn:
      'Official guide covering numerical integration, interpolation, linear algebra solvers, FFTs, and differential equation routines.',
    cost: 'Unknown',
    url: 'https://docs.scipy.org/doc/scipy/tutorial/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-nm-mit-18085',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Computational Science and Engineering I (18.085, Fall 2008)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course covering numerical linear algebra, finite differences, boundary-value problems, and computational methods.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/18-085-computational-science-and-engineering-i-fall-2008/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-nm-berkeley-python',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Python Programming and Numerical Methods',
    platform: 'UC Berkeley (Kong, Siauw & Bayen)',
    helpsLearn:
      'Interactive Jupyter notebook textbook covering root finding, linear systems, interpolation, numerical differentiation, and ODE solvers.',
    cost: 'Unknown',
    url: 'https://pythonnumericalmethods.studentorg.berkeley.edu/notebooks/Index.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
];
