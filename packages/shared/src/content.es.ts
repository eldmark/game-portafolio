// Spanish (Latin American) overlay for the portfolio content in content.ts.
// Keyed by stable ids / slugs; any missing field falls back to the English text.
// Technology names, metrics and proper nouns stay unchanged.

export type ProjectEs = Partial<{
  title: string;
  highlight: string;
  description: string;
  architecture: string;
  challenges: string[];
  stackReasoning: string;
  /** Alt texts of the gallery images, by index. */
  gallery: string[];
}>;

export type ThemeEs = Partial<{
  room: string;
  title: string;
  tagline: string;
  /** Labels of the skill lines, by index. */
  skills: { label: string }[];
}>;

export type SkillEs = Partial<{ name: string; reasoning: string }>;
export type TrophyEs = Partial<{ title: string; description: string }>;
export type ExperienceEs = Partial<{ role: string; description: string }>;

export const themesEs: Record<string, ThemeEs> = {
  backend: {
    room: 'Sala de servidores',
    title: 'Ingeniero de Software Backend',
    tagline: 'APIs, bases de datos y servicios seguros',
    skills: [{ label: 'Backend' }, { label: 'Bases de datos' }, { label: 'DevOps y seguridad' }],
  },
  fullstack: {
    room: 'Estudio',
    title: 'Ingeniero de Software Full Stack',
    tagline: 'Arquitectura web, backends distribuidos y 3D',
    skills: [{ label: 'Frontend' }, { label: 'Backend' }, { label: 'DevOps y seguridad' }],
  },
  systems: {
    room: 'Banco de trabajo',
    title: 'Ingeniero de Sistemas y Rendimiento',
    tagline: 'Rust, C/C++ y gráficos en tiempo real',
    skills: [{ label: 'Lenguajes' }, { label: 'Sistemas y gráficos' }, { label: 'Herramientas' }],
  },
  ai: {
    room: 'Laboratorio de IA',
    title: 'Ingeniero de IA y Machine Learning',
    tagline: 'Sistemas con LLM, entrenamiento de modelos y ML aplicado',
    skills: [{ label: 'LLM y agentes' }, { label: 'Machine Learning' }, { label: 'Backend y nube' }],
  },
  data: {
    room: 'Sala de datos',
    title: 'Analista de Datos y Machine Learning',
    tagline: 'Python, modelado y pipelines de datos',
    skills: [{ label: 'Datos y ML' }, { label: 'Analítica' }, { label: 'Herramientas' }],
  },
};

