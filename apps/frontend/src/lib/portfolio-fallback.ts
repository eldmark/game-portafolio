import { portfolioExperiences, portfolioProjects, portfolioSkills, portfolioTrophies } from '@portfolio/shared';
import type { DevlogEntry, Experience, Goal, Post, Project, Skill, Trophy } from '@portfolio/shared';

export const fallbackProjects: Project[] = portfolioProjects.map(
  ({ year: _year, highlight: _highlight, themes: _themes, demoUrl: _demoUrl, gallery: _gallery, ...project }) => ({ ...project, media: [] }),
);

export const fallbackSkills: Skill[] = portfolioSkills;

export const fallbackExperiences: Experience[] = portfolioExperiences;

export const aboutProfile = {
  name: 'Marco Alejandro Díaz Castañeda',
  email: 'marcoalejandro.diazcastaneda@gmail.com',
  role: 'Full Stack Software Engineer at Softlogic',
  location: 'Guatemala · remote-friendly',
  summary:
    'I build production web systems and AI services, and I like going down to the metal: a software renderer in Rust, a raycaster for the Game Boy Advance, the machine learning behind a NASA Space Apps project.',
  direction:
    'I want to join a team where backend reliability, careful UI and clear technical reasoning matter as much as shipping.',
  contact:
    'GitHub: https://github.com/eldmark | LinkedIn: https://www.linkedin.com/in/marco-diaz21/ | Email: marcoalejandro.diazcastaneda@gmail.com',
  github: 'https://github.com/eldmark',
  linkedin: 'https://www.linkedin.com/in/marco-diaz21/',
};

/** Spanish overlay for aboutProfile; the other fields (name, links) do not change. */
export const aboutProfileEs: Partial<typeof aboutProfile> = {
  role: 'Ingeniero de Software Full Stack en Softlogic',
  location: 'Guatemala · abierto a trabajo remoto',
  summary:
    'Construyo sistemas web de producción y servicios de IA, y me gusta bajar hasta el metal: un renderizador por software en Rust, un raycaster para el Game Boy Advance, el machine learning detrás de un proyecto de NASA Space Apps.',
  direction:
    'Quiero unirme a un equipo donde la confiabilidad del backend, una interfaz cuidada y un razonamiento técnico claro importen tanto como entregar.',
};

export const futureIdeasEs = [
  'Explorar microservicios con Go y Kubernetes.',
  'Profundizar en WebGL y shaders 3D avanzados.',
  'Implementar pipelines de CI/CD para despliegues automáticos.',
  'Contribuir a proyectos de código abierto del ecosistema de Node.js.',
];

export const futureIdeas = [
  'Exploring Microservices with Go and Kubernetes.',
  'Diving deeper into WebGL and advanced 3D shaders.',
  'Implementing CI/CD pipelines for automated deployments.',
  'Contributing to open-source projects in the Node.js ecosystem.',
];

export const fallbackTrophies: Trophy[] = portfolioTrophies;

export const goalsEs: Record<string, { title: string; description: string }> = {
  'goal-ship-portfolio': {
    title: 'Publicar el portafolio interactivo',
    description:
      'Desplegar el cuarto 3D del portafolio en un servidor de producción con contratos tipados, CI/CD y analítica.',
  },
  'goal-open-source': {
    title: 'Contribuir a un proyecto de código abierto',
    description:
      'Lograr que me acepten un pull request en un proyecto con más de 1k estrellas del ecosistema de Node.js.',
  },
  'goal-go-microservices': {
    title: 'Construir un proyecto personal de microservicios en Go',
    description:
      'Diseñar y publicar un sistema distribuido pequeño con servicios en Go, colas de mensajes y Kubernetes.',
  },
  'goal-cloud-cert': {
    title: 'Obtener una certificación en la nube',
    description:
      'Aprobar el examen AWS Solutions Architect Associate para respaldar mi experiencia en infraestructura.',
  },
};

export const goalCategoriesEs: Record<string, string> = {
  Technical: 'Técnica',
  'Open Source': 'Código abierto',
  Career: 'Carrera',
};

