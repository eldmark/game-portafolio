import { Html, useCursor } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { portfolioProjects } from '@portfolio/shared';
import { useLocalized } from '@/i18n/useLocalized';
import { originFromElement, originFromPoint, usePortfolioStore } from '@/lib/store';
import { room } from '../palette';
import { DecorLight } from '../quality';
import { Block, useCanvasTexture } from '../shared';

type Project = (typeof portfolioProjects)[number];

const COLS = 4;
const CHASSIS_W = 1.44;
const CHASSIS_Z = 0.3; // front face of the chassis
const SLIDE = 0.15;
const BAY_W = (CHASSIS_W - 0.1) / COLS;
const BAY_ROWS_Y = [0.89, 0.52];
const HANDLE_COLORS = [room.amber, room.cobalt, room.ice, room.sage, room.amberDeep, room.slate];

// Shared by every drive: the trays are the only repeated geometry that animates on its own.
const trayGeometry = new THREE.BoxGeometry(BAY_W - 0.03, 0.31, 0.42);
const frameGeometry = new THREE.BoxGeometry(BAY_W - 0.012, 0.335, 0.006);
const handleGeometry = new THREE.BoxGeometry(BAY_W - 0.1, 0.035, 0.03);
const ledGeometry = new THREE.BoxGeometry(0.025, 0.012, 0.008);
const slotGeometry = new THREE.BoxGeometry(BAY_W - 0.12, 0.008, 0.004);
const trayMaterial = new THREE.MeshStandardMaterial({
  color: '#5A647E',
  roughness: 0.6,
  metalness: 0.2,
});
const frameMaterial = new THREE.MeshStandardMaterial({ color: '#151a24', roughness: 1 });
const slotMaterial = new THREE.MeshStandardMaterial({ color: '#3A4358', roughness: 1 });
const handleMaterials = HANDLE_COLORS.map(
  (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.55 }),
);
// Three blink rhythms shared across the drives, plus one steady bright material for the hovered drive.
const ledMaterials = [0, 1, 2].map(
  () =>
    new THREE.MeshStandardMaterial({
      color: room.ice,
      emissive: room.ice,
      emissiveIntensity: 1,
      toneMapped: false,
    }),
);
const ledHoverMaterial = new THREE.MeshStandardMaterial({
  color: room.amber,
  emissive: room.amber,
  emissiveIntensity: 2.2,
  toneMapped: false,
});

// drei's `transform` mode renders 1 CSS px about 1/39 of a world unit; labels are authored LABEL_PX wide.
const LABEL_PX = 165;
const LABEL_H = 160;
const LABEL_SCALE = ((BAY_W - 0.03) / LABEL_PX) * 39;

const shortTitle = (title: string) => title.split(/\s[—–]\s|[—–]/)[0]?.trim() ?? title;

function Drive({
  project,
  slugs,
  index,
  position,
  closeUp,
  labelsOn,
}: {
  project: Project;
  slugs: string[];
  index: number;
  position: [number, number, number];
  closeUp: boolean;
  labelsOn: boolean;
}) {
  const { project: localize } = useLocalized();
  const tray = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);
  const active = hovered && closeUp;
  useFrame((_, delta) => {
    const group = tray.current;
    if (group)
      group.position.z = THREE.MathUtils.damp(group.position.z, active ? SLIDE : 0, 9, delta);
  });
  const handleMaterial = handleMaterials[index % handleMaterials.length]!;
  return (
    <group position={position}>
      <mesh geometry={frameGeometry} material={frameMaterial} position={[0, 0, 0.002]} />
      <group ref={tray}>
        <mesh
          castShadow={false}
          geometry={trayGeometry}
          material={trayMaterial}
          onClick={(event) => {
            event.stopPropagation();
            const store = usePortfolioStore.getState();
            if (closeUp)
              store.openProject(
                project.slug,
                slugs,
                originFromPoint(event.nativeEvent.clientX, event.nativeEvent.clientY),
              );
            else store.setOverlay('centerpiece');
          }}
          onPointerOut={() => setHovered(false)}
          onPointerOver={(event) => {
            event.stopPropagation();
            setHovered(true);
          }}
          position={[0, 0, -0.2]}
        />
        {[0.07, 0.035, 0].map((y) => (
          <mesh geometry={slotGeometry} key={y} material={slotMaterial} position={[0, y, 0.0125]} />
        ))}
        <mesh geometry={handleGeometry} material={handleMaterial} position={[0, -0.105, 0.017]} />
        <mesh
          geometry={ledGeometry}
          material={active ? ledHoverMaterial : ledMaterials[index % 3]!}
          position={[-BAY_W / 2 + 0.05, 0.125, 0.014]}
        />
        {labelsOn ? (
          <Html
            occlude={false}
            position={[0, 0, 0.02]}
            transform
            scale={LABEL_SCALE}
            zIndexRange={[10, 0]}
          >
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
                width: LABEL_PX,
                height: LABEL_H,
                boxSizing: 'border-box',
                padding: '0 8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                cursor: 'pointer',
                color: active ? room.amber : '#E8EDF7',
                font: '700 17px/1.15 "Instrument Sans Variable", system-ui, sans-serif',
                textShadow: '0 1px 2px rgba(0,0,0,0.7)',
              }}
              type="button"
            >
              <span style={{ maxHeight: LABEL_H - 50, overflow: 'hidden' }}>
                {shortTitle(localize(project).title)}
              </span>
            </button>
          </Html>
        ) : null}
      </group>
    </group>
  );
}

