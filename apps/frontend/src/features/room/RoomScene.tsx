'use client';

import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useDayPhase, type DayPhase } from '@/lib/time-of-day';
import { usePortfolioStore, type RoomId } from '@/lib/store';
import { useTranslation } from '@/i18n';
import { useLocalized } from '@/i18n/useLocalized';
import { Player } from './Player';
import { getFocusView } from './focus';
import { rooms, type DoorObject, type RoomDefinition } from './rooms';
import type { RoomObject } from './room-objects';
import { ArchiveRoomProps } from './props/ArchiveRoomProps';
import { MainRoomProps } from './props/MainRoomProps';
import { ThemeRoomProps } from './props/ThemeRoomProps';
import { room as palette } from './props/palette';
import { Block } from './props/shared';

/** Glowing ring on the floor that marks where to stand to interact. */

/** The room's fill light follows the visitor's clock, next to what the window shows. */
const dayFill: Record<DayPhase, { sky: string; hemisphere: number; ambient: number }> = {
  midday: { sky: '#BFD6F2', hemisphere: 1.05, ambient: 0.3 },
  sunset: { sky: '#E3A98C', hemisphere: 0.9, ambient: 0.22 },
  dusk: { sky: '#9C8FC4', hemisphere: 0.8, ambient: 0.18 },
  night: { sky: palette.slate, hemisphere: 0.75, ambient: 0.18 },
};

function FloorMarker({
  position,
  active,
}: {
  position: [number, number, number];
  active: boolean;
}) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const pulse = active ? 1 + Math.sin(clock.elapsedTime * 4) * 0.08 : 1;
    ring.current.scale.setScalar(pulse);
  });
  const y = Math.max(position[1], 0.075);
  return (
    <group position={[position[0], y, position[2]]}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.16, 0.22, 32]} />
        <meshBasicMaterial
          color={active ? palette.amber : palette.paper}
          opacity={active ? 0.95 : 0.35}
          toneMapped={false}
          transparent
        />
      </mesh>
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.1, 24]} />
        <meshBasicMaterial
          color={active ? palette.amber : palette.paper}
          opacity={active ? 0.55 : 0.18}
          toneMapped={false}
          transparent
        />
      </mesh>
    </group>
  );
}

function InteractionLabels({
  position,
  label,
  hint,
  onOpen,
}: {
  position: [number, number, number];
  label: string;
  hint: string;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Html center position={[position[0], 0.75, position[2]]}>
        <div className="world-marker-label">{label}</div>
      </Html>
      <Html center position={[position[0], 0.12, position[2]]}>
        <button className="world-prompt" onClick={onOpen} type="button">
          {t('hud.prompt', { hint })}
        </button>
      </Html>
    </>
  );
}

function InteractableObject({
  object,
  active,
  onOpen,
}: {
  object: RoomObject;
  active: boolean;
  onOpen: () => void;
}) {
  const markerPosition: [number, number, number] = object.markerPosition ?? [
    object.position[0],
    0.02,
    object.position[2],
  ];

  const panelOpen = usePortfolioStore((state) => state.activeOverlay !== null);
  const localized = useLocalized();

  return (
    <group>
      {/* invisible hit box so the object itself is clickable; off while a panel or close-up is open */}
      {panelOpen ? null : (
        <mesh onClick={onOpen} position={object.position}>
          <boxGeometry args={object.size} />
          <meshBasicMaterial depthWrite={false} opacity={0} transparent />
        </mesh>
      )}
      <FloorMarker active={active} position={markerPosition} />
      {active && !panelOpen ? (
        <InteractionLabels hint={localized.worldHint(object)} label={localized.worldLabel(object)} onOpen={onOpen} position={markerPosition} />
      ) : null}
    </group>
  );
}