export const projectsEs: Record<string, ProjectEs> = {
  agrofarm: {
    title: 'AgroFarm — NASA Space Apps 2026',
    highlight: '95.43% de F1 macro en 12,395 imágenes de hojas',
    description:
      'Simulador de crecimiento y rotación de cultivos para agricultores guatemaltecos, hecho por el equipo Quetzpaciales (6 personas). Yo me encargué de la parte de machine learning.',
    architecture:
      'Servicios Python FastAPI (ml-service, data-service) detrás de una API central en Google Cloud Run. Los conectores de datos de NASA POWER, CHIRPS, SoilGrids, INSIVUMEH y NDVI de Planetary Computer escriben Parquet validado con manifiestos.',
    challenges: [
      'Clasificador de enfermedades de hoja de maíz en cinco clases (LightGBM): 95.43% de F1 macro, con particiones agrupadas y hashes perceptuales para evitar fuga de datos entre copias aumentadas',
      'Línea base de lluvia con cuantiles p10–p90, validada con años completos reservados, incluido El Niño (índice ENSO RONI)',
      'Compuerta de métricas en CI contra una línea base guardada y un registro de modelos que se niega a arrancar si falta un modelo requerido',
    ],
    stackReasoning:
      'LightGBM corre en CPU y entrena en minutos, lo que mantuvo barato servir el modelo en Cloud Run; SHAP hace que el pronóstico de NDVI se pueda explicar a quien no es experto.',
  },
  'bodegas-ecommerce-platform': {
    title: 'Bodega de Licores — E-commerce en producción',
    highlight: 'En producción, de 3 vulnerabilidades graves a 0',
    description:
      'Plataforma de e-commerce y reservaciones que diseñé y opero para una licorería, con centro de privacidad y panel de administración por roles.',
    architecture:
      'SPA en Vue 3 + API REST en Express/TypeScript + PostgreSQL con Prisma, en contenedores Docker; CI con Vitest y Playwright en ambos repositorios.',
    challenges: [
      'Validación del pago en tiempo real, bloqueo de inventario y promociones por niveles (3x2, combos, descuentos)',
      'Centro de privacidad: registro explícito de consentimiento, exportación de datos GDPR y seudonimización de IP con HMAC',
      'Panel por roles con borrado lógico por rol y reportes de Metabase incrustados',
    ],
    stackReasoning:
      'Prisma mantiene consistentes las escrituras de inventario y pedidos en un solo modelo relacional; Playwright protege el flujo de pago, que es donde se pierde el dinero.',
  },
  'galaxy-renderer': {
    title: 'Galaxy — renderizador por software en CPU hecho en Rust',
    highlight: '12.47 ms por cuadro en 16 hilos',
    description:
      'Un sistema solar explorable dibujado sin ninguna API de GPU: escribí todo el pipeline 3D y luego lo convertí en un juego con órbitas y aterrizaje en planetas.',
    architecture:
      'Pipeline desde cero (matrices, recorte, z-buffer, rasterización por mosaicos, sombreado diferido) paralelizado con Rayon; culling, LOD y resolución interna adaptativa. Unas 16.5k líneas con pruebas unitarias y de integración.',
    challenges: [
      'Rasterización por mosaicos que escala entre hilos',
      'Culling, LOD y resolución adaptativa para sostener el tiempo por cuadro',
      'Terreno procedural y aterrizaje en planetas',
    ],
    stackReasoning:
      'Rust da paralelismo libre de carreras de datos con Rayon, así que dividir el cuadro en mosaicos entre 16 hilos se mantuvo seguro.',
    gallery: ['Acercándonos a Fornax, un planeta de lava, en piloto automático'],
  },
  'violethat-raycaster': {
    title: 'VioletHat — raycaster para Game Boy Advance',
    highlight: '83% menos ciclos de CPU · de 2.6 a 14.9 FPS en hardware real',
    description:
      'Un motor de raycasting DDA con texturas para hardware real de Game Boy Advance, escrito desde cero en C++17.',
    architecture:
      'Matemática de punto fijo, transferencias DMA y colocación cuidadosa del código y los datos críticos en IWRAM/EWRAM, en una CPU ARM7 sin punto flotante.',
    challenges: [
      'Ciclos de CPU por cuadro reducidos de 6.46M a 1.12M',
      'Aritmética de punto fijo en lugar de flotantes',
      'Colocación de memoria entre IWRAM y EWRAM',
    ],
    stackReasoning:
      'C++17 compila a código ARM compacto sin perder tipos ni plantillas; SDL2 da una versión de escritorio para iterar más rápido.',
    gallery: [
      'Pantalla de título de VioletHat: protocolo de infiltración, archivo 3',
      'Un enemigo guardián en un pasillo con texturas',
    ],
  },
  'brain-lab': {
    title: 'Brain Lab — motor de memoria para agentes de IA',
    highlight: 'Búsqueda híbrida (BM25 + vectores) servida por MCP',
    description:
      'Un pipeline ETL para registros de conversaciones de varios proveedores y un motor de recuperación híbrido que los agentes de IA consultan a través de un servidor Model Context Protocol.',
    architecture:
      'ETL en Python hacia SQLite; BM25 y similitud de vectores densos ordenados en conjunto; expuesto como herramientas MCP con paquetes de contexto acotados.',
    challenges: [
      'Normalizar registros de varios proveedores de IA',
      'Combinar el ranking por palabras clave con el semántico',
      'Delimitar qué puede leer cada agente',
    ],
    stackReasoning:
      'SQLite deja todo el índice en un solo archivo portátil; BM25 atrapa palabras exactas poco comunes que los embeddings pasan por alto.',
  },
  'barber-shop-management-system': {
    title: 'Sistema de administración de barbería',
    highlight: 'Reportes con CTEs, triggers y procedimientos almacenados',
    description:
      'Sistema full stack de citas, inventario y servicios con autenticación JWT, acceso por roles y reservaciones en tiempo real.',
    architecture: 'SPA en React + API en Bun/ElysiaJS + PostgreSQL con Prisma.',
    challenges: [
      'Flujo de reservaciones',
      'Reportes SQL avanzados con CTEs',
      'Triggers y procedimientos almacenados en la base de datos',
    ],
    stackReasoning:
      'Bun y Elysia mantienen la API rápida y pequeña; las funciones de PostgreSQL llevan las reglas de negocio.',
  },
  batz: {
    title: 'Bat’z — laboratorio de lógica de primer orden',
    highlight: 'Dos motores de demostración, verificados entre sí',
    description:
      'Un laboratorio en el navegador para lógica de primer orden (bat’z significa “hilo” en k’iche’): evalúa fórmulas en modelos finitos y explica cada paso, busca demostraciones y muestra un contramodelo verificado cuando la conclusión no se sigue. Equipo de tres; yo escribí la mayoría de los commits.',
    architecture:
      'Solo biblioteca estándar de Python: un servidor HTTP local y una interfaz simple en HTML/CSS/JS. Las demostraciones se muestran en notación Fitch y se comparan entre un motor de deducción natural y uno de resolución; las explicaciones guiadas usan un avatar 3D con voz de espeak-ng. Se entrega como imagen Docker y demo pública.',
    challenges: [
      'Comparar deducción natural contra resolución para que la interfaz diga si ambos motores coinciden',
      'Encontrar y verificar contramodelos pequeños cuando la conclusión no se sigue',
      'Compatibilidad con Python 3.10 comprobada parseando cada módulo con ast.parse(feature_version=(3, 10))',
    ],
    stackReasoning:
      'Solo biblioteca estándar, así que cualquiera puede correrlo con nada más que Python; la imagen Docker incluye espeak-ng para la voz.',
  },
  jobout: {
    title: 'JobOut — plataforma para conseguir empleo',
    highlight: 'Un solo servicio en Rust guarda todos los datos personales',
    description:
      'Una plataforma para prepararte y conseguir trabajo: encuentra ofertas, practica con reclutadores de IA que tienen personalidad y memoria, mejora el CV y recibe retroalimentación con puntaje. Proyecto del curso de emprendimiento, en progreso.',
    architecture:
      'Repositorios separados bajo un contrato escrito: una API central en Rust (Axum, SeaORM, PostgreSQL) es el único servicio con acceso a la base de datos y dueño de todos los datos personales (autenticación, perfiles, CVs, postulaciones, sesiones de entrevista, puntajes); una app web en Next.js que no guarda nada; y un servicio de entrevistas en Python FastAPI, planeado, sin acceso a la base de datos.',
    challenges: [
      'Mantener los datos personales identificables detrás de un solo servicio y una sola base de datos',
      'Reglas con la documentación primero, compartidas entre personas y agentes de código en todos los repositorios',
      'Un solo comando (make dev) para correr frontend y backend juntos',
    ],
    stackReasoning:
      'Rust con SeaORM da consultas tipadas en la única frontera que guarda datos sensibles, así la capa web puede quedarse sin estado.',
  },
  'skyblock-raytracer': {
    title: 'SkyBlock — raytracer multihilo',
    highlight: 'De 92.94 a 18.01 ms por cuadro · 8.11× en 16 hilos',
    description:
      'Un diorama de islas flotantes al estilo Minecraft renderizado por completo en CPU, con ciclo de día y noche. La mayor mejora vino de omitir los rayos de sombra en las caras que apuntan lejos de la luz.',
    architecture:
      'Motor escrito a mano: matemática vectorial, un códec PNG/DEFLATE para las texturas, ruido Perlin/fBm, recorrido DDA de vóxeles y un planificador de mosaicos multihilo; 900×600 en 8 núcleos físicos.',
    challenges: ['Descarte de rayos de sombra', 'Recorrido DDA de vóxeles', 'Medición del escalado por hilos'],
    stackReasoning: 'Rust hace seguro el trabajo por hilo sin candados sobre el frame buffer.',
    gallery: [
      'Las tres islas flotantes al mediodía',
      'La cabeza del dragón encima del castillo',
      'El mismo diorama a medianoche, iluminado con antorchas',
    ],
  },
  'career-agent-mcp': {
    title: 'Career Agent MCP',
    highlight: 'Auditoría ATS y CVs de una página en LaTeX desde un solo archivo de hechos',
    description:
      'Un servidor MCP que audita ofertas de trabajo para ver su compatibilidad con ATS, adapta CVs en LaTeX y los revisa contra un único archivo de hechos verificados.',
    architecture:
      'Servidor MCP en Python + plantillas LaTeX; un paso de lint rechaza cualquier afirmación que no esté en el archivo de hechos.',
    challenges: ['Lint contra alucinaciones', 'Filtrado de inyección de prompts en ofertas extraídas de la web'],
    stackReasoning: 'MCP deja que cualquier agente llame las mismas herramientas; LaTeX mantiene el CV estable al píxel.',
  },
  'skills-3d': {
    title: 'skills-3d — skills de agente para landings 3D',
    highlight: 'Controla un ComfyUI local por HTTP',
    description:
      'Skills de agente instalables que generan texturas, etiquetas, fondos e imagen a 3D con ComfyUI, y guían la construcción de landings 3D con Three.js.',
    architecture:
      'Skills de Claude Code que llaman a la API HTTP de ComfyUI y pasan los assets a Blender y Three.js.',
    challenges: ['Orquestación de flujos de trabajo por HTTP', 'Traspaso de assets de Blender a la web'],
    stackReasoning: 'Las skills empaquetan conocimiento repetible que el agente carga solo cuando lo necesita.',
  },
  'ai-labor-market-model': {
    title: 'Riesgo de automatización de empleos por IA — EDA y clasificación de riesgo',
    highlight: '91.4% de exactitud y 0.92 de recall en empleos de alto riesgo tras eliminar la fuga de datos',
    description:
      'Proyecto en equipo (3 personas) sobre 15,000 registros de empleos para encontrar qué impulsa el riesgo de reemplazo por IA. Nuestro primer modelo dio 94.4%; rastreamos el problema hasta columnas con fuga de datos y lo reconstruimos.',
    architecture:
      'Un solo pipeline en Jupyter: EDA y eliminación de valores atípicos por IQR, one-hot encoding y escalado. Segmentación con K-Means, luego un árbol de decisión y un pipeline de random forest en scikit-learn con partición estratificada y CV de 5 folds.',
    challenges: [
      'ai_replacement_score (0.96 de correlación con el objetivo) estaba regalando la respuesta; la quité y volví a correr todos los modelos',
      'K-Means sin las variables de automatización dio clústeres débiles (silueta 0.05), así que sirven como perfiles de riesgo contrastados con el árbol',
      'Random forest honesto: ROC-AUC 0.81 y F1 de CV 0.59, una estimación más conservadora que la del árbol',
    ],
    stackReasoning:
      'Los Pipelines de scikit-learn mantienen el preprocesamiento dentro de la validación cruzada para que no se filtren datos de prueba. Un árbol de profundidad 5 se mantiene lo bastante legible para explicárselo a personas no técnicas.',
  },
  'equa-notepad': {
    title: 'Equa Notepad — Android',
    highlight: 'Sincronización offline-first con Supabase',
    description:
      'App de Android para organizar fórmulas y notas de matemática, con sincronización en la nube y ejercicios de práctica generados con IA.',
    architecture:
      'Jetpack Compose + ViewModel + Room, sincronizado con Supabase (autenticación, base de datos, tiempo real) e inicio de sesión con Google.',
    challenges: ['Sincronización sin conexión', 'Actualizaciones en tiempo real', 'Integración con una API de IA'],
    stackReasoning:
      'Room deja las notas disponibles sin conexión; Supabase agrega autenticación y tiempo real sin un servidor propio.',
  },
  'trash-detection-api': {
    title: 'API de detección de basura',
    highlight: 'Mapas de calor de desechos a partir de fotos',
    description: 'Análisis de desechos con IA que convierte fotos en mapas de calor GeoJSON.',
    architecture: 'Express + TypeScript + Prisma + Turso + Claude Sonnet + Cloudinary.',
    challenges: ['Análisis de imágenes con un LLM', 'Generación de mapas de calor', 'Soporte de GeoJSON'],
    stackReasoning: 'Turso es SQLite en el edge, lo que mantiene las lecturas baratas y cerca de los usuarios.',
  },
  'food-recommendation-platform': {
    title: 'Plataforma de recomendación de comida',
    highlight: 'Filtrado colaborativo basado en grafos',
    description: 'Sistema de recomendación de comida y recetas modelado como un grafo.',
    architecture: 'Next.js + TypeScript + Neo4j + Cypher.',
    challenges: ['Filtrado colaborativo', 'Modelado de grafos'],
    stackReasoning: 'Las recomendaciones son relaciones, que es justo para lo que se hacen las bases de datos de grafos.',
  },
  'scholarship-hours-platform': {
    title: 'Plataforma de horas beca',
    highlight: 'Cliente móvil + servicios en Spring Boot',
    description:
      'Plataforma para llevar el control de las horas de trabajo de becarios, con cliente móvil y servicios en Docker.',
    architecture:
      'React Native (Expo) + API REST en Spring Boot + MariaDB, cada servicio en su propio contenedor.',
    challenges: ['Servicios distribuidos', 'Flujos de autenticación', 'Orquestación con Docker'],
    stackReasoning: 'Spring Boot da un backend estructurado; React Native cubre los dos tipos de teléfono.',
  },
  'lisp-interpreter': {
    title: 'Intérprete de Lisp',
    highlight: 'Tokenizador → AST → evaluador recursivo',
    description:
      'Un intérprete estilo Lisp en Java con recursión, funciones definidas por el usuario y un contexto de ejecución.',
    architecture: 'Lexer, parser, evaluador y contexto de ejecución como módulos separados.',
    challenges: ['Evaluación recursiva', 'Parseo del AST', 'Manejo del contexto de ejecución'],
    stackReasoning: 'Los tipos de Java vuelven explícitos los límites entre el parser y el evaluador.',
  },
  'movie-blog-spa': {
    title: 'SPA de blog de películas',
    highlight: 'Favoritos, historial de búsqueda, modo oscuro',
    description:
      'Plataforma de películas con rutas, persistencia, favoritos, historial de búsqueda y modo oscuro.',
    architecture: 'SPA con React Router + Context API y un pequeño backend en SQLite, en Docker.',
    challenges: ['Estado global', 'Sincronización de la persistencia', 'Enrutamiento'],
    stackReasoning: 'Context API es suficiente para un estado de este tamaño.',
  },
  'http-server-go': {
    title: 'Servidor HTTP en Go',
    highlight: 'Sin frameworks: enrutamiento y parseo a mano',
    description:
      'Un servidor HTTP escrito sin frameworks para entender a bajo nivel cómo fluye una petición.',
    architecture: 'Enrutamiento manual, parseo de peticiones y escritura de respuestas sobre TCP.',
    challenges: ['Enrutamiento manual', 'Parseo de HTTP'],
    stackReasoning: 'La biblioteca estándar de Go expone la red sin esconderla.',
  },
};

