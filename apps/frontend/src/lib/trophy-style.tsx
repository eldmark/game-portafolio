import { useId } from 'react';
import { Briefcase, Cpu, GraduationCap, Rocket, Server, Trophy as TrophyIcon, Users, type LucideIcon } from 'lucide-react';

export type TrophyShape = 'cup' | 'shield' | 'medal' | 'hex' | 'star';

export type TrophyStyle = { shape: TrophyShape; color: string; deep: string; glyph: LucideIcon; label: string };

/** One look per category, shared by the badge in the list and the model on the shelf. */
const styles: Record<string, TrophyStyle> = {
  leadership: { shape: 'shield', color: '#FFC861', deep: '#B9731E', glyph: Users, label: 'Leadership' },
  hackathon: { shape: 'cup', color: '#FFB55E', deep: '#A8621A', glyph: Rocket, label: 'Hackathon' },
  technical: { shape: 'hex', color: '#8DB2F0', deep: '#33589A', glyph: Cpu, label: 'Technical' },
  career: { shape: 'medal', color: '#9CCFCB', deep: '#3F6E6D', glyph: Briefcase, label: 'Career' },
  academic: { shape: 'medal', color: '#B7C3DA', deep: '#58698A', glyph: GraduationCap, label: 'Academic' },
  infrastructure: { shape: 'star', color: '#F0A36B', deep: '#9A4E22', glyph: Server, label: 'Infrastructure' },
  devops: { shape: 'star', color: '#F0A36B', deep: '#9A4E22', glyph: Rocket, label: 'DevOps' },
};

const fallback: TrophyStyle = { shape: 'cup', color: '#FFB55E', deep: '#A8621A', glyph: TrophyIcon, label: 'Trophy' };

export const trophyShapes: { shape: TrophyShape; label: string }[] = [
  { shape: 'cup', label: 'Cup' },
  { shape: 'shield', label: 'Shield' },
  { shape: 'medal', label: 'Medal' },
  { shape: 'hex', label: 'Plaque' },
  { shape: 'star', label: 'Star' },
];

const isShape = (value: string | null | undefined): value is TrophyShape => trophyShapes.some((item) => item.shape === value);

/** Known categories, offered as suggestions when adding a trophy. */
export const trophyCategories = Object.keys(styles);

/**
 * Color, glyph and label come from the category; `shape` (stored in the trophy's `icon` field
 * from the admin) overrides the category's default shape on the shelf and in the badge.
 */
export function trophyStyle(category: string, shape?: string | null): TrophyStyle {
  const base = styles[category.trim().toLowerCase()] ?? { ...fallback, label: category };
  return isShape(shape) ? { ...base, shape } : base;
}

const shapes: Record<TrophyShape, string> = {
  shield: 'M32 4 L55 11 V29 C55 44 45 54 32 60 C19 54 9 44 9 29 V11 Z',
  hex: 'M32 4 L56 18 V46 L32 60 L8 46 V18 Z',
  medal: 'M32 16 A22 22 0 1 1 31.99 16 Z',
  cup: 'M14 8 H50 V14 H58 C58 26 52 31 46 32 C44 38 39 42 35 43 V50 H44 V58 H20 V50 H29 V43 C25 42 20 38 18 32 C12 31 6 26 6 14 H14 Z',
  star: 'M32 3 L39 17 L54 13 L49 28 L61 37 L46 42 L46 58 L32 50 L18 58 L18 42 L3 37 L15 28 L10 13 L25 17 Z',
};

/** A small illustrated badge: metal-gradient shape, inner rim and the category glyph. */
export function TrophyBadge({ category, shape, size = 56 }: { category: string; shape?: string | null; size?: number }) {
  const style = trophyStyle(category, shape);
  const id = useId().replace(/:/g, '');
  const Glyph = style.glyph;
  const glyphCenterY = style.shape === 'medal' ? 38 : style.shape === 'cup' ? 24 : 32;
  return (
    <span aria-hidden="true" className="trophy-badge" style={{ width: size, height: size }}>
      <svg height={size} viewBox="0 0 64 64" width={size}>
        <defs>
          <linearGradient id={`m${id}`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="0.25" stopColor={style.color} />
            <stop offset="1" stopColor={style.deep} />
          </linearGradient>
        </defs>
        {style.shape === 'medal' ? (
          <>
            <path d="M20 2 H30 L36 20 H26 Z" fill={style.deep} />
            <path d="M44 2 H34 L28 20 H38 Z" fill={style.color} />
          </>
        ) : null}
        <path d={shapes[style.shape]} fill={`url(#m${id})`} stroke={style.deep} strokeWidth="1.5" />
        <path d={shapes[style.shape]} fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" transform="translate(32 32) scale(0.82) translate(-32 -32)" />
      </svg>
      <Glyph
        className="trophy-badge-glyph"
        color={style.shape === 'hex' || style.shape === 'medal' ? '#1B2130' : '#3B2410'}
        size={size * 0.34}
        strokeWidth={2.2}
        style={{ top: `${(glyphCenterY / 64) * 100}%` }}
      />
    </span>
  );
}