function DoorInteractable({ door, active }: { door: DoorObject; active: boolean }) {
  const setRoom = usePortfolioStore((state) => state.setRoom);
  const setOverlay = usePortfolioStore((state) => state.setOverlay);
  const panelOpen = usePortfolioStore((state) => state.activeOverlay !== null);
  const localized = useLocalized();
  const onOpen = () => (door.picker ? setOverlay('rooms') : setRoom(door.targetRoom));
  const markerPosition: [number, number, number] = door.markerPosition ?? [
    door.position[0],
    0.02,
    door.position[2],
  ];
  // doors sit in a side wall; face them into the room
  const facing = door.position[0] < 0 ? 1 : -1;

  return (
    <group>
      <group onClick={onOpen} position={door.position}>
        <Block color={palette.sandLight} radius={0.02} size={[0.12, door.size[1] + 0.12, door.size[2] + 0.16]} />
        <Block
          color={palette.cobalt}
          emissive={active ? palette.amber : undefined}
          emissiveIntensity={active ? 0.25 : 0}
          position={[facing * 0.05, -0.03, 0]}
          radius={0.03}
          size={[0.08, door.size[1] - 0.06, door.size[2] - 0.04]}
        />
        {[0.35, -0.3].map((y) => (
          <Block
            color={palette.slate}
            key={y}
            position={[facing * 0.095, y, 0]}
            radius={0.015}
            size={[0.02, 0.5, door.size[2] - 0.24]}
          />
        ))}
        <mesh position={[facing * 0.11, -0.05, door.size[2] / 2 - 0.12]}>
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshStandardMaterial color={palette.amber} metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
      <FloorMarker active={active} position={markerPosition} />
      {active && !panelOpen ? (
        <InteractionLabels hint={localized.worldHint(door)} label={localized.worldLabel(door)} onOpen={onOpen} position={markerPosition} />
      ) : null}
    </group>
  );
}

/**
 * Share of the screen that HUD covers during a close-up, so the furniture is framed in what
 * is left: the recruiter bar on top, the close-up bar below and, once a trophy is picked, its
 * story card (right side on wide screens, a bottom sheet on tall ones).
 */
function coveredShare(width: number, height: number, storyOpen: boolean) {
  const wide = width >= height;
  return {
    top: 76 / height,
    bottom: storyOpen && !wide ? 0.56 : 118 / height,
    side: storyOpen && wide ? Math.min(420, width * 0.4) / width : 0,
  };
}

function CameraRig() {
  const { camera, size } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  const lookAt = useMemo(() => new THREE.Vector3(), []);
  const currentLook = useMemo(() => new THREE.Vector3(0, 1, -1), []);

  useFrame(() => {
    const { playerPosition, currentRoomId, activeOverlay, focusedItem } = usePortfolioStore.getState();
    const focus = getFocusView(activeOverlay, currentRoomId);

    if (focus && camera instanceof THREE.PerspectiveCamera) {
      // fit the furniture into the part of the screen the docked panel leaves free
      const { side, bottom, top } = coveredShare(size.width, size.height, activeOverlay === 'trophies' && focusedItem !== null);
      const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const tanH = tanV * (size.width / size.height);
      const [fitW, fitH] = focus.fit;
      const distance = Math.max(fitH / 2 / (tanV * (1 - bottom - top)), fitW / 2 / (tanH * (1 - side))) * 1.06;
      const shiftRight = side * distance * tanH;
      const shiftDown = (bottom - top) * distance * tanV;
      const [tx, ty, tz] = focus.target;
      const [nx, , nz] = focus.normal;
      const [rx, , rz] = focus.right;
      lookAt.set(tx + rx * shiftRight, ty - shiftDown, tz + rz * shiftRight);
      target.set(lookAt.x + nx * distance, lookAt.y + 0.12, lookAt.z + nz * distance);
    } else {
      const [playerX, , playerZ] = playerPosition;
      // small rooms fit in frame, so the camera follows less and both side walls stay visible
      const follow = rooms[currentRoomId].bounds.maxX > 3.5 ? 1 : 0.55;
      // pulled back a little so the back wall (window, highlights, board) stays in frame
      target.set(playerX * 0.8 * follow, 5.1, playerZ * 0.6 + 6.4);
      lookAt.set(playerX * 0.85 * follow, 1.0, playerZ * 0.6 - 1.1);
    }
    camera.position.lerp(target, 0.08);
    currentLook.lerp(lookAt, 0.1);
    camera.lookAt(currentLook);
  });

  return null;
}


