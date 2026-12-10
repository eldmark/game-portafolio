// Single source of portfolio content. The frontend uses it as offline fallback,
// and the backend seed / content sync write it to the database, so the two can
// no longer drift apart. Every claim here comes from the CV facts file
// (career-agent-mcp/profile.yaml) or the project repositories.
import type { Experience, Project, Skill, Trophy } from './index.js';

/** One themed room per CV version (career-agent-mcp/versions/0x_*). */
export type RoomTheme = 'backend' | 'fullstack' | 'systems' | 'ai' | 'data';

export type ProjectContent = Omit<Project, 'media'> & {
  year: number;
  highlight: string;
  /** Rooms this project is shown in; the first one is its home room. */
  themes: RoomTheme[];
  /** Full demo video hosted elsewhere (YouTube), linked from the card. */
  demoUrl?: string;
  /** Extra screenshots shown in the expanded card, after the thumbnail. */
  gallery?: { src: string; alt: string }[];
};

export type ThemeContent = {
  id: RoomTheme;
  room: string;
  title: string;
  tagline: string;
  accent: string;
  /** Skill lines copied from the matching CV. */
  skills: { label: string; items: string[] }[];
};

export const portfolioThemes: ThemeContent[] = [
  {
    id: 'backend',
    room: 'Server Room',
    title: 'Backend Software Engineer',
    tagline: 'APIs, databases and secure services',
    accent: '#4776BF',
    skills: [
      { label: 'Backend', items: ['Node.js', 'Express', 'FastAPI', 'Laravel', 'Spring Boot', 'Axum', 'REST APIs', 'Microservices', 'Prisma ORM', 'Webhooks'] },
      { label: 'Databases', items: ['PostgreSQL', 'MySQL', 'MariaDB', 'Redis', 'SQLite', 'Cloudflare R2'] },
      { label: 'DevOps & Security', items: ['Docker', 'Git', 'GitHub Actions', 'Google Cloud', 'Vitest', 'Playwright', 'OWASP Top 10', 'JWT', 'RBAC'] },
    ],
  },
  {
    id: 'fullstack',
    room: 'Studio',
    title: 'Full Stack Software Engineer',
    tagline: 'Web architecture, distributed backends and 3D',
    accent: '#FFB55E',
    skills: [
      { label: 'Frontend', items: ['React', 'Next.js', 'Vue 3', 'Three.js', 'React Three Fiber', 'Vite', 'Tailwind CSS', 'TypeScript', 'React Native', 'Kotlin (Jetpack Compose)'] },
      { label: 'Backend', items: ['Node.js', 'Express', 'FastAPI', 'Laravel', 'Spring Boot', 'REST APIs', 'Microservices', 'Prisma ORM'] },
      { label: 'DevOps & Security', items: ['Docker', 'GitHub Actions', 'Vitest', 'Playwright', 'Jest', 'OWASP Top 10', 'JWT', 'RBAC'] },
    ],
  },
  {
    id: 'systems',
    room: 'Workbench',
    title: 'Systems & Performance Engineer',
    tagline: 'Rust, C/C++ and real-time graphics',
    accent: '#AA9278',
    skills: [
      { label: 'Languages', items: ['Rust', 'C++', 'C', 'Python', 'Java', 'TypeScript'] },
      { label: 'Systems & Graphics', items: ['Rayon', 'raylib', 'Multithreading', 'Concurrency', 'Profiling', 'Rasterization', 'Raytracing', 'ARM', 'DMA', 'Assembly', 'Sockets'] },
      { label: 'Tools', items: ['CMake', 'GDB', 'Valgrind', 'Linux', 'Git', 'Docker', 'GitHub Actions'] },
    ],
  },
  {
    id: 'ai',
    room: 'AI Lab',
    title: 'AI & Machine Learning Engineer',
    tagline: 'LLM systems, model training and applied ML',
    accent: '#78AAA9',
    skills: [
      { label: 'LLM & Agents', items: ['MCP', 'Anthropic API', 'OpenAI API', 'Function calling', 'Tool use', 'Embeddings', 'BM25', 'LangChain', 'LangGraph', 'Whisper', 'JSON Schema'] },
      { label: 'Machine Learning', items: ['Python', 'LightGBM', 'scikit-learn', 'Pandas', 'NumPy', 'SHAP', 'Random Forest', 'K-Means', 'Cross-validation', 'EDA'] },
      { label: 'Backend & Cloud', items: ['FastAPI', 'Node.js', 'PostgreSQL', 'SQLite', 'Docker', 'Google Cloud', 'GitHub Actions'] },
    ],
  },
  {
    id: 'data',
    room: 'Data Room',
    title: 'Data & Machine Learning Analyst',
    tagline: 'Python, modeling and data pipelines',
    accent: '#788BAA',
    skills: [
      { label: 'Data & ML', items: ['Python', 'Pandas', 'NumPy', 'scikit-learn', 'LightGBM', 'SHAP', 'Random Forest', 'K-Means', 'Cross-validation', 'EDA', 'ETL', 'Parquet'] },
      { label: 'Analytics', items: ['SQL', 'PostgreSQL', 'MySQL', 'Metabase', 'Excel', 'Grafana'] },
      { label: 'Tools', items: ['FastAPI', 'Docker', 'Git', 'GitHub Actions', 'Google Cloud', 'Linux'] },
    ],
  },
];

