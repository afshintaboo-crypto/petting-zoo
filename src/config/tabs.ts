import {
  Backpack,
  Dices,
  Hammer,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react'

export type TabId =
  | 'home'
  | 'build'
  | 'equipment'
  | 'magic'
  | 'manage'
  | 'play'
  | 'sheet'

export interface TabDefinition {
  id: TabId
  label: string
  description: string
  icon: LucideIcon
}

export const TABS: readonly TabDefinition[] = [
  {
    id: 'home',
    label: 'My Characters',
    description: 'Saved character roster and quick launch.',
    icon: Users,
  },
  {
    id: 'build',
    label: 'Build',
    description: 'Character creation workspace.',
    icon: Hammer,
  },
  {
    id: 'equipment',
    label: 'Equipment',
    description: 'Gear and inventory workspace.',
    icon: Backpack,
  },
  {
    id: 'magic',
    label: 'Magic',
    description: 'Spells and arcane workspace.',
    icon: Sparkles,
  },
  {
    id: 'manage',
    label: 'Manage',
    description: 'Character management and notes workspace.',
    icon: SlidersHorizontal,
  },
  {
    id: 'play',
    label: 'Play',
    description: 'Interactive playable character sheet.',
    icon: Dices,
  },
  {
    id: 'sheet',
    label: 'Sheet',
    description: 'Printable PDF character sheet.',
    icon: ScrollText,
  },
] as const
