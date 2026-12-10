import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { portfolioProjects, type ProjectContent } from '@portfolio/shared';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { usePortfolioStore } from '@/lib/store';
import { room } from '../palette';
import { DecorLight } from '../quality';
import { Block, useCanvasTexture } from '../shared';

/* An original home console: CRT, console unit, pad and a rack of cartridges.
   Each cartridge is one project of the systems theme. */

const projects = portfolioProjects.filter((p) => p.themes.includes('systems'));

// one label colour per cartridge, cycled from the room palette
const LABELS = [room.amber, room.cobalt, room.ice, room.sage, room.amberDeep, room.slate];

const CART_W = 0.17;
const CART_H = 0.2;
const CART_D = 0.035;
const cartBodyGeo = new THREE.BoxGeometry(CART_W, CART_H, CART_D);
const cartLabelGeo = new THREE.BoxGeometry(CART_W * 0.76, 0.07, 0.006);
const cartPinsGeo = new THREE.BoxGeometry(CART_W * 0.7, 0.025, CART_D * 0.7);
const cartBodyMat = new THREE.MeshStandardMaterial({ color: room.umberDeep, roughness: 0.7 });
const cartPinsMat = new THREE.MeshStandardMaterial({ color: room.amberDeep, roughness: 0.4, metalness: 0.5 });

function Cartridge({ project, color, position }: { project: ProjectContent; color: string; position: [number, number, number] }) {
  const group = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const labelMat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: 0.15 }), [color]);
  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    g.position.y = THREE.MathUtils.damp(g.position.y, position[1] + (hovered ? 0.05 : 0), 10, delta);
    g.position.z = THREE.MathUtils.damp(g.position.z, position[2] + (hovered ? 0.03 : 0), 10, delta);
  });
  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        usePortfolioStore.getState().openProject(project.slug);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = '';
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      position={position}
      ref={group}
      rotation={[-0.12, 0, 0]}
    >
      <mesh geometry={cartBodyGeo} material={cartBodyMat} position={[0, CART_H / 2, 0]} />
      <mesh geometry={cartLabelGeo} material={labelMat} position={[0, CART_H * 0.58, CART_D / 2 + 0.002]} />
      <mesh geometry={cartPinsGeo} material={cartPinsMat} position={[0, 0.0125, 0]} />
      {hovered ? (
        <Html center position={[0, CART_H + 0.08, 0.02]} zIndexRange={[20, 0]}>
          <div className="world-marker-label">{project.title.split(' — ')[0]}</div>
        </Html>
      ) : null}
    </group>
  );
}

function Screen() {
  const scan = useCanvasTexture(4, 32, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 2);
  });
  scan.wrapS = scan.wrapT = THREE.RepeatWrapping;
  scan.repeat.set(1, 6);
  const base = useRef<THREE.MeshBasicMaterial>(null);
  const ball = useRef<THREE.Mesh>(null);
  const padL = useRef<THREE.Mesh>(null);
  const padR = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    scan.offset.y = (t * 0.05) % 1;
    base.current?.color.setRGB(0.1 + 0.03 * Math.sin(t * 2), 0.32 + 0.05 * Math.sin(t * 1.3), 0.34);
    if (ball.current) ball.current.position.set(Math.sin(t * 1.7) * 0.18, Math.sin(t * 2.6) * 0.11, 0.002);
    if (padL.current) padL.current.position.y = Math.sin(t * 2.6) * 0.11;
    if (padR.current) padR.current.position.y = Math.sin(t * 2.6 + 0.6) * 0.11;
  });
  return (
    <group position={[0, 0, 0.0]}>
      <mesh>
        <planeGeometry args={[0.5, 0.38]} />
        <meshBasicMaterial color="#1c5559" ref={base} toneMapped={false} />
      </mesh>
      <mesh position={[-0.22, 0, 0.002]} ref={padL}>
        <boxGeometry args={[0.02, 0.08, 0.002]} />
        <meshBasicMaterial color={room.ice} toneMapped={false} />
      </mesh>
      <mesh position={[0.22, 0, 0.002]} ref={padR}>
        <boxGeometry args={[0.02, 0.08, 0.002]} />
        <meshBasicMaterial color={room.ice} toneMapped={false} />
      </mesh>
      <mesh ref={ball}>
        <boxGeometry args={[0.025, 0.025, 0.002]} />
        <meshBasicMaterial color={room.amber} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[0.5, 0.38]} />
        <meshBasicMaterial depthWrite={false} map={scan} toneMapped={false} transparent />
      </mesh>
    </group>
  );
}

