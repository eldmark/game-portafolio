'use client';

import { Suspense, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import ErrorBoundary from '@/components/ErrorBoundary';
import type { RoomId } from '@/lib/store';
import { AudioManager } from './AudioManager';
import { RoomScene } from './RoomScene';
import { RenderQualityContext } from './props/quality';

type RoomStageProps = {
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
  const hardwareConcurrency = navigator.hardwareConcurrency ?? 8;
  const prefersReducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const compactViewport = window.innerWidth < 960;
  const lowPowerDevice =
    deviceMemory <= 4 || hardwareConcurrency <= 4 || prefersReducedMotion || compactViewport;

  // phones with headroom get a sharper start; PerformanceMonitor lowers it if needed
  const weakDevice = deviceMemory <= 4 || hardwareConcurrency <= 4;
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

export default function RoomStage({ roomId, activeObjectId, nearestHint }: RoomStageProps) {
  const renderProfile = useMemo(() => getRenderProfile(), []);
  const [minDpr, maxDpr] = renderProfile.dpr;
  const [dpr, setDpr] = useState(maxDpr);
  const quality = renderProfile.shadows ? 'high' : 'low';

  return (
    <>
      <AudioManager />
      <section className="room-stage" aria-label="Interactive portfolio room">
        <ErrorBoundary>
          <Canvas
            camera={{ position: [0, 4.2, 6.5], fov: 45 }}
            dpr={dpr}
            gl={{
              alpha: false,
              antialias: renderProfile.antialias,
              depth: true,
              failIfMajorPerformanceCaveat: false,
              powerPreference: renderProfile.powerPreference,
              preserveDrawingBuffer: false,
              stencil: false,
            }}
            shadows={renderProfile.shadows}
          >
            <PerformanceMonitor
              flipflops={3}
              onDecline={() => setDpr(minDpr)}
              onFallback={() => setDpr(minDpr)}
              onIncline={() => setDpr(maxDpr)}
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
        <div className="hud">
          <p>{nearestHint ? `Press E: ${nearestHint}` : 'Move near an object'}</p>
        </div>
      </section>
    </>
  );
}
