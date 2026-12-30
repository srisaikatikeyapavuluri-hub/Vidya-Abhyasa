import type { LearningResource } from '../types';

/**
 * Verified shared catalog resources for pending topics 50–76:
 * Bioinformatics & Computational Science (10), Tools, Languages & Professional Skills (10),
 * and remaining External Skills (7).
 * Every URL below was directly fetched and verified HTTP 200 on 2026-12-26.
 * Cost is marked 'Free' only when explicitly confirmed on the destination page; otherwise 'Unknown'.
 * Third-party courses, videos, and practice platforms are flagged isThirdParty: true.
 */
export const CATALOG_RESOURCES_BIO_TOOLS_EXT: LearningResource[] = [
  // 50. Bioinformatics (3/3)
  {
    id: 'cat-bio-biopython-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Biopython Documentation',
    platform: 'Biopython Project',
    helpsLearn:
      'Official Python documentation covering DNA/protein sequences, file parsing, alignments, and programmatic biological data analysis.',
    cost: 'Unknown',
    url: 'https://biopython.org/docs/latest/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-bio-mit-6047',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Computational Biology (6.047, Fall 2015)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course materials covering sequence alignment, hidden Markov models, gene regulation, and genomics algorithms.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-047-computational-biology-fall-2015/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-bio-rosalind',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Rosalind Bioinformatics Problems',
    platform: 'Rosalind',
    helpsLearn:
      'Interactive algorithmic problem sets for practicing DNA string processing, phylogenetics, and bioinformatics coding.',
    cost: 'Unknown',
    url: 'https://rosalind.info/problems/locations/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 51. Biomedical Informatics (2/3 — video-tutorial empty)
  {
    id: 'cat-bmi-hl7-fhir',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'HL7 FHIR Specification (v5.0.0)',
    platform: 'HL7 International',
    helpsLearn:
      'Official healthcare interoperability standard documentation defining clinical data resources and API exchange formats.',
    cost: 'Unknown',
    url: 'https://www.hl7.org/fhir/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-bmi-nlm-umls',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Unified Medical Language System (UMLS)',
    platform: 'U.S. National Library of Medicine (NIH)',
    helpsLearn:
      'Primary biomedical terminology hub linking medical vocabularies, coding systems, and clinical informatics datasets.',
    cost: 'Unknown',
    url: 'https://www.nlm.nih.gov/research/umls/index.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 52. Genomics (2/3 — video-tutorial empty)
  {
    id: 'cat-gen-nhgri',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'About Genomics',
    platform: 'National Human Genome Research Institute (NIH)',
    helpsLearn:
      'Primary educational overview covering DNA sequencing, genome structure, variation, and genomics applications.',
    cost: 'Unknown',
    url: 'https://www.genome.gov/about-genomics',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-gen-galaxy-training',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Galaxy Training Network',
    platform: 'Galaxy Project',
    helpsLearn:
      'Hands-on step-by-step tutorials covering sequence quality control, assembly, variant calling, and genomic workflows.',
    cost: 'Unknown',
    url: 'https://training.galaxyproject.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 53. Omics (Transcriptomics, Proteomics, Metabolomics) (2/3 — video-tutorial empty)
  {
    id: 'cat-om-bioconductor',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Bioconductor Help & Workflows',
    platform: 'Bioconductor',
    helpsLearn:
      'Official documentation and workflows for analyzing RNA-seq, microarray, proteomics, and high-throughput omics data in R.',
    cost: 'Unknown',
    url: 'https://www.bioconductor.org/help/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-om-usegalaxy',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'UseGalaxy Workbench',
    platform: 'Galaxy Project',
    helpsLearn:
      'Browser-based scientific analysis platform for running reproducible transcriptomics, proteomics, and multi-omics pipelines.',
    cost: 'Unknown',
    url: 'https://usegalaxy.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 54. Systems Biology (2/3 — video-tutorial empty; MIT 20.420J returned 404)
  {
    id: 'cat-sb-sbml-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'SBML (Systems Biology Markup Language) Documents',
    platform: 'SBML.org',
    helpsLearn:
      'Official specifications and guides for representing biological reaction networks and quantitative pathway models.',
    cost: 'Unknown',
    url: 'https://sbml.org/documents/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-sb-cobrapy',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'COBRApy Documentation',
    platform: 'openCOBRA',
    helpsLearn:
      'Python package documentation and examples for constraint-based metabolic modeling and flux balance analysis.',
    cost: 'Unknown',
    url: 'https://opencobra.github.io/cobrapy/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 55. Molecular Modelling (2/3 — video-tutorial empty)
  {
    id: 'cat-mm-gromacs-manual',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'GROMACS Documentation',
    platform: 'GROMACS',
    helpsLearn:
      'Official reference manual covering molecular dynamics setup, force fields, energy minimization, and trajectory analysis.',
    cost: 'Unknown',
    url: 'https://manual.gromacs.org/current/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-mm-openmm-guide',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'OpenMM User Guide',
    platform: 'OpenMM',
    helpsLearn:
      'Official guide and Python examples for running customizable molecular simulations on CPUs and GPUs.',
    cost: 'Unknown',
    url: 'https://docs.openmm.org/latest/userguide/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 56. Computer-Aided Drug Design (2/3 — video-tutorial empty)
  {
    id: 'cat-cadd-rdkit-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'RDKit Documentation',
    platform: 'RDKit',
    helpsLearn:
      'Official cheminformatics documentation covering molecular descriptors, fingerprints, substructure search, and 3D conformers.',
    cost: 'Unknown',
    url: 'https://www.rdkit.org/docs/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-cadd-chembl-docs',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'ChEMBL Web Interface Documentation',
    platform: 'EMBL-EBI (ChEMBL)',
    helpsLearn:
      'Official guide for querying bioactive molecules, targets, and drug-discovery assay data in ChEMBL.',
    cost: 'Unknown',
    url: 'https://chembl.gitbook.io/chembl-interface-documentation',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 57. Materials Informatics (2/3 — video-tutorial empty)
  {
    id: 'cat-mat-materials-project',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Materials Project Documentation',
    platform: 'Materials Project (LBNL)',
    helpsLearn:
      'Official guide for querying computed crystal structures, band structures, and materials properties via API and web tools.',
    cost: 'Unknown',
    url: 'https://docs.materialsproject.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-mat-pymatgen',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'pymatgen Documentation',
    platform: 'pymatgen',
    helpsLearn:
      'Python library documentation for representing crystal structures, phase diagrams, and materials analysis workflows.',
    cost: 'Free',
    costNote: 'Site describes pymatgen as open-source and free to use.',
    url: 'https://pymatgen.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 58. Computational Chemistry (2/3 — video-tutorial empty)
  {
    id: 'cat-cc-psi4-manual',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'PSI4 Quantum Chemistry Manual',
    platform: 'PSI4 Project',
    helpsLearn:
      'Official manual covering electronic structure calculations, Hartree–Fock, DFT, and molecular energy optimization.',
    cost: 'Unknown',
    url: 'https://psicode.org/psi4manual/master/index.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-cc-ase-docs',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Atomic Simulation Environment (ASE) Documentation',
    platform: 'ASE Project',
    helpsLearn:
      'Official Python tools and guides for setting up, running, and analyzing atomistic and quantum-chemistry simulations.',
    cost: 'Unknown',
    url: 'https://docs.ase-lib.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 59. Nanotechnology (2/3 — video-tutorial empty; nano.gov 403, MIT 2.370 404)
  {
    id: 'cat-nano-nnci',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'National Nanotechnology Coordinated Infrastructure (NNCI)',
    platform: 'NNCI',
    helpsLearn:
      'Educational and facility overview introducing nanoscale fabrication, characterization, and interdisciplinary research programs.',
    cost: 'Free',
    costNote: 'Public educational resources listed on the portal.',
    url: 'https://nnci.net/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-nano-nanohub',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'nanoHUB Simulation Tools & Courses',
    platform: 'nanoHUB (Purdue University)',
    helpsLearn:
      'Browser-based simulation tools and tutorials covering nanoscale devices, materials, and quantum transport.',
    cost: 'Free',
    costNote: 'Page title explicitly states free nanotechnology simulation tools and courses.',
    url: 'https://nanohub.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 60. Python (3/3)
  {
    id: 'cat-py-official-tutorial',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'The Python Tutorial',
    platform: 'Python Software Foundation',
    helpsLearn:
      'Official beginner guide introducing Python syntax, data structures, modules, exceptions, classes, and the standard library.',
    cost: 'Unknown',
    url: 'https://docs.python.org/3/tutorial/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-py-fcc-video',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Learn Python — Full Course for Beginners',
    platform: 'freeCodeCamp.org (YouTube)',
    helpsLearn:
      'Step-by-step beginner video tutorial covering variables, loops, functions, dictionaries, files, and classes in Python.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/watch?v=rfscVS0vtbw',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-py-hackerrank',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Solve Python',
    platform: 'HackerRank',
    helpsLearn:
      'Graded coding exercises practicing Python strings, collections, iterators, functions, and basic problem solving.',
    cost: 'Unknown',
    url: 'https://www.hackerrank.com/domains/python',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 61. Java (3/3)
  {
    id: 'cat-java-oracle-tutorials',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'The Java Tutorials',
    platform: 'Oracle',
    helpsLearn:
      'Official written guide covering Java language basics, collections, generics, I/O, and core standard library APIs.',
    cost: 'Unknown',
    url: 'https://docs.oracle.com/javase/tutorial/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-java-dev-java',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Dev.java — Learn Java Tutorials',
    platform: 'Oracle (Dev.java)',
    helpsLearn:
      'Modern official tutorial hub covering getting started, language features, classes, records, and streams in Java.',
    cost: 'Unknown',
    url: 'https://dev.java/learn/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-java-hackerrank',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Solve Java',
    platform: 'HackerRank',
    helpsLearn:
      'Structured practice problems covering Java syntax, OOP, strings, collections, exceptions, and algorithms.',
    cost: 'Unknown',
    url: 'https://www.hackerrank.com/domains/java',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 62. Scala (2/3 — video-tutorial empty)
  {
    id: 'cat-scala-official-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Scala Documentation',
    platform: 'Scala Center / EPFL',
    helpsLearn:
      'Official getting started guides, tours, and language references covering functional and object-oriented programming in Scala.',
    cost: 'Unknown',
    url: 'https://docs.scala-lang.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-scala-exercism',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Scala on Exercism',
    platform: 'Exercism',
    helpsLearn:
      'Guided coding exercises practicing Scala syntax, pattern matching, immutability, collections, and type safety.',
    cost: 'Free',
    costNote: 'Page states Exercism practice is free.',
    url: 'https://exercism.org/tracks/scala',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 63. SQL (3/3)
  {
    id: 'cat-sql-postgres-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'PostgreSQL Documentation: Part II. The SQL Language',
    platform: 'PostgreSQL Global Development Group',
    helpsLearn:
      'Official language documentation covering SQL syntax, data types, queries, constraints, indexes, and window functions.',
    cost: 'Unknown',
    url: 'https://www.postgresql.org/docs/current/sql.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-sql-cs50',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: "CS50's Introduction to Databases with SQL",
    platform: 'Harvard University (CS50)',
    helpsLearn:
      'Recorded course introducing querying, relating, designing, optimizing, and scaling relational databases with SQL.',
    cost: 'Unknown',
    url: 'https://cs50.harvard.edu/sql/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-sql-hackerrank',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Solve SQL',
    platform: 'HackerRank',
    helpsLearn:
      'Hands-on SQL query challenges covering SELECT, filtering, joins, aggregations, and subqueries.',
    cost: 'Unknown',
    url: 'https://www.hackerrank.com/domains/sql',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 64. C/C++ (3/3)
  {
    id: 'cat-cpp-gcc-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'GCC Online Documentation',
    platform: 'GNU Project',
    helpsLearn:
      'Official compiler manuals and reference docs for compiling, configuring, and debugging C and C++ programs.',
    cost: 'Unknown',
    url: 'https://gcc.gnu.org/onlinedocs/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-cpp-learncpp',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Learn C++',
    platform: 'LearnCpp.com',
    helpsLearn:
      'Structured written tutorial sequence covering modern C++ fundamentals, pointers, memory, OOP, and the standard library.',
    cost: 'Free',
    costNote: 'Page title describes the tutorials as free.',
    url: 'https://www.learncpp.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-cpp-hackerrank',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Solve C++',
    platform: 'HackerRank',
    helpsLearn:
      'Practice exercises covering C++ syntax, strings, classes, inheritance, STL containers, and basic problem solving.',
    cost: 'Unknown',
    url: 'https://www.hackerrank.com/domains/cpp',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 65. MATLAB & Simulink (1/3 — official docs URL returned 403)
  {
    id: 'cat-matlab-academy',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'MATLAB Academy — Self-Paced Online Courses',
    platform: 'MathWorks',
    helpsLearn:
      'Official interactive training portal covering MATLAB, Simulink, matrix operations, plotting, and engineering simulation basics.',
    cost: 'Unknown',
    costNote: 'Includes introductory Onramp and paid course tracks; verify access on site.',
    url: 'https://matlabacademy.mathworks.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 66. ROS2 & Gazebo (2/3 — video-tutorial empty)
  {
    id: 'cat-r2g-ros2-tutorials',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'ROS 2 Tutorials (Jazzy)',
    platform: 'ROS 2 (Open Robotics)',
    helpsLearn:
      'Official step-by-step tutorials covering workspaces, publishers/subscribers, services, launch files, and TF2.',
    cost: 'Unknown',
    url: 'https://docs.ros.org/en/jazzy/Tutorials.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-r2g-gazebo-start',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Getting Started with Gazebo',
    platform: 'Open Robotics (Gazebo)',
    helpsLearn:
      'Hands-on setup and simulation walkthroughs for launching worlds, spawning robots, and inspecting simulated sensors.',
    cost: 'Unknown',
    url: 'https://gazebosim.org/docs/latest/getstarted/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 67. Technical Communication (1/3 — MIT 21W.732-5 returned 404)
  {
    id: 'cat-tc-google-tech-writing',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Technical Writing Courses',
    platform: 'Google for Developers',
    helpsLearn:
      'Structured engineering writing guides covering clarity, concise sentences, audience framing, lists, tables, and documentation structure.',
    cost: 'Unknown',
    url: 'https://developers.google.com/tech-writing?hl=en',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 68. Operations Research (2/3 — practice-platform empty)
  {
    id: 'cat-or-google-ortools',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Google OR-Tools Documentation',
    platform: 'Google for Developers',
    helpsLearn:
      'Official guides and examples for linear programming, mixed-integer optimization, scheduling, and vehicle routing problems.',
    cost: 'Unknown',
    url: 'https://developers.google.com/optimization?hl=en',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-or-mit-15053',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Optimization Methods in Management Science (15.053)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course covering linear and integer programming, network flows, sensitivity analysis, and decision modeling.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/15-053-optimization-methods-in-management-science-spring-2013/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 69. Life Skills & Aptitude (2/3 — video-tutorial empty)
  {
    id: 'cat-ls-unc-learning',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Learning Center Tips & Tools',
    platform: 'University of North Carolina at Chapel Hill',
    helpsLearn:
      'Practical university guides covering study strategies, time management, reading comprehension, and exam preparation.',
    cost: 'Unknown',
    url: 'https://learningcenter.unc.edu/tips-and-tools/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-ls-skillsyouneed',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Skills You Need',
    platform: 'SkillsYouNeed',
    helpsLearn:
      'Plain-language guides covering interpersonal communication, problem solving, teamwork, and workplace readiness skills.',
    cost: 'Free',
    costNote: 'Site provides free web articles.',
    url: 'https://www.skillsyouneed.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 70. Content Writing (2/3 — video-tutorial empty)
  {
    id: 'cat-cw-google-helpful',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Creating Helpful, Reliable, People-First Content',
    platform: 'Google Search Central',
    helpsLearn:
      'Official guidance on structuring clear, original, audience-first web writing that answers reader questions accurately.',
    cost: 'Unknown',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content?hl=en',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-cw-purdue-owl',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Purdue Online Writing Lab (OWL)',
    platform: 'Purdue University',
    helpsLearn:
      'Comprehensive writing reference covering grammar, clarity, structure, editing, research writing, and citation styles.',
    cost: 'Free',
    costNote: 'Purdue OWL publishes open online writing guides.',
    url: 'https://owl.purdue.edu/owl/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 71. Technical Writing (2/3 — video-tutorial empty)
  {
    id: 'cat-tw-google-one',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Technical Writing One',
    platform: 'Google for Developers',
    helpsLearn:
      'Introductory self-study module covering grammar precision, active voice, clear terminology, and structuring technical prose.',
    cost: 'Unknown',
    url: 'https://developers.google.com/tech-writing/one?hl=en',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-tw-write-the-docs',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Write the Docs — Software Documentation Guide',
    platform: 'Write the Docs',
    helpsLearn:
      'Community guide covering docs-as-code workflows, information architecture, style guides, and collaborative technical writing.',
    cost: 'Unknown',
    url: 'https://www.writethedocs.org/guide/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 72. Copywriting (2/3 — video-tutorial empty)
  {
    id: 'cat-cp-copyblogger',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Copywriting 101',
    platform: 'Copyblogger',
    helpsLearn:
      'Introductory guide covering headlines, clear value statements, structure, and persuasive editing for web readers.',
    cost: 'Unknown',
    url: 'https://copyblogger.com/copywriting-101/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-cp-nng-reading',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'How Users Read on the Web',
    platform: 'Nielsen Norman Group',
    helpsLearn:
      'Usability research summary explaining scannable web copy, concise phrasing, and formatting that holds reader attention.',
    cost: 'Unknown',
    url: 'https://www.nngroup.com/articles/how-users-read-on-the-web/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 73. Ghostwriting — 0 verified (writersdigest 403, masterclass 403, reedsy redirected to generic blog)

  // 74. Graphic Design (2/3 — video-tutorial empty)
  {
    id: 'cat-gd-gimp-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'GIMP User Manual',
    platform: 'GIMP Project',
    helpsLearn:
      'Official documentation covering layers, masks, selections, color adjustments, and raster image editing workflows.',
    cost: 'Unknown',
    url: 'https://docs.gimp.org/3.2/en/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-gd-inkscape-tutorials',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Inkscape Tutorials',
    platform: 'Inkscape Project',
    helpsLearn:
      'Hands-on beginner tutorials practicing vector shapes, paths, typography, icons, and layout composition.',
    cost: 'Free',
    costNote: 'Page states Inkscape tutorials are free and open.',
    url: 'https://inkscape.org/learn/tutorials/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 75. Content Creation (1/3 — video-tutorial and practice-platform empty)
  {
    id: 'cat-ccr-youtube-creators',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'YouTube for Creators',
    platform: 'YouTube (Google)',
    helpsLearn:
      'Official creator hub covering channel setup, video production basics, audience analytics, and platform policies.',
    cost: 'Unknown',
    url: 'https://www.youtube.com/creators/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 76. Digital Marketing (3/3)
  {
    id: 'cat-dm-seo-guide',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'SEO Starter Guide: The Basics',
    platform: 'Google Search Central',
    helpsLearn:
      'Official introductory guide covering search indexing, page titles, structured content, and organic discoverability basics.',
    cost: 'Unknown',
    url: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=en',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-dm-hubspot-academy',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'HubSpot Academy',
    platform: 'HubSpot',
    helpsLearn:
      'Online video courses covering inbound marketing, content strategy, email campaigns, and digital marketing fundamentals.',
    cost: 'Unknown',
    url: 'https://academy.hubspot.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-dm-google-skillshop',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Google Skillshop',
    platform: 'Google',
    helpsLearn:
      'Official training portal offering self-paced modules covering search ads, analytics, and digital campaign tools.',
    cost: 'Unknown',
    url: 'https://skillshop.withgoogle.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
];