export const portfolioProjects: ProjectContent[] = [
  {
    id: 'agrofarm',
    slug: 'agrofarm',
    year: 2026,
    themes: ['ai', 'data', 'backend'],
    title: 'AgroFarm — NASA Space Apps 2026',
    highlight: '95.43% macro F1 on 12,395 leaf images',
    description:
      'Crop growth and rotation simulator for Guatemalan farmers, built by team Quetzpaciales (6 people). I owned the machine learning side.',
    architecture:
      'Python FastAPI services (ml-service, data-service) behind a core API on Google Cloud Run. Data connectors for NASA POWER, CHIRPS, SoilGrids, INSIVUMEH and Planetary Computer NDVI write validated Parquet with manifests.',
    challenges: [
      'Five-class maize-leaf disease classifier (LightGBM): 95.43% macro F1, grouped splits and perceptual hashes to stop leakage between augmented copies',
      'Rainfall baseline with p10–p90 quantiles, validated on held-out whole years including El Niño (ENSO RONI index)',
      'CI metrics gate against a stored baseline and a model registry that refuses to start without a required model',
    ],
    stack: ['Python', 'LightGBM', 'SHAP', 'FastAPI', 'Parquet', 'Docker', 'GitHub Actions'],
    stackReasoning:
      'LightGBM runs on CPU and trains in minutes, which kept the model cheap to serve on Cloud Run; SHAP makes the NDVI outlook explainable to non-experts.',
    githubUrl: 'https://github.com/Quetzpaciales-Space-Apps-Team/agrofarm-analytic',
    liveUrl: 'https://agrofarming.site',
    thumbnail: '/assets/projects/agrofarm-climate.webp',
    gifDemo: null,
    featured: true,
  },
  {
    id: 'bodegas-ecommerce-platform',
    slug: 'bodegas-ecommerce-platform',
    year: 2026,
    themes: ['fullstack', 'backend', 'data'],
    title: 'Bodega de Licores — E-commerce in production',
    highlight: 'Live in production, 3 high-severity vulnerabilities → 0',
    description:
      'E-commerce and reservation platform I architected and operate for a liquor store, with a privacy center and role-based admin.',
    architecture:
      'Vue 3 SPA + Express/TypeScript REST API + PostgreSQL with Prisma, containerized with Docker; CI with Vitest and Playwright on both repositories.',
    challenges: [
      'Real-time checkout validation, inventory locking and multi-tier promotions (3-for-2, bundles, discounts)',
      'Privacy Center: explicit consent tracking, GDPR data export and HMAC IP pseudonymization',
      'Role-based admin with per-role soft deletes and embedded Metabase reports',
    ],
    stack: ['Vue 3', 'TypeScript', 'Express', 'PostgreSQL', 'Prisma', 'Docker', 'Playwright'],
    stackReasoning:
      'Prisma keeps inventory and order writes consistent in one relational model; Playwright guards the checkout flow, which is where money is lost.',
    githubUrl: null,
    // bodegadelicores.app timed out on 2026-12-08; put the link back once it answers.
    liveUrl: null,
    thumbnail: null,
    gifDemo: '/assets/demos/bodegasdelicores.webm',
    featured: true,
  },
  {
    id: 'galaxy-renderer',
    slug: 'galaxy-renderer',
    year: 2026,
    themes: ['systems'],
    title: 'Galaxy — CPU software renderer in Rust',
    highlight: '12.47 ms per frame on 16 threads',
    description:
      'An explorable solar system drawn without a GPU API: I wrote the whole 3D pipeline, then turned it into a playable game with orbits and planetary landing.',
    architecture:
      'From-scratch pipeline (matrices, clipping, z-buffer, tile rasterization, deferred shading) parallelized with Rayon; culling, LOD and adaptive internal resolution. About 16.5k lines with unit and integration tests.',
    challenges: [
      'Tile-based rasterization that scales across threads',
      'Culling, LOD and adaptive resolution to hold frame time',
      'Procedural terrain and landing on planets',
    ],
    stack: ['Rust', 'Rayon', 'raylib'],
    stackReasoning:
      'Rust gives data-race-free parallelism through Rayon, so splitting the frame into tiles across 16 threads stayed safe.',
    githubUrl: 'https://github.com/eldmark/galaxy',
    liveUrl: null,
    thumbnail: '/assets/projects/galaxy.webp',
    gifDemo: '/assets/demos/galaxy.webm',
    demoUrl: 'https://youtu.be/rw9yCg45SD4',
    gallery: [{ src: '/assets/demos/posters/galaxy.webp', alt: 'Approaching Fornax, a lava planet, on autopilot' }],
    featured: true,
  },
  {
    id: 'violethat-raycaster',
    slug: 'violethat-raycaster',
    year: 2026,
    themes: ['systems'],
    title: 'VioletHat — Game Boy Advance raycaster',
    highlight: '83% fewer CPU cycles · 2.6 → 14.9 FPS on hardware',
    description:
      'A textured DDA raycasting engine for real Game Boy Advance hardware, written in C++17 from scratch.',
    architecture:
      'Fixed-point math, DMA transfers and careful placement of hot code and data in IWRAM/EWRAM on an ARM7 CPU without floating point.',
    challenges: [
      'CPU cycles per frame cut from 6.46M to 1.12M',
      'Fixed-point arithmetic instead of floats',
      'Memory placement across IWRAM and EWRAM',
    ],
    stack: ['C++17', 'ARM', 'SDL2'],
    stackReasoning:
      'C++17 compiles to tight ARM code while keeping types and templates; SDL2 gives a desktop build for faster iteration.',
    githubUrl: 'https://github.com/eldmark/gba_raycaster',
    liveUrl: null,
    thumbnail: '/assets/projects/violethat.webp',
    gifDemo: null,
    demoUrl: 'https://youtu.be/6PK_r0pvREs',
    gallery: [
      { src: '/assets/projects/violethat-title.webp', alt: 'VioletHat title screen: infiltration protocol, file 3' },
      { src: '/assets/projects/violethat-guardian.webp', alt: 'A guardian enemy in a textured corridor' },
    ],
    featured: true,
  },
  {
    id: 'brain-lab',
    slug: 'brain-lab',
    year: 2026,
    themes: ['ai', 'backend', 'data'],
    title: 'Brain Lab — memory engine for AI agents',
    highlight: 'Hybrid search (BM25 + vectors) served over MCP',
    description:
      'An ETL pipeline for multi-provider conversation logs and a hybrid retrieval engine that AI agents query through a Model Context Protocol server.',
    architecture:
      'Python ETL into SQLite; BM25 plus dense vector similarity ranked together; exposed as MCP tools with scoped context packs.',
    challenges: [
      'Normalizing logs from several AI providers',
      'Blending keyword and semantic ranking',
      'Scoping what each agent is allowed to read',
    ],
    stack: ['Python', 'SQLite', 'Embeddings', 'BM25', 'MCP'],
    stackReasoning:
      'SQLite keeps the whole index in one portable file; BM25 catches rare exact words that embeddings miss.',
    githubUrl: null,
    liveUrl: null,
    thumbnail: null,
    gifDemo: null,
    featured: true,
  },
  {
    id: 'barber-shop-management-system',
    slug: 'barber-shop-management-system',
    year: 2025,
    themes: ['fullstack', 'backend'],
    title: 'Barber Shop Management System',
    highlight: 'Reporting with CTEs, triggers and stored procedures',
    description:
      'Full-stack system for appointments, inventory and services with JWT authentication, role-based access and real-time reservations.',
    architecture: 'React SPA + Bun/ElysiaJS API + PostgreSQL with Prisma.',
    challenges: [
      'Reservation workflow',
      'Advanced SQL reporting with CTEs',
      'Database triggers and stored procedures',
    ],
    stack: ['React', 'TypeScript', 'Bun', 'ElysiaJS', 'PostgreSQL', 'Prisma', 'Docker'],
    stackReasoning:
      'Bun and Elysia keep the API fast and small; PostgreSQL features carry the business rules.',
    githubUrl: 'https://github.com/eldmark/db_barbershop.git',
    liveUrl: null,
    thumbnail: null,
    gifDemo: '/assets/demos/barbershop.webm',
    featured: true,
  },
  {
    id: 'batz',
    slug: 'batz',
    year: 2026,
    themes: ['ai', 'fullstack'],
    title: 'Bat’z — first-order logic lab',
    highlight: 'Two proof engines, cross-checked',
    description:
      'A browser lab for first-order logic (bat’z means “thread” in K’iche’): it evaluates formulas on finite models and explains each step, searches for proofs, and shows a verified countermodel when a conclusion does not follow. Team of three; I wrote most of the commits.',
    architecture:
      'Python standard library only: a local HTTP server and a plain HTML/CSS/JS interface. Proofs are shown in Fitch notation and compared between a natural-deduction engine and a resolution engine; guided explanations use a 3D avatar with an espeak-ng voice. Ships as a Docker image and a public demo.',
    challenges: [
      'Comparing natural deduction against resolution so the interface can say whether both engines agree',
      'Finding and verifying small countermodels when a conclusion does not follow',
      'Python 3.10 compatibility checked by parsing every module with ast.parse(feature_version=(3, 10))',
    ],
    stack: ['Python', 'JavaScript', 'HTML', 'CSS', 'Docker'],
    stackReasoning:
      'Standard library only, so anyone can run it with nothing but Python; the Docker image bundles espeak-ng for the voice.',
    githubUrl: 'https://github.com/eldmark/batz',
    liveUrl: 'https://batz.onrender.com/',
    thumbnail: null,
    gifDemo: null,
    featured: false,
  },
  {
    id: 'jobout',
    slug: 'jobout',
    year: 2026,
    themes: ['backend', 'fullstack'],
    title: 'JobOut — job-readiness platform',
    highlight: 'One Rust service holds all personal data',
    description:
      'A platform to prepare for and land a job: find offers, practice with AI recruiters that have personality and memory, improve the CV and get scored feedback. Entrepreneurship course project, in progress.',
    architecture:
      'Separate repositories under a written contract: a Rust core API (Axum, SeaORM, PostgreSQL) is the only service with database access and owns all PII (auth, profiles, CVs, applications, interview sessions, scores); a Next.js web app that persists nothing; a planned Python FastAPI interview service without database access.',
    challenges: [
      'Keeping personally identifiable data behind one service and one database',
      'Docs-first rules shared by people and coding agents across repositories',
      'One command (make dev) to run frontend and backend together',
    ],
    stack: ['Rust', 'Axum', 'SeaORM', 'PostgreSQL', 'Next.js', 'Docker'],
    stackReasoning:
      'Rust with SeaORM gives typed queries at the one boundary that holds sensitive data, so the web layer can stay stateless.',
    githubUrl: 'https://github.com/eldmark/jobout-docs',
    liveUrl: null,
    thumbnail: null,
    gifDemo: null,
    featured: false,
  },
  {
    id: 'skyblock-raytracer',
    slug: 'skyblock-raytracer',
    year: 2026,
    themes: ['systems'],
    title: 'SkyBlock — multithreaded raytracer',
    highlight: '92.94 → 18.01 ms per frame · 8.11× on 16 threads',
    description:
      'A Minecraft-style floating-island diorama rendered entirely on the CPU, with a day and night cycle. The biggest win came from skipping shadow rays on faces that point away from the light.',
    architecture:
      'Hand-written engine: vector math, a PNG/DEFLATE codec for textures, Perlin/fBm noise, voxel DDA traversal and a multithreaded tile scheduler; 900×600 on 8 physical cores.',
    challenges: ['Shadow-ray culling', 'Voxel DDA traversal', 'Thread scaling measurement'],
    stack: ['Rust', 'Raytracing', 'Multithreading'],
    stackReasoning: 'Rust makes per-thread work safe without locks on the frame buffer.',
    githubUrl: 'https://github.com/eldmark/minecraft_skyblock',
    liveUrl: null,
    thumbnail: '/assets/projects/skyblock-gate.webp',
    gifDemo: null,
    demoUrl: 'https://youtu.be/bf6qNXO35Dc',
    gallery: [
      { src: '/assets/projects/skyblock-overview.webp', alt: 'The three floating islands at midday' },
      { src: '/assets/projects/skyblock-dragon.webp', alt: 'The dragon head on top of the castle' },
      { src: '/assets/projects/skyblock-night.webp', alt: 'The same diorama at midnight, lit by torches' },
    ],
    featured: false,
  },
  {
    id: 'career-agent-mcp',
    slug: 'career-agent-mcp',
    year: 2026,
    themes: ['ai'],
    title: 'Career Agent MCP',
    highlight: 'ATS audit and one-page LaTeX CVs from one facts file',
    description:
      'An MCP server that audits job posts for ATS fit, tailors LaTeX CVs and lints them against a single verified facts file.',
    architecture: 'Python MCP server + LaTeX templates; a lint step rejects any claim not in the facts file.',
    challenges: ['Anti-hallucination lint', 'Prompt-injection screening of scraped job posts'],
    stack: ['Python', 'MCP', 'LaTeX'],
    stackReasoning: 'MCP lets any agent call the same tools; LaTeX keeps the CV pixel-stable.',
    githubUrl: 'https://github.com/eldmark/career-agent-mcp',
    liveUrl: null,
    thumbnail: null,
    gifDemo: null,
    featured: false,
  },
  {
    id: 'skills-3d',
    slug: 'skills-3d',
    year: 2026,
    themes: ['fullstack', 'ai'],
    title: 'skills-3d — agent skills for 3D landings',
    highlight: 'Drives a local ComfyUI over HTTP',
    description:
      'Installable agent skills that generate textures, labels, backgrounds and image-to-3D through ComfyUI and guide building 3D landings with Three.js.',
    architecture: 'Claude Code skills calling the ComfyUI HTTP API, handing assets to Blender and Three.js.',
    challenges: ['Workflow orchestration over HTTP', 'Blender → web asset handoff'],
    stack: ['Claude Code', 'ComfyUI', 'Blender', 'Three.js'],
    stackReasoning: 'Skills package repeatable know-how an agent loads only when needed.',
    githubUrl: null,
    liveUrl: null,
    thumbnail: null,
    gifDemo: null,
    featured: false,
  },
  {
    id: 'ai-labor-market-model',
    slug: 'ai-labor-market-model',
    year: 2026,
    themes: ['data', 'ai'],
    title: 'AI Job Automation Risk — EDA and risk classification',
    highlight: '91.4% accuracy, 0.92 recall on high-risk jobs after removing target leakage',
    description:
      'Team project (3 people) on 15,000 job records to find what drives AI replacement risk. Our first model scored 94.4%; we traced it to leaked columns and rebuilt it.',
    architecture:
      'One Jupyter pipeline: EDA and IQR outlier removal, one-hot encoding and scaling. K-Means segmentation, then a decision tree and a scikit-learn random forest pipeline with stratified split and 5-fold CV.',
    challenges: [
      'ai_replacement_score (0.96 correlation with the target) was giving the answer away; dropped it and reran every model',
      'K-Means without automation variables gave weak clusters (silhouette 0.05), so they serve as risk profiles cross-checked against the tree',
      'Honest random forest: ROC-AUC 0.81 and CV F1 0.59, a more conservative estimate than the tree',
    ],
    stack: ['Python', 'Pandas', 'scikit-learn', 'seaborn', 'Jupyter'],
    stackReasoning:
      'scikit-learn Pipelines keep preprocessing inside cross-validation so no test data leaks in. A depth-5 tree stays readable enough to explain to non-technical people.',
    githubUrl: 'https://github.com/eldmark/ai-job-automation-risk',
    liveUrl: null,
    thumbnail: '/assets/projects/ai-job-automation-risk.webp',
    gifDemo: null,
    featured: false,
  },
  {
    id: 'equa-notepad',
    slug: 'equa-notepad',
    year: 2025,
    themes: ['fullstack'],
    title: 'Equa Notepad — Android',
    highlight: 'Offline-first sync with Supabase',
    description:
      'Android app for organizing math formulas and notes with cloud sync and AI-generated practice exercises.',
    architecture: 'Jetpack Compose + ViewModel + Room, synced with Supabase (auth, database, realtime) and Google sign-in.',
    challenges: ['Offline synchronization', 'Realtime updates', 'AI API integration'],
    stack: ['Kotlin', 'Jetpack Compose', 'Supabase', 'Room'],
    stackReasoning: 'Room keeps notes available offline; Supabase adds auth and realtime without a custom server.',
    githubUrl: 'https://github.com/angcoder-c/equa-notepad-plats',
    liveUrl: null,
    thumbnail: null,
    gifDemo: '/assets/demos/equa-notepad-plats.mp4',
    featured: false,
  },
  {
    id: 'trash-detection-api',
    slug: 'trash-detection-api',
    year: 2025,
    themes: ['backend', 'ai'],
    title: 'Trash Detection API',
    highlight: 'Waste heatmaps from photos',
    description: 'AI-powered waste analysis that turns photos into GeoJSON heatmaps.',
    architecture: 'Express + TypeScript + Prisma + Turso + Claude Sonnet + Cloudinary.',
    challenges: ['Image analysis with an LLM', 'Heatmap generation', 'GeoJSON support'],
    stack: ['Express', 'TypeScript', 'Prisma', 'Turso', 'Claude Sonnet'],
    stackReasoning: 'Turso is an edge SQLite that keeps reads cheap and close to users.',
    githubUrl: 'https://github.com/eldmark/backend-ecoscan.git',
    liveUrl: null,
    thumbnail: null,
    gifDemo: '/assets/demos/trashclient.webm',
    featured: false,
  },
  {
    id: 'food-recommendation-platform',
    slug: 'food-recommendation-platform',
    year: 2025,
    themes: ['data', 'fullstack'],
    title: 'Food Recommendation Platform',
    highlight: 'Graph-based collaborative filtering',
    description: 'Recommendation system for food and recipes modeled as a graph.',
    architecture: 'Next.js + TypeScript + Neo4j + Cypher.',
    challenges: ['Collaborative filtering', 'Graph modeling'],
    stack: ['Next.js', 'TypeScript', 'Neo4j'],
    stackReasoning: 'Recommendations are relationships, which is what a graph database is built for.',
    githubUrl: 'https://github.com/angcoder-c/food-recommendations-p2.git',
    liveUrl: null,
    thumbnail: null,
    gifDemo: '/assets/demos/food-recomendation.webm',
    featured: false,
  },
  {
    id: 'scholarship-hours-platform',
    slug: 'scholarship-hours-platform',
    year: 2025,
    themes: ['fullstack', 'backend'],
    title: 'Scholarship Hours Platform',
    highlight: 'Mobile client + Spring Boot services',
    description: 'Platform to track scholarship working hours with a mobile client and Dockerized services.',
    architecture: 'React Native (Expo) + Spring Boot REST API + MariaDB, each service in its own container.',
    challenges: ['Distributed services', 'Authentication flows', 'Docker orchestration'],
    stack: ['React Native', 'Spring Boot', 'MariaDB', 'Docker'],
    stackReasoning: 'Spring Boot gives a structured backend; React Native covers both phones.',
    githubUrl: 'https://github.com/eldmark/Scholarship-Hours.git',
    liveUrl: null,
    thumbnail: null,
    gifDemo: '/assets/demos/scholarshiphours.webm',
    featured: false,
  },
  {
    id: 'lisp-interpreter',
    slug: 'lisp-interpreter',
    year: 2025,
    themes: ['systems'],
    title: 'Lisp Interpreter',
    highlight: 'Tokenizer → AST → recursive evaluator',
    description: 'A Lisp-style interpreter in Java with recursion, user-defined functions and an execution context.',
    architecture: 'Lexer, parser, evaluator and execution context as separate modules.',
    challenges: ['Recursive evaluation', 'AST parsing', 'Execution context handling'],
    stack: ['Java'],
    stackReasoning: 'Java’s types make the parser/evaluator boundaries explicit.',
    githubUrl: 'https://github.com/eldmark/Proyect-Lisp-interpeter.git',
    liveUrl: null,
    thumbnail: null,
    gifDemo: '/assets/demos/lisp-interpeter.webm',
    featured: false,
  },
  {
    id: 'movie-blog-spa',
    slug: 'movie-blog-spa',
    year: 2025,
    themes: ['fullstack'],
    title: 'Movie Blog SPA',
    highlight: 'Favorites, search history, dark mode',
    description: 'Movie platform with routing, persistence, favorites, search history and dark mode.',
    architecture: 'React Router + Context API SPA with a small SQLite backend, Dockerized.',
    challenges: ['Global state', 'Persistence sync', 'Routing'],
    stack: ['React', 'Vite', 'SQLite', 'Docker'],
    stackReasoning: 'Context API is enough for this size of state.',
    githubUrl: null,
    liveUrl: null,
    thumbnail: null,
    gifDemo: '/assets/demos/movies-catalog.webm',
    featured: false,
  },
  {
    id: 'http-server-go',
    slug: 'http-server-go',
    year: 2025,
    themes: ['systems', 'backend'],
    title: 'HTTP Server in Go',
    highlight: 'No frameworks: routing and parsing by hand',
    description: 'An HTTP server written without frameworks to understand the request flow at a low level.',
    architecture: 'Manual routing, request parsing and response writing on top of TCP.',
    challenges: ['Manual routing', 'HTTP parsing'],
    stack: ['Go'],
    stackReasoning: 'Go’s standard library exposes networking without hiding it.',
    githubUrl: 'https://github.com/eldmark/go-http',
    liveUrl: null,
    thumbnail: null,
    gifDemo: null,
    featured: false,
  },
];

