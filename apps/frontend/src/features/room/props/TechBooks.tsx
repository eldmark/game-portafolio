import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { shelfBooks, type ShelfBook } from '@/lib/bookshelf';
import { usePortfolioStore } from '@/lib/store';
import { getTechIcon } from '@/lib/tech-icons';
import { seeded } from './shared';

const SPINE_W = 64;
const SPINE_H = 512;

/** All spines painted side by side in one canvas; each book shows its own slice. */
function paintSpines(books: ShelfBook[]) {
  const canvas = document.createElement('canvas');
  canvas.width = SPINE_W * books.length;
  canvas.height = SPINE_H;
  const ctx = canvas.getContext('2d')!;
  books.forEach((book, index) => {
    const x = index * SPINE_W;
    ctx.fillStyle = book.color;
    ctx.fillRect(x, 0, SPINE_W, SPINE_H);
    // bands near the ends, like a cloth binding
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 18, SPINE_W, 6);
    ctx.fillRect(x, SPINE_H - 24, SPINE_W, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 4, 0, 6, SPINE_H);
    const icon = getTechIcon(book.name);
    if (icon) {
      ctx.save();
      ctx.translate(x + 12, 38);
      ctx.scale(40 / 24, 40 / 24);
      ctx.fillStyle = book.ink;
      ctx.fill(new Path2D(icon.path));
      ctx.restore();
    }
    // title runs bottom to top, the way spines read on an English shelf
    ctx.save();
    ctx.translate(x + SPINE_W / 2, SPINE_H - 40);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = book.ink;
    ctx.textBaseline = 'middle';
    let size = 30;
    const room = SPINE_H - (icon ? 140 : 90);
    do {
      ctx.font = `600 ${size}px "Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif`;
      size -= 1;
    } while (ctx.measureText(book.name).width > room && size > 14);
    ctx.fillText(book.name, 0, 0);
    ctx.restore();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

type Placed = ShelfBook & { index: number; y: number; z: number; h: number; w: number };

/** Flow the books along the three shelves, left to right, with a gap between skill groups. */
function layout(books: ShelfBook[]): Placed[] {
  const rows = [1.19, 0.74, 0.3];
  const rand = seeded(3);
  const placed: Placed[] = [];
  let row = 0;
  let z = -0.66;
  books.forEach((book, index) => {
    const w = 0.068;
    if (index > 0 && books[index - 1]!.group !== book.group) z += 0.035;
    if (z + w > 0.64) {
      row += 1;
      z = -0.66;
    }
    const h = 0.32 + rand() * 0.08;
    placed.push({ ...book, index, y: rows[row]! + h / 2, z: z + w / 2, h, w });
    z += w + 0.005;
  });
  return placed.filter((book) => book.y < 1.62);
}

function Book({ book, texture, total }: { book: Placed; texture: THREE.Texture; total: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const focused = usePortfolioStore((state) => state.focusedItem === book.name);
  const geometry = useMemo(() => {
    const box = new THREE.BoxGeometry(0.36, book.h, book.w);
    // only the -x face (vertices 4..7) shows the painted spine; the rest sample plain cover cloth
    const uv = box.attributes.uv as THREE.BufferAttribute;
    for (let vertex = 0; vertex < uv.count; vertex += 1) {
      if (vertex >= 4 && vertex < 8) continue;
      uv.setXY(vertex, 0.85, 0.5);
    }
    return box;
  }, [book.h, book.w]);
  const material = useMemo(() => {
    const map = texture.clone();
    map.repeat.set(1 / total, 1);
    map.offset.set(book.index / total, 0);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.75, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0 });
  }, [book.index, texture, total]);

  useFrame((_, delta) => {
    if (!ref.current) return;
    // the chosen book slides half out of the shelf and lights up
    ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, focused ? -0.16 : -0.02, 10, delta);
    material.emissiveIntensity = THREE.MathUtils.damp(material.emissiveIntensity, focused ? 0.35 : 0, 10, delta);
  });

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    const store = usePortfolioStore.getState();
    if (store.activeOverlay !== 'bookshelf') store.setOverlay('bookshelf');
    store.setFocusedItem(book.name);
  };

  return (
    <mesh
      geometry={geometry}
      material={material}
      onClick={select}
      onPointerOut={() => (document.body.style.cursor = '')}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      position={[-0.02, book.y, book.z]}
      receiveShadow
      ref={ref}
    >
    </mesh>
  );
}

/** One book per technology from the CV skill lines; the list in the bookshelf panel matches. */
export function TechBooks() {
  const texture = useMemo(() => paintSpines(shelfBooks), []);
  const placed = useMemo(() => layout(shelfBooks), []);
  return (
    <>
      {placed.map((book) => (
        <Book book={book} key={book.name} texture={texture} total={shelfBooks.length} />
      ))}
    </>
  );
}