export const skillsEs: Record<string, SkillEs> = {
  'skill-languages': {
    name: 'Lenguajes',
    reasoning: 'Primero los de todos los días; lenguajes de sistemas para el trabajo de rendimiento.',
  },
  'skill-backend': {
    name: 'Backend y APIs',
    reasoning: 'APIs REST, webhooks, integraciones de pago y sistemas transaccionales en producción.',
  },
  'skill-ai-ml': {
    name: 'IA y Machine Learning',
    reasoning: 'Servicios con LLM con validación de esquemas y caché; ML clásico con evaluación a prueba de fuga de datos.',
  },
  'skill-frontend': {
    name: 'Frontend',
    reasoning: 'Interfaces de producto y escenas 3D; Vue en el trabajo, React en proyectos personales.',
  },
  'skill-data': {
    name: 'Bases de datos',
    reasoning: 'Primero el modelado relacional, y la base especializada correcta cuando encaja.',
  },
  'skill-analytics': {
    name: 'Datos y analítica',
    reasoning: 'De la fuente cruda a la decisión: ETL a Parquet, EDA, modelos validados y dashboards.',
  },
  'skill-systems': {
    name: 'Sistemas y rendimiento',
    reasoning: 'Trabajo guiado por perfilado: renderizadores multihilo, matemática de punto fijo, colocación de memoria.',
  },
  'skill-delivery': {
    name: 'Entrega y seguridad',
    reasoning: 'Las compuertas de CI, los contenedores y las correcciones de OWASP son parte de entregar, no un añadido.',
  },
};

