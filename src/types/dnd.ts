export type AbilityScore = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA'

export type SourceTag = 'srd-2024' | 'homebrew'

export type SizeCategory = 'Tiny' | 'Small' | 'Medium' | 'Large'

export type SpellSchool =
  | 'Abjuration'
  | 'Conjuration'
  | 'Divination'
  | 'Enchantment'
  | 'Evocation'
  | 'Illusion'
  | 'Necromancy'
  | 'Transmutation'

export interface SpeciesTrait {
  name: string
  description: string
}

export interface SpeciesLineage {
  id: string
  name: string
  level1Benefit: string
  level3Spell: string
  level5Spell: string
}

export interface Species {
  id: string
  name: string
  source: string
  sourceTag?: SourceTag
  creatureType: string
  sizeOptions: SizeCategory[]
  speed: number
  darkvision: number
  description: string
  traits: SpeciesTrait[]
  lineages?: SpeciesLineage[]
}

export interface OriginFeat {
  id: string
  name: string
  category: 'Origin'
  description: string
}

export type FeatCategory = 'Origin' | 'General' | 'Fighting Style' | 'Epic Boon'

export interface Prerequisites {
  minLevel?: number
  minAbilities?: Partial<Record<AbilityScore, number>>
  requiredClasses?: string[]
  requiresSpellcasting?: boolean
  requiredArmorTraining?: string[]
  requiredWeaponProficiency?: string[]
}

export interface Feat {
  id: string
  name: string
  source: string
  sourceTag?: SourceTag
  category: FeatCategory
  prerequisite?: string | null
  prerequisites?: Prerequisites
  description: string
}

export interface AbilityScoreBoostRule {
  choices: AbilityScore[]
  options: Array<{
    label: string
    distribution: number[]
  }>
}

export interface EquipmentOption {
  label: string
  items: string[]
  gold: number
}

export interface Background {
  id: string
  name: string
  source: string
  sourceTag?: SourceTag
  description: string
  abilityScoreBoost: AbilityScoreBoostRule
  originFeat: OriginFeat
  skillProficiencies: string[]
  toolProficiency: string
  equipmentOptions: EquipmentOption[]
}

export interface ClassFeature {
  level: number
  name: string
  description: string
}

export interface Subclass {
  id: string
  name: string
  sourceTag?: SourceTag
  description: string
  prerequisites?: Prerequisites
  features: ClassFeature[]
}

export interface ClassSpellcasting {
  ability: AbilityScore
  focus: string
  ritualCasting: boolean
  cantripsAtLevel1: number
  preparedSpellsAtLevel1: number
  spellbookSpellsAtLevel1?: number
  level1SpellSlots: number
  cantripsByLevel?: number[]
  preparedSpellsByLevel?: number[]
  spellSlotsByLevel?: Record<number, number[]>
}

export type ClassResourceResetRule = 'short' | 'long' | 'short-one-long-all'

export interface ClassResourceDefinition {
  id: string
  name: string
  minLevel?: number
  resetOn: ClassResourceResetRule
  description: string
  max?: number
  maxByLevel?: number[]
  abilityModifier?: AbilityScore
  minMax?: number
}

export interface CharacterClass {
  id: string
  name: string
  source: string
  sourceTag?: SourceTag
  description: string
  hitDie: number
  primaryAbilities: AbilityScore[]
  savingThrowProficiencies: AbilityScore[]
  armorTraining: string[]
  weaponProficiencies: string[]
  skillChoices: {
    count: number
    options: string[]
  }
  asiLevels?: number[]
  subclasses?: Subclass[]
  spellcasting: ClassSpellcasting | null
  resourcePools?: ClassResourceDefinition[]
  startingEquipmentOptions: EquipmentOption[]
  features: ClassFeature[]
}

export interface SpellComponents {
  verbal: boolean
  somatic: boolean
  material: string | null
}

export interface Spell {
  id: string
  name: string
  source: string
  sourceTag?: SourceTag
  level: number
  school: SpellSchool
  castingTime: string
  range: string
  components: SpellComponents
  duration: string
  concentration: boolean
  ritual: boolean
  classes: string[]
  description: string
  higherLevel?: string
}

export type EquipmentCategory = 'weapon' | 'armor' | 'pack' | 'gear'

export type WeaponMastery =
  | 'Cleave'
  | 'Graze'
  | 'Nick'
  | 'Push'
  | 'Sap'
  | 'Slow'
  | 'Topple'
  | 'Vex'

export type WeaponCategory = 'Simple' | 'Martial'
export type WeaponAttackType = 'Melee' | 'Ranged'

export interface WeaponItem {
  id: string
  name: string
  source: string
  sourceTag?: SourceTag
  category: 'weapon'
  weaponCategory: WeaponCategory
  attackType: WeaponAttackType
  damageDice: string
  damageType: string
  versatileDice?: string
  properties: string[]
  range: string | null
  mastery: WeaponMastery
  weight: number
  costGp: number
  prerequisites?: Prerequisites
}

export type ArmorCategory = 'Light' | 'Medium' | 'Heavy' | 'Shield'

export interface ArmorItem {
  id: string
  name: string
  source: string
  sourceTag?: SourceTag
  category: 'armor'
  armorCategory: ArmorCategory
  baseAc: number
  dexCap: number | null
  acBonus: number
  strengthRequirement: number | null
  stealthDisadvantage: boolean
  weight: number
  costGp: number
  prerequisites?: Prerequisites
}

export interface EquipmentPackItem {
  id: string
  name: string
  source: string
  sourceTag?: SourceTag
  category: 'pack'
  description: string
  contents: string[]
  weight: number
  costGp: number
  prerequisites?: Prerequisites
}

export type EquipmentItem = WeaponItem | ArmorItem | EquipmentPackItem
