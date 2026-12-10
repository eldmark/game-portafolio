import { useMemo } from 'react';
import * as THREE from 'three';
import { portfolioProjects, portfolioThemes, type RoomTheme, type ThemeContent } from '@portfolio/shared';
import { FairyLights, PottedPlant } from './MainRoomProps';
import { useLang, type Lang } from '@/i18n';
import { localizer } from '@/i18n/useLocalized';
import { room } from './palette';
import { DecorLight } from './quality';
import { Block, seeded, useCanvasTexture } from './shared';
import { BackendNas } from './themes/BackendNas';
import { GameConsole } from './themes/GameConsole';
import { LinuxDesktop } from './themes/LinuxDesktop';
import { NeuralLab } from './themes/NeuralLab';

// Themed rooms share one layout (see rooms.ts `themedRoom`): door on the left wall, project
// wall on the left half of the back wall, the theme's centerpiece in the back-right corner,
// turned toward the camera so it stays in frame from the door.
const BACK_WALL_Z = -2.94;
export const PROJECT_WALL_X = -0.95;
export const CENTERPIECE: [number, number, number] = [2.0, 0, -1.6];
const CENTERPIECE_YAW = -0.35;

/* ───────────────────────────── project wall ───────────────────────────── */

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(lines === maxLines - 1 ? `${line}…` : line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines) return;
    } else {
      line = next;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

function paintProjectWall(theme: ThemeContent, lang: Lang) {
  const local = localizer(lang);
  const projects = portfolioProjects
    .filter((project) => project.themes.includes(theme.id))
    .slice(0, 6)
    .map((project) => local.project(project));
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = '#EDE4D6';
    ctx.fillRect(0, 0, w, h);
    // header band
    ctx.fillStyle = room.night;
    ctx.fillRect(0, 0, w, 118);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, 112, w, 6);
    ctx.fillStyle = theme.accent;
    ctx.font = '600 26px "JetBrains Mono Variable", monospace';
    ctx.fillText(theme.room.toUpperCase(), 40, 48);
    ctx.fillStyle = room.paper;
    ctx.font = '600 40px "Fraunces Variable", Georgia, serif';
    ctx.fillText(theme.title, 40, 94);

    const cols = 3;
    const gap = 26;
    const cardW = (w - 80 - gap * (cols - 1)) / cols;
    const cardH = (h - 118 - 40 - gap) / 2;
    projects.forEach((project, i) => {
      const x = 40 + (i % cols) * (cardW + gap);
      const y = 118 + 26 + Math.floor(i / cols) * (cardH + gap);
      ctx.fillStyle = 'rgba(42,37,32,0.18)';
      ctx.fillRect(x + 5, y + 6, cardW, cardH);
      ctx.fillStyle = room.paper;
      ctx.fillRect(x, y, cardW, cardH);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(x, y, cardW, 8);
      ctx.fillStyle = room.ink;
      ctx.font = '600 25px "Instrument Sans Variable", Arial, sans-serif';
      wrap(ctx, project.title.split(/[—–]/)[0]?.trim() ?? project.title, x + 18, y + 46, cardW - 36, 29, 2);
      ctx.fillStyle = '#6B5F52';
      ctx.font = '400 19px "Instrument Sans Variable", Arial, sans-serif';
      wrap(ctx, project.highlight, x + 18, y + 112, cardW - 36, 24, 3);
      ctx.fillStyle = '#9A8B7A';
      ctx.font = '500 16px "JetBrains Mono Variable", monospace';
      ctx.fillText(project.stack.slice(0, 3).join(' · '), x + 18, y + cardH - 18);
    });
  };
}

function ProjectWall({ theme: baseTheme }: { theme: ThemeContent }) {
  const lang = useLang();
  const theme = useMemo(() => localizer(lang).theme(baseTheme), [baseTheme, lang]);
  const paint = useMemo(() => paintProjectWall(theme, lang), [theme, lang]);
  const texture = useCanvasTexture(1280, 640, paint, `${theme.id}-${lang}`);
  return (
    <group position={[PROJECT_WALL_X, 1.62, BACK_WALL_Z + 0.06]}>
      <Block color={room.umberDeep} castShadow={false} radius={0.03} size={[3.1, 1.62, 0.06]} />
      <mesh position={[0, 0, 0.035]}>
        <planeGeometry args={[2.96, 1.48]} />
        <meshStandardMaterial map={texture} roughness={0.9} />
      </mesh>
    </group>
  );
}

/* ─────────────────────────────── decor ──────────────────────────────── */

function FloorLamp() {
  return (
    <group position={[-3.1, 0, -1.35]}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.16, 0.18, 0.05, 20]} />
        <meshStandardMaterial color={room.metal} />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1.55, 8]} />
        <meshStandardMaterial color={room.metal} />
      </mesh>
      <mesh position={[0, 1.62, 0]}>
        <cylinderGeometry args={[0.14, 0.24, 0.3, 20, 1, true]} />
        <meshStandardMaterial color={room.paper} emissive={room.amber} emissiveIntensity={0.55} side={THREE.DoubleSide} />
      </mesh>
      <pointLight color={room.amber} distance={4.2} intensity={1.1} position={[0, 1.45, 0]} />
    </group>
  );
}