export const trophiesEs: Record<string, TrophyEs> = {
  'trophy-aws-sbg-leader': {
    title: 'Líder del AWS Student Builder Group',
    description: 'Lidero el AWS Student Builder Group (SBG) en la Universidad del Valle de Guatemala.',
  },
  'trophy-space-apps-2026': {
    title: 'NASA Space Apps 2026 — equipo Quetzpaciales',
    description:
      'Entregamos AgroFarm con un equipo de seis personas: yo me encargué del ML, incluido un clasificador de enfermedades de hoja de maíz con 95.43% de F1 macro.',
  },
  'trophy-galaxy-frame-time': {
    title: 'Un sistema solar a 12.47 ms por cuadro, sin GPU',
    description:
      'Galaxy, mi renderizador por software en CPU hecho en Rust, sostiene 12.47 ms por cuadro en 16 hilos con culling y LOD.',
  },
  'trophy-violethat-cycles': {
    title: '83% menos ciclos de CPU en un Game Boy Advance',
    description:
      'Bajé los ciclos por cuadro de VioletHat de 6.46M a 1.12M (de 2.6 a 14.9 FPS) con matemática de punto fijo y colocación de memoria.',
  },
  'trophy-softlogic': {
    title: 'Ingeniero Full Stack en Softlogic',
    description:
      'Entré a Softlogic, donde un microservicio de IA que construí redujo el uso de tokens de LLM en un estimado de 30% en producción.',
  },
  'trophy-first-deploy': {
    title: 'Primer despliegue en producción',
    description: 'Publiqué este cuarto de portafolio interactivo en un servidor real con Docker y GitHub Actions.',
  },
  'trophy-teaching-assistant': {
    title: 'Auxiliar de cátedra x3',
    description:
      'Auxiliar en la UVG de tres cursos: Algoritmos y Estructuras de Datos y Programación de Microprocesadores (ene–jun 2026), y luego Programación Orientada a Objetos (jun–nov 2026).',
  },
  'trophy-lisp-interpreter': {
    title: 'Construí un intérprete de Lisp funcional',
    description: 'Un intérprete de Lisp en Java con su propio lexer, parser y evaluador recursivo.',
  },
  'trophy-first-freelance': {
    title: 'Primer contrato freelance entregado',
    description:
      'Entregué un backend en producción con APIs REST, PostgreSQL y un despliegue en Docker para un cliente freelance.',
  },
};

