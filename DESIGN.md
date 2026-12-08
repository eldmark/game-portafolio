# DESIGN.md — "Dusk Studio" (2026 refresh)

A cozy room at dusk: warm lamp light inside, a cold blue night outside the window.
The 3D room carries the personality; the recruiter page is the quiet, printed version of it.

## References

| Slug (design-md library) | What we take |
| --- | --- |
| `own/elva` | Calm: warm paper, one ink, big left-aligned statements with negative tracking, no card soup, text links with a growing underline. |
| `own/appart-agency` | Warm + technical: 1px rules instead of shadows, work listed as ruled rows (name / what / stack), tight-leading statements. |
| User palette (Adobe Color, custom harmony) | The colour system. One system rules; references above contribute no colour. |

## Colour

Source palette: `#FFB55E #4776BF #B0FFFE #AA9278 #788BAA #78AAA9 #554C41`.
Roles below are measured against paper `#F4EEE6` and night `#1B2130` (WCAG ratios).

| Token | Hex | Role | Contrast |
| --- | --- | --- | --- |
| `paper` | `#F4EEE6` | Recruiter / landing background | — |
| `paper-2` | `#EAE2D6` | Quiet surface (media frames, hover rows) | — |
| `ink` | `#2A2520` | All body text on paper | 13.2 on paper |
| `umber` | `#554C41` | Secondary text on paper | 7.3 on paper |
| `rule` | `#AA9278` @ 35–60% | 1px rules and borders | decorative |
| `amber` | `#FFB55E` | Lamp light. Primary fills (CTA, active pill, markers). Text on it is `ink`. | ink on amber 8.7 |
| `amber-ink` | `#A8621A` | Amber as large text / icons on paper only | 4.1 (large only) |
| `cobalt` | `#4776BF` | Night sky, 3D accents, focus ring | 3.95 on paper — never small text |
| `cobalt-ink` | `#33589A` | Links and small accent text on paper | 6.1 on paper |
| `sage` | `#78AAA9` | Plants, rug, "available" dot | fill only on paper |
| `sage-ink` | `#3F6E6D` | Sage as text on paper | 5.0 |
| `slate` | `#788BAA` | Walls in 3D, muted text on night | 4.65 on night |
| `ice` | `#B0FFFE` | Screen glow and stars. Only on dark surfaces, never large areas. | 14.2 on night |
| `night` | `#1B2130` | Room background, dark panels | — |

Rules: amber is the only "loud" colour; cobalt is the cool counterweight. No gradients on
UI chrome (the old terracotta sunset gradient is retired). Shadows only on floating overlays.

## Typography

| Role | Family | Notes |
| --- | --- | --- |
| Display | **Fraunces** (Google, variable `opsz`, `SOFT` 100, weight 560–620) | Soft serif = cozy; tight tracking `-0.02em` keeps it modern. |
| Body / UI | **Instrument Sans** 400/500/600 | Narrow grotesk, reads modern without being Inter. |
| Labels / data | **JetBrains Mono** 400/500, uppercase, `0.08em` tracking, 0.72rem | Eyebrows, dates, stack lists. |

Scale: display `clamp(2.6rem, 6vw, 4.6rem)` / 1.0, h2 `clamp(1.7rem, 3vw, 2.4rem)` / 1.1,
body 1.0625rem / 1.65, small 0.875rem.

## Layout (recruiter page)

- One-line top bar: name left, 4 section links right. No pill buttons.
- Hero: name, one statement, a facts row (role · location · availability), two actions.
- Order: Experience → Selected work → Archive → Skills → Contact.
- Selected work: max 6 projects, media + title + one-line + key result + ≤4 stack items;
  details live behind a disclosure. Everything else is a ruled Archive list.
- Skills: grouped plain lists. No meters, no "100% quality" stats.
- Max text width 64ch; content max-width 1120px.

## 3D room

- Rounded furniture (`RoundedBox`, radius 0.02–0.06), flat-shaded matte materials, roughness ≥0.6.
- Lighting: warm amber key from lamps, cool cobalt fill from the window, low ambient.
- Materials pull from the palette: walls `slate`/`night` mix, wood `sand`/`umber`, rug `sage`.
- Each 2026 project gets a physical home: Space Apps poster + telescope (AgroFarm / Galaxy),
  home server (Brain Lab / MCP), handheld (VioletHat).

## Motion

- Ease `cubic-bezier(0.22, 1, 0.36, 1)`, 0.35–0.6s. Underline grows on hover (0.3s).
- Entrance: fade + 12px rise, once. No hover lift on cards, no 3D card tilts.
- Respect `prefers-reduced-motion` everywhere.

## Don't

- Terracotta gradients, glow shadows, stacked card grids with chips everywhere.
- Amber or cobalt as small text on paper (use the `-ink` variants).
- Ice on light backgrounds.
