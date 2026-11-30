import type { AbilityScore, EquipmentCategory, SizeCategory } from './dnd'

export type AbilityGenerationMethod = 'point-buy' | 'standard-array'

export type BackgroundBoostMode = '2-1' | '1-1-1'

export type ArmorPreviewMode =
  | 'unarmored'
  | 'studded-leather'
  | 'scale-mail'
  | 'chain-mail'

export type EquipmentSource = 'class' | 'background' | 'catalog'

export type HpCalculationMethod = 'average' | 'rolled'

export type CharacterPortraitRef =
  | { kind: 'preset'; presetId: string }
  | { kind: 'custom'; portraitId: string }

export interface AsiSelection {
  mode: 'asi' | 'feat'
  increases?: Partial<Record<AbilityScore, number>>
  featId?: string | null
}

export interface InventoryEntry {
  instanceId: string
  itemId: string | null
  name: string
  category: EquipmentCategory
  quantity: number
  equipped: boolean
  source: EquipmentSource
}

export interface CharacterBuildState {
  name: string
  level: number
  portrait?: CharacterPortraitRef | null
  heroicInspiration: boolean
  speciesId: string | null
  speciesSize: SizeCategory | null
  lineageId: string | null
  lineageSpellAbility: AbilityScore | null
  speciesSkillChoice: string | null
  backgroundId: string | null
  boostMode: BackgroundBoostMode
  boostPlus2: AbilityScore | null
  boostPlus1: AbilityScore | null
  classId: string | null
  subclassId?: string | null
  classSkills: string[]
  fightingStyleFeatId: string | null
  abilityMethod: AbilityGenerationMethod
  baseAbilities: Record<AbilityScore, number>
  hpMethod?: HpCalculationMethod
  rolledHpByLevel?: Record<number, number>
  asiSelections?: Record<number, AsiSelection>
  bonusOriginFeatId: string | null
  selectedFeatIds: string[]
  armorMode: ArmorPreviewMode
  classEquipmentChoice: string | null
  backgroundEquipmentChoice: string | null
  gold: number
  inventory: InventoryEntry[]
  preparedCantripIds: string[]
  preparedSpellIds: string[]
  usedLevel1Slots: number
  usedSpellSlots?: Record<number, number>
  magicInitiateAbility: AbilityScore | null
  magicInitiateFreeCastUsed: boolean
  currentHp?: number | null
  tempHp?: number
  deathSaves?: {
    successes: number
    failures: number
  }
  exhaustionLevel?: number
  usedClassResources?: Record<string, number>
}
