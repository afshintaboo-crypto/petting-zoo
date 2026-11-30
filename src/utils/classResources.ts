import type { CharacterSummary } from './characterCalculations'

export type ResourceResetRule = 'short' | 'long' | 'short-one-long-all'

export interface ClassResourcePool {
  id: string
  name: string
  max: number
  resetOn: ResourceResetRule
  description: string
}

/**
 * Derives D&D 2024 class resource pools (with checkbox counts and rest rules)
 * from the character's class, subclass, level, and ability modifiers.
 */
export function computeClassResources(
  summary: CharacterSummary,
): ClassResourcePool[] {
  const classId = summary.characterClass?.id
  const level = summary.level
  if (!classId) return []

  const pools: ClassResourcePool[] = []

  switch (classId) {
    case 'barbarian': {
      const rages =
        level >= 17 ? 6 : level >= 12 ? 5 : level >= 6 ? 4 : level >= 3 ? 3 : 2
      pools.push({
        id: 'rage',
        name: 'Rage',
        max: rages,
        resetOn: 'short-one-long-all',
        description: 'Regain 1 use on Short Rest, all uses on Long Rest.',
      })
      break
    }

    case 'bard': {
      const chaMod = Math.max(1, summary.abilities.CHA.modifier)
      pools.push({
        id: 'bardic-inspiration',
        name: 'Bardic Inspiration',
        max: chaMod,
        resetOn: level >= 5 ? 'short' : 'long',
        description:
          level >= 5
            ? 'Resets on Short or Long Rest (Font of Inspiration).'
            : 'Resets on Long Rest.',
      })
      break
    }

    case 'cleric': {
      if (level >= 2) {
        const uses = level >= 18 ? 4 : level >= 6 ? 3 : 2
        pools.push({
          id: 'channel-divinity',
          name: 'Channel Divinity',
          max: uses,
          resetOn: 'short-one-long-all',
          description: 'Regain 1 use on Short Rest, all uses on Long Rest.',
        })
      }
      break
    }

    case 'druid': {
      if (level >= 2) {
        const uses = level >= 17 ? 4 : level >= 6 ? 3 : 2
        pools.push({
          id: 'wild-shape',
          name: 'Wild Shape',
          max: uses,
          resetOn: 'short-one-long-all',
          description: 'Regain 1 use on Short Rest, all uses on Long Rest.',
        })
      }
      break
    }

    case 'fighter': {
      const secondWindUses = level >= 10 ? 4 : level >= 4 ? 3 : 2
      pools.push({
        id: 'second-wind',
        name: 'Second Wind',
        max: secondWindUses,
        resetOn: 'short-one-long-all',
        description: 'Regain 1 use on Short Rest, all uses on Long Rest.',
      })
      if (level >= 2) {
        pools.push({
          id: 'action-surge',
          name: 'Action Surge',
          max: level >= 17 ? 2 : 1,
          resetOn: 'short',
          description: 'Resets on Short or Long Rest.',
        })
      }
      if (level >= 9) {
        pools.push({
          id: 'indomitable',
          name: 'Indomitable',
          max: level >= 17 ? 3 : level >= 13 ? 2 : 1,
          resetOn: 'long',
          description: 'Resets on Long Rest.',
        })
      }
      break
    }

    case 'monk': {
      if (level >= 2) {
        pools.push({
          id: 'focus-points',
          name: 'Focus Points',
          max: level,
          resetOn: 'short',
          description: 'Resets on Short or Long Rest.',
        })
      }
      break
    }

    case 'paladin': {
      if (level >= 3) {
        const uses = level >= 11 ? 3 : 2
        pools.push({
          id: 'channel-divinity',
          name: 'Channel Divinity',
          max: uses,
          resetOn: 'short-one-long-all',
          description: 'Regain 1 use on Short Rest, all uses on Long Rest.',
        })
      }
      pools.push({
        id: 'lay-on-hands-charges',
        name: `Lay on Hands (${level * 5} HP Pool)`,
        max: level,
        resetOn: 'long',
        description: `Each box represents 5 HP from your ${level * 5} HP healing pool. Resets on Long Rest.`,
      })
      break
    }

    case 'ranger': {
      const favoredUses =
        level >= 17 ? 6 : level >= 13 ? 5 : level >= 9 ? 4 : level >= 5 ? 3 : 2
      pools.push({
        id: 'favored-enemy',
        name: "Favored Enemy (Hunter's Mark)",
        max: favoredUses,
        resetOn: 'long',
        description: 'Free Hunter’s Mark casts. Resets on Long Rest.',
      })
      break
    }

    case 'sorcerer': {
      if (level >= 2) {
        pools.push({
          id: 'sorcery-points',
          name: 'Sorcery Points',
          max: level,
          resetOn: 'long',
          description: 'Resets on Long Rest.',
        })
      }
      break
    }

    case 'warlock': {
      if (level >= 2) {
        pools.push({
          id: 'magical-cunning',
          name: 'Magical Cunning',
          max: 1,
          resetOn: 'long',
          description: '1-minute ritual to regain Pact Magic slots. Resets on Long Rest.',
        })
      }
      break
    }

    case 'wizard': {
      pools.push({
        id: 'arcane-recovery',
        name: 'Arcane Recovery',
        max: 1,
        resetOn: 'long',
        description: 'Recover expended spell slots on a Short Rest once per Long Rest.',
      })
      break
    }

    default:
      break
  }

  const customPools = summary.characterClass?.resourcePools
  if (Array.isArray(customPools)) {
    for (const def of customPools) {
      if (level < (def.minLevel ?? 1)) continue
      const levelIndex = Math.max(0, Math.min(19, level - 1))
      let max = def.max ?? 1
      if (Array.isArray(def.maxByLevel) && def.maxByLevel.length > 0) {
        max = def.maxByLevel[levelIndex] ?? def.maxByLevel[def.maxByLevel.length - 1] ?? 1
      } else if (def.abilityModifier) {
        max = Math.max(def.minMax ?? 1, summary.abilities[def.abilityModifier].modifier)
      }
      if (max > 0) {
        pools.push({
          id: def.id,
          name: def.name,
          max,
          resetOn: def.resetOn,
          description: def.description,
        })
      }
    }
  }

  return pools
}
