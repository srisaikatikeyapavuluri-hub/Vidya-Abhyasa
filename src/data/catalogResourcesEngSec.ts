import type { LearningResource } from '../types';

/**
 * Verified shared catalog resources for pending topics 27–49:
 * Engineering, Robotics & Physics (12) and Cybersecurity & Power Systems (11).
 * Every URL below was directly fetched and verified HTTP 200 on 2026-12-26.
 * Cost is marked 'Free' only when explicitly confirmed on the destination page; otherwise 'Unknown'.
 * Third-party courses, videos, and practice platforms are flagged isThirdParty: true.
 */
export const CATALOG_RESOURCES_ENG_SEC: LearningResource[] = [
  // 27. Robotics (3/3)
  {
    id: 'cat-rob-ros2-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'ROS 2 Documentation (Jazzy)',
    platform: 'ROS 2 (Open Robotics)',
    helpsLearn:
      'Official documentation covering nodes, topics, services, TF transforms, and building modular robotics software.',
    cost: 'Unknown',
    url: 'https://docs.ros.org/en/jazzy/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-rob-mit-212',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Introduction to Robotics (2.12, Fall 2005)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course materials covering kinematics, dynamics, actuators, sensing, and feedback control in robotic systems.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/2-12-introduction-to-robotics-fall-2005/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-rob-gazebo-docs',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Gazebo Simulator Documentation',
    platform: 'Open Robotics (Gazebo)',
    helpsLearn:
      'Official documentation and guides for simulating robot physics, sensors, and 3D environments before deploying to hardware.',
    cost: 'Unknown',
    url: 'https://gazebosim.org/docs/latest/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 28. Mobile Robotics (1/3 — video-tutorial and practice-platform empty)
  {
    id: 'cat-mrob-nav2-github',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Nav2 — ROS 2 Navigation Framework',
    platform: 'Open Navigation (GitHub)',
    helpsLearn:
      'Official open-source repository for mobile robot path planning, localization, obstacle avoidance, and autonomous navigation.',
    cost: 'Unknown',
    url: 'https://github.com/ros-navigation/navigation2',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 29. Robotics Vision (1/3 — video-tutorial and practice-platform empty)
  {
    id: 'cat-rvis-open3d',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Open3D — 3D Data Processing Library',
    platform: 'Intel ISL (GitHub)',
    helpsLearn:
      'Open-source library repository for point clouds, meshes, depth reconstruction, and 3D perception used in robotics vision.',
    cost: 'Unknown',
    url: 'https://github.com/isl-org/Open3D',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 30. Control Systems (3/3)
  {
    id: 'cat-ctrl-mit-6241j',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Dynamic Systems and Control (6.241J, Spring 2011)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course materials covering state-space models, stability, controllability, observability, and feedback design.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-241j-dynamic-systems-and-control-spring-2011/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-ctrl-mit-2004',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Dynamics and Control II (2.004, Spring 2008)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Lecture materials covering system response, block diagrams, PID controllers, frequency response, and feedback stability.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/2-004-dynamics-and-control-ii-spring-2008/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-ctrl-python-control',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Python Control Systems Library',
    platform: 'python-control',
    helpsLearn:
      'Official documentation and examples for modeling transfer functions, step responses, Bode plots, and controllers in Python.',
    cost: 'Unknown',
    url: 'https://python-control.readthedocs.io/en/latest/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 31. Modelling & Simulation (2/3 — practice-platform empty)
  {
    id: 'cat-ms-simpy-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'SimPy Documentation',
    platform: 'SimPy',
    helpsLearn:
      'Official documentation for process-based discrete-event simulation modeling queues, resources, and workflows in Python.',
    cost: 'Unknown',
    url: 'https://simpy.readthedocs.io/en/latest/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-ms-mit-60002',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Introduction to Computational Thinking and Data Science (6.0002)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Course materials introducing Monte Carlo simulation, random walks, optimization, and modelling real-world systems in Python.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-0002-introduction-to-computational-thinking-and-data-science-fall-2016/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 32. Computational Mechanics (2/3 — practice-platform empty)
  {
    id: 'cat-cm-fenicsx-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'FEniCSx Documentation',
    platform: 'FEniCS Project',
    helpsLearn:
      'Official documentation hub for solving continuum mechanics and partial differential equation models with finite elements.',
    cost: 'Unknown',
    url: 'https://docs.fenicsproject.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-cm-mit-2092',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Finite Element Analysis of Solids and Fluids I (2.092)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Course materials covering variational formulations and finite element analysis applied to solid and fluid mechanics.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/2-092-finite-element-analysis-of-solids-and-fluids-i-fall-2009/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 33. Finite Element Method (FEM) (3/3)
  {
    id: 'cat-fem-dolfinx-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'DOLFINx Python Documentation',
    platform: 'FEniCS Project',
    helpsLearn:
      'Official Python API and guide for assembling meshes, function spaces, boundary conditions, and finite element solvers.',
    cost: 'Unknown',
    url: 'https://docs.fenicsproject.org/dolfinx/main/python/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-fem-mit-2094',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Finite Element Analysis of Solids and Fluids II (2.094)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Graduate-level course materials extending finite element methods to nonlinear solids, dynamics, and fluid mechanics.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/2-094-finite-element-analysis-of-solids-and-fluids-ii-spring-2011/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-fem-dealii-tutorials',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'deal.II Tutorial Programs',
    platform: 'deal.II Project',
    helpsLearn:
      'Step-by-step coded tutorial programs demonstrating mesh refinement, weak forms, and solvers in finite element C++.',
    cost: 'Unknown',
    url: 'https://dealii.org/current/doxygen/deal.II/Tutorial.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 34. Computational Fluid Dynamics (CFD) (3/3)
  {
    id: 'cat-cfd-openfoam-guide',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'OpenFOAM User Guide',
    platform: 'OpenFOAM (OpenCFD)',
    helpsLearn:
      'Official manual covering case setup, meshing, boundary conditions, turbulence models, and running fluid simulations.',
    cost: 'Unknown',
    url: 'https://www.openfoam.com/documentation/user-guide',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-cfd-python-notebooks',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'CFD Python: 12 Steps to Navier-Stokes (Notebooks)',
    platform: 'Lorena Barba Group (GitHub)',
    helpsLearn:
      'Step-by-step Jupyter notebook sequence teaching finite differences and building toward 2D Navier-Stokes fluid flow simulations.',
    cost: 'Unknown',
    url: 'https://github.com/barbagroup/CFDPython',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-cfd-su2-tutorials',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'SU2 Tutorial Collection',
    platform: 'SU2 Foundation',
    helpsLearn:
      'Hands-on worked simulation tutorials covering aerodynamics, compressible flow, and CFD solver configuration.',
    cost: 'Unknown',
    url: 'https://su2code.github.io/tutorials/home/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 35. Electrical Engineering (2/3 — official-docs empty; AllAboutCircuits returned 403)
  {
    id: 'cat-ee-mit-6002',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Circuits and Electronics (6.002, Spring 2007)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Classic university course covering lumped circuit abstraction, Kirchhoff laws, resistors, capacitors, inductors, and op-amps.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-ee-falstad',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Falstad Circuit Simulator',
    platform: 'Paul Falstad',
    helpsLearn:
      'Interactive browser-based circuit simulator for building schematics and observing voltage and current waveforms live.',
    cost: 'Unknown',
    url: 'https://www.falstad.com/circuit/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 36. Electronics (3/3)
  {
    id: 'cat-el-sparkfun-tutorials',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'SparkFun Learn Tutorials',
    platform: 'SparkFun Electronics',
    helpsLearn:
      'Beginner-friendly written guides covering basic components, soldering, breadboarding, sensors, and microcontrollers.',
    cost: 'Unknown',
    url: 'https://learn.sparkfun.com/tutorials',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-el-mit-6012',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Microelectronic Devices and Circuits (6.012, Fall 2009)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Course materials covering diodes, MOSFETs, BJTs, small-signal analysis, and electronic amplifier circuits.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-012-microelectronic-devices-and-circuits-fall-2009/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-el-tinkercad',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Tinkercad Circuits',
    platform: 'Autodesk (Tinkercad)',
    helpsLearn:
      'Browser simulator for breadboarding electronics circuits, testing LEDs/sensors, and simulating basic microcontroller code.',
    cost: 'Unknown',
    url: 'https://www.tinkercad.com/circuits',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 37. Signal Processing (3/3)
  {
    id: 'cat-sp-scipy-signal',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'SciPy Signal Processing (scipy.signal)',
    platform: 'SciPy',
    helpsLearn:
      'Official Python library documentation covering filtering, convolution, spectral analysis, wavelets, and window functions.',
    cost: 'Unknown',
    url: 'https://docs.scipy.org/doc/scipy/reference/signal.html',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-sp-mit-6003',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Signals and Systems (6.003, Fall 2011)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course materials covering Fourier series, Fourier/Laplace/Z transforms, sampling, and linear time-invariant systems.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-sp-dspguide',
    activityIds: [],
    resourceType: 'practice-platform',
    title: "The Scientist and Engineer's Guide to Digital Signal Processing",
    platform: 'Steven W. Smith',
    helpsLearn:
      'Complete online reference book explaining digital filtering, convolution, FFTs, and practical DSP algorithms in plain language.',
    cost: 'Unknown',
    url: 'https://www.dspguide.com/pdfbook.htm',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 38. Communication Systems (2/3 — official-docs empty; GNU Radio wiki returned 403)
  {
    id: 'cat-comm-mit-602',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Introduction to EECS II: Digital Communication Systems (6.02)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Course materials covering source coding, error correction, modulation, channels, and digital communication fundamentals.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-02-introduction-to-eecs-ii-digital-communication-systems-fall-2012/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-comm-pysdr',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'PySDR: A Guide to SDR and DSP using Python',
    platform: 'Marc Lichtman',
    helpsLearn:
      'Hands-on Python textbook introducing sampling, modulation, IQ signals, filters, and software-defined radio experiments.',
    cost: 'Free',
    costNote: 'Site describes the online guide as free.',
    url: 'https://pysdr.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 39. Cryptography (3/3)
  {
    id: 'cat-cry-pyca-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'pyca/cryptography Documentation',
    platform: 'Python Cryptographic Authority',
    helpsLearn:
      'Official documentation covering symmetric encryption, hashing, key derivation, signatures, and safe cryptographic recipes in Python.',
    cost: 'Unknown',
    url: 'https://cryptography.io/en/latest/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-cry-boneh-shoup',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'A Graduate Course in Applied Cryptography',
    platform: 'Dan Boneh & Victor Shoup (Stanford)',
    helpsLearn:
      'Author-published textbook site covering block ciphers, authenticated encryption, public-key cryptography, and protocols.',
    cost: 'Unknown',
    url: 'https://crypto.stanford.edu/~dabo/cryptobook/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-cry-cryptohack',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'CryptoHack',
    platform: 'CryptoHack',
    helpsLearn:
      'Interactive puzzle platform for practicing modular arithmetic, symmetric ciphers, RSA, elliptic curves, and crypto attacks.',
    cost: 'Free',
    costNote: 'Page title explicitly states it is a free platform for learning cryptography.',
    url: 'https://cryptohack.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 40. Network Security (3/3)
  {
    id: 'cat-ns-owasp-wstg',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'OWASP Web Security Testing Guide',
    platform: 'OWASP Foundation',
    helpsLearn:
      'Community-maintained security reference detailing systematic testing methodology for network-facing web applications.',
    cost: 'Unknown',
    url: 'https://owasp.org/projects/web-security-testing-guide',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-ns-mit-6858',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Computer Systems Security (6.858, Fall 2014)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course materials covering threat models, isolation, network protocols, web security, and authentication.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-858-computer-systems-security-fall-2014/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-ns-overthewire',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'OverTheWire Wargames',
    platform: 'OverTheWire',
    helpsLearn:
      'Hands-on command-line security challenges (including Bandit) for practicing Linux, networking, and defensive security fundamentals.',
    cost: 'Unknown',
    url: 'https://overthewire.org/wargames/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 41. Intrusion Detection & Prevention (2/3 — video-tutorial empty)
  {
    id: 'cat-ids-suricata-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Suricata User Guide',
    platform: 'OISF (Suricata)',
    helpsLearn:
      'Official documentation covering network traffic inspection, IDS/IPS rules, alerting, and log analysis with Suricata.',
    cost: 'Unknown',
    url: 'https://docs.suricata.io/en/latest/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-ids-zeek-docs',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Book of Zeek (Zeek Documentation)',
    platform: 'Zeek Project',
    helpsLearn:
      'Official guide for deploying and scripting Zeek to monitor network traffic, analyze protocols, and detect anomalous behavior.',
    cost: 'Unknown',
    url: 'https://docs.zeek.org/en/master/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 42. Software Vulnerability Analysis (2/3 — video-tutorial empty)
  {
    id: 'cat-sva-owasp-top10',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'OWASP Top 10',
    platform: 'OWASP Foundation',
    helpsLearn:
      'Widely referenced awareness document outlining the most critical categories of software and web security risks.',
    cost: 'Unknown',
    url: 'https://owasp.org/projects/top-ten',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-sva-portswigger',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'PortSwigger Web Security Academy',
    platform: 'PortSwigger',
    helpsLearn:
      'Interactive hands-on vulnerability labs covering injection, authentication flaws, access control, and web exploitation defensively.',
    cost: 'Free',
    costNote: 'Page title explicitly states it provides free online training.',
    url: 'https://portswigger.net/web-security',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 43. Digital Forensics (2/3 — video-tutorial empty)
  {
    id: 'cat-df-autopsy-docs',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Autopsy Digital Forensics',
    platform: 'Sleuth Kit Labs',
    helpsLearn:
      'Official home and documentation hub for an open-source digital forensics platform analyzing disk images and artifacts.',
    cost: 'Free',
    costNote: 'Page notes the Autopsy open-source forensics tool is free.',
    url: 'https://www.autopsy.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-df-volatility3',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'Volatility 3 (Memory Forensics Framework)',
    platform: 'Volatility Foundation (GitHub)',
    helpsLearn:
      'Open-source framework repository for extracting and inspecting runtime artifacts from memory dumps.',
    cost: 'Unknown',
    url: 'https://github.com/volatilityfoundation/volatility3',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 44. Distributed Systems Security (3/3)
  {
    id: 'cat-dss-nist-csf',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'NIST Cybersecurity Framework (CSF)',
    platform: 'NIST',
    helpsLearn:
      'Official framework outlining core risk management functions—govern, identify, protect, detect, respond, and recover.',
    cost: 'Unknown',
    url: 'https://www.nist.gov/cyberframework',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-dss-mit-65840',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Distributed Systems (6.5840, Spring 2026)',
    platform: 'MIT PDOS',
    helpsLearn:
      'Course site with schedule, papers, and labs covering fault tolerance, consensus, replication, and distributed systems fundamentals.',
    cost: 'Unknown',
    url: 'https://pdos.csail.mit.edu/6.824/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-dss-owasp-cheatsheets',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'OWASP Cheat Sheet Series',
    platform: 'OWASP Foundation',
    helpsLearn:
      'Concise defensive engineering checklists covering authentication, session handling, APIs, microservices, and transport security.',
    cost: 'Unknown',
    url: 'https://cheatsheetseries.owasp.org/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 45. Power Systems (2/3 — practice-platform empty)
  {
    id: 'cat-pw-pandapower',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'pandapower Documentation',
    platform: 'pandapower',
    helpsLearn:
      'Official Python documentation for modeling power grids, running load-flow analyses, optimal power flow, and state estimation.',
    cost: 'Unknown',
    url: 'https://pandapower.readthedocs.io/en/latest/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-pw-mit-6061',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Introduction to Electric Power Systems (6.061, Spring 2011)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'University course materials covering three-phase circuits, transformers, power flow, generators, and grid stability basics.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/6-061-introduction-to-electric-power-systems-spring-2011/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 46. Smart Grids (2/3 — video-tutorial empty)
  {
    id: 'cat-sg-doe-smart-grid',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Grid Modernization and the Smart Grid',
    platform: 'U.S. Department of Energy',
    helpsLearn:
      'Official overview explaining smart grid architecture, digital sensors, demand response, and grid resilience.',
    cost: 'Unknown',
    url: 'https://www.energy.gov/oe/grid-modernization-and-smart-grid',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
  {
    id: 'cat-sg-pypsa',
    activityIds: [],
    resourceType: 'practice-platform',
    title: 'PyPSA Documentation (Python for Power System Analysis)',
    platform: 'PyPSA',
    helpsLearn:
      'Open-source modeling toolbox documentation for simulating modern power networks with storage and variable renewable generation.',
    cost: 'Unknown',
    url: 'https://docs.pypsa.org/latest/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 47. Microgrids (1/3 — video-tutorial and practice-platform empty)
  {
    id: 'cat-mg-opendss',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Introduction to OpenDSS',
    platform: 'EPRI',
    helpsLearn:
      'Official open-source distribution system simulator documentation used for modeling distributed energy resources and microgrids.',
    cost: 'Unknown',
    url: 'https://opendss.epri.com/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },

  // 48. Renewable Energy (2/3 — official-docs and practice-platform split carefully)
  {
    id: 'cat-re-mit-22081j',
    activityIds: [],
    resourceType: 'video-tutorial',
    title: 'Introduction to Sustainable Energy (22.081J, Fall 2010)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Course materials surveying energy demand, solar, wind, hydro, storage, and sustainability trade-offs.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/22-081j-introduction-to-sustainable-energy-fall-2010/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },
  {
    id: 'cat-re-mit-2627',
    activityIds: [],
    resourceType: 'official-docs',
    title: 'Fundamentals of Photovoltaics (2.627, Fall 2013)',
    platform: 'MIT OpenCourseWare',
    helpsLearn:
      'Technical course notes and readings covering solar cell physics, efficiency limits, and photovoltaic system fundamentals.',
    cost: 'Unknown',
    url: 'https://ocw.mit.edu/courses/2-627-fundamentals-of-photovoltaics-fall-2013/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: true,
  },

  // 49. Energy Management (1/3 — video-tutorial and practice-platform empty; ISO/IEA/EPA returned 403/404)
  {
    id: 'cat-em-doe-50001-ready',
    activityIds: [],
    resourceType: 'official-docs',
    title: '50001 Ready Navigator',
    platform: 'U.S. DOE / Lawrence Berkeley National Lab',
    helpsLearn:
      'Official step-by-step online guide aligned with ISO 50001 tasks for planning, monitoring, and improving energy management.',
    cost: 'Unknown',
    url: 'https://navigator.lbl.gov/',
    lastVerifiedDate: '2026-12-26',
    isThirdParty: false,
  },
];
