import { useFrame } from '@react-three/fiber';
import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { room } from './palette';
import { DecorLight } from './quality';
import { Block, ImagePlane, seeded, useCanvasTexture } from './shared';

// World layout (see rooms.ts): side walls at x = ±4.5, back wall at z = -3.65,
// open front at z ≈ 3.5. Every prop below keeps the position its interaction
// point and collider expect.

/* ───────────────────────────── canvas paintings ───────────────────────────── */

export function paintCodeScreen(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#0F1A24';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#18283A';
  ctx.fillRect(0, 0, 46, h);
  const colors = [room.amber, room.ice, room.sage, '#9BB4E0', '#E7D9C4'];
  const rand = seeded(7);
  let y = 16;
  let indent = 0;
  while (y < h - 10) {
    indent = Math.max(0, Math.min(4, indent + Math.round(rand() * 2 - 1)));
    let x = 60 + indent * 22;
    const tokens = 1 + Math.floor(rand() * 4);
    for (let t = 0; t < tokens && x < w - 20; t += 1) {
      const len = 18 + rand() * 70;
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)] ?? room.ice;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x, y, len, 7);
      x += len + 10;
    }
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#8FA3C2';
    ctx.fillRect(14, y, 18, 7);
    ctx.globalAlpha = 1;
    y += 17;
  }
}

export function paintTerminal(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#0D1820';
  ctx.fillRect(0, 0, w, h);
  const rand = seeded(19);
  for (let y = 14; y < h - 8; y += 14) {
    ctx.fillStyle = room.sage;
    ctx.fillRect(10, y, 8, 6);
    ctx.fillStyle = rand() > 0.7 ? room.amber : room.ice;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(24, y, 20 + rand() * (w - 60), 6);
    ctx.globalAlpha = 1;
  }
}

function paintNightSky(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, '#0E1424');
  gradient.addColorStop(0.65, '#22355F');
  gradient.addColorStop(1, room.cobalt);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  const rand = seeded(42);
  for (let i = 0; i < 70; i += 1) {
    const size = rand() > 0.9 ? 2.4 : 1.2;
    ctx.fillStyle = rand() > 0.85 ? room.amber : room.ice;
    ctx.globalAlpha = 0.5 + rand() * 0.5;
    ctx.fillRect(rand() * w, rand() * h * 0.75, size, size);
  }
  ctx.globalAlpha = 1;
  // crescent moon
  ctx.fillStyle = '#FFF1D6';
  ctx.beginPath();
  ctx.arc(w * 0.72, h * 0.26, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16203A';
  ctx.beginPath();
  ctx.arc(w * 0.72 + 8, h * 0.26 - 5, 16, 0, Math.PI * 2);
  ctx.fill();
  // distant volcano silhouettes, a nod to Guatemala
  ctx.fillStyle = '#121A2E';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.86);
  ctx.lineTo(w * 0.22, h * 0.66);
  ctx.lineTo(w * 0.4, h * 0.84);
  ctx.lineTo(w * 0.62, h * 0.6);
  ctx.lineTo(w * 0.86, h * 0.82);
  ctx.lineTo(w, h * 0.78);
  ctx.lineTo(w, h);
  ctx.fill();
}

/* ───────────────────────────────── shell ─────────────────────────────────── */

const plankZ = Array.from({ length: 13 }, (_, i) => -3.35 + i * 0.55);

export function MainRoomShellDetails() {
  const seamGeo = useMemo(() => new THREE.BoxGeometry(8.86, 0.006, 0.014), []);
  const seamMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: room.floorSeam, roughness: 1 }),
    [],
  );
  return (
    <group>
      {plankZ.map((z) => (
        <mesh geometry={seamGeo} key={z} material={seamMat} position={[0, 0.034, z]} receiveShadow />
      ))}
      {/* wainscoting: sand panels on the lower third of each wall, with a rail */}
      <Block color={room.wainscot} position={[0, 0.5, -3.57]} radius={0.01} size={[8.9, 1, 0.04]} />
      <Block color={room.sandLight} position={[0, 1.02, -3.55]} radius={0.015} size={[8.9, 0.05, 0.07]} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Block
            color={room.wainscot}
            position={[side * 4.42, 0.5, -0.1]}
            radius={0.01}
            size={[0.04, 1, 7.1]}
          />
          <Block
            color={room.sandLight}
            position={[side * 4.4, 1.02, -0.1]}
            radius={0.015}
            size={[0.07, 0.05, 7.1]}
          />
        </group>
      ))}
      <Rug />
      <FairyLights />
    </group>
  );
}