function paintStatus(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#0B1A1E';
  ctx.fillRect(0, 0, w, h);
  // volume usage bars, a heartbeat line and a few status dots
  const bars = [0.8, 0.55, 0.9, 0.35, 0.65, 0.5];
  bars.forEach((v, i) => {
    ctx.fillStyle = '#17323A';
    ctx.fillRect(16 + i * 40, 10, 28, h - 20);
    ctx.fillStyle = v > 0.85 ? room.amber : room.ice;
    ctx.fillRect(16 + i * 40, 10 + (h - 20) * (1 - v), 28, (h - 20) * v);
  });
  ctx.strokeStyle = room.ice;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 280; x < 420; x += 4)
    ctx.lineTo(x, h / 2 + Math.sin(x * 0.25) * (x % 40 < 12 ? 16 : 4));
  ctx.stroke();
  [room.ice, room.ice, room.amber, room.sage].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(450 + i * 18, h / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  });
}

const cablePoints = [
  [
    [-0.6, 1.3, 0.1],
    [-0.8, 1.26, 0.12],
    [-0.82, 0.7, 0.16],
    [-0.85, 0.02, 0.3],
    [-1.05, 0.02, 0.6],
  ],
  [
    [-0.16, 1.3, 0.05],
    [0.3, 1.4, 0.0],
    [0.8, 1.28, 0.05],
    [0.83, 0.7, 0.12],
    [0.88, 0.02, 0.3],
    [1.08, 0.02, 0.6],
  ],
] as const;
const cableGeometries = cablePoints.map(
  (points) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))),
      32,
      0.011,
      5,
    ),
);
const cableMaterials = [
  new THREE.MeshStandardMaterial({ color: room.cobalt, roughness: 0.6 }),
  new THREE.MeshStandardMaterial({ color: room.amber, roughness: 0.6 }),
];

function VentGrille() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const count = 16;
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < count; i += 1)
      mesh.current?.setMatrixAt(i, matrix.makeTranslation(-0.5 + i * (1.0 / (count - 1)), 0, 0));
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh
      args={[undefined, undefined, count]}
      position={[-0.1, 0.21, CHASSIS_Z + 0.003]}
      ref={mesh}
    >
      <boxGeometry args={[0.025, 0.15, 0.008]} />
      <meshStandardMaterial color="#12161f" roughness={1} />
    </instancedMesh>
  );
}

export function BackendNas() {
  const projects = useMemo(
    () => portfolioProjects.filter((project) => project.themes.includes('backend')),
    [],
  );
  const statusTexture = useCanvasTexture(512, 64, paintStatus);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    ledMaterials.forEach((material, i) => {
      // mostly on, with short dropouts at a different rhythm per material
      material.emissiveIntensity = Math.sin(t * (4 + i * 2.3) + i * 2) > -0.35 ? 1.5 : 0.15;
    });
  });
  const bays = useMemo(() => projects.slice(0, COLS * BAY_ROWS_Y.length), [projects]);
  const slugs = useMemo(() => bays.map((project) => project.slug), [bays]);
  const closeUp = usePortfolioStore((s) => s.activeOverlay === 'centerpiece');
  const labelsOn = usePortfolioStore(
    (s) => s.activeOverlay === 'centerpiece' && s.openedProject === null,
  );
  return (
    <group>
      {/* chassis on four feet */}
      {[-0.62, 0.62].flatMap((x) =>
        [-0.2, 0.2].map((z) => (
          <Block
            color="#0F131B"
            key={`${x}${z}`}
            position={[x, 0.03, z]}
            radius={0.01}
            size={[0.1, 0.06, 0.1]}
          />
        )),
      )}
      <Block color="#3A4358" position={[0, 0.66, 0]} radius={0.03} size={[CHASSIS_W, 1.2, 0.6]} />
      <Block
        castShadow={false}
        color="#465069"
        position={[0, 0.7, CHASSIS_Z - 0.006]}
        radius={0.015}
        size={[CHASSIS_W - 0.04, 1.08, 0.012]}
      />
      {/* status display strip + power button */}
      <Block
        castShadow={false}
        color="#0B1013"
        position={[-0.1, 1.16, CHASSIS_Z + 0.002]}
        radius={0.01}
        size={[1.12, 0.12, 0.01]}
      />
      <mesh position={[-0.1, 1.16, CHASSIS_Z + 0.0085]}>
        <planeGeometry args={[1.08, 0.095]} />
        <meshBasicMaterial map={statusTexture} toneMapped={false} />
      </mesh>
      <mesh position={[0.6, 1.16, CHASSIS_Z + 0.008]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.016, 14]} />
        <meshStandardMaterial
          color={room.ice}
          emissive={room.ice}
          emissiveIntensity={0.9}
          toneMapped={false}
        />
      </mesh>
      {bays.map((project, i) => (
        <Drive
          closeUp={closeUp}
          index={i}
          labelsOn={labelsOn}
          key={project.slug}
          position={[
            -CHASSIS_W / 2 + 0.05 + BAY_W * (i % COLS) + BAY_W / 2,
            BAY_ROWS_Y[Math.floor(i / COLS)] ?? 0.7,
            CHASSIS_Z,
          ]}
          project={project}
          slugs={slugs}
        />
      ))}
      <VentGrille />
      {/* small network switch on top, cabled down to the floor */}
      <Block color="#2E3850" position={[-0.38, 1.29, 0.05]} radius={0.01} size={[0.5, 0.05, 0.3]} />
      {cableGeometries.map((geometry, i) => (
        <mesh geometry={geometry} key={i} material={cableMaterials[i]} />
      ))}
      <Block
        castShadow={false}
        color={room.ice}
        emissive={room.ice}
        emissiveIntensity={0.8}
        position={[-0.38, 1.29, 0.203]}
        radius={0.004}
        size={[0.3, 0.012, 0.006]}
      />
      <DecorLight color={room.ice} distance={2.4} intensity={0.5} position={[0, 0.9, 0.9]} />
    </group>
  );
}