export const portfolioExperiences: Experience[] = [
  {
    id: 'experience-aws-sbg',
    company: 'AWS Student Builder Group — Universidad del Valle de Guatemala',
    role: 'AWS SBG Leader',
    description: 'Leading the AWS Student Builder Group (SBG) at UVG, the campus community for students who build on AWS.',
    startDate: '2026-12-01T00:00:00.000Z',
    endDate: null,
    technologies: ['AWS', 'Cloud', 'Community leadership'],
  },
  {
    id: 'experience-softlogic',
    company: 'Softlogic S.A.',
    role: 'Full Stack Software Engineer',
    description:
      'Built an AI microservice for LLM orchestration that cut token use by an estimated 30% (prompt structuring, response caching, schema enforcement). Migrated legacy Laravel 5 / Vue 2 services to Laravel 11, Vue 3, Vite and Vitest, integrated several payment gateways, and led OWASP Top 10 fixes (SQL injection, XSS, strict CSP).',
    startDate: '2026-06-01T00:00:00.000Z',
    endDate: null,
    technologies: ['Laravel', 'Vue 3', 'PHP', 'MySQL', 'LLM APIs', 'Stripe', 'Vitest'],
  },
  {
    id: 'experience-freelance',
    company: 'Freelance — Bodega de Licores & web platforms',
    role: 'Full Stack Software Engineer',
    description:
      'Architected and operate bodegadelicores.app: e-commerce and reservations with inventory locking, promotions, a privacy center and role-based admin. Secure backend work with JWT, OAuth2, RBAC and refresh tokens.',
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: null,
    technologies: ['Node.js', 'TypeScript', 'Express', 'PostgreSQL', 'Prisma', 'Docker'],
  },
  {
    id: 'experience-uvg-oop',
    company: 'Universidad del Valle de Guatemala',
    role: 'Teaching Assistant — Object-Oriented Programming',
    description:
      'Helped students with classes, inheritance, interfaces and the structure of their course projects, and reviewed their code.',
    startDate: '2026-06-01T00:00:00.000Z',
    endDate: '2026-11-30T00:00:00.000Z',
    technologies: ['Object-Oriented Programming', 'Code Review'],
  },
  {
    id: 'experience-uvg-microprocessors',
    company: 'Universidad del Valle de Guatemala',
    role: 'Teaching Assistant — Microprocessor Programming',
    description:
      'Supported students with hardware/software automation, concurrency, parallel processing and electronic system diagrams.',
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2026-06-01T00:00:00.000Z',
    technologies: ['C', 'Concurrency', 'Parallel Processing', 'Embedded Systems'],
  },
  {
    id: 'experience-uvg-algorithms',
    company: 'Universidad del Valle de Guatemala',
    role: 'Teaching Assistant — Algorithms & Data Structures',
    description:
      'Mentored 40+ students a week in algorithms, data structures and software design, reviewing code for clarity, memory safety and efficiency.',
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2026-06-01T00:00:00.000Z',
    technologies: ['Java', 'Python', 'Algorithms', 'Data Structures'],
  },
  {
    id: 'experience-freelance-jr',
    company: 'Freelance / Contract',
    role: 'Software Developer Jr',
    description:
      'Node.js and TypeScript backend services, relational queries, Jest tests for key features, Docker deployments and React components.',
    startDate: '2024-12-01T00:00:00.000Z',
    endDate: '2025-05-01T00:00:00.000Z',
    technologies: ['Node.js', 'TypeScript', 'Jest', 'Docker', 'React'],
  },
];

