import { useMemo } from 'react';
import * as THREE from 'three';
import { room } from './palette';
import { FairyLights } from './MainRoomProps';
import { DecorLight } from './quality';
import { Block, seeded, useCanvasTexture } from './shared';

// Archive room layout (rooms.ts): side walls at x = ±3.75, back wall at z = -3.0.

const visionNotes = [
  { color: room.amber, x: -0.78, y: 0.24, r: 0.06 },
  { color: room.sage, x: -0.3, y: 0.0, r: -0.05 },
  { color: '#9BB4E0', x: 0.26, y: 0.3, r: 0.04 },
  { color: room.paper, x: 0.62, y: -0.12, r: -0.08 },
  { color: room.amber, x: 0.92, y: 0.24, r: 0.07 },
] as const;

function VisionBoard() {
  return (
    <group position={[-1.5, 1.62, -2.88]}>
      <Block color={room.umber} radius={0.03} size={[2.5, 1.6, 0.06]} />
      <Block color="#B89A72" position={[0, 0, 0.03]} radius={0.015} size={[2.32, 1.42, 0.02]} />
      {visionNotes.map((note) => (
        <group key={note.x} position={[note.x, note.y, 0.05]} rotation={[0, 0, note.r]}>
          <Block color={note.color} radius={0.004} size={[0.36, 0.3, 0.01]} />
          <mesh position={[0, 0.12, 0.015]}>
            <sphereGeometry args={[0.02, 10, 10]} />
            <meshStandardMaterial color="#C8453A" roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* string connecting goals */}
      <mesh position={[-0.26, 0.24, 0.07]} rotation={[0, 0, -0.42]}>
        <boxGeometry args={[1.16, 0.012, 0.01]} />
        <meshStandardMaterial color="#C8453A" />
      </mesh>
      <mesh position={[0.44, 0.18, 0.07]} rotation={[0, 0, 0.55]}>
        <boxGeometry args={[0.92, 0.012, 0.01]} />
        <meshStandardMaterial color="#C8453A" />
      </mesh>
    </group>
  );
}

const paperLines = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.fillStyle = room.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = room.ink;
  ctx.fillRect(10, 10, w * 0.6, 8);
  ctx.globalAlpha = 0.35;
  for (let y = 30; y < h - 8; y += 10) ctx.fillRect(10, y, w - 20 - ((y * 7) % 30), 4);
};

function BulletinBoard() {
  const paper = useCanvasTexture(96, 120, paperLines);
  const papers = [
    { x: -0.62, y: 0.18, r: 0.05 },
    { x: -0.14, y: -0.1, r: -0.04 },
    { x: 0.34, y: 0.24, r: 0.08 },
    { x: 0.66, y: -0.2, r: -0.07 },
  ];
  return (
    <group position={[1.3, 1.6, -2.88]}>
      <Block color={room.umber} radius={0.03} size={[2.1, 1.45, 0.06]} />
      <Block color={room.sand} position={[0, 0, 0.03]} radius={0.015} size={[1.94, 1.29, 0.02]} />
      {papers.map((item) => (
        <mesh key={item.x} position={[item.x, item.y, 0.05]} rotation={[0, 0, item.r]}>
          <planeGeometry args={[0.34, 0.42]} />
          <meshStandardMaterial map={paper} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function Trophy({ position, scale = 1, color = room.amber }: { position: [number, number, number]; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      <Block color={room.umberDeep} position={[0, 0.03, 0]} radius={0.01} size={[0.12, 0.06, 0.12]} />
      <mesh castShadow position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.018, 0.03, 0.08, 10]} />
        <meshStandardMaterial color={color} metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh castShadow position={[0, 0.19, 0]}>
        <cylinderGeometry args={[0.07, 0.035, 0.12, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.12} metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

function TrophyShelf() {
  const rows = [0.62, 1.18, 1.74];
  const slots = [-0.55, 0, 0.55];
  return (
    <group position={[3.08, 0, 1.2]}>
      <Block color={room.umber} position={[0.16, 1.05, 0]} radius={0.02} size={[0.06, 2.1, 1.86]} />
      {[-0.92, 0.92].map((z) => (
        <Block color={room.sand} key={z} position={[0, 1.05, z]} radius={0.02} size={[0.42, 2.1, 0.05]} />
      ))}
      {[0.06, ...rows, 2.08].map((y) => (
        <Block color={room.sand} key={y} position={[0, y, 0]} radius={0.012} size={[0.42, 0.04, 1.8]} />
      ))}
      {rows.map((y, row) =>
        slots.map((z, slot) => (
          <Trophy
            color={row === 1 && slot === 1 ? room.ice : slot === 2 ? room.sandLight : room.amber}
            key={`${row}-${slot}`}
            position={[-0.04, y + 0.02, z]}
            scale={row === 1 && slot === 1 ? 1.35 : 1}
          />
        )),
      )}
      <DecorLight color={room.amber} distance={3.2} intensity={0.55} position={[-0.7, 1.9, 0]} />
    </group>
  );
}

function paintFeed(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#0D1820';
  ctx.fillRect(0, 0, w, h);
  const rand = seeded(11);
  for (let y = 12; y < h - 6; y += 13) {
    ctx.fillStyle = room.amber;
    ctx.fillRect(8, y, 26, 5);
    ctx.fillStyle = rand() > 0.5 ? room.ice : room.sage;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(40, y, 30 + rand() * (w - 80), 5);
    ctx.globalAlpha = 1;
  }
}

function DevTerminal() {
  const feed = useCanvasTexture(256, 176, paintFeed);
  const keys = useMemo(() => new THREE.BoxGeometry(0.5, 0.03, 0.16), []);
  return (
    <group position={[2.95, 0, -0.9]}>
      <Block color={room.sand} position={[0, 0.5, 0]} radius={0.03} size={[0.8, 0.07, 1.3]} />
      {[-0.55, 0.55].map((z) => (
        <Block color={room.umber} key={z} position={[0, 0.24, z]} size={[0.7, 0.48, 0.06]} />
      ))}
      {/* rounded CRT facing into the room */}
      <group position={[0.1, 0.82, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <Block color={room.paper} radius={0.07} size={[0.7, 0.54, 0.42]} />
        <Block color="#1A1F27" position={[0, 0.01, 0.2]} radius={0.04} size={[0.58, 0.42, 0.04]} />
        <mesh position={[0, 0.01, 0.224]}>
          <planeGeometry args={[0.5, 0.35]} />
          <meshStandardMaterial emissive="#ffffff" emissiveIntensity={0.7} emissiveMap={feed} map={feed} />
        </mesh>
      </group>
      <mesh castShadow geometry={keys} position={[-0.25, 0.555, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <meshStandardMaterial color="#242A33" roughness={0.7} />
      </mesh>
      <DecorLight color={room.ice} distance={2.4} intensity={0.45} position={[-0.45, 1, 0]} />
    </group>
  );
}

export function ArchiveRoomProps() {
  return (
    <>
      <VisionBoard />
      <BulletinBoard />
      <TrophyShelf />
      <DevTerminal />
      <FairyLights count={26} fromX={-3.5} toX={3.5} y={2.72} z={-2.88} />
      <pointLight color={room.amber} distance={7} intensity={0.9} position={[0, 2.4, 0.4]} />
      <Block color={room.sageDeep} position={[-0.2, 0.045, 0.2]} radius={0.012} size={[2.6, 0.025, 1.7]} />
      <Block color={room.sage} position={[-0.2, 0.052, 0.2]} radius={0.01} size={[2.36, 0.02, 1.46]} />
    </>
  );
}