function Rug() {
  return (
    <group position={[0.1, 0, 0.5]}>
      <Block color={room.sageDeep} position={[0, 0.045, 0]} radius={0.012} size={[3.1, 0.025, 1.9]} />
      <Block color={room.sage} position={[0, 0.052, 0]} radius={0.01} size={[2.8, 0.02, 1.6]} />
      <Block color={room.amber} position={[0, 0.058, 0]} radius={0.006} size={[2.5, 0.014, 1.3]} />
      <Block color={room.sage} position={[0, 0.062, 0]} radius={0.006} size={[2.4, 0.014, 1.2]} />
      {[-0.8, 0, 0.8].map((x) => (
        <Block
          color={room.paper}
          key={x}
          position={[x, 0.068, 0]}
          radius={0.005}
          rotation={[0, Math.PI / 4, 0]}
          size={[0.22, 0.01, 0.22]}
        />
      ))}
    </group>
  );
}

export function FairyLights({
  fromX = -4.2,
  toX = 4.2,
  y = 2.72,
  z = -3.5,
  count = 34,
}: {
  fromX?: number;
  toX?: number;
  y?: number;
  z?: number;
  count?: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const positions = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const t = i / (count - 1);
        const x = fromX + t * (toX - fromX);
        // three gentle sags along the wall
        const sag = Math.abs(Math.sin(t * Math.PI * 3)) * 0.16;
        return new THREE.Vector3(x, y - sag, z);
      }),
    [count, fromX, toX, y, z],
  );
  const colors = useMemo(() => {
    const amber = new THREE.Color(room.amber);
    const ice = new THREE.Color(room.ice);
    return positions.map((_, i) => (i % 3 === 0 ? ice : amber));
  }, [positions]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    positions.forEach((p, i) => {
      matrix.setPosition(p);
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, colors[i] ?? new THREE.Color(room.amber));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [positions, colors]);

  return (
    <group>
      <instancedMesh args={[undefined, undefined, count]} ref={ref}>
        <sphereGeometry args={[0.028, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <DecorLight color={room.amber} distance={4} intensity={0.35} position={[fromX / 2, y - 0.2, z + 0.5]} />
      <DecorLight color={room.amber} distance={4} intensity={0.35} position={[toX / 2, y - 0.2, z + 0.5]} />
    </group>
  );
}

/* ───────────────────────────────── desk ──────────────────────────────────── */

export function DeskSetup() {
  const codeScreen = useCanvasTexture(512, 300, paintCodeScreen);
  const terminal = useCanvasTexture(192, 320, paintTerminal);

  return (
    <group position={[-3.45, 0, -2.95]}>
      {/* desk body */}
      <Block color={room.sand} position={[0, 0.6, 0]} radius={0.03} size={[1.95, 0.07, 0.86]} />
      <Block color={room.umber} position={[-0.9, 0.29, 0]} size={[0.06, 0.58, 0.78]} />
      <Block color={room.umber} position={[0.9, 0.29, 0]} size={[0.06, 0.58, 0.78]} />
      <Block color={room.sandLight} position={[-0.55, 0.3, 0.02]} size={[0.56, 0.5, 0.7]} />
      {[0.42, 0.2].map((y) => (
        <Block color={room.umber} key={y} position={[-0.55, y, 0.375]} radius={0.008} size={[0.18, 0.025, 0.02]} />
      ))}

      {/* main monitor with code on screen */}
      <Block color={room.metal} position={[0.05, 0.645, -0.22]} radius={0.01} size={[0.32, 0.02, 0.2]} />
      <Block color={room.metal} position={[0.05, 0.8, -0.25]} radius={0.012} size={[0.05, 0.3, 0.04]} />
      <Block color="#171B22" position={[0.05, 1.16, -0.24]} radius={0.02} size={[1.02, 0.6, 0.04]} />
      <mesh position={[0.05, 1.165, -0.218]}>
        <planeGeometry args={[0.96, 0.54]} />
        <meshStandardMaterial emissive="#ffffff" emissiveIntensity={0.85} emissiveMap={codeScreen} map={codeScreen} />
      </mesh>

      {/* vertical monitor: terminal */}
      <group position={[0.78, 0, -0.16]} rotation={[0, -0.42, 0]}>
        <Block color={room.metal} position={[0, 0.645, 0]} radius={0.01} size={[0.2, 0.02, 0.16]} />
        <Block color={room.metal} position={[0, 0.78, -0.03]} radius={0.01} size={[0.04, 0.26, 0.03]} />
        <Block color="#171B22" position={[0, 1.13, -0.02]} radius={0.018} size={[0.36, 0.6, 0.035]} />
        <mesh position={[0, 1.13, 0.0]}>
          <planeGeometry args={[0.32, 0.55]} />
          <meshStandardMaterial emissive="#ffffff" emissiveIntensity={0.7} emissiveMap={terminal} map={terminal} />
        </mesh>
      </group>

      {/* keyboard + mouse */}
      <Block color="#242A33" position={[0, 0.65, 0.13]} radius={0.012} size={[0.66, 0.028, 0.21]} />
      <Block color={room.paper} position={[0, 0.665, 0.13]} radius={0.008} size={[0.6, 0.012, 0.16]} />
      <Block color="#242A33" position={[0.5, 0.65, 0.15]} radius={0.02} size={[0.07, 0.03, 0.11]} />

      {/* mug */}
      <group position={[-0.5, 0.7, 0.18]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.055, 0.05, 0.13, 18]} />
          <meshStandardMaterial color={room.amber} roughness={0.6} />
        </mesh>
        <mesh castShadow position={[0.06, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.035, 0.01, 8, 14]} />
          <meshStandardMaterial color={room.amber} roughness={0.6} />
        </mesh>
      </group>

      {/* desk lamp */}
      <group position={[-0.78, 0.64, -0.22]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.09, 0.1, 0.03, 20]} />
          <meshStandardMaterial color={room.ink} roughness={0.5} />
        </mesh>
        <mesh castShadow position={[0.05, 0.2, 0]} rotation={[0, 0, -0.35]}>
          <cylinderGeometry args={[0.012, 0.012, 0.42, 8]} />
          <meshStandardMaterial color={room.ink} />
        </mesh>
        <mesh castShadow position={[0.17, 0.38, 0.02]} rotation={[0, 0, -1.9]}>
          <coneGeometry args={[0.09, 0.14, 20, 1, true]} />
          <meshStandardMaterial color={room.amber} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.2, 0.36, 0.02]}>
          <sphereGeometry args={[0.03, 10, 10]} />
          <meshBasicMaterial color="#FFE7C2" toneMapped={false} />
        </mesh>
        <pointLight color={room.amber} distance={2.6} intensity={0.9} position={[0.22, 0.3, 0.1]} />
      </group>

      <Chair />
      <HomeServer />
    </group>
  );
}

