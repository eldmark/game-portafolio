import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { skillBooks, type SkillBook } from '@/lib/bookshelf';
import { usePortfolioStore } from '@/lib/store';
import { getTechIcon } from '@/lib/tech-icons';
import { room } from './palette';
import { Block, seeded } from './shared';

// Book size: W cover width (into the shelf), H height, T thickness, C board thickness.
const W = 0.3;
const H = 0.37;
const T = 0.13;
const C = 0.012;
const SPINE_X = -0.24; // shelf front, in the bookshelf group's space
const ROW_Y = 0.74;
const PAPER = '#FBF6EC';
const INK = '#2A2520';

const display = '"Fraunces Variable", Georgia, serif';
const body = '"Instrument Sans Variable", system-ui, sans-serif';
const mono = '"JetBrains Mono Variable", ui-monospace, monospace';

function canvasTexture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void, scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = scale === 1;
  if (scale > 1) texture.minFilter = THREE.LinearFilter;
  const draw = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    paint(ctx);
    texture.needsUpdate = true;
  };
  draw();
  // web fonts may still be loading the first time; paint again once they are ready
  void document.fonts?.ready.then(draw);
  return texture;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function dots(ctx: CanvasRenderingContext2D, x: number, y: number, level: number, color: string, radius: number) {
  for (let i = 0; i < 5; i += 1) {
    ctx.globalAlpha = i < level ? 1 : 0.25;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + i * radius * 3, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function paintSpine(book: SkillBook) {
  return canvasTexture(128, 384, (ctx) => {
    ctx.fillStyle = book.color;
    ctx.fillRect(0, 0, 128, 384);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 20, 128, 7);
    ctx.fillRect(0, 357, 128, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(10, 0, 8, 384);
    dots(ctx, 40, 46, book.level, '#F4D9A8', 5);
    ctx.save();
    ctx.translate(66, 340);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#FBF3E4';
    ctx.textBaseline = 'middle';
    let size = 40;
    do {
      ctx.font = `600 ${size}px ${display}`;
      size -= 1;
    } while (ctx.measureText(book.title).width > 270 && size > 18);
    ctx.fillText(book.title, 0, 0);
    ctx.restore();
  });
}

function paintCover(book: SkillBook) {
  return canvasTexture(400, 494, (ctx) => {
    ctx.fillStyle = book.color;
    ctx.fillRect(0, 0, 400, 494);
    ctx.strokeStyle = 'rgba(244, 217, 168, 0.8)';
    ctx.lineWidth = 4;
    ctx.strokeRect(22, 22, 356, 450);
    ctx.fillStyle = '#F4D9A8';
    ctx.font = `500 18px ${mono}`;
    ctx.textAlign = 'center';
    ctx.fillText('SKILL SHELF', 200, 80);
    ctx.fillStyle = '#FBF3E4';
    ctx.font = `600 44px ${display}`;
    wrap(ctx, book.title, 300).forEach((line, index) => ctx.fillText(line, 200, 190 + index * 52));
    ctx.textAlign = 'start';
    dots(ctx, 170, 400, book.level, '#F4D9A8', 6);
  });
}

// pages fill most of the screen when read, so they are painted far denser than spines
const pageScale = () => Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 1) + 1));

function paintLeftPage(book: SkillBook, index: number) {
  return canvasTexture(600, 740, (ctx) => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, 600, 740);
    // gutter shadow on the spine side (right edge of the left page)
    const gutter = ctx.createLinearGradient(560, 0, 600, 0);
    gutter.addColorStop(0, 'rgba(0,0,0,0)');
    gutter.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = gutter;
    ctx.fillRect(560, 0, 40, 740);
    ctx.fillStyle = book.color;
    ctx.font = `500 20px ${mono}`;
    ctx.fillText(`SKILL SHELF · ${index + 1} / ${skillBooks.length}`, 56, 92);
    ctx.fillStyle = INK;
    ctx.font = `600 54px ${display}`;
    let y = 170;
    for (const line of wrap(ctx, book.title, 480)) {
      ctx.fillText(line, 56, y);
      y += 62;
    }
    dots(ctx, 66, y, book.level, book.color, 9);
    y += 70;
    ctx.fillStyle = '#554C41';
    ctx.font = `400 30px ${body}`;
    for (const line of wrap(ctx, book.reasoning, 480)) {
      ctx.fillText(line, 56, y);
      y += 42;
    }
    ctx.fillStyle = book.color;
    ctx.font = `500 22px ${mono}`;
    ctx.fillText(`${book.techs.length} TECHNOLOGIES · ${book.projectCount} PROJECTS`, 56, 680);
  }, pageScale());
}

