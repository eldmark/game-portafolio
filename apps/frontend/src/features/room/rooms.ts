import { portfolioThemes, type RoomTheme } from '@portfolio/shared';
import type { RoomId } from '@/lib/store';
import type { RoomObject } from './room-objects';

export type Collider = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

export type DoorObject = {
  id: string;
  label: string;
  hint: string;
  kind: 'door';
  position: [number, number, number];
  size: [number, number, number];
  targetRoom: RoomId;
  /** Opens the room picker instead of walking straight into targetRoom. */
  picker?: boolean;
  interactionDistance?: number;
  markerPosition?: [number, number, number];
};

export type RoomDefinition = {
  id: RoomId;
  name: string;
  spawnPoint: [number, number, number];
  background: string;
  fog: { color: string; near: number; far: number };
  floorColor: string;
  wallColor: string;
  bounds: Collider;
  colliders: Collider[];
  objects: RoomObject[];
  doors: DoorObject[];
  theme?: RoomTheme;
};

const defaultBounds: Collider = {
  minX: -3.25,
  maxX: 3.25,
  minZ: -2.35,
  maxZ: 2.65,
};

const mainBounds: Collider = {
  minX: -4,
  maxX: 4,
  minZ: -3,
  maxZ: 3.3,
};

// One room per CV version, all on the same floor plan: door on the left wall, project wall on
// the back wall, the theme's centerpiece on the right (props/ThemeRoomProps.tsx).
const themeLook: Record<RoomTheme, { wall: string; floor: string; centerpiece: string }> = {
  backend: { wall: '#3A5280', floor: '#8A765F', centerpiece: 'NAS' },
  fullstack: { wall: '#5A4A44', floor: '#9A7B5C', centerpiece: 'Linux desktop' },
  systems: { wall: '#4A443D', floor: '#8C765E', centerpiece: 'Game console' },
  ai: { wall: '#355A5B', floor: '#8E7A64', centerpiece: 'Neural network' },
  data: { wall: '#424C68', floor: '#8A7864', centerpiece: 'Dashboard' },
};

function themedRoom(theme: RoomTheme): RoomDefinition {
  const content = portfolioThemes.find((item) => item.id === theme)!;
  const look = themeLook[theme];
  return {
    id: theme,
    name: content.room,
    theme,
    spawnPoint: [-2.9, 0.45, 0.15],
    background: '#1B2130',
    fog: { color: '#1B2130', near: 8, far: 15 },
    floorColor: look.floor,
    wallColor: look.wall,
    bounds: defaultBounds,
    colliders: [
      // centerpiece in the back-right corner
      { minX: 1.2, maxX: 2.85, minZ: -2.6, maxZ: -0.95 },
      // side table with the small terminal
      { minX: 2.55, maxX: 3.15, minZ: -1.35, maxZ: -0.75 },
      // plant in the back-left corner
      { minX: -3.4, maxX: -2.7, minZ: -2.8, maxZ: -2.1 },
      // floor lamp on the left wall, beanbag in the front-right corner
      { minX: -3.4, maxX: -2.85, minZ: -1.6, maxZ: -1.1 },
      { minX: 1.85, maxX: 2.75, minZ: 1.3, maxZ: 2.1 },
    ],
    objects: [
      {
        id: `${theme}-wall`,
        label: `${content.room} projects`,
        hint: `See the ${content.title.toLowerCase()} work`,
        overlay: 'theme',
        position: [-0.95, 1.6, -2.85],
        size: [3.1, 1.62, 0.16],
        interactionDistance: 1.7,
        markerPosition: [-0.95, 0.02, -2.35],
      },
      {
        id: `${theme}-centerpiece`,
        label: look.centerpiece,
        hint: `Open the ${content.room} stack`,
        // the data room keeps its dashboard as a link to the board; the others open as a close-up
        overlay: theme === 'data' ? 'theme' : 'centerpiece',
        position: [2.0, 0.9, -1.6],
        size: [1.5, 1.8, 1.2],
        interactionDistance: 1.45,
        markerPosition: [1.6, 0.02, -0.55],
      },
    ],
    doors: [
      {
        id: `${theme}-door-to-main`,
        label: 'Hallway',
        hint: 'Choose where to go next',
        kind: 'door',
        picker: true,
        position: [-3.6, 0.95, 0.15],
        size: [0.2, 1.8, 0.7],
        targetRoom: 'main',
        interactionDistance: 1.4,
        markerPosition: [-3.3, 0.02, 0.15],
      },
    ],
  };
}

