import type { CharacterBuildState } from '../types/character'
import type { AbilityScore, Spell } from '../types/dnd'
import { computeCharacterSummary } from './characterCalculations'

export const MAGIC_INITIATE_ABILITIES: readonly AbilityScore[] = [
  'INT',
  'WIS',
  'CHA',
]

interface MagicInitiateDefinition {
  featId: string
  featName: string
  spellListClass: string
  defaultAbility: AbilityScore
  cantrips: number
  level1Spells: number
}

const MAGIC_INITIATE_DEFINITIONS: Record<string, MagicInitiateDefinition> = {
  'magic-initiate-cleric': {
    featId: 'magic-initiate-cleric',
    featName: 'Magic Initiate (Cleric)',
    spellListClass: 'Cleric',
    defaultAbility: 'WIS',
    cantrips: 2,
    level1Spells: 1,
  },
  'magic-initiate-wizard': {
    featId: 'magic-initiate-wizard',
    featName: 'Magic Initiate (Wizard)',
    spellListClass: 'Wizard',
    defaultAbility: 'INT',
    cantrips: 2,
    level1Spells: 1,
  },
}

export interface SpellSlotLevelStatus {
  spellLevel: number
  total: number
  used: number
  available: number
}

export interface ComputedSpellcastingSummary {
  hasSpellcasting: boolean
  classSpellcasting: {
    className: string
    ability: AbilityScore
    focus: string
    ritualCasting: boolean
    cantripLimit: number
    preparedLimit: number
    level1Slots: number
  } | null
  magicInitiateSources: MagicInitiateDefinition[]
  primarySourceLabel: string | null
  spellcastingAbility: AbilityScore | null
  abilityModifier: number | null
  spellSaveDC: number | null
  spellAttackBonus: number | null
  cantripLimit: number
  preparedLimit: number
  maxSpellLevel: number
  slotsBySpellLevel: SpellSlotLevelStatus[]
  level1SlotsTotal: number
  level1SlotsUsed: number
  level1SlotsAvailable: number
  hasMagicInitiateFreeCast: boolean
  magicInitiateFreeCastUsed: boolean
  allowedSpellListClasses: string[]
}

/**
 * Derives Spellcasting Ability, Spell Save DC, Spell Attack Bonus,
 * preparation limits, and Level 1 spell slots from the character's
 * Class and/or Magic Initiate Origin Feats.
 */
