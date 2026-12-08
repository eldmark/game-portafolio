import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { portfolioProjects, portfolioThemes, type RoomTheme, type ThemeContent } from '@portfolio/shared';
import { FairyLights, paintCodeScreen, paintTerminal, PottedPlant } from './MainRoomProps';
import { room } from './palette';
import { DecorLight } from './quality';
import { Block, seeded, useCanvasTexture } from './shared';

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

function paintProjectWall(theme: ThemeContent) {
  const projects = portfolioProjects.filter((project) => project.themes.includes(theme.id)).slice(0, 6);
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

function ProjectWall({ theme }: { theme: ThemeContent }) {
  const paint = useMemo(() => paintProjectWall(theme), [theme]);
  const texture = useCanvasTexture(1280, 640, paint, theme.id);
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

/** Many small lights blinking with two shared materials: two draw calls in total. */
function BlinkingLeds({ positions, colors }: { positions: [number, number, number][]; colors: [string, string] }) {
  const halves = useMemo(() => [positions.filter((_, i) => i % 2 === 0), positions.filter((_, i) => i % 2 === 1)], [positions]);
  const meshes = useRef<(THREE.InstancedMesh | null)[]>([]);
  const materials = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    halves.forEach((list, h) => {
      const mesh = meshes.current[h];
      if (!mesh) return;
      list.forEach((p, i) => mesh.setMatrixAt(i, matrix.makeTranslation(p[0], p[1], p[2])));
      mesh.instanceMatrix.needsUpdate = true;
    });
  }, [halves]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    materials.current.forEach((material, h) => {
      if (material) material.emissiveIntensity = Math.sin(t * (3 + h * 1.7) + h) > 0 ? 1.6 : 0.25;
    });
  });
  return (
    <>
      {halves.map((list, h) => (
        <instancedMesh
          args={[undefined, undefined, list.length]}
          key={h}
          ref={(mesh) => {
            meshes.current[h] = mesh;
          }}
        >
          <boxGeometry args={[0.04, 0.018, 0.006]} />
          <meshStandardMaterial
            color={colors[h]}
            emissive={colors[h]}
            ref={(material) => {
              materials.current[h] = material;
            }}
          />
        </instancedMesh>
      ))}
    </>
  );
}

function ServerRack() {
  const leds = useMemo(() => {
    const list: [number, number, number][] = [];
    for (const x of [-0.34, 0.34]) {
      for (let u = 0; u < 8; u += 1) {
        const y = 0.32 + u * 0.18;
        list.push([x + 0.17, y, 0.362], [x + 0.11, y, 0.362]);
      }
    }
    return list;
  }, []);
  return (
    <group>
      {[-0.34, 0.34].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Block color="#1E2431" position={[0, 0.98, 0]} radius={0.03} size={[0.62, 1.96, 0.7]} />
          {Array.from({ length: 8 }, (_, u) => (
            <Block
              castShadow={false}
              color={u % 3 === 0 ? '#323B50' : '#2A3245'}
              key={u}
              position={[0, 0.32 + u * 0.18, 0.345]}
              radius={0.008}
              size={[0.54, 0.14, 0.02]}
            />
          ))}
        </group>
      ))}
      <BlinkingLeds colors={[room.ice, room.amber]} positions={leds} />
      {/* cable tray on top */}
      <Block color={room.metal} position={[0, 2.02, -0.05]} radius={0.01} size={[1.4, 0.06, 0.4]} />
      <Block color={room.cobalt} position={[0.12, 2.07, -0.05]} radius={0.02} size={[1.1, 0.04, 0.05]} />
      <Block color={room.amber} position={[-0.1, 2.07, 0.05]} radius={0.02} size={[1.0, 0.04, 0.05]} />
    </group>
  );
}