// Grouped the way the recruiter page and the bookshelf overlay read them:
// one row per area, `appliedIn` lists the concrete tools.
export const portfolioSkills: Skill[] = [
  {
    id: 'skill-languages',
    name: 'Languages',
    category: 'Languages',
    level: 5,
    reasoning: 'Daily drivers first; systems languages for performance work.',
    appliedIn: ['TypeScript', 'JavaScript', 'Python', 'PHP', 'Java', 'Kotlin', 'Rust', 'C++', 'C', 'Go', 'SQL'],
  },
  {
    id: 'skill-backend',
    name: 'Backend & APIs',
    category: 'Backend',
    level: 5,
    reasoning: 'REST APIs, webhooks, payment integrations and transactional systems in production.',
    appliedIn: ['Node.js', 'Express', 'Laravel', 'FastAPI', 'Spring Boot', 'Elysia', 'Axum', 'SeaORM', 'REST', 'Microservices', 'Webhooks', 'Stripe'],
  },
  {
    id: 'skill-ai-ml',
    name: 'AI & Machine Learning',
    category: 'AI / ML',
    level: 4,
    reasoning: 'LLM services with schema validation and caching; classical ML with leakage-safe evaluation.',
    appliedIn: ['MCP', 'Anthropic API', 'OpenAI API', 'Function calling', 'Tool use', 'LangChain', 'LangGraph', 'Whisper', 'Embeddings', 'BM25', 'JSON Schema', 'LightGBM', 'SHAP', 'scikit-learn', 'Random Forest', 'K-Means'],
  },
  {
    id: 'skill-frontend',
    name: 'Frontend',
    category: 'Frontend',
    level: 4,
    reasoning: 'Product UIs and 3D scenes; Vue at work, React for side projects.',
    appliedIn: ['Vue 3', 'React', 'Next.js', 'Three.js', 'React Three Fiber', 'Vite', 'Tailwind', 'React Native', 'Kotlin (Jetpack Compose)', 'Figma'],
  },
  {
    id: 'skill-data',
    name: 'Databases',
    category: 'Data',
    level: 4,
    reasoning: 'Relational modeling first, with the right specialized store when it fits.',
    appliedIn: ['PostgreSQL', 'MySQL', 'MariaDB', 'SQLite', 'Redis', 'Neo4j', 'Prisma', 'Parquet'],
  },
  {
    id: 'skill-analytics',
    name: 'Data & Analytics',
    category: 'Analytics',
    level: 4,
    reasoning: 'From raw sources to a decision: ETL into Parquet, EDA, validated models and dashboards.',
    appliedIn: ['Pandas', 'NumPy', 'EDA', 'Cross-validation', 'ETL', 'Parquet', 'SQL', 'Metabase', 'Grafana', 'Excel'],
  },
  {
    id: 'skill-systems',
    name: 'Systems & Performance',
    category: 'Systems',
    level: 4,
    reasoning: 'Profiling-driven work: multithreaded renderers, fixed-point math, memory placement.',
    appliedIn: ['Rayon', 'raylib', 'Concurrency', 'Rasterization', 'Raytracing', 'ARM', 'DMA', 'Assembly', 'Sockets', 'Profiling', 'CMake', 'GDB', 'Valgrind'],
  },
  {
    id: 'skill-delivery',
    name: 'Delivery & Security',
    category: 'DevOps',
    level: 4,
    reasoning: 'CI gates, containers and OWASP fixes are part of shipping, not an afterthought.',
    appliedIn: ['Docker', 'GitHub Actions', 'Nginx', 'Linux', 'Google Cloud', 'AWS', 'Cloudflare', 'Grafana', 'JWT', 'OAuth2', 'RBAC', 'OWASP', 'Vitest', 'Jest', 'Playwright', 'Postman', 'Agile / Scrum'],
  },
];

