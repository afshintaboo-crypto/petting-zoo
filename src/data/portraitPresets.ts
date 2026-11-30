export interface PortraitPreset {
  id: string
  label: string
  category: 'silhouette' | 'class'
  bgClass: string
  accentClass: string
  /** SVG elements rendered inside a 64x64 viewBox */
  paths: Array<{
    d: string
    fill?: boolean
    stroke?: boolean
    strokeWidth?: number
  }>
}

export const PORTRAIT_PRESETS: readonly PortraitPreset[] = [
  {
    id: 'adventurer',
    label: 'Hooded Wanderer',
    category: 'silhouette',
    bgClass: 'bg-gradient-to-br from-slate-800 to-slate-950',
    accentClass: 'text-amber-300',
    paths: [
      {
        d: 'M32 10c-9 0-15 7-15 17 0 4 1.5 7.5 3.5 10.5L13 52h38l-7.5-14.5C45.5 34.5 47 31 47 27c0-10-6-17-15-17z',
        fill: true,
      },
      {
        d: 'M24 27c0-4.5 3.5-8 8-8s8 3.5 8 8c0 3.2-1.8 6-4.5 7.2h-7C25.8 33 24 30.2 24 27z',
        stroke: true,
        strokeWidth: 2,
      },
    ],
  },
  {
    id: 'noble',
    label: 'Crowned Figure',
    category: 'silhouette',
    bgClass: 'bg-gradient-to-br from-amber-950/80 to-slate-950',
    accentClass: 'text-amber-300',
    paths: [
      {
        d: 'M20 20l4-8 8 5 8-5 4 8H20z',
        fill: true,
      },
      {
        d: 'M32 23a7 7 0 100 14 7 7 0 000-14zm-14 29c0-7.5 6.3-13 14-13s14 5.5 14 13H18z',
        fill: true,
      },
    ],
  },
  {
    id: 'barbarian',
    label: 'Barbarian',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-rose-950/90 to-slate-950',
    accentClass: 'text-rose-300',
    paths: [
      { d: 'M32 10v44', stroke: true, strokeWidth: 4 },
      {
        d: 'M16 16c6 2 11 2 16 0v14c-5-2-10-2-16 0-3-4-3-10 0-14zm32 0c-6 2-11 2-16 0v14c5-2 10-2 16 0 3-4 3-10 0-14z',
        fill: true,
      },
    ],
  },
  {
    id: 'bard',
    label: 'Bard',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-fuchsia-950/80 to-slate-950',
    accentClass: 'text-fuchsia-300',
    paths: [
      {
        d: 'M20 14c0 18 4 36 12 36s12-18 12-36c-3 3-6 4-12 4s-9-1-12-4z',
        stroke: true,
        strokeWidth: 3.5,
      },
      { d: 'M18 14h28M28 18v28M32 18v30M36 18v28', stroke: true, strokeWidth: 2.5 },
    ],
  },
  {
    id: 'cleric',
    label: 'Cleric',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-amber-900/60 to-slate-950',
    accentClass: 'text-amber-200',
    paths: [
      { d: 'M32 10v44M16 26h32', stroke: true, strokeWidth: 4.5 },
      { d: 'M32 18a8 8 0 100 16 8 8 0 000-16z', stroke: true, strokeWidth: 3 },
      { d: 'M20 14l4 4M44 14l-4 4M20 38l4-4M44 38l-4-4', stroke: true, strokeWidth: 2.5 },
    ],
  },
  {
    id: 'druid',
    label: 'Druid',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-emerald-950/90 to-slate-950',
    accentClass: 'text-emerald-300',
    paths: [
      {
        d: 'M32 52V32M32 32c-10-4-16-14-14-22 8 2 14 10 14 22zm0 0c10-4 16-14 14-22-8 2-14 10-14 22z',
        fill: true,
      },
      { d: 'M22 44c3-2 7-2 10 0s7 2 10 0', stroke: true, strokeWidth: 3 },
    ],
  },
  {
    id: 'fighter',
    label: 'Fighter',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-sky-950/80 to-slate-950',
    accentClass: 'text-sky-300',
    paths: [
      {
        d: 'M32 12l16 6v14c0 10-7 17-16 21-9-4-16-11-16-21V18l16-6z',
        stroke: true,
        strokeWidth: 3.5,
      },
      { d: 'M32 18v26M24 34h16', stroke: true, strokeWidth: 3.5 },
    ],
  },
  {
    id: 'monk',
    label: 'Monk',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-cyan-950/80 to-slate-950',
    accentClass: 'text-cyan-300',
    paths: [
      {
        d: 'M32 12c-5 8-5 18 0 24 5-6 5-16 0-24zM20 22c-4 8 0 18 8 20-2-7-4-14-8-20zm24 0c4 8 0 18-8 20 2-7 4-14 8-20z',
        fill: true,
      },
      { d: 'M16 46c6 4 26 4 32 0', stroke: true, strokeWidth: 3.5 },
    ],
  },
  {
    id: 'paladin',
    label: 'Paladin',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-yellow-950/80 to-slate-950',
    accentClass: 'text-yellow-300',
    paths: [
      {
        d: 'M32 10l14 7v13c0 11-6 18-14 23-8-5-14-12-14-23V17l14-7z',
        fill: true,
      },
      {
        d: 'M32 18l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-7z',
        stroke: true,
        strokeWidth: 2,
      },
    ],
  },
  {
    id: 'ranger',
    label: 'Ranger',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-lime-950/80 to-slate-950',
    accentClass: 'text-lime-300',
    paths: [
      { d: 'M22 12c14 6 14 34 0 40', stroke: true, strokeWidth: 3.5 },
      { d: 'M22 12v40', stroke: true, strokeWidth: 1.8 },
      { d: 'M14 32h34M42 26l6 6-6 6', stroke: true, strokeWidth: 3 },
    ],
  },
  {
    id: 'rogue',
    label: 'Rogue',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-zinc-800 to-slate-950',
    accentClass: 'text-slate-200',
    paths: [
      { d: 'M16 48L46 16l2 2-30 30-2-2z', fill: true },
      { d: 'M48 48L18 16l-2 2 30 30 2-2z', fill: true },
      { d: 'M18 38l8 8M46 38l-8 8', stroke: true, strokeWidth: 3.5 },
    ],
  },
  {
    id: 'sorcerer',
    label: 'Sorcerer',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-orange-950/90 to-slate-950',
    accentClass: 'text-orange-300',
    paths: [
      {
        d: 'M33 10c2 9-7 13-7 21 0 5 3 8 6 10-1-5 3-8 6-11 2 4 4 8 4 12 0 7-5 12-11 12-8 0-13-6-13-14 0-10 8-19 15-30z',
        fill: true,
      },
    ],
  },
  {
    id: 'warlock',
    label: 'Warlock',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-purple-950/90 to-slate-950',
    accentClass: 'text-purple-300',
    paths: [
      {
        d: 'M10 32c6-10 14-14 22-14s16 4 22 14c-6 10-14 14-22 14S16 42 10 32z',
        stroke: true,
        strokeWidth: 3.5,
      },
      { d: 'M32 23c2 5 2 13 0 18-2-5-2-13 0-18z', fill: true },
      { d: 'M32 23a9 9 0 100 18 9 9 0 000-18z', stroke: true, strokeWidth: 2.5 },
    ],
  },
  {
    id: 'wizard',
    label: 'Wizard',
    category: 'class',
    bgClass: 'bg-gradient-to-br from-indigo-950/90 to-slate-950',
    accentClass: 'text-indigo-300',
    paths: [
      { d: 'M18 52L42 20', stroke: true, strokeWidth: 4 },
      {
        d: 'M44 10l2.5 5.5L52 18l-5.5 2.5L44 26l-2.5-5.5L36 18l5.5-2.5L44 10z',
        fill: true,
      },
      { d: 'M24 18l1.5 3.5L29 23l-3.5 1.5L24 28l-1.5-3.5L19 23l3.5-1.5L24 18z', fill: true },
    ],
  },
]

export function getPortraitPresetById(id: string): PortraitPreset | undefined {
  return PORTRAIT_PRESETS.find((preset) => preset.id === id)
}