function Chair() {
  return (
    <group position={[0.05, 0, 0.62]} rotation={[0, 0.25, 0]}>
      <Block color={room.cobalt} position={[0, 0.46, 0]} radius={0.05} size={[0.5, 0.09, 0.48]} />
      <Block color={room.cobalt} position={[0, 0.78, 0.22]} radius={0.06} rotation={[-0.12, 0, 0]} size={[0.48, 0.52, 0.08]} />
      <mesh castShadow position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.38, 10]} />
        <meshStandardMaterial color={room.metal} metalness={0.4} roughness={0.5} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <Block
          color={room.ink}
          key={i}
          position={[Math.cos((i / 5) * Math.PI * 2) * 0.16, 0.05, Math.sin((i / 5) * Math.PI * 2) * 0.16]}
          radius={0.01}
          rotation={[0, -(i / 5) * Math.PI * 2, 0]}
          size={[0.3, 0.03, 0.04]}
        />
      ))}
    </group>
  );
}

/** Small home server next to the desk — Brain Lab and the MCP servers live here. */
function HomeServer() {
  const leds = useRef<THREE.MeshStandardMaterial[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    leds.current.forEach((material, i) => {
      material.emissiveIntensity = Math.sin(t * (2.2 + i * 1.3) + i) > 0.2 ? 1.4 : 0.2;
    });
  });
  return (
    <group position={[1.25, 0, -0.18]}>
      <Block color="#232937" position={[0, 0.36, 0]} radius={0.03} size={[0.4, 0.72, 0.5]} />
      {[0.56, 0.4, 0.24].map((y) => (
        <Block color="#2E3648" key={y} position={[0, y, 0.25]} radius={0.01} size={[0.34, 0.12, 0.02]} />
      ))}
      {[0.56, 0.4, 0.24].map((y, i) => (
        <mesh key={`led-${y}`} position={[0.12, y, 0.262]}>
          <boxGeometry args={[0.035, 0.018, 0.005]} />
          <meshStandardMaterial
            color={i === 1 ? room.amber : room.ice}
            emissive={i === 1 ? room.amber : room.ice}
            ref={(material) => {
              if (material) leds.current[i] = material;
            }}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ─────────────────────────── window + telescope ──────────────────────────── */

export function NightWindow() {
  const sky = useCanvasTexture(256, 220, paintNightSky);
  return (
    <group position={[3.72, 1.78, -3.56]}>
      <Block color={room.sandLight} radius={0.03} size={[1.22, 1.1, 0.08]} />
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[1.06, 0.94]} />
        <meshStandardMaterial emissive="#ffffff" emissiveIntensity={0.55} emissiveMap={sky} map={sky} />
      </mesh>
      <Block color={room.sandLight} position={[0, 0, 0.06]} radius={0.01} size={[0.04, 0.94, 0.03]} />
      <Block color={room.sandLight} position={[0, 0.05, 0.06]} radius={0.01} size={[1.06, 0.035, 0.03]} />
      <Block color={room.sandLight} position={[0, -0.6, 0.1]} radius={0.02} size={[1.36, 0.06, 0.2]} />
      {/* curtains */}
      <Block color={room.sage} position={[-0.68, -0.02, 0.12]} radius={0.05} size={[0.2, 1.3, 0.08]} />
      <Block color={room.sage} position={[0.66, -0.02, 0.12]} radius={0.05} size={[0.18, 1.3, 0.08]} />
      <Block color={room.umber} position={[0, 0.68, 0.14]} radius={0.015} size={[1.62, 0.035, 0.035]} />
      {/* a small succulent on the sill */}
      <mesh castShadow position={[-0.36, -0.5, 0.12]}>
        <cylinderGeometry args={[0.06, 0.05, 0.1, 14]} />
        <meshStandardMaterial color={room.terracotta} />
      </mesh>
      <mesh castShadow position={[-0.36, -0.42, 0.12]}>
        <sphereGeometry args={[0.065, 12, 10]} />
        <meshStandardMaterial color={room.plantLeaf} roughness={0.9} />
      </mesh>
      {/* moonlight spilling in */}
      <DecorLight color="#8DB2F0" distance={5} intensity={1.1} position={[0, -0.1, 0.7]} />
    </group>
  );
}

/** Telescope aimed at the window — Galaxy, SkyBlock and the Space Apps year. */
export function Telescope() {
  return (
    <group position={[3.7, 0, -2.95]} rotation={[0, 0.5, 0]}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh castShadow key={i} position={[Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2]} rotation={[Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42]}>
            <cylinderGeometry args={[0.018, 0.018, 0.9, 8]} />
            <meshStandardMaterial color={room.umber} />
          </mesh>
        );
      })}
      <mesh castShadow position={[0, 0.86, 0]}>
        <sphereGeometry args={[0.05, 12, 10]} />
        <meshStandardMaterial color={room.metal} metalness={0.4} roughness={0.4} />
      </mesh>
      <group position={[0, 0.95, 0]} rotation={[0.9, 0, 0]}>
        <mesh castShadow position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.075, 0.06, 0.72, 20]} />
          <meshStandardMaterial color={room.paper} metalness={0.1} roughness={0.45} />
        </mesh>
        <mesh castShadow position={[0, 0.46, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.06, 20]} />
          <meshStandardMaterial color={room.cobalt} roughness={0.5} />
        </mesh>
        <mesh castShadow position={[0, -0.26, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.1, 10]} />
          <meshStandardMaterial color={room.ink} />
        </mesh>
      </group>
    </group>
  );
}

