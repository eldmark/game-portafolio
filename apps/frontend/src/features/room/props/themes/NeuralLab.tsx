import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { portfolioProjects, type ProjectContent } from '@portfolio/shared';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { usePortfolioStore } from '@/lib/store';
import { room } from '../palette';
import { DecorLight } from '../quality';
import { Block } from '../shared';

/* A friendly robot beside a neural-network board. The output layer's nodes
   are the projects of the ai theme. */

type Vec3 = [number, number, number];

const projects = portfolioProjects.filter((p) => p.themes.includes('ai'));

const BOARD_X = 0.3;
const BOARD_Y = 1.15;
const LAYERS = [3, 5, 4, projects.length];
const LAYER_X = [-0.36, -0.12, 0.12, 0.36];

function layerNodes(count: number, x: number, span: number): Vec3[] {
  return Array.from({ length: count }, (_, i) => [x, count === 1 ? 0 : (i / (count - 1) - 0.5) * span, 0]);
}

const nodeLayers = LAYERS.map((count, l) => layerNodes(count, LAYER_X[l]!, l === LAYERS.length - 1 ? 1.1 : 0.15 * (count - 1) + 0.1));
const edges: [Vec3, Vec3][] = [];
for (let l = 0; l < nodeLayers.length - 1; l += 1) {
  for (const a of nodeLayers[l]!) for (const b of nodeLayers[l + 1]!) edges.push([a, b]);
}
const smallNodes = nodeLayers.slice(0, -1).flat();
const PULSES = 20;
const noRaycast = () => null;

const nodeGeo = new THREE.IcosahedronGeometry(1, 1);
const projectMat = new THREE.MeshStandardMaterial({ color: room.amber, emissive: room.amber, emissiveIntensity: 0.9, roughness: 0.4 });
const edgeGeo = new THREE.BoxGeometry(0.004, 0.004, 1);

function ProjectNode({ project, position }: { project: ProjectContent; position: Vec3 }) {
  const mesh = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    const s = THREE.MathUtils.damp(m.scale.x, hovered ? 0.07 : 0.045, 10, delta);
    m.scale.setScalar(s);
  });
  return (
    <group position={position}>
      <mesh
        geometry={nodeGeo}
        material={projectMat}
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
        ref={mesh}
        scale={0.045}
      />
      {hovered ? (
        <Html center position={[0, 0.09, 0]} zIndexRange={[20, 0]}>
          <div className="world-marker-label">{project.title.split(' — ')[0]}</div>
        </Html>
      ) : null}
    </group>
  );
}

