import { Html } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { portfolioProjects } from '@portfolio/shared';
import { TechIcon } from '@/lib/tech-icons';
import { useLocalized } from '@/i18n/useLocalized';
import { originFromElement, usePortfolioStore } from '@/lib/store';
import { room } from '../palette';
import { DecorLight } from '../quality';
import { Block, useCanvasTexture } from '../shared';

type Project = (typeof portfolioProjects)[number];

const SCREEN: [number, number] = [1.2, 0.5];
// The HTML layer is authored in CSS pixels at the screen's aspect ratio. drei's `transform` mode
// renders 1 CSS px about 1/39 smaller than 1 world unit, hence the factor (measured, not derived).
const PX: [number, number] = [720, 300];
const HTML_SCALE = (SCREEN[0] / PX[0]) * 39;

function paintDesktop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#26335A');
  sky.addColorStop(0.55, '#5A5F8F');
  sky.addColorStop(1, '#E08A5C');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = room.amber;
  ctx.beginPath();
  ctx.arc(w * 0.78, h * 0.58, h * 0.1, 0, Math.PI * 2);
  ctx.fill();
  [
    { c: '#3A4470', y: 0.66, a: 0.1 },
    { c: '#2B3254', y: 0.76, a: 0.14 },
    { c: '#1B2130', y: 0.88, a: 0.08 },
  ].forEach(({ c, y, a }, layer) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 16)
      ctx.lineTo(
        x,
        h *
          (y + Math.sin(x * 0.012 + layer * 2) * a * 0.6 + Math.sin(x * 0.031 + layer) * a * 0.25),
      );
    ctx.lineTo(w, h);
    ctx.fill();
  });
  // top panel: workspaces on the left, clock pill in the middle, tray on the right
  ctx.fillStyle = 'rgba(20,24,38,0.88)';
  ctx.fillRect(0, 0, w, h * 0.075);
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i === 0 ? room.ice : 'rgba(244,238,230,0.35)';
    ctx.fillRect(w * 0.012 + i * w * 0.02, h * 0.025, w * 0.014, h * 0.025);
  }
  ctx.fillStyle = 'rgba(244,238,230,0.55)';
  ctx.fillRect(w * 0.46, h * 0.025, w * 0.08, h * 0.025);
  [room.sage, room.amber, room.ice].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(w * (0.93 + i * 0.019), h * 0.0375, h * 0.014, 0, Math.PI * 2);
    ctx.fill();
  });
  // dock
  const dockW = w * 0.34;
  ctx.fillStyle = 'rgba(20,24,38,0.8)';
  ctx.beginPath();
  ctx.roundRect((w - dockW) / 2, h * 0.9, dockW, h * 0.085, 10);
  ctx.fill();
  [room.cobalt, room.amber, room.sage, '#E07A5F', room.ice, room.slate, room.paper].forEach(
    (c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.roundRect(
        (w - dockW) / 2 + dockW * 0.06 + i * dockW * 0.13,
        h * 0.915,
        h * 0.055,
        h * 0.055,
        5,
      );
      ctx.fill();
    },
  );
}

function FolderGlyph() {
  return (
    <svg aria-hidden="true" height="26" viewBox="0 0 24 24" width="26">
      <path
        d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.2l2 2H19.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"
        fill={room.amber}
      />
    </svg>
  );
}

function DesktopIcon({
  project,
  slugs,
  interactive,
}: {
  project: Project;
  slugs: string[];
  interactive: boolean;
}) {
  const { project: localize } = useLocalized();
  const [hoveredRaw, setHovered] = useState(false);
  const hovered = hoveredRaw && interactive;
  const tech = project.stack[0];
  return (
    <button
      onClick={(event) =>
        usePortfolioStore
          .getState()
          .openProject(project.slug, slugs, originFromElement(event.currentTarget))
      }
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      style={{
        all: 'unset',
        boxSizing: 'border-box',
        width: 128,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        padding: '8px 4px 6px',
        borderRadius: 8,
        cursor: interactive ? 'pointer' : 'default',
        pointerEvents: interactive ? 'auto' : 'none',
        background: hovered ? 'rgba(71,118,191,0.5)' : 'transparent',
        outline: hovered ? '1px solid rgba(176,255,254,0.7)' : '1px solid transparent',
      }}
      type="button"
    >
      <span
        style={{
          width: 60,
          height: 60,
          borderRadius: 15,
          background: room.paper,
          color: room.night,
          display: 'grid',
          placeItems: 'center',
          boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
        }}
      >
        {tech ? <TechIcon name={tech} size={34} /> : <FolderGlyph />}
      </span>
      <span
        style={{
          color: '#fff',
          font: '600 15px/1.15 "Instrument Sans Variable", system-ui, sans-serif',
          textAlign: 'center',
          textShadow: '0 1px 3px rgba(0,0,0,0.85)',
          maxWidth: 120,
          overflow: 'hidden',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
        }}
      >
        {localize(project)
          .title.split(/\s[—–]\s|[—–]/)[0]
          ?.trim()}
      </span>
    </button>
  );
}