function paintRightPage(book: SkillBook) {
  return canvasTexture(600, 740, (ctx) => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, 600, 740);
    const gutter = ctx.createLinearGradient(0, 0, 40, 0);
    gutter.addColorStop(0, 'rgba(0,0,0,0.16)');
    gutter.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gutter;
    ctx.fillRect(0, 0, 40, 740);
    const columns = book.techs.length > 9 ? 2 : 1;
    const rows = Math.ceil(book.techs.length / columns);
    const rowHeight = Math.min(66, 600 / rows);
    const size = Math.min(34, rowHeight * 0.55);
    book.techs.forEach((tech, index) => {
      const column = Math.floor(index / rows);
      const x = 60 + column * 260;
      const y = 92 + (index % rows) * rowHeight;
      const icon = getTechIcon(tech);
      if (icon) {
        const dark = parseInt(icon.hex.slice(0, 2), 16) + parseInt(icon.hex.slice(2, 4), 16) + parseInt(icon.hex.slice(4, 6), 16) < 150;
        ctx.save();
        ctx.translate(x, y - size * 0.8);
        ctx.scale(size / 24, size / 24);
        ctx.fillStyle = dark ? INK : `#${icon.hex}`;
        ctx.fill(new Path2D(icon.path));
        ctx.restore();
      } else {
        ctx.fillStyle = book.color;
        ctx.beginPath();
        ctx.arc(x + size / 2, y - size * 0.3, size * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = INK;
      let font = columns === 2 ? 26 : 32;
      do {
        ctx.font = `500 ${font}px ${body}`;
        font -= 1;
      } while (ctx.measureText(tech).width > (columns === 2 ? 190 : 420) && font > 16);
      ctx.fillText(tech, x + size + 14, y);
    });
  }, pageScale());
}

const smooth = (edge0: number, edge1: number, value: number) => THREE.MathUtils.smoothstep(value, edge0, edge1);