export function computeSpellcastingSummary(
  state: CharacterBuildState,
  summary: ReturnType<typeof computeCharacterSummary>,
): ComputedSpellcastingSummary {
  const { characterClass, feats, abilities, proficiencyBonus, level } = summary
  const levelIndex = Math.max(0, Math.min(19, level - 1))

  const classCantripLimit = characterClass?.spellcasting
    ? (characterClass.spellcasting.cantripsByLevel?.[levelIndex] ??
      characterClass.spellcasting.cantripsAtLevel1)
    : 0

  const classPreparedLimit = characterClass?.spellcasting
    ? (characterClass.spellcasting.preparedSpellsByLevel?.[levelIndex] ??
      characterClass.spellcasting.preparedSpellsAtLevel1)
    : 0

  const rawSlotsForLevel: number[] = characterClass?.spellcasting
    ? (characterClass.spellcasting.spellSlotsByLevel?.[level] ?? [
        characterClass.spellcasting.level1SpellSlots,
      ])
    : []

  const classSpellcasting = characterClass?.spellcasting
    ? {
        className: characterClass.name,
        ability: characterClass.spellcasting.ability,
        focus: characterClass.spellcasting.focus,
        ritualCasting: characterClass.spellcasting.ritualCasting,
        cantripLimit: classCantripLimit,
        preparedLimit: classPreparedLimit,
        level1Slots: rawSlotsForLevel[0] ?? 0,
      }
    : null

  const magicInitiateSources: MagicInitiateDefinition[] = []
  for (const feat of feats) {
    const def = MAGIC_INITIATE_DEFINITIONS[feat.id]
    if (def) {
      magicInitiateSources.push(def)
    }
  }

  const hasSpellcasting =
    classSpellcasting !== null || magicInitiateSources.length > 0

  let spellcastingAbility: AbilityScore | null = null
  let primarySourceLabel: string | null = null

  if (classSpellcasting) {
    spellcastingAbility = classSpellcasting.ability
    primarySourceLabel = classSpellcasting.className
  } else if (magicInitiateSources.length > 0) {
    spellcastingAbility =
      state.magicInitiateAbility ?? magicInitiateSources[0].defaultAbility
    primarySourceLabel = magicInitiateSources[0].featName
  }

  const abilityModifier = spellcastingAbility
    ? abilities[spellcastingAbility].modifier
    : null

  const spellSaveDC =
    abilityModifier !== null ? 8 + proficiencyBonus + abilityModifier : null

  const spellAttackBonus =
    abilityModifier !== null ? proficiencyBonus + abilityModifier : null

  const magicInitiateCantrips = magicInitiateSources.reduce(
    (sum, item) => sum + item.cantrips,
    0,
  )
  const magicInitiateLevel1Spells = magicInitiateSources.reduce(
    (sum, item) => sum + item.level1Spells,
    0,
  )

  const cantripLimit =
    (classSpellcasting?.cantripLimit ?? 0) + magicInitiateCantrips
  const preparedLimit =
    (classSpellcasting?.preparedLimit ?? 0) + magicInitiateLevel1Spells

  const slotsBySpellLevel: SpellSlotLevelStatus[] = []
  for (let i = 0; i < rawSlotsForLevel.length; i += 1) {
    const spellLevel = i + 1
    const total = Math.max(0, rawSlotsForLevel[i] ?? 0)
    if (total === 0) continue
    const rawUsed =
      spellLevel === 1
        ? (state.usedSpellSlots?.[1] ?? state.usedLevel1Slots ?? 0)
        : (state.usedSpellSlots?.[spellLevel] ?? 0)
    const used = Math.min(Math.max(0, rawUsed), total)
    slotsBySpellLevel.push({
      spellLevel,
      total,
      used,
      available: Math.max(0, total - used),
    })
  }

  const level1SlotInfo = slotsBySpellLevel.find((s) => s.spellLevel === 1)
  const level1SlotsTotal = level1SlotInfo?.total ?? 0
  const level1SlotsUsed = level1SlotInfo?.used ?? 0
  const level1SlotsAvailable = level1SlotInfo?.available ?? 0

  const maxSpellLevel =
    slotsBySpellLevel.length > 0
      ? slotsBySpellLevel[slotsBySpellLevel.length - 1].spellLevel
      : magicInitiateSources.length > 0
        ? 1
        : 0

  const allowedSet = new Set<string>()
  if (classSpellcasting) {
    allowedSet.add(classSpellcasting.className)
  }
  for (const source of magicInitiateSources) {
    allowedSet.add(source.spellListClass)
  }

  return {
    hasSpellcasting,
    classSpellcasting,
    magicInitiateSources,
    primarySourceLabel,
    spellcastingAbility,
    abilityModifier,
    spellSaveDC,
    spellAttackBonus,
    cantripLimit,
    preparedLimit,
    maxSpellLevel,
    slotsBySpellLevel,
    level1SlotsTotal,
    level1SlotsUsed,
    level1SlotsAvailable,
    hasMagicInitiateFreeCast: magicInitiateSources.length > 0,
    magicInitiateFreeCastUsed: state.magicInitiateFreeCastUsed,
    allowedSpellListClasses: [...allowedSet],
  }
}

/**
 * Formats spell components (V, S, M) into a compact readable string.
 */
export function formatSpellComponents(spell: Spell): string {
  const parts: string[] = []
  if (spell.components.verbal) parts.push('V')
  if (spell.components.somatic) parts.push('S')
  if (spell.components.material) {
    parts.push(`M (${spell.components.material})`)
  }
  return parts.join(', ')
}