/* ─────────────────────────────── wall pieces ─────────────────────────────── */

const pins = [
  { url: '/assets/room/pin-agrofarm.webp', x: -0.72, y: 0.12, r: 0.05 },
  { url: '/assets/room/pin-galaxy.webp', x: -0.08, y: 0.2, r: -0.04 },
  { url: '/assets/room/pin-violethat.webp', x: 0.58, y: 0.1, r: 0.06 },
] as const;

const notes = [
  { color: room.amber, x: -0.5, y: -0.38, r: -0.06 },
  { color: room.sage, x: 0.16, y: -0.34, r: 0.05 },
  { color: '#9BB4E0', x: 0.78, y: -0.4, r: -0.03 },
] as const;

/** Project board: a corkboard with polaroids of this year's work. */
export function ProjectBoard() {
  return (
    <group position={[0, 1.62, -3.5]}>
      <Block color={room.umber} radius={0.03} size={[2.4, 1.5, 0.06]} />
      <Block color="#B89A72" position={[0, 0, 0.03]} radius={0.015} size={[2.24, 1.34, 0.02]} />
      <Suspense fallback={null}>
        {pins.map((pin) => (
          <group key={pin.url} position={[pin.x, pin.y, 0.05]} rotation={[0, 0, pin.r]}>
            <Block color={room.paper} radius={0.006} size={[0.46, 0.52, 0.012]} />
            <ImagePlane position={[0, 0.035, 0.008]} size={[0.4, 0.4]} url={pin.url} />
            <mesh position={[0, 0.24, 0.02]}>
              <sphereGeometry args={[0.022, 10, 10]} />
              <meshStandardMaterial color="#C8453A" roughness={0.4} />
            </mesh>
          </group>
        ))}
      </Suspense>
      {notes.map((note) => (
        <Block
          color={note.color}
          key={note.x}
          position={[note.x, note.y, 0.05]}
          radius={0.004}
          rotation={[0, 0, note.r]}
          size={[0.3, 0.26, 0.01]}
        />
      ))}
    </group>
  );
}