export function GameConsole() {
  const cable = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.62, 0.43, 0.3),
      new THREE.Vector3(0.55, 0.405, 0.38),
      new THREE.Vector3(0.45, 0.405, 0.3),
      new THREE.Vector3(0.45, 0.43, 0.17),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.006, 5, false);
  }, []);
  const led = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (led.current) led.current.emissiveIntensity = 1.2 + 0.6 * Math.sin(clock.elapsedTime * 3);
  });

  return (
    <group>
      {/* TV stand */}
      <Block color={room.wainscot} position={[0, 0.2, 0]} size={[1.5, 0.4, 0.62]} />
      <Block color={room.umberDeep} position={[-0.38, 0.2, 0.311]} size={[0.62, 0.26, 0.01]} />
      <Block color={room.umber} position={[0.38, 0.2, 0.311]} size={[0.62, 0.26, 0.01]} />
      <Block color={room.amberDeep} metalness={0.4} position={[-0.38, 0.2, 0.32]} size={[0.06, 0.012, 0.01]} />
      <Block color={room.amberDeep} metalness={0.4} position={[0.38, 0.2, 0.32]} size={[0.06, 0.012, 0.01]} />

      {/* CRT */}
      <group position={[-0.45, 0.4, 0.02]}>
        <Block color={room.sandLight} position={[0, 0.3, 0]} size={[0.74, 0.58, 0.42]} />
        <Block color={room.sand} position={[0, 0.3, -0.28]} size={[0.5, 0.4, 0.2]} />
        <Block color={room.umberDeep} position={[0, 0.32, 0.206]} size={[0.6, 0.46, 0.02]} />
        <group position={[0, 0.32, 0.222]}>
          <Screen />
        </group>
        <Block color={room.umberDeep} position={[0.31, 0.12, 0.215]} size={[0.05, 0.05, 0.02]} />
        <Block color={room.umberDeep} position={[0.31, 0.2, 0.215]} size={[0.05, 0.05, 0.02]} />
        {([-0.12, 0.12] as const).map((x) => (
          <mesh key={x} position={[x * 0.9, 0.78, 0]} rotation={[0, 0, x < 0 ? 0.55 : -0.55]}>
            <cylinderGeometry args={[0.005, 0.005, 0.3, 4]} />
            <meshStandardMaterial color={room.metal} metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        <DecorLight color={room.ice} distance={1.4} intensity={0.5} position={[0, 0.35, 0.5]} />
      </group>

      {/* console unit */}
      <group position={[0.45, 0.4, 0.05]}>
        <Block color={room.sand} position={[0, 0.035, 0]} size={[0.42, 0.07, 0.3]} />
        <Block color={room.umberDeep} position={[0, 0.073, -0.03]} size={[0.2, 0.01, 0.02]} />
        <Block color={room.umberDeep} position={[0, 0.045, 0.151]} size={[0.14, 0.014, 0.004]} />
        <mesh position={[0.17, 0.045, 0.152]}>
          <boxGeometry args={[0.02, 0.012, 0.004]} />
          <meshStandardMaterial color={room.amber} emissive={room.amber} ref={led} />
        </mesh>
      </group>

      {/* controller + cable */}
      <group position={[0.62, 0.4, 0.3]} rotation={[0, 0.2, 0]}>
        <Block color={room.slate} position={[0, 0.014, 0]} radius={0.015} size={[0.15, 0.028, 0.075]} />
        <Block color={room.ink} position={[-0.045, 0.03, 0]} size={[0.04, 0.006, 0.012]} />
        <Block color={room.ink} position={[-0.045, 0.03, 0]} size={[0.012, 0.006, 0.04]} />
        <Block color={room.amber} position={[0.035, 0.03, 0.01]} radius={0.01} size={[0.016, 0.006, 0.016]} />
        <Block color={room.cobalt} position={[0.06, 0.03, -0.008]} radius={0.01} size={[0.016, 0.006, 0.016]} />
      </group>
      <mesh geometry={cable}>
        <meshStandardMaterial color={room.ink} roughness={0.8} />
      </mesh>

      {/* cartridge rack */}
      <Block color={room.umber} position={[0.12, 0.95, -0.22]} size={[0.03, 1.1, 0.2]} />
      <Block color={room.umber} position={[0.78, 0.95, -0.22]} size={[0.03, 1.1, 0.2]} />
      {[0, 1].map((row) => (
        <Block color={room.wainscot} key={row} position={[0.45, 0.62 + row * 0.4, -0.2]} size={[0.7, 0.025, 0.24]} />
      ))}
      <Block color={room.wainscot} position={[0.45, 1.5, -0.22]} size={[0.7, 0.03, 0.2]} />
      {projects.map((project, i) => {
        const row = Math.floor(i / 3);
        const col = i % 3;
        return (
          <Cartridge
            color={LABELS[i % LABELS.length]!}
            key={project.slug}
            position={[0.45 + (col - 1) * 0.21, 0.6325 + row * 0.4, -0.2]}
            project={project}
          />
        );
      })}
    </group>
  );
}