function paintBrowser(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = room.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#E2D8C9';
  ctx.fillRect(0, 0, w, 30);
  ['#E07A5F', room.amber, room.sage].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(18 + i * 18, 15, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = room.night;
  ctx.fillRect(24, 52, w * 0.5, 22);
  ctx.fillStyle = '#A89A88';
  ctx.fillRect(24, 86, w * 0.62, 10);
  ctx.fillRect(24, 104, w * 0.48, 10);
  ctx.fillStyle = room.amber;
  ctx.fillRect(24, 128, 96, 28);
  for (let i = 0; i < 3; i += 1) {
    const x = 24 + i * ((w - 48) / 3);
    ctx.fillStyle = '#EAE2D6';
    ctx.fillRect(x, 180, (w - 48) / 3 - 14, h - 200);
    ctx.fillStyle = [room.cobalt, room.sage, room.slate][i] ?? room.cobalt;
    ctx.fillRect(x, 180, (w - 48) / 3 - 14, 46);
  }
}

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

function StudioDesk() {
  return (
    <group>
      <Block color={room.sandLight} position={[0, 0.98, 0]} radius={0.02} size={[1.5, 0.05, 0.7]} />
      {[-0.66, 0.66].map((x) => (
        <Block color={room.metal} key={x} position={[x, 0.48, 0]} radius={0.015} size={[0.06, 0.96, 0.6]} />
      ))}
      <Monitor paint={paintBrowser} position={[-0.36, 1.38, -0.16]} rotationY={0.12} />
      <Monitor paint={paintCodeScreen} position={[0.38, 1.38, -0.16]} rotationY={-0.12} />
      <Block color="#2C303B" position={[0, 1.02, 0.16]} radius={0.008} size={[0.5, 0.02, 0.16]} />
      <mesh position={[0.5, 1.06, 0.2]}>
        <cylinderGeometry args={[0.045, 0.04, 0.1, 14]} />
        <meshStandardMaterial color={room.amber} roughness={0.6} />
      </mesh>
      {/* stool */}
      <mesh position={[0, 0.5, 0.62]}>
        <cylinderGeometry args={[0.2, 0.2, 0.06, 20]} />
        <meshStandardMaterial color={room.cobalt} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.24, 0.62]}>
        <cylinderGeometry args={[0.03, 0.05, 0.48, 8]} />
        <meshStandardMaterial color={room.metal} />
      </mesh>
    </group>
  );
}

/** Oscilloscope trace: one line whose points move every frame. */
function ScopeTrace() {
  const line = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3));
    const material = new THREE.LineBasicMaterial({ color: room.ice, toneMapped: false });
    return new THREE.Line(geometry, material);
  }, []);
  useFrame(({ clock }) => {
    const positions = line.geometry.attributes.position as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    for (let i = 0; i < 64; i += 1) {
      const x = -0.19 + (i / 63) * 0.38;
      positions.setXYZ(i, x, Math.sin(i * 0.35 + t * 5) * 0.06 * Math.cos(t * 0.7 + i * 0.05), 0);
    }
    positions.needsUpdate = true;
  });
  return <primitive object={line} />;
}

function Workbench() {
  const pins = useMemo(() => {
    const list: [number, number, number][] = [];
    for (let i = 0; i < 10; i += 1) {
      const o = -0.18 + i * 0.04;
      list.push([o, 0, 0.22], [o, 0, -0.22], [0.22, 0, o], [-0.22, 0, o]);
    }
    return list;
  }, []);
  const pinMesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    pins.forEach((p, i) => pinMesh.current?.setMatrixAt(i, matrix.makeTranslation(p[0], p[1], p[2])));
    if (pinMesh.current) pinMesh.current.instanceMatrix.needsUpdate = true;
  }, [pins]);
  return (
    <group>
      <Block color={room.sand} position={[0, 0.9, 0]} radius={0.02} size={[1.6, 0.07, 0.75]} />
      {[-0.7, 0.7].map((x) => (
        <Block color={room.umberDeep} key={x} position={[x, 0.44, 0]} radius={0.02} size={[0.08, 0.88, 0.66]} />
      ))}
      {/* oscilloscope */}
      <group position={[-0.38, 1.12, -0.12]}>
        <Block color="#2B303B" radius={0.03} size={[0.56, 0.38, 0.36]} />
        <mesh position={[-0.06, 0.02, 0.182]}>
          <planeGeometry args={[0.4, 0.26]} />
          <meshBasicMaterial color="#0C1A1A" />
        </mesh>
        <group position={[-0.06, 0.02, 0.186]}>
          <ScopeTrace />
        </group>
        {[0.07, -0.05].map((y) => (
          <mesh key={y} position={[0.21, y, 0.185]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.02, 12]} />
            <meshStandardMaterial color={room.amber} />
          </mesh>
        ))}
      </group>
      {/* a big CPU on a stand */}
      <group position={[0.32, 1.02, 0.02]} rotation={[0.35, 0.3, 0]}>
        <Block color="#262A33" radius={0.01} size={[0.42, 0.04, 0.42]} />
        <Block color={room.sandLight} emissive={room.amber} emissiveIntensity={0.15} position={[0, 0.03, 0]} radius={0.01} size={[0.2, 0.02, 0.2]} />
        <instancedMesh args={[undefined, undefined, pins.length]} ref={pinMesh}>
          <boxGeometry args={[0.012, 0.012, 0.03]} />
          <meshStandardMaterial color="#C9B26E" metalness={0.7} roughness={0.35} />
        </instancedMesh>
      </group>
      {/* the purple handheld from VioletHat */}
      <Block color="#6B4FA0" position={[0.55, 0.96, 0.24]} radius={0.02} rotation={[0, -0.4, 0]} size={[0.24, 0.03, 0.13]} />
      {/* desk magnifier lamp */}
      <group position={[0.68, 0.94, -0.28]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.6, 8]} />
          <meshStandardMaterial color={room.metal} />
        </mesh>
        <mesh position={[-0.12, 0.6, 0.08]} rotation={[0.6, 0, 0.5]}>
          <torusGeometry args={[0.09, 0.015, 8, 24]} />
          <meshStandardMaterial color={room.metal} />
        </mesh>
      </group>
    </group>
  );
}