export const postsEs: Record<string, { title: string; body: string }> = {
  'post-building-this-room': {
    title: 'Cómo construir un portafolio por el que puedes caminar',
    body: [
      '# Cómo construir un portafolio por el que puedes caminar',
      '',
      'La mayoría de los portafolios son una página para hacer scroll. Yo quería que el mío se sintiera como un **lugar**: un cuarto acogedor de desarrollador donde cada objeto cuenta una parte de la historia.',
      '',
      '## El stack',
      '',
      '- React Three Fiber para la escena 3D',
      '- Zustand para el estado del juego (posición del jugador, paneles, cuartos)',
      '- Express + Prisma + PostgreSQL detrás de una API REST tipada',
      '',
      'Todo es un monorepo con un paquete de esquemas `zod` compartido, así el frontend y el backend nunca discrepan sobre las formas de los datos.',
      '',
      '## Lo que aprendí',
      '',
      'Mantener la escena liviana importa más que hacerla bonita. Geometría simple de cajas con *buena iluminación* le gana a los modelos pesados siempre.',
    ].join('\n'),
  },
  'post-multi-room-refactor': {
    title: 'De un cuarto a cinco: un refactor guiado por un registro',
    body: [
      '# De un cuarto a cinco',
      '',
      'La escena original tenía cada objeto interactivo escrito a mano. Agregar un segundo cuarto significó refactorizar hacia un **registro central de cuartos**.',
      '',
      '## El patrón del registro',
      '',
      'Cada cuarto es solo datos: punto de aparición, límites, colisiones, objetos y puertas.',
      '',
      '```ts',
      'export const rooms: Record<RoomId, RoomDefinition> = {',
      '  main: { id: "main", doors: [...], objects: [...] },',
      '  goals: { ... },',
      '};',
      '```',
      '',
      'El componente de la escena dibuja el cuarto al que apunte el store. Las puertas son solo interactivos que llaman a `setRoom(targetRoom)`.',
      '',
      'Ahora un cuarto nuevo cuesta una entrada de datos, no una reescritura.',
    ].join('\n'),
  },
  'post-production-lessons': {
    title: 'Lecciones de desplegar en un servidor pequeño',
    body: [
      '# Lecciones de desplegar en un servidor pequeño',
      '',
      'Este portafolio corre en una VM con recursos limitados. Algunas cosas que ayudaron:',
      '',
      '1. Cargar con lazy-load la escena 3D pesada y los paneles con `React.lazy`',
      '2. Poner límites de memoria de Docker por servicio',
      '3. Servir datos de respaldo cuando la API está caída, para que el sitio *nunca se vea roto*',
      '',
      'El patrón de respaldo es simple: mostrar de inmediato los datos locales y cambiarlos por los de la API en vivo cuando la petición responda.',
      '',
      'Mira el despliegue en [el sitio en vivo](http://34.71.234.176.sslip.io/#/).',
    ].join('\n'),
  },
};

export const fallbackGoals: Goal[] = [
  {
    id: 'goal-ship-portfolio',
    title: 'Ship the interactive portfolio',
    description:
      'Deploy the 3D portfolio room to a production server with typed contracts, CI/CD, and analytics.',
    category: 'Technical',
    status: 'done',
    targetDate: '2026-06-01T00:00:00.000Z',
    orderIndex: 0,
    trophyId: 'trophy-first-deploy',
  },
  {
    id: 'goal-open-source',
    title: 'Contribute to an open-source project',
    description: 'Land a merged pull request in a project with 1k+ stars in the Node.js ecosystem.',
    category: 'Open Source',
    status: 'in_progress',
    targetDate: '2026-12-31T00:00:00.000Z',
    orderIndex: 0,
    trophyId: null,
  },
  {
    id: 'goal-go-microservices',
    title: 'Build a microservices side project in Go',
    description:
      'Design and ship a small distributed system with Go services, message queues, and Kubernetes.',
    category: 'Technical',
    status: 'planned',
    targetDate: null,
    orderIndex: 0,
    trophyId: null,
  },
  {
    id: 'goal-cloud-cert',
    title: 'Earn a cloud certification',
    description:
      'Pass the AWS Solutions Architect Associate exam to back up infrastructure experience.',
    category: 'Career',
    status: 'planned',
    targetDate: '2027-06-30T00:00:00.000Z',
    orderIndex: 1,
    trophyId: null,
  },
];