// Achievements shown on the trophy shelf. Dates of technical milestones are the date the
// repository reached them (last push of the measured version).
/** A trophy plus the projects that earned it, shown when it is picked on the shelf. */
export type TrophyContent = Trophy & { projects?: string[] };

export const portfolioTrophies: TrophyContent[] = [
  {
    id: 'trophy-aws-sbg-leader',
    title: 'AWS Student Builder Group Leader',
    description: 'Leading the AWS Student Builder Group (SBG) at Universidad del Valle de Guatemala.',
    icon: 'Users',
    category: 'Leadership',
    dateEarned: '2026-12-01T00:00:00.000Z',
    proofUrl: null,
  },
  {
    id: 'trophy-space-apps-2026',
    projects: ['agrofarm'],
    title: 'NASA Space Apps 2026 — team Quetzpaciales',
    description:
      'Shipped AgroFarm with a six-person team: I owned the ML side, including a maize-leaf disease classifier at 95.43% macro F1.',
    icon: 'Rocket',
    category: 'Hackathon',
    dateEarned: '2026-11-15T00:00:00.000Z',
    proofUrl: 'https://agrofarming.site',
  },
  {
    id: 'trophy-galaxy-frame-time',
    projects: ['galaxy-renderer'],
    title: 'A solar system at 12.47 ms per frame, no GPU',
    description: 'Galaxy, my CPU software renderer in Rust, holds 12.47 ms per frame on 16 threads with culling and LOD.',
    icon: 'Cpu',
    category: 'Technical',
    dateEarned: '2026-11-18T00:00:00.000Z',
    proofUrl: 'https://github.com/eldmark/galaxy',
  },
  {
    id: 'trophy-violethat-cycles',
    projects: ['violethat-raycaster'],
    title: '83% fewer CPU cycles on a Game Boy Advance',
    description: 'Cut VioletHat’s cycles per frame from 6.46M to 1.12M (2.6 → 14.9 FPS) with fixed-point math and memory placement.',
    icon: 'Gamepad2',
    category: 'Technical',
    dateEarned: '2026-08-24T00:00:00.000Z',
    proofUrl: 'https://github.com/eldmark/gba_raycaster',
  },
  {
    id: 'trophy-softlogic',
    title: 'Full Stack Engineer at Softlogic',
    description: 'Joined Softlogic, where an AI microservice I built cut LLM token use by an estimated 30% in production.',
    icon: 'Briefcase',
    category: 'Career',
    dateEarned: '2026-06-01T00:00:00.000Z',
    proofUrl: null,
  },
  {
    id: 'trophy-first-deploy',
    title: 'First Production Deployment',
    description: 'Shipped this interactive portfolio room to a live server with Docker and GitHub Actions.',
    icon: 'Rocket',
    category: 'Infrastructure',
    dateEarned: '2026-06-01T00:00:00.000Z',
    proofUrl: 'https://marcodiaz.me',
  },
  {
    id: 'trophy-teaching-assistant',
    title: 'Teaching Assistant x3',
    description:
      'TA at UVG for three courses: Algorithms & Data Structures and Microprocessor Programming (Jan–Jun 2026), then Object-Oriented Programming (Jun–Nov 2026).',
    icon: 'GraduationCap',
    category: 'Academic',
    dateEarned: '2026-01-15T00:00:00.000Z',
    proofUrl: null,
  },
  {
    id: 'trophy-lisp-interpreter',
    projects: ['lisp-interpreter'],
    title: 'Built a Working Lisp Interpreter',
    description: 'A Lisp interpreter in Java with its own lexer, parser and recursive evaluator.',
    icon: 'Code',
    category: 'Technical',
    dateEarned: '2025-12-31T00:00:00.000Z',
    proofUrl: 'https://github.com/eldmark/Proyect-Lisp-interpeter',
  },
  {
    id: 'trophy-first-freelance',
    projects: ['bodegas-ecommerce-platform'],
    title: 'First Freelance Contract Delivered',
    description: 'Delivered a production backend with REST APIs, PostgreSQL and a Dockerized deployment for a freelance client.',
    icon: 'Briefcase',
    category: 'Career',
    dateEarned: '2025-05-01T00:00:00.000Z',
    proofUrl: null,
  },
];