export const experiencesEs: Record<string, ExperienceEs> = {
  'experience-aws-sbg': {
    role: 'Líder del AWS SBG',
    description:
      'Lidero el AWS Student Builder Group (SBG) en la UVG, la comunidad del campus para estudiantes que construyen sobre AWS.',
  },
  'experience-softlogic': {
    role: 'Ingeniero de Software Full Stack',
    description:
      'Construí un microservicio de IA para orquestar LLMs que redujo el uso de tokens en un estimado de 30% (estructuración de prompts, caché de respuestas, validación de esquemas). Migré servicios legados de Laravel 5 / Vue 2 a Laravel 11, Vue 3, Vite y Vitest, integré varias pasarelas de pago y lideré las correcciones del OWASP Top 10 (inyección SQL, XSS, CSP estricta).',
  },
  'experience-freelance': {
    role: 'Ingeniero de Software Full Stack',
    description:
      'Diseñé y opero bodegadelicores.app: e-commerce y reservaciones con bloqueo de inventario, promociones, centro de privacidad y panel por roles. Trabajo de backend seguro con JWT, OAuth2, RBAC y refresh tokens.',
  },
  'experience-uvg-oop': {
    role: 'Auxiliar de cátedra — Programación Orientada a Objetos',
    description:
      'Ayudé a estudiantes con clases, herencia, interfaces y la estructura de sus proyectos del curso, y revisé su código.',
  },
  'experience-uvg-microprocessors': {
    role: 'Auxiliar de cátedra — Programación de Microprocesadores',
    description:
      'Apoyé a estudiantes con automatización de hardware/software, concurrencia, procesamiento paralelo y diagramas de sistemas electrónicos.',
  },
  'experience-uvg-algorithms': {
    role: 'Auxiliar de cátedra — Algoritmos y Estructuras de Datos',
    description:
      'Acompañé a más de 40 estudiantes por semana en algoritmos, estructuras de datos y diseño de software, revisando su código en claridad, seguridad de memoria y eficiencia.',
  },
  'experience-freelance-jr': {
    role: 'Desarrollador de Software Jr',
    description:
      'Servicios backend en Node.js y TypeScript, consultas relacionales, pruebas con Jest de las funciones clave, despliegues con Docker y componentes de React.',
  },
};