function Screen() {
  const projects = useMemo(
    () => portfolioProjects.filter((project) => project.themes.includes('fullstack')),
    [],
  );
  const slugs = useMemo(() => projects.map((project) => project.slug), [projects]);
  const closeUp = usePortfolioStore((s) => s.activeOverlay === 'centerpiece');
  const hidden = usePortfolioStore(
    (s) =>
      (s.activeOverlay !== null && s.activeOverlay !== 'centerpiece') || s.openedProject !== null,
  );
  const texture = useCanvasTexture(720, 300, paintDesktop);
  return (
    <group position={[0, 0, 0.022]}>
      <mesh>
        <planeGeometry args={SCREEN} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {hidden ? null : (
        <Html
          occlude={false}
          position={[0, 0, 0.004]}
          scale={HTML_SCALE}
          transform
          zIndexRange={[10, 0]}
        >
          <div
            style={{
              width: PX[0],
              height: PX[1],
              boxSizing: 'border-box',
              padding: '30px 22px 52px',
              display: 'grid',
              gridAutoFlow: 'column',
              gridTemplateRows: 'repeat(2, min-content)',
              gridAutoColumns: 'min-content',
              gap: '6px 8px',
              alignContent: 'start',
              justifyContent: 'start',
              pointerEvents: 'none',
            }}
          >
            {projects.map((project) => (
              <DesktopIcon
                interactive={closeUp}
                key={project.slug}
                project={project}
                slugs={slugs}
              />
            ))}
          </div>
        </Html>
      )}
    </group>
  );
}

export function LinuxDesktop() {
  return (
    <group>
      {/* desk */}
      <Block color={room.sandLight} position={[0, 0.98, 0]} radius={0.02} size={[1.5, 0.05, 0.7]} />
      {[-0.66, 0.66].map((x) => (
        <Block
          color={room.metal}
          key={x}
          position={[x, 0.48, 0]}
          radius={0.015}
          size={[0.06, 0.96, 0.6]}
        />
      ))}
      {/* ultrawide monitor */}
      <group
        onClick={(event) => {
          if (usePortfolioStore.getState().activeOverlay === 'centerpiece') return;
          event.stopPropagation();
          usePortfolioStore.getState().setOverlay('centerpiece');
        }}
        position={[0, 1.0, -0.14]}
      >
        <Block color={room.metal} position={[0, 0.015, 0]} radius={0.01} size={[0.3, 0.02, 0.18]} />
        <Block
          color={room.metal}
          position={[0, 0.14, -0.03]}
          radius={0.01}
          size={[0.06, 0.26, 0.03]}
        />
        <group position={[0, 0.43, 0]}>
          <Block color="#20242E" radius={0.02} size={[SCREEN[0] + 0.05, SCREEN[1] + 0.05, 0.04]} />
          <Screen />
        </group>
      </group>
      {/* keyboard, mouse, mug, speaker */}
      <Block
        color="#2C303B"
        position={[-0.05, 1.015, 0.2]}
        radius={0.008}
        size={[0.46, 0.02, 0.15]}
      />
      <Block
        castShadow={false}
        color={room.slate}
        position={[-0.05, 1.027, 0.2]}
        radius={0.004}
        size={[0.42, 0.005, 0.11]}
      />
      <Block
        color="#2C303B"
        position={[0.36, 1.017, 0.21]}
        radius={0.015}
        size={[0.06, 0.025, 0.1]}
      />
      <mesh position={[-0.6, 1.07, 0.18]}>
        <cylinderGeometry args={[0.04, 0.036, 0.09, 14]} />
        <meshStandardMaterial color={room.amber} roughness={0.6} />
      </mesh>
      <group position={[0.64, 1.0, -0.12]}>
        <Block color="#2A3040" position={[0, 0.11, 0]} radius={0.015} size={[0.1, 0.22, 0.1]} />
        {[0.07, 0.16].map((y, i) => (
          <mesh key={y} position={[0, y, 0.052]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[i ? 0.018 : 0.03, i ? 0.018 : 0.03, 0.008, 14]} />
            <meshStandardMaterial color="#151a24" roughness={0.9} />
          </mesh>
        ))}
      </group>
      {/* stool */}
      <mesh position={[0, 0.5, 0.62]}>
        <cylinderGeometry args={[0.2, 0.2, 0.06, 20]} />
        <meshStandardMaterial color={room.cobalt} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.24, 0.62]}>
        <cylinderGeometry args={[0.03, 0.05, 0.48, 8]} />
        <meshStandardMaterial color={room.metal} />
      </mesh>
      <DecorLight color={room.slate} distance={2.2} intensity={0.5} position={[0, 1.4, 0.5]} />
    </group>
  );
}