/** Highlights wall: the Quetzpaciales team badge and a framed Galaxy render. */
export function HighlightsWall() {
  return (
    <group position={[2.0, 0, -3.55]}>
      <Suspense fallback={null}>
        <group position={[-0.38, 1.82, 0]}>
          <Block color={room.night} radius={0.03} size={[0.98, 0.98, 0.04]} />
          <ImagePlane position={[0, 0, 0.025]} size={[0.86, 0.86]} url="/assets/team/quetzpaciales.webp" />
        </group>
        <group position={[0.58, 1.98, 0]}>
          <Block color={room.sandLight} radius={0.02} size={[0.62, 0.62, 0.04]} />
          <ImagePlane position={[0, 0, 0.025]} size={[0.52, 0.52]} url="/assets/room/pin-galaxy.webp" />
        </group>
      </Suspense>
    </group>
  );
}

/** Framed photo on the left wall. */
export function Portrait() {
  return (
    <group position={[-4.42, 1.62, 0.42]} rotation={[0, Math.PI / 2, 0]}>
      <Block color={room.umber} radius={0.03} size={[0.96, 1.26, 0.05]} />
      <Block color={room.paper} position={[0, 0, 0.026]} radius={0.01} size={[0.84, 1.12, 0.01]} />
      <Suspense fallback={null}>
        <ImagePlane position={[0, 0.02, 0.034]} size={[0.68, 0.9]} url="/assets/room/portrait.webp" />
      </Suspense>
    </group>
  );
}

/* ─────────────────────────────── furniture ───────────────────────────────── */

const bookPalette = [room.amber, room.cobalt, room.sage, room.slate, room.paper, '#C8453A', room.sandLight];

