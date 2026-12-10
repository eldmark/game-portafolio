'use client';

import { Suspense, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import ErrorBoundary from '@/components/ErrorBoundary';
import { useTranslation } from '@/i18n';
import { usePortfolioStore, type RoomId } from '@/lib/store';
import { AudioManager } from './AudioManager';
import { RoomScene } from './RoomScene';
import { RenderQualityContext } from './props/quality';

type RoomStageProps = {
  /** Stop rendering while a panel covers the room; the last frame stays on screen. */
  paused?: boolean;
  roomId: RoomId;
  activeObjectId: string | null;
  nearestHint: string | null;
};

type RenderProfile = {
  antialias: boolean;
  dpr: [number, number];
  powerPreference: WebGLPowerPreference;
  shadows: boolean;
};

type DeviceNavigator = Navigator & {
  deviceMemory?: number;
};

function getRenderProfile(): RenderProfile {
  if (typeof window === 'undefined') {
    return {
      antialias: true,
      dpr: [1, 1.5],
      powerPreference: 'high-performance',
      shadows: true,
    };
  }

  const navigatorWithDeviceMemory = navigator as DeviceNavigator;
  const deviceMemory = navigatorWithDeviceMemory.deviceMemory ?? 8;
  const prefersReducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const touchFirst = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const compactViewport = window.innerWidth < 960;
  // Core and memory counts are not trusted on their own: Brave and other privacy browsers
  // randomize them, which used to drop fast desktops into the low profile at random. Desktops
  // start high and SlowFrameGuard / PerformanceMonitor step down from real frame times.
  const lowPowerDevice = prefersReducedMotion || compactViewport || touchFirst;

  // phones with headroom get a sharper start; PerformanceMonitor lowers it if needed
  const weakDevice = lowPowerDevice && deviceMemory <= 4;
  return lowPowerDevice
    ? {
        antialias: false,
        dpr: weakDevice ? [0.75, 1] : [1, 1.5],
        powerPreference: 'default',
        shadows: false,
      }
    : {
        antialias: true,
        dpr: [1, 1.5],
        powerPreference: 'high-performance',
        shadows: true,
      };
}

/** Lowest resolution the room drops to when a device cannot keep up. */
const RESCUE_DPR = 0.75;

/**
 * PerformanceMonitor samples frames inside short windows, so when a device draws only a
 * couple of frames per second it has almost nothing to measure and never declines. This
 * guard measures wall time instead: after 1.5 s of warm-up (shader compilation and texture
 * uploads stall the first frames on every device), if the median frame over two seconds is
 * slower than 12 fps it switches to the
 * cheapest setup: lowest resolution, no antialiasing, no shadow pass, no decorative lights.
 */
function SlowFrameGuard({ onSlow }: { onSlow: () => void }) {
  const state = useRef({ warmup: 0, elapsed: 0, deltas: [] as number[], done: false });
  useFrame((_, delta) => {
    const s = state.current;
    if (s.done) return;
    if (s.warmup < 1.5) {
      s.warmup += delta;
      return;
    }
    s.deltas.push(delta);
    s.elapsed += delta;
    if (s.elapsed < 2) return;
    s.done = true;
    // the median ignores the few long frames a cold shader cache causes on fast GPUs
    const sorted = [...s.deltas].sort((x, y) => x - y);
    const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
    if (median > 1 / 12) onSlow();
  });
  return null;
}

export default function RoomStage({ roomId, activeObjectId, nearestHint, paused = false }: RoomStageProps) {
  const { t } = useTranslation();
  const renderProfile = useMemo(() => getRenderProfile(), []);
  const [minDpr, maxDpr] = renderProfile.dpr;
  const [dpr, setDpr] = useState(maxDpr);
  const [rescued, setRescued] = useState(false);
  const quality = renderProfile.shadows && !rescued ? 'high' : 'low';
  const panelOpen = usePortfolioStore((state) => state.activeOverlay !== null);
  const floorDpr = rescued ? RESCUE_DPR : minDpr;

  return (
    <>
      <AudioManager />
      <section className="room-stage" aria-label={t('hud.stage')}>
        <ErrorBoundary>
          <Canvas
            // the rescue recreates the WebGL context: antialiasing can only be chosen at creation
            key={rescued ? 'rescued' : 'default'}
            camera={{ position: [0, 4.2, 6.5], fov: 45 }}
            dpr={dpr}
            frameloop={paused ? 'never' : 'always'}
            gl={{
              alpha: false,
              antialias: renderProfile.antialias && !rescued,
              depth: true,
              failIfMajorPerformanceCaveat: false,
              powerPreference: renderProfile.powerPreference,
              preserveDrawingBuffer: false,
              stencil: false,
            }}
            shadows={renderProfile.shadows && !rescued}
          >
            <SlowFrameGuard
              onSlow={() => {
                setRescued(true);
                setDpr(Math.min(minDpr, RESCUE_DPR));
              }}
            />
            <PerformanceMonitor
              flipflops={3}
              onDecline={() => setDpr(floorDpr)}
              onFallback={() => setDpr(floorDpr)}
              onIncline={() => setDpr(rescued ? 1 : maxDpr)}
            />
            <RenderQualityContext.Provider value={quality}>
              <Suspense fallback={null}>
                <RoomScene
                  activeObjectId={activeObjectId}
                  enableShadows={renderProfile.shadows}
                  roomId={roomId}
                />
              </Suspense>
            </RenderQualityContext.Provider>
          </Canvas>
        </ErrorBoundary>
        {panelOpen ? null : (
          <div className="hud">
            <p>{nearestHint ? t('hud.pressE', { hint: nearestHint }) : t('hud.moveNear')}</p>
          </div>
        )}
      </section>
    </>
  );
}