function Book({ book, index, z }: { book: SkillBook; index: number; z: number }) {
  const root = useRef<THREE.Group>(null);
  const cover = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const hover = useRef(0);
  const hovered = useRef(false);
  const openTimer = useRef(0);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const isOpen = usePortfolioStore((state) => state.focusedItem === book.id);
  const [pagesWanted, setPagesWanted] = useState(false);

  const spine = useMemo(() => paintSpine(book), [book]);
  const coverTexture = useMemo(() => paintCover(book), [book]);
  // pages are painted the first time the book opens, so closed books cost little memory
  const pages = useMemo(() => (pagesWanted ? { left: paintLeftPage(book, index), right: paintRightPage(book) } : null), [book, index, pagesWanted]);
  useEffect(() => {
    if (isOpen) setPagesWanted(true);
  }, [isOpen]);
  useEffect(() => () => window.clearTimeout(openTimer.current), []);

  const cloth = useMemo(() => new THREE.MeshStandardMaterial({ color: book.color, roughness: 0.85 }), [book.color]);
  const shelfPosition = useMemo(() => new THREE.Vector3(SPINE_X, ROW_Y + H / 2 + 0.002, z), [z]);
  const scratch = useMemo(
    () => ({ out: new THREE.Vector3(), read: new THREE.Vector3(), forward: new THREE.Vector3(), up: new THREE.Vector3(), dummy: new THREE.Object3D(), still: new THREE.Quaternion(), parent: new THREE.Quaternion() }),
    [],
  );

  useFrame((_, delta) => {
    const group = root.current;
    if (!group || !group.parent) return;
    progress.current = THREE.MathUtils.damp(progress.current, isOpen ? 1 : 0, isOpen ? 2.6 : 4, delta);
    hover.current = THREE.MathUtils.damp(hover.current, hovered.current && !isOpen ? 1 : 0, 10, delta);
    const p = progress.current;
    const slide = smooth(0, 0.3, p);
    const fly = smooth(0.22, 0.72, p);
    const open = smooth(0.68, 1, p);

    const { out, read, forward, up, dummy, still, parent } = scratch;
    out.copy(shelfPosition);
    out.x -= 0.34 * slide + 0.05 * hover.current;

    if (fly > 0) {
      // reading pose: in front of the camera, spread wide enough to read the pages
      const perspective = camera as THREE.PerspectiveCamera;
      const tanV = Math.tan(THREE.MathUtils.degToRad(perspective.fov / 2));
      const tanH = tanV * (size.width / size.height);
      const distance = Math.max(H / (2 * tanV * 0.62), (2 * W) / (2 * tanH * 0.88));
      camera.getWorldDirection(forward);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      read.copy(camera.position).addScaledVector(forward, distance).addScaledVector(up, H * 0.06);
      dummy.position.copy(read);
      dummy.lookAt(camera.position);
      group.parent.worldToLocal(read);
      group.parent.getWorldQuaternion(parent).invert().multiply(dummy.quaternion);
      group.position.lerpVectors(out, read, fly);
      group.quaternion.slerpQuaternions(still, parent, fly);
    } else {
      group.position.copy(out);
      group.quaternion.identity();
    }
    if (cover.current) cover.current.rotation.y = -Math.PI * 0.97 * open;
  });

  const inCloseUp = () => {
    const { activeOverlay, currentRoomId } = usePortfolioStore.getState();
    return activeOverlay === 'bookshelf' && currentRoomId === 'main';
  };

  return (
    <group
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        const store = usePortfolioStore.getState();
        if (!inCloseUp()) store.setOverlay('bookshelf');
        else store.setFocusedItem(isOpen ? null : book.id);
      }}
      onPointerMissed={() => {
        // a click anywhere else closes the open book
        if (isOpen && usePortfolioStore.getState().focusedItem === book.id) usePortfolioStore.getState().setFocusedItem(null);
      }}
      onPointerOut={() => {
        hovered.current = false;
        window.clearTimeout(openTimer.current);
        document.body.style.cursor = '';
      }}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        document.body.style.cursor = 'pointer';
        // while a book is open, the others wait for a click instead of a hover
        if (isOpen || !inCloseUp() || usePortfolioStore.getState().focusedItem) return;
        hovered.current = true;
        // resting on a book for a moment pulls it out and opens it
        window.clearTimeout(openTimer.current);
        openTimer.current = window.setTimeout(() => usePortfolioStore.getState().setFocusedItem(book.id), 260);
      }}
      ref={root}
    >
      {/* spine, with its label facing out of the shelf */}
      <mesh material={cloth} position={[C / 2, 0, 0]}>
        <boxGeometry args={[C, H, T]} />
      </mesh>
      <mesh position={[-0.0008, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[T, H]} />
        <meshStandardMaterial map={spine} roughness={0.8} />
      </mesh>
      {/* back cover and pages */}
      <mesh castShadow material={cloth} position={[W / 2, 0, -T / 2 + C / 2]}>
        <boxGeometry args={[W, H, C]} />
      </mesh>
      <mesh position={[(W - 0.01) / 2 + 0.004, 0, 0]}>
        <boxGeometry args={[W - 0.012, H - 0.018, T - 2 * C]} />
        <meshStandardMaterial color={PAPER} roughness={0.95} />
      </mesh>
      {pages ? (
        <mesh position={[W / 2 + 0.002, 0, T / 2 - C + 0.0012]}>
          <planeGeometry args={[W - 0.02, H - 0.03]} />
          <meshBasicMaterial map={pages.right} toneMapped={false} />
        </mesh>
      ) : null}
      {/* front cover on its hinge at the spine */}
      <group position={[0, 0, T / 2 - C / 2]} ref={cover}>
        <mesh castShadow material={cloth} position={[W / 2, 0, 0]}>
          <boxGeometry args={[W, H, C]} />
        </mesh>
        <mesh position={[W / 2, 0, C / 2 + 0.0008]}>
          <planeGeometry args={[W, H]} />
          <meshStandardMaterial map={coverTexture} roughness={0.8} />
        </mesh>
        {pages ? (
          <mesh position={[W / 2, 0, -C / 2 - 0.0012]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[W - 0.02, H - 0.03]} />
            <meshBasicMaterial map={pages.left} toneMapped={false} />
          </mesh>
        ) : null}
      </group>
    </group>
  );
}

const fillerColors = [room.umber, room.sand, '#6B5A48', '#3F4A5E', '#4E5E5A', room.sandLight];

/** Plain books on the other shelves so the skill row reads as the one to open. */
function FillerBooks() {
  const books = useMemo(() => {
    const rand = seeded(5);
    return [0.3, 1.19].flatMap((y) => {
      const items: { y: number; z: number; h: number; w: number; color: string; tilt: number }[] = [];
      let z = -0.66;
      while (z < 0.6) {
        const w = 0.05 + rand() * 0.05;
        const h = 0.24 + rand() * 0.14;
        const gap = rand() > 0.86 ? 0.14 : 0.006;
        items.push({ y: y + h / 2, z: z + w / 2, h, w, color: fillerColors[Math.floor(rand() * fillerColors.length)]!, tilt: gap > 0.1 ? -0.22 : 0 });
        z += w + gap;
      }
      return items;
    });
  }, []);
  return (
    <>
      {books.map((book, i) => (
        <Block color={book.color} key={i} position={[-0.02, book.y, book.z]} radius={0.008} rotation={[book.tilt, 0, 0]} size={[0.38, book.h, book.w]} />
      ))}
    </>
  );
}

/** The bookshelf's middle row: one book per CV skill line. */
export function SkillBooks() {
  const gap = 0.012;
  const start = -((skillBooks.length * (T + gap) - gap) / 2) + T / 2;
  return (
    <>
      {skillBooks.map((book, index) => (
        <Book book={book} index={index} key={book.id} z={start + index * (T + gap)} />
      ))}
      <FillerBooks />
    </>
  );
}