export const rooms: Record<RoomId, RoomDefinition> = {
  main: {
    id: 'main',
    name: 'Developer Room',
    spawnPoint: [0, 0.45, 2.85],
    background: '#1B2130',
    fog: { color: '#1B2130', near: 10, far: 18 },
    floorColor: '#9A7B5C',
    wallColor: '#3A4560',
    bounds: mainBounds,
    colliders: [
      // desk + chair
      { minX: -4.4, maxX: -2.45, minZ: -3.6, maxZ: -2.15 },
      // home server beside the desk
      { minX: -2.45, maxX: -1.95, minZ: -3.6, maxZ: -2.85 },
      // bed + nightstand
      { minX: -4.4, maxX: -2.0, minZ: 1.67, maxZ: 3.5 },
      // mailbox
      { minX: 3.3, maxX: 4.4, minZ: 0.85, maxZ: 1.55 },
      // bookshelf
      { minX: 3.45, maxX: 4.4, minZ: -1.95, maxZ: -0.37 },
      // telescope under the window
      { minX: 3.35, maxX: 4.4, minZ: -3.6, maxZ: -2.6 },
      // plants
      { minX: 3.8, maxX: 4.4, minZ: -0.15, maxZ: 0.35 },
      { minX: -4.4, maxX: -3.8, minZ: -0.55, maxZ: -0.05 },
      // game corner console
      { minX: 3.75, maxX: 4.4, minZ: 2.15, maxZ: 3.25 },
    ],
    objects: [
      {
        id: 'computer',
        label: 'Computer',
        hint: 'Open the professional hub',
        overlay: 'computer',
        position: [-3.45, 0.85, -3.05],
        size: [1.5, 1.1, 0.35],
        interactionDistance: 1.6,
        markerPosition: [-3.3, 0.02, -1.9],
      },
      {
        id: 'projects',
        label: 'Project Board',
        hint: 'Inspect project architecture',
        overlay: 'posters',
        position: [0, 1.55, -3.5],
        size: [2.4, 1.4, 0.18],
        interactionDistance: 1.65,
        // button on the floor
        markerPosition: [0, 0.02, -3.1],
      },
      {
        id: 'mailbox',
        label: 'Mailbox',
        hint: 'Send a contact message',
        overlay: 'mailbox',
        // swapped with bookshelf
        position: [3.7, 1.05, 1.2],
        size: [0.66, 0.92, 0.58],
        interactionDistance: 1.25,
        // button on the floor
        markerPosition: [3.05, 0.02, 1.2],
      },
      {
        id: 'about',
        label: 'Portrait',
        hint: 'Read the about section',
        overlay: 'about',
        position: [-3.96, 1.6, 0.42],
        size: [0.18, 1.32, 0.92],
        interactionDistance: 1.25,
        // button on the floor
        markerPosition: [-3.69, 0.02, 0.42],
      },
      {
        id: 'bookshelf',
        label: 'Bookshelf',
        hint: 'Open technology notes',
        overlay: 'bookshelf',
        // swapped with mailbox
        position: [3.77, 0.66, -1.16],
        size: [0.55, 1.9, 1.35],
        interactionDistance: 1.5,
        markerPosition: [3.15, 0.02, -1.14],
      },
      {
        id: 'posters',
        label: 'Highlights wall',
        hint: 'See this year’s highlights',
        overlay: 'posters',
        position: [1.95, 1.72, -3.51],
        size: [1.22, 1.34, 0.14],
        interactionDistance: 1.35,
        // button on the floor
        markerPosition: [1.96, 0.02, -3.13],
      },
      {
        id: 'future',
        label: 'Bed',
        hint: 'Open future ideas',
        overlay: 'future',
        position: [-2.95, 0.45, 2.45],
        size: [1.8, 0.55, 1.35],
        interactionDistance: 1.5,
        markerPosition: [-2.85, 0.02, 1.4],
      },
      {
        id: 'switch',
        label: 'Nintendo Switch',
        hint: 'Play the Interview Battle',
        overlay: 'switch',
        position: [3.95, 0.58, 2.7],
        size: [0.32, 0.18, 0.06],
        interactionDistance: 1.6,
        markerPosition: [3.45, 0.02, 2.7],
      },
    ],
    doors: [
      {
        id: 'door-to-hallway',
        label: 'Hallway',
        hint: 'Choose a room to visit',
        kind: 'door',
        picker: true,
        position: [-4.35, 0.95, -1.25],
        size: [0.2, 1.8, 0.7],
        targetRoom: 'archive',
        interactionDistance: 1.2,
        markerPosition: [-4.05, 0.02, -1.25],
      },
    ],
  },
  archive: {
    id: 'archive',
    name: 'Archive Room',
    spawnPoint: [-2.9, 0.45, 0.15],
    background: '#1B2130',
    fog: { color: '#1B2130', near: 8, far: 15 },
    floorColor: '#7E6A55',
    wallColor: '#34405A',
    bounds: defaultBounds,
    colliders: [
      { minX: 2.6, maxX: 3.35, minZ: 0.3, maxZ: 2.1 },
      { minX: 2.5, maxX: 3.35, minZ: -1.6, maxZ: -0.2 },
    ],
    objects: [
      {
        id: 'vision-board',
        label: 'Vision Board',
        hint: 'Review goals and milestones',
        overlay: 'goals',
        // corkboard on the back wall, far from the right-wall door
        position: [-1.5, 1.55, -2.85],
        size: [2.4, 1.5, 0.18],
        interactionDistance: 1.65,
        // button on the floor
        markerPosition: [-1.5, 0.02, -2.45],
      },
      {
        id: 'bulletin-board',
        label: 'Bulletin Board',
        hint: 'Read the blog posts',
        overlay: 'posts',
        // board on the back wall, far from the left-wall door
        position: [1.3, 1.55, -2.85],
        size: [2, 1.35, 0.16],
        interactionDistance: 1.65,
        // button on the floor
        markerPosition: [1.3, 0.02, -2.45],
      },
      {
        id: 'trophy-shelf',
        label: 'Trophy Shelf',
        hint: 'Browse earned trophies',
        overlay: 'trophies',
        // shelf against the right wall, opposite the left-wall door
        position: [3.05, 0.95, 1.2],
        size: [0.6, 1.9, 1.8],
        interactionDistance: 1.7,
        // button on the floor
        markerPosition: [2.5, 0.02, 1.2],
      },
      {
        id: 'dev-terminal',
        label: 'Dev Terminal',
        hint: 'Check the dev activity feed',
        overlay: 'devlog',
        // desk with terminal against the right wall
        position: [2.95, 0.8, -0.9],
        size: [0.85, 1, 1.25],
        interactionDistance: 1.7,
        // button on the floor
        markerPosition: [2.45, 0.02, -0.9],
      },
    ],
    doors: [
      {
        id: 'door-to-main',
        label: 'Hallway',
        hint: 'Choose where to go next',
        kind: 'door',
        picker: true,
        position: [-3.6, 0.95, 0.15],
        size: [0.2, 1.8, 0.7],
        targetRoom: 'main',
        interactionDistance: 1.4,
        markerPosition: [-3.3, 0.02, 0.15],
      },
    ],
  },
  backend: themedRoom('backend'),
  fullstack: themedRoom('fullstack'),
  systems: themedRoom('systems'),
  ai: themedRoom('ai'),
  data: themedRoom('data'),
};

export function getRoomSpawnPoint(roomId: RoomId): [number, number, number] {
  return rooms[roomId]?.spawnPoint ?? [0, 0.45, 2.85];
}