function Beanbag({ color }: { color: string }) {
  return (
    <group position={[2.3, 0, 1.7]}>
      <mesh castShadow position={[0, 0.24, 0]} scale={[1, 0.62, 1]}>
        <sphereGeometry args={[0.42, 20, 14]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      <mesh position={[0.05, 0.42, -0.12]} rotation={[0.5, 0, 0]} scale={[1, 0.4, 0.8]}>
        <sphereGeometry args={[0.22, 14, 10]} />
        <meshStandardMaterial color={room.paper} roughness={0.95} />
      </mesh>
    </group>
  );
}


function RoomDecor({ theme }: { theme: ThemeContent }) {
  return (
    <>
      {/* rug in the theme colour */}
      <mesh position={[0, 0.036, 0.45]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3, 2.1]} />
        <meshStandardMaterial color={theme.accent} roughness={1} />
      </mesh>
      <mesh position={[0, 0.038, 0.45]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.7, 1.8]} />
        <meshStandardMaterial color={room.night} roughness={1} transparent opacity={0.55} />
      </mesh>
      {/* light strip under the top trim of the back wall */}
      <Block
        castShadow={false}
        color={theme.accent}
        emissive={theme.accent}
        emissiveIntensity={0.9}
        position={[0, 2.86, BACK_WALL_Z + 0.08]}
        radius={0.01}
        size={[7.2, 0.04, 0.04]}
      />
      <PottedPlant position={[-3.05, 0, -2.45]} scale={0.9} />
      <FairyLights count={22} fromX={-3.5} toX={3.5} y={2.62} z={BACK_WALL_Z + 0.06} />
      <FloorLamp />
      <Beanbag color={theme.accent} />
      <DecorLight color={theme.accent} distance={5} intensity={0.8} position={[0.6, 2.4, -1.6]} />
    </>
  );
}

/* ─────────────────────────── centerpieces ───────────────────────────── */

function Monitor({ position, rotationY = 0, paint, size = [0.72, 0.44] }: { position: [number, number, number]; rotationY?: number; paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; size?: [number, number] }) {
  const texture = useCanvasTexture(512, 312, paint);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Block color="#20242E" radius={0.02} size={[size[0] + 0.05, size[1] + 0.05, 0.04]} />
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <Block color={room.metal} position={[0, -size[1] / 2 - 0.1, -0.03]} radius={0.01} size={[0.05, 0.2, 0.04]} />
    </group>
  );
}

function paintDashboard(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#121826';
  ctx.fillRect(0, 0, w, h);
  const rand = seeded(42);
  // KPI tiles
  [room.amber, room.sage, room.ice].forEach((c, i) => {
    const x = 20 + i * ((w - 40) / 3);
    ctx.fillStyle = '#1D2536';
    ctx.fillRect(x, 18, (w - 40) / 3 - 12, 62);
    ctx.fillStyle = c;
    ctx.fillRect(x + 12, 34, 70 + rand() * 50, 16);
    ctx.fillStyle = '#56627C';
    ctx.fillRect(x + 12, 60, 90, 8);
  });
  // bars
  const base = h - 30;
  for (let i = 0; i < 12; i += 1) {
    const bh = 40 + rand() * (h - 200);
    ctx.fillStyle = i % 4 === 3 ? room.amber : room.slate;
    ctx.fillRect(28 + i * 22, base - bh, 14, bh);
  }
  // line chart
  ctx.strokeStyle = room.ice;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 10; i += 1) {
    const x = w * 0.58 + i * ((w * 0.38) / 10);
    const y = base - 30 - i * 8 - rand() * 50;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function DataDashboard() {
  return (
    <group>
      <Monitor paint={paintDashboard} position={[0, 1.45, 0]} size={[1.3, 0.78]} />
      <Block color={room.metal} position={[0, 0.5, -0.02]} radius={0.015} size={[0.08, 1.0, 0.06]} />
      <Block color="#2B303B" position={[0, 0.03, 0]} radius={0.02} size={[0.6, 0.05, 0.4]} />
      {/* filing cabinet */}
      <group position={[0.85, 0, 0.1]}>
        <Block color={room.slate} position={[0, 0.5, 0]} radius={0.02} size={[0.46, 1.0, 0.5]} />
        {[0.78, 0.5, 0.22].map((y) => (
          <Block color="#8D9DB8" key={y} position={[0, y, 0.255]} radius={0.01} size={[0.4, 0.22, 0.02]} />
        ))}
      </group>
    </group>
  );
}

const centerpieces: Record<RoomTheme, () => JSX.Element> = {
  backend: BackendNas,
  fullstack: LinuxDesktop,
  systems: GameConsole,
  ai: NeuralLab,
  data: DataDashboard,
};

export function ThemeRoomProps({ theme: themeId }: { theme: RoomTheme }) {
  const theme = portfolioThemes.find((item) => item.id === themeId) ?? portfolioThemes[0]!;
  const Centerpiece = centerpieces[theme.id];
  return (
    <>
      <RoomDecor theme={theme} />
      <ProjectWall theme={theme} />
      <group position={CENTERPIECE} rotation={[0, CENTERPIECE_YAW, 0]}>
        <Centerpiece />
      </group>
    </>
  );
}