export function Bookshelf() {
  const books = useMemo(() => {
    const rand = seeded(3);
    const rows = [0.3, 0.74, 1.19];
    return rows.flatMap((y, row) => {
      const items: { y: number; z: number; h: number; w: number; tilt: number; color: string }[] = [];
      let z = -0.66;
      while (z < 0.62) {
        const w = 0.06 + rand() * 0.05;
        const h = 0.26 + rand() * 0.14;
        const gap = rand() > 0.85 ? 0.12 : 0.006;
        items.push({
          y: y + h / 2,
          z: z + w / 2,
          h,
          w,
          tilt: gap > 0.1 ? -0.25 : 0,
          color: bookPalette[Math.floor(rand() * bookPalette.length)] ?? room.paper,
        });
        z += w + gap;
        if (row === 2 && z > 0.1) break; // leave room for the plant
      }
      return items;
    });
  }, []);

  return (
    <group position={[3.82, 0, -1.16]}>
      <Block color={room.umber} position={[0.12, 0.95, 0]} radius={0.02} size={[0.5, 1.9, 0.05]} />
      {[-0.76, 0.76].map((z) => (
        <Block color={room.sand} key={z} position={[0, 0.95, z]} radius={0.02} size={[0.6, 1.9, 0.05]} />
      ))}
      {[0.06, 0.28, 0.72, 1.17, 1.62, 1.88].map((y) => (
        <Block color={room.sand} key={y} position={[0, y, 0]} radius={0.012} size={[0.6, 0.04, 1.54]} />
      ))}
      {books.map((book, i) => (
        <Block
          color={book.color}
          key={i}
          position={[-0.02, book.y, book.z]}
          radius={0.008}
          rotation={[book.tilt, 0, 0]}
          size={[0.4, book.h, book.w]}
        />
      ))}
      {/* top shelf: plant, trophy and the VioletHat cartridge box */}
      <mesh castShadow position={[0, 1.71, 0.42]}>
        <cylinderGeometry args={[0.09, 0.07, 0.15, 16]} />
        <meshStandardMaterial color={room.terracotta} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh castShadow key={i} position={[Math.cos(i * 1.6) * 0.06, 1.86, 0.42 + Math.sin(i * 1.6) * 0.06]} rotation={[Math.sin(i) * 0.5, 0, Math.cos(i) * 0.5]}>
          <sphereGeometry args={[0.08, 10, 8]} />
          <meshStandardMaterial color={i % 2 ? room.plantLeaf : room.plantLeafDark} roughness={0.9} />
        </mesh>
      ))}
      <Block color="#7B5BA6" position={[-0.02, 1.76, -0.3]} radius={0.01} size={[0.16, 0.24, 0.04]} />
      <mesh castShadow position={[-0.02, 1.72, -0.02]}>
        <cylinderGeometry args={[0.04, 0.06, 0.16, 12]} />
        <meshStandardMaterial color={room.amber} metalness={0.5} roughness={0.35} />
      </mesh>
    </group>
  );
}

export function Mailbox() {
  return (
    <group position={[3.7, 0, 1.2]}>
      <mesh castShadow position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 0.9, 12]} />
        <meshStandardMaterial color={room.umber} />
      </mesh>
      <Block color={room.cobalt} position={[0, 0.98, 0]} radius={0.04} size={[0.34, 0.24, 0.52]} />
      <mesh castShadow position={[0, 1.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.52, 20, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color={room.cobalt} roughness={0.7} />
      </mesh>
      <Block color={room.paper} position={[-0.175, 1.0, 0]} radius={0.005} size={[0.01, 0.06, 0.3]} />
      {/* flag up: there is mail */}
      <Block color={room.amber} position={[0.0, 1.18, 0.29]} radius={0.01} size={[0.03, 0.34, 0.03]} />
      <Block color={room.amber} position={[-0.07, 1.3, 0.29]} radius={0.01} size={[0.13, 0.09, 0.02]} />
    </group>
  );
}