function Network() {
  const edgeMesh = useRef<THREE.InstancedMesh>(null);
  const nodeMesh = useRef<THREE.InstancedMesh>(null);
  const pulseMesh = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({ obj: new THREE.Object3D(), a: new THREE.Vector3(), b: new THREE.Vector3() }), []);

  useLayoutEffect(() => {
    const { obj, a, b } = tmp;
    edges.forEach(([from, to], i) => {
      a.set(...from);
      b.set(...to);
      obj.position.copy(a).add(b).multiplyScalar(0.5);
      obj.lookAt(b);
      obj.scale.set(1, 1, a.distanceTo(b));
      obj.updateMatrix();
      edgeMesh.current?.setMatrixAt(i, obj.matrix);
    });
    if (edgeMesh.current) edgeMesh.current.instanceMatrix.needsUpdate = true;
    smallNodes.forEach((p, i) => {
      obj.position.set(...p);
      obj.rotation.set(0, 0, 0);
      obj.scale.setScalar(0.022);
      obj.updateMatrix();
      nodeMesh.current?.setMatrixAt(i, obj.matrix);
    });
    if (nodeMesh.current) nodeMesh.current.instanceMatrix.needsUpdate = true;
  }, [tmp]);

  useFrame(({ clock }) => {
    const mesh = pulseMesh.current;
    if (!mesh) return;
    const { obj, a, b } = tmp;
    const t = clock.elapsedTime;
    for (let i = 0; i < PULSES; i += 1) {
      const [from, to] = edges[(i * 7) % edges.length]!;
      const k = (t * 0.45 + i * 0.37) % 1;
      a.set(...from);
      b.set(...to);
      obj.position.lerpVectors(a, b, k);
      obj.rotation.set(0, 0, 0);
      obj.scale.setScalar(0.011);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  const outputLayer = nodeLayers[nodeLayers.length - 1]!;
  return (
    <group position={[BOARD_X, BOARD_Y, 0.04]}>
      <instancedMesh args={[edgeGeo, undefined, edges.length]} ref={edgeMesh} raycast={noRaycast}>
        <meshStandardMaterial color={room.sage} emissive={room.sage} emissiveIntensity={0.5} />
      </instancedMesh>
      <instancedMesh args={[nodeGeo, undefined, smallNodes.length]} ref={nodeMesh} raycast={noRaycast}>
        <meshStandardMaterial color={room.ice} emissive={room.ice} emissiveIntensity={0.6} roughness={0.5} />
      </instancedMesh>
      <instancedMesh args={[nodeGeo, undefined, PULSES]} frustumCulled={false} ref={pulseMesh} raycast={noRaycast}>
        <meshBasicMaterial color={room.paper} toneMapped={false} />
      </instancedMesh>
      {projects.map((project, i) => (
        <ProjectNode key={project.slug} position={outputLayer[i]!} project={project} />
      ))}
    </group>
  );
}

function Robot() {
  const head = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (head.current) {
      head.current.rotation.z = Math.sin(t * 0.6) * 0.09;
      head.current.rotation.y = 0.35 + Math.sin(t * 0.35) * 0.12;
    }
    // blink for a moment every ~4 s
    if (eyes.current) eyes.current.scale.y = t % 4 > 3.85 ? 0.1 : 1;
  });
  const body = room.sage;
  const trim = room.sandLight;
  return (
    <group position={[-0.62, 0, 0.1]} rotation={[0, 0.5, 0]}>
      <Block color={room.umber} position={[-0.07, 0.11, 0]} size={[0.09, 0.22, 0.1]} />
      <Block color={room.umber} position={[0.07, 0.11, 0]} size={[0.09, 0.22, 0.1]} />
      <Block color={trim} position={[-0.07, 0.025, 0.02]} size={[0.11, 0.05, 0.16]} />
      <Block color={trim} position={[0.07, 0.025, 0.02]} size={[0.11, 0.05, 0.16]} />
      <Block color={body} position={[0, 0.43, 0]} size={[0.36, 0.34, 0.24]} />
      <Block color={room.night} position={[0, 0.45, 0.121]} size={[0.2, 0.12, 0.006]} />
      <mesh position={[-0.05, 0.45, 0.126]}>
        <boxGeometry args={[0.03, 0.03, 0.004]} />
        <meshBasicMaterial color={room.amber} toneMapped={false} />
      </mesh>
      <mesh position={[0.05, 0.45, 0.126]}>
        <boxGeometry args={[0.03, 0.03, 0.004]} />
        <meshBasicMaterial color={room.ice} toneMapped={false} />
      </mesh>
      <Block color={trim} position={[-0.23, 0.45, 0]} size={[0.08, 0.26, 0.09]} rotation={[0, 0, 0.12]} />
      {/* right arm raised toward the network */}
      <Block color={trim} position={[0.26, 0.55, 0.03]} rotation={[0.2, 0, -0.9]} size={[0.08, 0.26, 0.09]} />
      <Block color={room.umberDeep} position={[0, 0.63, 0]} size={[0.07, 0.06, 0.07]} />
      <group position={[0, 0.66, 0]} ref={head}>
        <Block color={body} position={[0, 0.14, 0]} size={[0.34, 0.28, 0.28]} />
        <Block color={room.night} position={[0, 0.14, 0.141]} size={[0.26, 0.18, 0.006]} />
        <group position={[0, 0.15, 0.147]} ref={eyes}>
          <mesh position={[-0.065, 0, 0]}>
            <boxGeometry args={[0.05, 0.06, 0.004]} />
            <meshBasicMaterial color={room.ice} toneMapped={false} />
          </mesh>
          <mesh position={[0.065, 0, 0]}>
            <boxGeometry args={[0.05, 0.06, 0.004]} />
            <meshBasicMaterial color={room.ice} toneMapped={false} />
          </mesh>
        </group>
        <Block color={trim} position={[-0.185, 0.14, 0]} size={[0.03, 0.1, 0.1]} />
        <Block color={trim} position={[0.185, 0.14, 0]} size={[0.03, 0.1, 0.1]} />
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.12, 4]} />
          <meshStandardMaterial color={room.metal} />
        </mesh>
        <mesh position={[0, 0.41, 0]}>
          <icosahedronGeometry args={[0.025, 0]} />
          <meshStandardMaterial color={room.amber} emissive={room.amber} emissiveIntensity={1} />
        </mesh>
      </group>
    </group>
  );
}

export function NeuralLab() {
  return (
    <group>
      <Robot />
      {/* board on a small stand */}
      <Block color={room.umber} position={[BOARD_X, 0.025, -0.02]} size={[0.95, 0.05, 0.4]} />
      <Block color={room.umber} position={[BOARD_X - 0.4, 0.6, -0.04]} size={[0.04, 1.1, 0.05]} />
      <Block color={room.umber} position={[BOARD_X + 0.4, 0.6, -0.04]} size={[0.04, 1.1, 0.05]} />
      <Block color={room.nightSoft} position={[BOARD_X, BOARD_Y, -0.02]} size={[0.86, 1.4, 0.04]} />
      <Block color={room.sageDeep} position={[BOARD_X, BOARD_Y + 0.72, -0.02]} size={[0.9, 0.04, 0.06]} />
      <Block color={room.sageDeep} position={[BOARD_X, BOARD_Y - 0.72, -0.02]} size={[0.9, 0.04, 0.06]} />
      <Network />
      <DecorLight color={room.ice} distance={1.6} intensity={0.6} position={[BOARD_X, BOARD_Y, 0.5]} />
    </group>
  );
}
