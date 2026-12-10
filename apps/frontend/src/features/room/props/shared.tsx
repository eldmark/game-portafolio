import { RoundedBox, useTexture } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';

type Vec3 = [number, number, number];

type BlockProps = {
  size: Vec3;
  position?: Vec3;
  rotation?: Vec3;
  color: string;
  radius?: number;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
};

/** Rounded, matte block: the basic building piece of every prop. */
export function Block({
  size,
  position,
  rotation,
  color,
  radius = 0.025,
  roughness = 0.82,
  metalness = 0,
  emissive,
  emissiveIntensity = 0,
  castShadow,
  receiveShadow = true,
}: BlockProps) {
  // small details (keys, notes, trims) don't need their own shadow pass
  const casts = castShadow ?? Math.max(...size) > 0.3;
  const safeRadius = Math.min(radius, Math.min(...size) / 2 - 0.001);
  return (
    <RoundedBox
      args={size}
      castShadow={casts}
      position={position}
      radius={Math.max(0.001, safeRadius)}
      receiveShadow={receiveShadow}
      rotation={rotation}
      smoothness={2}
    >
      <meshStandardMaterial
        color={color}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissiveIntensity}
        metalness={metalness}
        roughness={roughness}
      />
    </RoundedBox>
  );
}

/** A flat image (poster, photo, screen) with correct colour space. */
export function ImagePlane({
  url,
  size,
  position,
  rotation,
  emissive = 0,
}: {
  url: string;
  size: [number, number];
  position: Vec3;
  rotation?: Vec3;
  emissive?: number;
}) {
  const texture = useTexture(url);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      <meshStandardMaterial
        emissive="#ffffff"
        emissiveIntensity={emissive}
        emissiveMap={emissive ? texture : null}
        map={texture}
        roughness={0.7}
        transparent
      />
    </mesh>
  );
}

/** Texture painted once on a canvas: cheap procedural screens and skies. */
export function useCanvasTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
  /** Repaint when this changes (for paint functions that depend on data). */
  cacheKey = '',
) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) paint(ctx, width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
    // paint is a module-level function or keyed by cacheKey, so these are the only inputs
  }, [width, height, cacheKey]);
}

/** Seeded random so procedural details look the same on every visit. */
export function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}
