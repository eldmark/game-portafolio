import type { DayPhase } from '@/lib/time-of-day';
import { seeded } from './shared';

type SkyLook = {
  stops: [number, string][];
  volcano: string;
  stars: number;
};

const looks: Record<DayPhase, SkyLook> = {
  midday: {
    stops: [[0, '#4F97DE'], [0.6, '#9ACCF2'], [1, '#E3F2F8']],
    volcano: '#5C7A86',
    stars: 0,
  },
  sunset: {
    stops: [[0, '#3A4B8A'], [0.38, '#B4677E'], [0.7, '#FF9E5E'], [1, '#FFD889']],
    volcano: '#3B2C47',
    stars: 0,
  },
  dusk: {
    stops: [[0, '#131B38'], [0.55, '#4A3B6E'], [1, '#C8708A']],
    volcano: '#1F1A33',
    stars: 26,
  },
  night: {
    stops: [[0, '#0E1424'], [0.65, '#22355F'], [1, '#4776BF']],
    volcano: '#121A2E',
    stars: 70,
  },
};

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, color: string) {
  ctx.fillStyle = color;
  for (const [dx, dy, r] of [[0, 0, 12], [14, -5, 14], [30, 0, 11], [16, 5, 12]] as const) {
    ctx.beginPath();
    ctx.arc(x + dx * scale, y + dy * scale, r * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The view out of the window: sky, sun or moon, and Guatemala's volcano silhouettes. */
export function paintSky(ctx: CanvasRenderingContext2D, w: number, h: number, phase: DayPhase) {
  const look = looks[phase];
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of look.stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  const rand = seeded(42);
  for (let i = 0; i < look.stars; i += 1) {
    const size = rand() > 0.9 ? 2.4 : 1.2;
    ctx.fillStyle = rand() > 0.85 ? '#FFB55E' : '#B0FFFE';
    ctx.globalAlpha = (0.5 + rand() * 0.5) * (phase === 'dusk' ? 0.7 : 1);
    ctx.fillRect(rand() * w, rand() * h * (phase === 'dusk' ? 0.45 : 0.75), size, size);
  }
  ctx.globalAlpha = 1;

  if (phase === 'midday') {
    glow(ctx, w * 0.7, h * 0.2, 70, 'rgba(255,250,225,0.85)');
    ctx.fillStyle = '#FFFBEA';
    ctx.beginPath();
    ctx.arc(w * 0.7, h * 0.2, 16, 0, Math.PI * 2);
    ctx.fill();
    cloud(ctx, w * 0.12, h * 0.32, 1.1, 'rgba(255,255,255,0.9)');
    cloud(ctx, w * 0.55, h * 0.45, 0.8, 'rgba(255,255,255,0.8)');
  } else if (phase === 'sunset') {
    glow(ctx, w * 0.5, h * 0.68, 120, 'rgba(255,200,120,0.9)');
    ctx.fillStyle = '#FFE3A3';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.68, 22, 0, Math.PI * 2);
    ctx.fill();
    cloud(ctx, w * 0.1, h * 0.3, 1, 'rgba(255,170,150,0.55)');
    cloud(ctx, w * 0.62, h * 0.2, 0.8, 'rgba(255,190,160,0.5)');
  } else {
    // crescent moon, lower and paler at dusk
    const y = phase === 'dusk' ? h * 0.42 : h * 0.26;
    glow(ctx, w * 0.72, y, 46, phase === 'dusk' ? 'rgba(255,230,210,0.25)' : 'rgba(200,220,255,0.3)');
    ctx.fillStyle = '#FFF1D6';
    ctx.beginPath();
    ctx.arc(w * 0.72, y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = phase === 'dusk' ? '#5A4778' : '#16203A';
    ctx.beginPath();
    ctx.arc(w * 0.72 + 8, y - 5, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  // distant volcano silhouettes, a nod to Guatemala
  ctx.fillStyle = look.volcano;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.86);
  ctx.lineTo(w * 0.22, h * 0.66);
  ctx.lineTo(w * 0.4, h * 0.84);
  ctx.lineTo(w * 0.62, h * 0.6);
  ctx.lineTo(w * 0.86, h * 0.82);
  ctx.lineTo(w, h * 0.78);
  ctx.lineTo(w, h);
  ctx.fill();
  if (phase === 'midday') {
    // a little smoke from Fuego
    ctx.fillStyle = 'rgba(240,240,240,0.55)';
    for (const [dx, dy, r] of [[0, -6, 5], [6, -14, 7], [14, -22, 8]] as const) {
      ctx.beginPath();
      ctx.arc(w * 0.62 + dx, h * 0.6 + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