export const fallbackPosts: Post[] = [
  {
    id: 'post-building-this-room',
    title: 'Building a Portfolio You Can Walk Around In',
    slug: 'building-a-portfolio-you-can-walk-around-in',
    body: [
      '# Building a Portfolio You Can Walk Around In',
      '',
      'Most portfolios are a scrolling page. I wanted mine to feel like a **place**: a cozy developer room where every object tells part of the story.',
      '',
      '## The stack',
      '',
      '- React Three Fiber for the 3D scene',
      '- Zustand for game state (player position, overlays, rooms)',
      '- Express + Prisma + PostgreSQL behind a typed REST API',
      '',
      'The whole thing is a monorepo with a shared `zod` schema package, so the frontend and backend never disagree about shapes.',
      '',
      '## What I learned',
      '',
      'Keeping the scene cheap matters more than making it pretty. Simple box geometry with *good lighting* beats heavy models every time.',
    ].join('\n'),
    projectId: null,
    publishedAt: '2026-05-20T00:00:00.000Z',
  },
  {
    id: 'post-multi-room-refactor',
    title: 'From One Room to Five: A Registry-Driven Refactor',
    slug: 'from-one-room-to-five',
    body: [
      '# From One Room to Five',
      '',
      'The original scene hardcoded every interactable. Adding a second room meant a refactor into a **central room registry**.',
      '',
      '## The registry pattern',
      '',
      'Each room is plain data: spawn point, bounds, colliders, objects, and doors.',
      '',
      '```ts',
      'export const rooms: Record<RoomId, RoomDefinition> = {',
      '  main: { id: "main", doors: [...], objects: [...] },',
      '  goals: { ... },',
      '};',
      '```',
      '',
      'The scene component renders whatever room the store points at. Doors are just interactables that call `setRoom(targetRoom)`.',
      '',
      'New rooms now cost a data entry, not a rewrite.',
    ].join('\n'),
    projectId: null,
    publishedAt: '2026-06-05T00:00:00.000Z',
  },
  {
    id: 'post-production-lessons',
    title: 'Lessons From Deploying on a Tiny Server',
    slug: 'lessons-from-deploying-on-a-tiny-server',
    body: [
      '# Lessons From Deploying on a Tiny Server',
      '',
      'This portfolio runs on a resource-constrained VM. Some things that helped:',
      '',
      '1. Lazy-load the heavy 3D scene and overlays with `React.lazy`',
      '2. Cap Docker memory limits per service',
      '3. Serve fallback seed data when the API is down, so the site *never looks broken*',
      '',
      'The fallback pattern is simple: render seeded local data immediately, then swap in live API data when the fetch resolves.',
      '',
      'See the deployment at [the live site](http://34.71.234.176.sslip.io/#/).',
    ].join('\n'),
    projectId: null,
    publishedAt: '2026-06-08T00:00:00.000Z',
  },
];

export const fallbackDevlog: DevlogEntry[] = [
  {
    id: 'devlog-portfolio-rooms',
    repo: 'eldmark/game-portafolio',
    branch: 'main',
    commitSha: '6db2b12',
    commitUrl: 'https://github.com/eldmark/game-portafolio/commit/6db2b12',
    message: 'Landed a batch of 3 changes in game-portafolio.',
    commitCount: 3,
    createdAt: '2026-06-09T16:20:00.000Z',
  },
  {
    id: 'devlog-portfolio-email',
    repo: 'eldmark/game-portafolio',
    branch: 'main',
    commitSha: '8441771',
    commitUrl: 'https://github.com/eldmark/game-portafolio/commit/8441771',
    message: 'Shipped a small update to game-portafolio.',
    commitCount: 1,
    createdAt: '2026-06-06T11:05:00.000Z',
  },
  {
    id: 'devlog-barbershop',
    repo: 'eldmark/db_barbershop',
    branch: 'main',
    commitSha: 'a1b2c3d',
    commitUrl: 'https://github.com/eldmark/db_barbershop/commits/main',
    message: 'Made progress on db_barbershop.',
    commitCount: 1,
    createdAt: '2026-06-02T09:40:00.000Z',
  },
  {
    id: 'devlog-ecoscan',
    repo: 'eldmark/backend-ecoscan',
    branch: 'main',
    commitSha: 'e4f5a6b',
    commitUrl: 'https://github.com/eldmark/backend-ecoscan/commits/main',
    message: 'Cranked out 5 commits for backend-ecoscan.',
    commitCount: 5,
    createdAt: '2026-05-28T19:55:00.000Z',
  },
];
