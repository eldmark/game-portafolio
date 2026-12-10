import { m } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useTranslation } from '@/i18n';
import { guatemalaCity, guatemalaPath, MAP_HEIGHT, MAP_WIDTH, neighborPaths } from './guatemala-map';
import { SEEN_KEY } from './intro-gate';

const DURATION = 3.4; // seconds, until the room is revealed

const [cityX, cityY] = guatemalaCity;
// camera stops, as SVG viewBoxes with the map's aspect ratio (1000 × 850)
const views = [
  `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`,
  `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`,
  '186 222 400 340',
  `${cityX - 120} ${cityY - 102} 240 204`,
];

const captionTimes = [0, 1.0, 2.1];

// graticule every 2°, matching the projection of guatemala-map.ts (95.5°W–81.5°W, 21°N–9.5°N)
const unitsPerDegree = MAP_HEIGHT / 11.5;
const kx = Math.cos((15 * Math.PI) / 180);
const project = (lon: number, lat: number): [number, number] => [(lon + 95.5) * kx * unitsPerDegree, (21 - lat) * unitsPerDegree];
const countryLabels = [
  { id: 'mexico', at: project(-93.6, 17.4) },
  { id: 'belize', at: project(-88.75, 17.3) },
  { id: 'honduras', at: project(-86.7, 14.75) },
  { id: 'elSalvador', at: project(-89.3, 13.55) },
  { id: 'nicaragua', at: project(-85.2, 12.8) },
  { id: 'guatemala', at: project(-90.35, 15.75) },
];
const meridians = Array.from({ length: 7 }, (_, i) => (-94 + i * 2 + 95.5) * kx * unitsPerDegree);
const parallels = Array.from({ length: 6 }, (_, i) => (21 - (10 + i * 2)) * unitsPerDegree);

export default function MapIntro({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const captions = [
    { kicker: t('intro.centralAmerica'), title: '' },
    { kicker: t('intro.guatemala'), title: t('intro.whereRoom') },
    { kicker: '14.63° N · 90.51° W', title: t('intro.city') },
  ];
  const [caption, setCaption] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    window.sessionStorage.setItem(SEEN_KEY, 'true');
    const timers = captionTimes.slice(1).map((at, i) => window.setTimeout(() => setCaption(i + 1), at * 1000));
    timers.push(window.setTimeout(() => setLeaving(true), DURATION * 1000));
    const skip = () => setLeaving(true);
    window.addEventListener('keydown', skip);
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener('keydown', skip);
    };
  }, []);

  const current = captions[caption] ?? captions[0]!;

  return (
    <m.div
      animate={leaving ? { opacity: 0, scale: 1.08 } : { opacity: 1, scale: 1 }}
      aria-label={t('intro.label')}
      className="map-intro"
      initial={{ opacity: 0 }}
      onAnimationComplete={() => {
        if (leaving) onDone();
      }}
      onClick={() => setLeaving(true)}
      role="img"
      transition={{ duration: leaving ? 0.55 : 0.4, ease: 'easeInOut' }}
    >
      <m.svg
        animate={{ viewBox: views }}
        className="map-intro-svg"
        initial={{ viewBox: views[0] }}
        preserveAspectRatio="xMidYMid slice"
        transition={{ duration: DURATION, times: [0, 0.18, 0.55, 1], ease: [0.65, 0, 0.35, 1] }}
        viewBox={views[0]}
      >
        <g className="map-intro-grid">
          {meridians.map((x) => (
            <line key={`m${x}`} x1={x} x2={x} y1={0} y2={MAP_HEIGHT} />
          ))}
          {parallels.map((y) => (
            <line key={`p${y}`} x1={0} x2={MAP_WIDTH} y1={y} y2={y} />
          ))}
        </g>
        {neighborPaths.map((country) => (
          <path className="map-intro-neighbor" d={country.d} key={country.id} />
        ))}
        <m.path
          animate={{ fill: ['rgba(255,181,94,0.08)', 'rgba(255,181,94,0.08)', 'rgba(255,181,94,0.32)'] }}
          className="map-intro-country"
          d={guatemalaPath}
          transition={{ duration: 1.6, times: [0, 0.5, 1] }}
        />
        <m.g animate={{ opacity: [1, 1, 0] }} transition={{ duration: 1.4, times: [0, 0.6, 1] }}>
          {countryLabels.map((label) => (
            <text className={label.id === 'guatemala' ? 'map-intro-label is-home' : 'map-intro-label'} key={label.id} textAnchor="middle" x={label.at[0]} y={label.at[1]}>
              {t(`intro.countries.${label.id}`)}
            </text>
          ))}
        </m.g>
        <m.g
          animate={{ opacity: 1, y: 0 }}
          initial={{ opacity: 0, y: -6 }}
          transition={{ delay: 2.0, duration: 0.45, ease: 'easeOut' }}
        >
          <m.circle
            animate={{ r: [2.4, 12], opacity: [0.8, 0] }}
            className="map-intro-pulse"
            cx={cityX}
            cy={cityY}
            transition={{ delay: 2.2, duration: 1.2, repeat: Infinity }}
          />
          <circle className="map-intro-pin" cx={cityX} cy={cityY} r={2.4} />
        </m.g>
      </m.svg>
      <div className="map-intro-caption" key={caption}>
        <p>{current.kicker}</p>
        {current.title ? <h2>{current.title}</h2> : null}
      </div>
      <button
        className="map-intro-skip"
        onClick={(event) => {
          event.stopPropagation();
          setLeaving(true);
        }}
        type="button"
      >
        {t('intro.skip')}
      </button>
    </m.div>
  );
}