function NeuralSculpture() {
  const layers = [3, 5, 5, 2];
  const { nodes, edges } = useMemo(() => {
    const list: THREE.Vector3[][] = layers.map((count, l) =>
      Array.from({ length: count }, (_, i) => new THREE.Vector3((l - 1.5) * 0.32, (i - (count - 1) / 2) * 0.2, 0)),
    );
    const segments: number[] = [];
    for (let l = 0; l < list.length - 1; l += 1) {
      for (const a of list[l] ?? []) for (const b of list[l + 1] ?? []) segments.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    return { nodes: list.flat(), edges: new Float32Array(segments) };
    // layers is a constant
  }, []);
  const group = useRef<THREE.Group>(null);
  const nodeMesh = useRef<THREE.InstancedMesh>(null);
  const nodeMaterial = useRef<THREE.MeshStandardMaterial>(null);
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    nodes.forEach((n, i) => nodeMesh.current?.setMatrixAt(i, matrix.makeTranslation(n.x, n.y, n.z)));
    if (nodeMesh.current) nodeMesh.current.instanceMatrix.needsUpdate = true;
  }, [nodes]);
  useFrame(({ clock }, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.35;
    if (nodeMaterial.current) nodeMaterial.current.emissiveIntensity = 0.9 + Math.sin(clock.elapsedTime * 2) * 0.4;
  });
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.36, 0.42, 0.9, 24]} />
        <meshStandardMaterial color={room.paper} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.91, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.03, 24]} />
        <meshStandardMaterial color={room.sageDeep} />
      </mesh>
      <group position={[0, 1.55, 0]} ref={group}>
        <instancedMesh args={[undefined, undefined, nodes.length]} ref={nodeMesh}>
          <sphereGeometry args={[0.045, 14, 10]} />
          <meshStandardMaterial color={room.ice} emissive={room.sage} ref={nodeMaterial} />
        </instancedMesh>
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute args={[edges, 3]} attach="attributes-position" />
          </bufferGeometry>
          <lineBasicMaterial color={room.sage} opacity={0.55} transparent />
        </lineSegments>
      </group>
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

function ScreenStack() {
  // a small terminal on every centerpiece's side table, so each room reads as a workplace
  const texture = useCanvasTexture(256, 200, paintTerminal);
  return (
    <group position={[0.95, 0, 0.2]}>
      <Block color={room.umber} position={[0, 0.36, 0]} radius={0.02} size={[0.4, 0.72, 0.4]} />
      <group position={[0, 0.86, 0]}>
        <Block color="#20242E" radius={0.02} size={[0.34, 0.26, 0.05]} />
        <mesh position={[0, 0, 0.027]}>
          <planeGeometry args={[0.3, 0.22]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

const centerpieces: Record<RoomTheme, () => JSX.Element> = {
  backend: ServerRack,
  fullstack: StudioDesk,
  systems: Workbench,
  ai: NeuralSculpture,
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
        {theme.id === 'backend' || theme.id === 'ai' ? <ScreenStack /> : null}
      </group>
    </>
  );
}