function RoomShell({ room, children }: { room: RoomDefinition; children?: ReactNode }) {
  const { bounds } = room;
  const wallX = bounds.maxX + 0.5;
  const backWallZ = bounds.minZ - 0.65;
  const floorZMin = backWallZ + 0.06;
  const floorZMax = bounds.maxZ + 0.2;
  const floorDepth = floorZMax - floorZMin;
  const floorZCenter = (floorZMin + floorZMax) / 2;

  return (
    <group>
      {/* floor slab with a lighter edge, like a cut-away diorama */}
      <Block
        castShadow={false}
        color={palette.umberDeep}
        position={[0, -0.09, floorZCenter + 0.05]}
        radius={0.04}
        size={[2 * wallX + 0.24, 0.18, floorDepth + 0.4]}
      />
      <mesh position={[0, 0.03, floorZCenter]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2 * wallX - 0.12, floorDepth]} />
        <meshStandardMaterial color={room.floorColor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.5, backWallZ]} receiveShadow>
        <boxGeometry args={[2 * wallX + 0.12, 3, 0.12]} />
        <meshStandardMaterial color={palette.wallPaintBack} roughness={0.95} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * wallX, 1.5, floorZCenter - 0.1]} receiveShadow>
          <boxGeometry args={[0.12, 3, floorDepth + 0.1]} />
          <meshStandardMaterial color={room.wallColor} roughness={0.95} />
        </mesh>
      ))}
      {/* top trim so the cut walls read as finished */}
      <Block color={palette.sandLight} position={[0, 3.01, backWallZ]} radius={0.02} size={[2 * wallX + 0.16, 0.05, 0.16]} />
      {[-1, 1].map((side) => (
        <Block
          color={palette.sandLight}
          key={side}
          position={[side * wallX, 3.01, floorZCenter - 0.1]}
          radius={0.02}
          size={[0.16, 0.05, floorDepth + 0.1]}
        />
      ))}
      {children}
    </group>
  );
}

export function RoomScene({
  roomId,
  activeObjectId,
  enableShadows,
}: {
  roomId: RoomId;
  activeObjectId: string | null;
  enableShadows: boolean;
}) {
  const setOverlay = usePortfolioStore((state) => state.setOverlay);
  const room = rooms[roomId];
  const daylight = dayFill[useDayPhase()];

  return (
    <>
      <color args={[room.background]} attach="background" />
      <fog args={[room.fog.color, room.fog.near, room.fog.far]} attach="fog" />
      {/* cool sky fill from above, warm bounce from the floor */}
      <hemisphereLight args={[daylight.sky, palette.umber, daylight.hemisphere]} />
      <ambientLight intensity={daylight.ambient} />
      <directionalLight
        castShadow={enableShadows}
        color="#FFE6C7"
        intensity={0.85}
        position={[2.4, 5.2, 3.2]}
        shadow-bias={-0.0004}
        shadow-mapSize-height={1024}
        shadow-mapSize-width={1024}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <pointLight color={palette.amber} distance={8} intensity={0.75} position={[0.25, 2.6, 0.2]} />
      <RoomShell room={room}>
        {roomId === 'main' ? <MainRoomProps /> : null}
        {roomId === 'archive' ? <ArchiveRoomProps /> : null}
        {room.theme ? <ThemeRoomProps theme={room.theme} /> : null}
      </RoomShell>
      {room.objects.map((object) => (
        <InteractableObject
          active={object.id === activeObjectId}
          key={object.id}
          object={object}
          onOpen={() => setOverlay(object.overlay)}
        />
      ))}
      {room.doors.map((door) => (
        <DoorInteractable active={door.id === activeObjectId} door={door} key={door.id} />
      ))}
      <Player />
      <CameraRig />
    </>
  );
}