export function GameCorner() {
  return (
    <group position={[4.05, 0, 2.7]}>
      <Block color={room.umber} position={[0, 0.24, 0]} radius={0.03} size={[0.55, 0.48, 1.0]} />
      <Block color={room.sandLight} position={[-0.276, 0.24, -0.24]} radius={0.01} size={[0.01, 0.36, 0.42]} />
      <Block color={room.sandLight} position={[-0.276, 0.24, 0.24]} radius={0.01} size={[0.01, 0.36, 0.42]} />
      {/* handheld console dock, screen facing into the room */}
      <group position={[-0.1, 0.58, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <Block color="#1D2129" position={[0, -0.06, 0]} radius={0.01} size={[0.22, 0.1, 0.06]} />
        <Block color="#1A1A1A" position={[0, 0.03, 0.005]} radius={0.012} size={[0.3, 0.18, 0.02]} />
        <mesh position={[0, 0.03, 0.017]}>
          <planeGeometry args={[0.2, 0.13]} />
          <meshStandardMaterial color="#0D1117" emissive={room.ice} emissiveIntensity={0.25} />
        </mesh>
        <Block color="#E5534B" position={[-0.17, 0.03, 0.005]} radius={0.012} size={[0.045, 0.18, 0.024]} />
        <Block color={room.cobalt} position={[0.17, 0.03, 0.005]} radius={0.012} size={[0.045, 0.18, 0.024]} />
      </group>
      <DecorLight color={room.ice} distance={1.2} intensity={0.25} position={[-0.3, 0.7, 0]} />
    </group>
  );
}

export function Bed() {
  return (
    <group position={[-3.1, 0, 2.45]}>
      <Block color={room.umber} position={[0, 0.18, 0]} radius={0.04} size={[2.12, 0.26, 1.48]} />
      <Block color={room.sandLight} position={[-1.08, 0.5, 0]} radius={0.05} size={[0.08, 0.86, 1.5]} />
      <Block color={room.paper} position={[0.02, 0.4, 0]} radius={0.07} size={[2.0, 0.2, 1.38]} />
      {/* duvet with a folded band */}
      <Block color={room.slate} position={[0.3, 0.51, 0.02]} radius={0.05} size={[1.44, 0.08, 1.42]} />
      <Block color={room.paper} position={[-0.36, 0.53, 0.02]} radius={0.04} size={[0.16, 0.08, 1.42]} />
      {/* pillows */}
      <Block color={room.paper} position={[-0.74, 0.58, -0.32]} radius={0.08} rotation={[0, 0, 0.12]} size={[0.32, 0.17, 0.56]} />
      <Block color={room.amber} position={[-0.7, 0.58, 0.34]} radius={0.08} rotation={[0, 0, 0.12]} size={[0.3, 0.16, 0.5]} />
      {/* VioletHat: a purple Game Boy Advance left on the bed */}
      <group position={[0.42, 0.57, -0.22]} rotation={[-Math.PI / 2, 0, 0.5]}>
        <Block color="#7B5BA6" radius={0.02} size={[0.24, 0.13, 0.03]} />
        <mesh position={[0, 0.005, 0.016]}>
          <planeGeometry args={[0.1, 0.07]} />
          <meshStandardMaterial color="#0D1117" emissive="#C8458F" emissiveIntensity={0.35} />
        </mesh>
      </group>
      {/* nightstand + lamp */}
      <group position={[-1.16, 0, 0.86]}>
        <Block color={room.sand} position={[0, 0.27, 0]} radius={0.03} size={[0.44, 0.54, 0.42]} />
        <Block color={room.umber} position={[0.225, 0.36, 0]} radius={0.005} size={[0.01, 0.04, 0.16]} />
        <mesh castShadow position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 0.12, 14]} />
          <meshStandardMaterial color={room.sage} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.79, 0]}>
          <cylinderGeometry args={[0.12, 0.17, 0.2, 20, 1, true]} />
          <meshStandardMaterial
            color="#FFE2BC"
            emissive={room.amber}
            emissiveIntensity={0.6}
            side={THREE.DoubleSide}
          />
        </mesh>
        <pointLight color={room.amber} distance={3.2} intensity={0.9} position={[0, 0.85, 0]} />
      </group>
    </group>
  );
}

export function PottedPlant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const leaves = useMemo(() => {
    const rand = seeded(Math.round(position[0] * 100 + position[2] * 10));
    return Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + rand() * 0.4;
      return {
        position: [Math.cos(a) * 0.14, 0.62 + rand() * 0.32, Math.sin(a) * 0.14] as [number, number, number],
        rotation: [Math.sin(a) * 0.7, a, Math.cos(a) * 0.7] as [number, number, number],
        dark: i % 2 === 0,
      };
    });
  }, [position]);
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.2, 0.15, 0.4, 20]} />
        <meshStandardMaterial color={room.terracotta} roughness={0.85} />
      </mesh>
      <mesh castShadow position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.015, 0.02, 0.4, 6]} />
        <meshStandardMaterial color={room.plantLeafDark} />
      </mesh>
      {leaves.map((leaf, i) => (
        <mesh castShadow key={i} position={leaf.position} rotation={leaf.rotation} scale={[1, 0.35, 1.6]}>
          <sphereGeometry args={[0.13, 10, 8]} />
          <meshStandardMaterial color={leaf.dark ? room.plantLeafDark : room.plantLeaf} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

export function Plants() {
  return (
    <>
      <PottedPlant position={[4.05, 0, 0.1]} />
      <PottedPlant position={[-4.05, 0, -0.3]} scale={0.85} />
    </>
  );
}

export function MainRoomProps() {
  return (
    <>
      <MainRoomShellDetails />
      <DeskSetup />
      <NightWindow />
      <Telescope />
      <ProjectBoard />
      <HighlightsWall />
      <Portrait />
      <Bookshelf />
      <Mailbox />
      <GameCorner />
      <Bed />
      <Plants />
    </>
  );
}
