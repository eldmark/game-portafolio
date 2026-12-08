import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Trophy } from '@portfolio/shared';
import { usePortfolioStore } from '@/lib/store';
import { trophyStyle, type TrophyShape } from '@/lib/trophy-style';
import { useGoalsAndTrophies } from '@/lib/useGoalsAndTrophies';
import { room } from './palette';
import { Block } from './shared';

// Shapes drawn in the same 64×64 space as the badges in lib/trophy-style.tsx (y down).
const outlines: Partial<Record<TrophyShape, [number, number][]>> = {
  shield: [[32, 4], [55, 11], [55, 29], [52, 42], [43, 53], [32, 60], [21, 53], [12, 42], [9, 29], [9, 11]],
  star: [[32, 3], [39, 17], [54, 13], [49, 28], [61, 37], [46, 42], [46, 58], [32, 50], [18, 58], [18, 42], [3, 37], [15, 28], [10, 13], [25, 17]],
};

function extruded(shape: TrophyShape) {
  const points = outlines[shape]!;
  const outline = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2((x - 32) / 64, (32 - y) / 64)));
  const geometry = new THREE.ExtrudeGeometry(outline, { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
  geometry.center();
  return geometry;
}

function TrophyModel({ trophy, position, highlighted }: { trophy: Trophy; position: [number, number, number]; highlighted: boolean }) {
  const style = trophyStyle(trophy.category);
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(() => (outlines[style.shape] ? extruded(style.shape) : null), [style.shape]);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: style.color, emissive: style.color, emissiveIntensity: 0.1, metalness: 0.65, roughness: 0.28 }),
    [style.color],
  );

  useFrame((state, delta) => {
    if (!group.current) return;
    const goal = highlighted ? 1.22 : 1;
    const next = THREE.MathUtils.damp(group.current.scale.x, goal, 8, delta);
    group.current.scale.setScalar(next);
    group.current.rotation.y = highlighted ? Math.sin(state.clock.elapsedTime * 1.6) * 0.35 : THREE.MathUtils.damp(group.current.rotation.y, 0, 6, delta);
    material.emissiveIntensity = THREE.MathUtils.damp(material.emissiveIntensity, highlighted ? 0.55 : 0.1, 8, delta);
  });

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    const store = usePortfolioStore.getState();
    if (store.activeOverlay !== 'trophies') store.setOverlay('trophies');
    store.setFocusedItem(trophy.id);
  };

  return (
    <group
      onClick={select}
      onPointerOut={() => (document.body.style.cursor = '')}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      position={position}
      scale={0.78}
    >
      <Block color={room.umberDeep} position={[0, 0.025, 0]} radius={0.01} size={[0.15, 0.05, 0.15]} />
      <group ref={group}>
        {style.shape === 'cup' ? (
          <>
            <mesh castShadow material={material} position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.02, 0.035, 0.09, 12]} />
            </mesh>
            <mesh castShadow material={material} position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.085, 0.04, 0.15, 18]} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh castShadow key={side} material={material} position={[0, 0.23, side * 0.088]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.035, 0.009, 8, 16, Math.PI]} />
              </mesh>
            ))}
          </>
        ) : null}
        {style.shape === 'medal' || style.shape === 'hex' ? (
          <>
            {/* a small easel behind the disc */}
            <Block color={room.umber} position={[0.05, 0.13, 0]} radius={0.006} rotation={[0, 0, -0.32]} size={[0.02, 0.2, 0.05]} />
            <mesh castShadow material={material} position={[0, 0.16, 0]} rotation={[0, 0, Math.PI / 2 - 0.12]}>
              <cylinderGeometry args={[0.11, 0.11, 0.028, style.shape === 'hex' ? 6 : 28]} />
            </mesh>
            {style.shape === 'medal' ? (
              <>
                <Block color={style.deep} position={[0.012, 0.3, -0.035]} radius={0.004} rotation={[0.35, 0, 0]} size={[0.01, 0.1, 0.04]} />
                <Block color={style.color} position={[0.012, 0.3, 0.035]} radius={0.004} rotation={[-0.35, 0, 0]} size={[0.01, 0.1, 0.04]} />
              </>
            ) : null}
          </>
        ) : null}
        {geometry ? (
          <>
            <mesh castShadow material={material} position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
            </mesh>
            <mesh castShadow geometry={geometry} material={material} position={[0, 0.24, 0]} rotation={[0, -Math.PI / 2, 0]} scale={0.3} />
          </>
        ) : null}
      </group>
    </group>
  );
}

const ROWS = [1.74, 1.18, 0.62];
const SLOTS = [-0.55, 0, 0.55];

/** The archive's trophy shelf, filled from the same trophies the list shows (first nine). */
export function ShelfTrophies() {
  const { trophies } = useGoalsAndTrophies();
  const focusedItem = usePortfolioStore((state) => state.focusedItem);
  return (
    <>
      {trophies.slice(0, ROWS.length * SLOTS.length).map((trophy, index) => (
        <TrophyModel
          highlighted={trophy.id === focusedItem}
          key={trophy.id}
          position={[-0.04, ROWS[Math.floor(index / SLOTS.length)]! + 0.02, SLOTS[index % SLOTS.length]!]}
          trophy={trophy}
        />
      ))}
    </>
  );
}
