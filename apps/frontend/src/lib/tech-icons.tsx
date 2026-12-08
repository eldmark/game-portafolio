import type { CSSProperties } from 'react';
import {
  siAndroid,
  siAnthropic,
  siApacheparquet,
  siArm,
  siBlender,
  siBun,
  siC,
  siClaude,
  siCloudflare,
  siCmake,
  siCplusplus,
  siCss,
  siDocker,
  siExpress,
  siFastapi,
  siGit,
  siGithubactions,
  siGo,
  siGooglecloud,
  siGrafana,
  siHtml5,
  siJavascript,
  siJest,
  siJetpackcompose,
  siJson,
  siJsonwebtokens,
  siKotlin,
  siLangchain,
  siLanggraph,
  siLaravel,
  siLatex,
  siLinux,
  siMariadb,
  siMetabase,
  siModelcontextprotocol,
  siMysql,
  siNeo4j,
  siNextdotjs,
  siNodedotjs,
  siNumpy,
  siOpenjdk,
  siOwasp,
  siPandas,
  siPhp,
  siFigma,
  siStripe,
  siNginx,
  siPostman,
  siPostgresql,
  siPrisma,
  siPython,
  siReact,
  siRedis,
  siRust,
  siScikitlearn,
  siSpringboot,
  siSqlite,
  siSupabase,
  siTailwindcss,
  siThreedotjs,
  siTurso,
  siTypescript,
  siVite,
  siVitest,
  siVuedotjs,
  type SimpleIcon,
} from 'simple-icons';

// Brand marks from Simple Icons (CC0). Imported one by one so the bundle only carries these.
const icons: Record<string, SimpleIcon> = {
  'anthropic api': siAnthropic,
  arm: siArm,
  blender: siBlender,
  bun: siBun,
  c: siC,
  'c++': siCplusplus,
  'c++17': siCplusplus,
  'claude code': siClaude,
  'claude sonnet': siClaude,
  'cloudflare r2': siCloudflare,
  cmake: siCmake,
  css: siCss,
  docker: siDocker,
  express: siExpress,
  fastapi: siFastapi,
  git: siGit,
  'github actions': siGithubactions,
  go: siGo,
  'google cloud': siGooglecloud,
  grafana: siGrafana,
  html: siHtml5,
  java: siOpenjdk,
  javascript: siJavascript,
  jest: siJest,
  'jetpack compose': siJetpackcompose,
  'json schema': siJson,
  jwt: siJsonwebtokens,
  kotlin: siKotlin,
  'kotlin (jetpack compose)': siKotlin,
  langchain: siLangchain,
  langgraph: siLanggraph,
  laravel: siLaravel,
  latex: siLatex,
  linux: siLinux,
  mariadb: siMariadb,
  mcp: siModelcontextprotocol,
  metabase: siMetabase,
  mysql: siMysql,
  neo4j: siNeo4j,
  'next.js': siNextdotjs,
  'node.js': siNodedotjs,
  numpy: siNumpy,
  'owasp top 10': siOwasp,
  pandas: siPandas,
  php: siPhp,
  tailwind: siTailwindcss,
  figma: siFigma,
  stripe: siStripe,
  nginx: siNginx,
  cloudflare: siCloudflare,
  owasp: siOwasp,
  postman: siPostman,
  parquet: siApacheparquet,
  postgresql: siPostgresql,
  prisma: siPrisma,
  'prisma orm': siPrisma,
  python: siPython,
  rayon: siRust,
  react: siReact,
  'react native': siReact,
  'react three fiber': siThreedotjs,
  redis: siRedis,
  room: siAndroid,
  rust: siRust,
  'scikit-learn': siScikitlearn,
  'spring boot': siSpringboot,
  sqlite: siSqlite,
  supabase: siSupabase,
  'tailwind css': siTailwindcss,
  'three.js': siThreedotjs,
  turso: siTurso,
  typescript: siTypescript,
  vite: siVite,
  vitest: siVitest,
  'vue 3': siVuedotjs,
};

export function getTechIcon(name: string): SimpleIcon | null {
  return icons[name.trim().toLowerCase()] ?? null;
}

/** Brand color, or a warm neutral for concepts (BM25, REST APIs…) that have no mark. */
export function getTechColor(name: string) {
  const icon = getTechIcon(name);
  return icon ? `#${icon.hex}` : '#8A7A66';
}

function monogram(name: string) {
  const words = name.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0]![0]! + words[1]![0]!).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

/**
 * The technology's brand mark, or a two-letter monogram for concepts without one. Very dark
 * marks (Next.js, Prisma, MCP…) are drawn in the current text color so they stay visible.
 */
export function TechIcon({ name, size = 16, className = '' }: { name: string; size?: number; className?: string }) {
  const icon = getTechIcon(name);
  if (!icon) {
    return (
      <span aria-hidden="true" className={`tech-monogram ${className}`.trim()} style={{ width: size, height: size, fontSize: size * 0.48 } as CSSProperties}>
        {monogram(name)}
      </span>
    );
  }
  const dark = parseInt(icon.hex.slice(0, 2), 16) + parseInt(icon.hex.slice(2, 4), 16) + parseInt(icon.hex.slice(4, 6), 16) < 150;
  return (
    <svg aria-hidden="true" className={className} fill={dark ? 'currentColor' : `#${icon.hex}`} height={size} role="img" viewBox="0 0 24 24" width={size}>
      <path d={icon.path} />
    </svg>
  );
}

export function TechChips({ items, label, limit }: { items: string[]; label: string; limit?: number }) {
  const visible = limit ? items.slice(0, limit) : items;
  const hidden = items.length - visible.length;
  return (
    <ul aria-label={label} className="tech-chips">
      {visible.map((item) => (
        <li key={item}>
          {getTechIcon(item) ? <TechIcon name={item} size={14} /> : null}
          {item}
        </li>
      ))}
      {hidden > 0 ? <li className="tech-chips-more">+{hidden}</li> : null}
    </ul>
  );
}
