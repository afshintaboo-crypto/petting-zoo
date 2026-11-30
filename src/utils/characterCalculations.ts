import {
  getArmorById,
  getBackgroundById,
  getClassById,
  getFeatById,
  getSpeciesById,
  getWeaponById,
} from '../data'
import {
  evaluatePrerequisites,
  type PrerequisiteContext,
} from './prerequisites'
import type {
  ArmorPreviewMode,
  CharacterBuildState,
} from '../types/character'
import type {
  AbilityScore,
  ArmorItem,
  Background,
  CharacterClass,
  ClassFeature,
  Species,
  Subclass,
  WeaponMastery,
} from '../types/dnd'

export const MIN_CHARACTER_LEVEL = 1
export const MAX_CHARACTER_LEVEL = 20
export const SUBCLASS_UNLOCK_LEVEL = 3
export const DEFAULT_ASI_LEVELS: readonly number[] = [4, 8, 12, 16, 19]

export function clampCharacterLevel(level: number): number {
  if (!Number.isFinite(level)) return MIN_CHARACTER_LEVEL
  return Math.min(MAX_CHARACTER_LEVEL, Math.max(MIN_CHARACTER_LEVEL, Math.floor(level)))
}

export function getAsiLevels(
  characterClass: CharacterClass | undefined,
): readonly number[] {
  return characterClass?.asiLevels ?? DEFAULT_ASI_LEVELS
}

export const ABILITY_ORDER: readonly AbilityScore[] = [
  'STR',
  'DEX',
  'CON',
  'INT',
  'WIS',
  'CHA',
]

export const ABILITY_LABELS: Record<AbilityScore, string> = {
  STR: 'Strength',
  DEX: 'Dexterity',
  CON: 'Constitution',
  INT: 'Intelligence',
  WIS: 'Wisdom',
  CHA: 'Charisma',
}

export interface SkillDefinition {
  name: string
  ability: AbilityScore
}

export const DND_SKILLS: readonly SkillDefinition[] = [
  { name: 'Acrobatics', ability: 'DEX' },
  { name: 'Animal Handling', ability: 'WIS' },
  { name: 'Arcana', ability: 'INT' },
  { name: 'Athletics', ability: 'STR' },
  { name: 'Deception', ability: 'CHA' },
  { name: 'History', ability: 'INT' },
  { name: 'Insight', ability: 'WIS' },
  { name: 'Intimidation', ability: 'CHA' },
  { name: 'Investigation', ability: 'INT' },
  { name: 'Medicine', ability: 'WIS' },
  { name: 'Nature', ability: 'INT' },
  { name: 'Perception', ability: 'WIS' },
  { name: 'Performance', ability: 'CHA' },
  { name: 'Persuasion', ability: 'CHA' },
  { name: 'Religion', ability: 'INT' },
  { name: 'Sleight of Hand', ability: 'DEX' },
  { name: 'Stealth', ability: 'DEX' },
  { name: 'Survival', ability: 'WIS' },
]

export const STANDARD_ARRAY: readonly number[] = [15, 14, 13, 12, 10, 8]

export const POINT_BUY_BUDGET = 27
export const POINT_BUY_MIN = 8
export const POINT_BUY_MAX = 15

export const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
}

export const ARMOR_MODE_LABELS: Record<ArmorPreviewMode, string> = {
  unarmored: 'Unarmored (10 + DEX)',
  'studded-leather': 'Studded Leather (12 + DEX)',
  'scale-mail': 'Scale Mail (14 + DEX, max 2)',
  'chain-mail': 'Chain Mail (16)',
}

export const WEAPON_MASTERY_DESCRIPTIONS: Record<WeaponMastery, string> = {
  Cleave:
    'On a hit, make a melee attack roll against a second creature within 5 ft. of the first and within your reach (weapon damage without ability modifier).',
  Graze:
    'If your attack roll misses a creature, you can still deal damage equal to the ability modifier used for the attack.',
  Nick:
    'When you make the extra attack of the Light property, you can make it as part of the Attack action instead of as a Bonus Action (once per turn).',
  Push:
    'If you hit a Large or smaller creature, you can push it up to 10 feet straight away from you.',
  Sap:
    'If you hit a creature, it has Disadvantage on its next attack roll before the start of your next turn.',
  Slow:
    'If you hit a creature and deal damage, you can reduce its Speed by 10 feet until the start of your next turn.',
  Topple:
    'If you hit a creature, you can force it to make a Constitution saving throw or fall Prone.',
  Vex:
    'If you hit a creature and deal damage, you have Advantage on your next attack roll against that creature before the end of your next turn.',
}

export function createInitialCharacterState(): CharacterBuildState {
  return {
    name: 'Unnamed Adventurer',
    level: 1,
    portrait: null,
    heroicInspiration: false,
    speciesId: null,
    speciesSize: null,
    lineageId: null,
    lineageSpellAbility: null,
    speciesSkillChoice: null,
    backgroundId: null,
    boostMode: '2-1',
    boostPlus2: null,
    boostPlus1: null,
    classId: null,
    subclassId: null,
    classSkills: [],
    fightingStyleFeatId: null,
    abilityMethod: 'point-buy',
    baseAbilities: {
      STR: 8,
      DEX: 8,
      CON: 8,
      INT: 8,
      WIS: 8,
      CHA: 8,
    },
    hpMethod: 'average',
    rolledHpByLevel: {},
    asiSelections: {},
    bonusOriginFeatId: null,
    selectedFeatIds: [],
    armorMode: 'unarmored',
    classEquipmentChoice: null,
    backgroundEquipmentChoice: null,
    gold: 0,
    inventory: [],
    preparedCantripIds: [],
    preparedSpellIds: [],
    usedLevel1Slots: 0,
    usedSpellSlots: {},
    magicInitiateAbility: null,
    magicInitiateFreeCastUsed: false,
    currentHp: null,
    tempHp: 0,
    deathSaves: { successes: 0, failures: 0 },
    exhaustionLevel: 0,
    usedClassResources: {},
  }
}

export function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2)
}

export function formatSignedNumber(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`
}

export function getPointBuyCost(score: number): number {
  return POINT_BUY_COSTS[score] ?? 0
}

export function getPointBuySpent(
  abilities: Record<AbilityScore, number>,
): number {
  return ABILITY_ORDER.reduce(
    (sum, ability) => sum + getPointBuyCost(abilities[ability]),
    0,
  )
}

export function getProficiencyBonus(level: number): number {
  return Math.ceil(clampCharacterLevel(level) / 4) + 1
}

export function getBackgroundBoosts(
  state: CharacterBuildState,
  background: Background | undefined,
): Record<AbilityScore, number> {
  const boosts: Record<AbilityScore, number> = {
    STR: 0,
    DEX: 0,
    CON: 0,
    INT: 0,
    WIS: 0,
    CHA: 0,
  }

  if (!background) {
    return boosts
  }

  const allowed = background.abilityScoreBoost.choices

  if (state.boostMode === '1-1-1') {
    for (const ability of allowed) {
      boosts[ability] = 1
    }
    return boosts
  }

  if (state.boostPlus2 && allowed.includes(state.boostPlus2)) {
    boosts[state.boostPlus2] += 2
  }
  if (
    state.boostPlus1 &&
    allowed.includes(state.boostPlus1) &&
    state.boostPlus1 !== state.boostPlus2
  ) {
    boosts[state.boostPlus1] += 1
  }

  return boosts
}

export function getAvailableArmorModes(
  characterClass: CharacterClass | undefined,
): ArmorPreviewMode[] {
  const modes: ArmorPreviewMode[] = ['unarmored']
  if (!characterClass) {
    return modes
  }

  if (characterClass.armorTraining.includes('Light')) {
    modes.push('studded-leather')
  }
  if (characterClass.armorTraining.includes('Medium')) {
    modes.push('scale-mail')
  }
  if (characterClass.armorTraining.includes('Heavy')) {
    modes.push('chain-mail')
  }
  return modes
}

export interface ComputedAbilityDetail {
  base: number
  boost: number
  asiBoost: number
  total: number
  modifier: number
}

export interface ComputedSaveDetail {
  proficient: boolean
  bonus: number
}

export interface ComputedSkillDetail {
  name: string
  ability: AbilityScore
  proficient: boolean
  bonus: number
}

export interface ActiveFeatSummary {
  id: string
  name: string
  category: string
  sourceLabel: string
  description: string
}

export interface ComputedWeaponAttack {
  instanceId: string
  itemId: string
  name: string
  attackType: 'Melee' | 'Ranged'
  abilityUsed: AbilityScore
  proficient: boolean
  attackBonus: number
  damageDice: string
  damageBonus: number
  damageType: string
  damageText: string
  mastery: WeaponMastery
  properties: string[]
  range: string | null
}

export interface CharacterSummary {
  level: number
  species: Species | undefined
  background: Background | undefined
  characterClass: CharacterClass | undefined
  subclass: Subclass | undefined
  isSubclassUnlocked: boolean
  unlockedAsiLevels: number[]
  unlockedClassFeatures: Array<ClassFeature & { source: 'Class' | 'Subclass' }>
  proficiencyBonus: number
  abilities: Record<AbilityScore, ComputedAbilityDetail>
  savingThrows: Record<AbilityScore, ComputedSaveDetail>
  hp: {
    max: number | null
    formula: string
  }
  ac: {
    value: number
    formula: string
    activeMode: ArmorPreviewMode
    availableModes: ArmorPreviewMode[]
    equippedArmorName: string | null
    hasShield: boolean
    warning: string | null
  }
  speed: number | null
  speedPenalty: number
  speedNote: string | null
  darkvision: number | null
  ruleWarnings: string[]
  initiative: {
    value: number
    formula: string
  }
  passivePerception: number
  skills: string[]
  skillDetails: ComputedSkillDetail[]
  feats: ActiveFeatSummary[]
  hasWeaponMastery: boolean
  equippedWeapons: ComputedWeaponAttack[]
}

export function computeCharacterSummary(
  state: CharacterBuildState,
): CharacterSummary {
  const species = state.speciesId ? getSpeciesById(state.speciesId) : undefined
  const background = state.backgroundId
    ? getBackgroundById(state.backgroundId)
    : undefined
  const characterClass = state.classId ? getClassById(state.classId) : undefined
  const level = clampCharacterLevel(state.level)
  const isSubclassUnlocked = level >= SUBCLASS_UNLOCK_LEVEL
  const subclass =
    isSubclassUnlocked && state.subclassId
      ? characterClass?.subclasses?.find((s) => s.id === state.subclassId)
      : undefined
  const unlockedAsiLevels = getAsiLevels(characterClass).filter(
    (lvl) => lvl <= level,
  )
  const proficiencyBonus = getProficiencyBonus(level)
  const boosts = getBackgroundBoosts(state, background)

  const asiBoosts: Record<AbilityScore, number> = {
    STR: 0,
    DEX: 0,
    CON: 0,
    INT: 0,
    WIS: 0,
    CHA: 0,
  }
  const asiSelections = state.asiSelections ?? {}
  for (const asiLvl of unlockedAsiLevels) {
    const selection = asiSelections[asiLvl]
    if (selection?.mode === 'asi' && selection.increases) {
      for (const ability of ABILITY_ORDER) {
        const inc = selection.increases[ability] ?? 0
        if (inc > 0) {
          asiBoosts[ability] += inc
        }
      }
    }
  }

  const abilities = {} as Record<AbilityScore, ComputedAbilityDetail>
  for (const ability of ABILITY_ORDER) {
    const base = state.baseAbilities[ability]
    const boost = boosts[ability]
    const asiBoost = asiBoosts[ability]
    const total = Math.min(20, base + boost + asiBoost)
    abilities[ability] = {
      base,
      boost: boost + asiBoost,
      asiBoost,
      total,
      modifier: getAbilityModifier(total),
    }
  }

  const savingThrows = {} as Record<AbilityScore, ComputedSaveDetail>
  for (const ability of ABILITY_ORDER) {
    const proficient =
      characterClass?.savingThrowProficiencies.includes(ability) ?? false
    savingThrows[ability] = {
      proficient,
      bonus: abilities[ability].modifier + (proficient ? proficiencyBonus : 0),
    }
  }

  // Collect all active feats (Background Origin Feat, Human Versatile, Fighter Fighting Style, and Section 5 Feats)
  const feats: ActiveFeatSummary[] = []
  const seenFeatIds = new Set<string>()

  if (background) {
    seenFeatIds.add(background.originFeat.id)
    feats.push({
      id: background.originFeat.id,
      name: background.originFeat.name,
      category: background.originFeat.category,
      sourceLabel: `Background (${background.name})`,
      description: background.originFeat.description,
    })
  }

  if (species?.id === 'human' && state.bonusOriginFeatId) {
    const versatileFeat = getFeatById(state.bonusOriginFeatId)
    if (versatileFeat && !seenFeatIds.has(versatileFeat.id)) {
      seenFeatIds.add(versatileFeat.id)
      feats.push({
        id: versatileFeat.id,
        name: versatileFeat.name,
        category: versatileFeat.category,
        sourceLabel: 'Human (Versatile)',
        description: versatileFeat.description,
      })
    }
  }

  if (characterClass?.id === 'fighter' && state.fightingStyleFeatId) {
    const styleFeat = getFeatById(state.fightingStyleFeatId)
    if (styleFeat && !seenFeatIds.has(styleFeat.id)) {
      seenFeatIds.add(styleFeat.id)
      feats.push({
        id: styleFeat.id,
        name: styleFeat.name,
        category: styleFeat.category,
        sourceLabel: 'Fighter (Fighting Style)',
        description: styleFeat.description,
      })
    }
  }

  for (const asiLvl of unlockedAsiLevels) {
    const selection = asiSelections[asiLvl]
    if (selection?.mode === 'feat' && selection.featId) {
      const feat = getFeatById(selection.featId)
      if (feat && !seenFeatIds.has(feat.id)) {
        seenFeatIds.add(feat.id)
        feats.push({
          id: feat.id,
          name: feat.name,
          category: feat.category,
          sourceLabel: `Level ${asiLvl} ASI / Feat`,
          description: feat.description,
        })
      }
    }
  }

  for (const featId of state.selectedFeatIds) {
    const feat = getFeatById(featId)
    if (feat && !seenFeatIds.has(feat.id)) {
      seenFeatIds.add(feat.id)
      feats.push({
        id: feat.id,
        name: feat.name,
        category: feat.category,
        sourceLabel: 'Selected Feat',
        description: feat.description,
      })
    }
  }

  const hasAlert = feats.some((f) => f.id === 'alert')
  const hasTough = feats.some((f) => f.id === 'tough')
  const hasDefense = feats.some((f) => f.id === 'defense')
  const hasArchery = feats.some((f) => f.id === 'archery')
  const hasDueling = feats.some((f) => f.id === 'dueling')

  // Hit Points calculation
  const conMod = abilities.CON.modifier
  let hpMax: number | null = null
  let hpFormula = 'Select a class to calculate HP'

  if (characterClass) {
    const hpMethod = state.hpMethod ?? 'average'
    const rolledMap = state.rolledHpByLevel ?? {}
    const level1Hp = Math.max(1, characterClass.hitDie + conMod)
    const perLevelAverage = Math.floor(characterClass.hitDie / 2) + 1
    let higherLevelsHp = 0
    for (let lvl = 2; lvl <= level; lvl += 1) {
      const dieGain =
        hpMethod === 'rolled' && typeof rolledMap[lvl] === 'number'
          ? Math.min(characterClass.hitDie, Math.max(1, Math.floor(rolledMap[lvl])))
          : perLevelAverage
      higherLevelsHp += Math.max(1, dieGain + conMod)
    }
    const toughBonus = hasTough ? 2 * level : 0
    hpMax = level1Hp + higherLevelsHp + toughBonus

    const parts = [`d${characterClass.hitDie} (${characterClass.hitDie})`]
    parts.push(`CON ${formatSignedNumber(conMod)}`)
    if (level > 1) {
      parts.push(
        hpMethod === 'rolled'
          ? `${level - 1}x rolled (+${higherLevelsHp})`
          : `${level - 1}x avg ${Math.max(1, perLevelAverage + conMod)}`,
      )
    }
    if (hasTough) {
      parts.push(`Tough +${toughBonus}`)
    }
    hpFormula = parts.join(' • ')
  }

  // Armor Class calculation (equipped inventory armor/shield takes precedence over preview mode)
  const dexMod = abilities.DEX.modifier
  const strScore = abilities.STR.total
  const availableModes = getAvailableArmorModes(characterClass)
  const activeMode = availableModes.includes(state.armorMode)
    ? state.armorMode
    : 'unarmored'

  let equippedBodyArmor: ArmorItem | undefined
  let hasShield = false

  for (const entry of state.inventory) {
    if (!entry.equipped || entry.category !== 'armor' || !entry.itemId) {
      continue
    }
    const armorItem = getArmorById(entry.itemId)
    if (!armorItem) continue
    if (armorItem.armorCategory === 'Shield') {
      hasShield = true
    } else if (!equippedBodyArmor) {
      equippedBodyArmor = armorItem
    }
  }

  let acValue = 10 + dexMod
  let acFormula = `10 + DEX (${formatSignedNumber(dexMod)})`
  let isWearingArmor = false
  let acWarning: string | null = null

  if (equippedBodyArmor) {
    isWearingArmor = true
    if (equippedBodyArmor.dexCap === 0) {
      acValue = equippedBodyArmor.baseAc
      acFormula = `${equippedBodyArmor.baseAc} (${equippedBodyArmor.name})`
    } else if (equippedBodyArmor.dexCap !== null) {
      const cappedDex = Math.min(equippedBodyArmor.dexCap, dexMod)
      acValue = equippedBodyArmor.baseAc + cappedDex
      acFormula = `${equippedBodyArmor.baseAc} + DEX (${formatSignedNumber(cappedDex)}, max ${equippedBodyArmor.dexCap})`
    } else {
      acValue = equippedBodyArmor.baseAc + dexMod
      acFormula = `${equippedBodyArmor.baseAc} + DEX (${formatSignedNumber(dexMod)})`
    }

    const warnings: string[] = []
    if (
      characterClass &&
      !characterClass.armorTraining.includes(equippedBodyArmor.armorCategory)
    ) {
      warnings.push(`Not trained in ${equippedBodyArmor.armorCategory} armor`)
    }
    if (
      equippedBodyArmor.strengthRequirement !== null &&
      strScore < equippedBodyArmor.strengthRequirement
    ) {
      warnings.push(
        `Requires STR ${equippedBodyArmor.strengthRequirement} (-10 ft. speed)`,
      )
    }
    if (warnings.length > 0) {
      acWarning = warnings.join(' • ')
    }
  } else {
    if (activeMode === 'studded-leather') {
      isWearingArmor = true
      acValue = 12 + dexMod
      acFormula = `12 + DEX (${formatSignedNumber(dexMod)})`
    } else if (activeMode === 'scale-mail') {
      isWearingArmor = true
      const cappedDex = Math.min(2, dexMod)
      acValue = 14 + cappedDex
      acFormula = `14 + DEX (${formatSignedNumber(cappedDex)}, max 2)`
    } else if (activeMode === 'chain-mail') {
      isWearingArmor = true
      acValue = 16
      acFormula = '16 (Heavy Armor)'
    }
  }

  if (hasShield) {
    acValue += 2
    acFormula += ' + 2 (Shield)'
    if (
      characterClass &&
      !characterClass.armorTraining.includes('Shields') &&
      !acWarning
    ) {
      acWarning = 'Not trained with Shields'
    }
  }

  if (hasDefense && isWearingArmor) {
    acValue += 1
    acFormula += ' + 1 (Defense)'
  }

  // Equipped Weapon Attack & Damage calculations
  const equippedWeaponEntries = state.inventory.filter(
    (entry) => entry.equipped && entry.category === 'weapon' && entry.itemId,
  )
  const equippedWeapons: ComputedWeaponAttack[] = []
  const singleWeaponEquipped = equippedWeaponEntries.length === 1

  for (const entry of equippedWeaponEntries) {
    if (!entry.itemId) continue
    const weapon = getWeaponById(entry.itemId)
    if (!weapon) continue

    const isFinesse = weapon.properties.some((p) =>
      p.toLowerCase().includes('finesse'),
    )
    const strMod = abilities.STR.modifier
    let abilityUsed: AbilityScore =
      weapon.attackType === 'Ranged' ? 'DEX' : 'STR'
    if (isFinesse && dexMod > strMod) {
      abilityUsed = 'DEX'
    }
    const abilityMod = abilities[abilityUsed].modifier

    const proficient =
      characterClass?.weaponProficiencies.includes(weapon.weaponCategory) ??
      false

    let attackBonus = abilityMod + (proficient ? proficiencyBonus : 0)
    if (hasArchery && weapon.attackType === 'Ranged') {
      attackBonus += 2
    }

    let damageBonus = abilityMod
    const isTwoHanded = weapon.properties.some((p) =>
      p.toLowerCase().includes('two-handed'),
    )
    if (
      hasDueling &&
      weapon.attackType === 'Melee' &&
      !isTwoHanded &&
      singleWeaponEquipped
    ) {
      damageBonus += 2
    }

    const damageModifierText =
      damageBonus === 0
        ? ''
        : damageBonus > 0
          ? ` + ${damageBonus}`
          : ` - ${Math.abs(damageBonus)}`
    const damageText = `${weapon.damageDice}${damageModifierText} ${weapon.damageType}`

    equippedWeapons.push({
      instanceId: entry.instanceId,
      itemId: weapon.id,
      name: weapon.name,
      attackType: weapon.attackType,
      abilityUsed,
      proficient,
      attackBonus,
      damageDice: weapon.damageDice,
      damageBonus,
      damageType: weapon.damageType,
      damageText,
      mastery: weapon.mastery,
      properties: weapon.properties,
      range: weapon.range,
    })
  }

  // Speed & Darkvision (accounting for Elven Lineages and Heavy Armor STR penalty)
  let speed: number | null = species ? species.speed : null
  let darkvision: number | null = species ? species.darkvision : null
  if (species?.id === 'elf' && state.lineageId) {
    if (state.lineageId === 'wood-elf') {
      speed = 35
    } else if (state.lineageId === 'drow') {
      darkvision = 120
    }
  }

  let speedPenalty = 0
  let speedNote: string | null = null
  if (
    equippedBodyArmor &&
    equippedBodyArmor.strengthRequirement !== null &&
    strScore < equippedBodyArmor.strengthRequirement
  ) {
    speedPenalty = 10
    speedNote = `-10 ft. (${equippedBodyArmor.name} requires STR ${equippedBodyArmor.strengthRequirement})`
    if (speed !== null) {
      speed = Math.max(0, speed - speedPenalty)
    }
  }

  const hasSpellcasting =
    Boolean(characterClass?.spellcasting) ||
    feats.some((f) => f.id.startsWith('magic-initiate'))
  const abilityTotals = ABILITY_ORDER.reduce(
    (acc, ab) => {
      acc[ab] = abilities[ab].total
      return acc
    },
    {} as Record<AbilityScore, number>,
  )
  const prereqContext: PrerequisiteContext = {
    level,
    abilities: abilityTotals,
    characterClass,
    hasSpellcasting,
  }

  const ruleWarnings: string[] = []
  if (acWarning) {
    ruleWarnings.push(acWarning)
  }
  if (subclass?.prerequisites) {
    const subEval = evaluatePrerequisites(subclass.prerequisites, prereqContext)
    if (!subEval.met) {
      ruleWarnings.push(`${subclass.name}: ${subEval.label}`)
    }
  }
  for (const activeFeat of feats) {
    const featDef = getFeatById(activeFeat.id)
    if (featDef?.prerequisites) {
      const featEval = evaluatePrerequisites(featDef.prerequisites, prereqContext)
      if (!featEval.met) {
        ruleWarnings.push(`${featDef.name}: ${featEval.label}`)
      }
    }
  }

  // Aggregated Skill Proficiencies
  const skillSet = new Set<string>()
  if (background) {
    for (const skill of background.skillProficiencies) {
      skillSet.add(skill)
    }
  }
  for (const skill of state.classSkills) {
    skillSet.add(skill)
  }
  if (state.speciesSkillChoice) {
    skillSet.add(state.speciesSkillChoice)
  }
  const skills = [...skillSet].sort((a, b) => a.localeCompare(b))
  const skillDetails: ComputedSkillDetail[] = DND_SKILLS.map((skill) => {
    const proficient = skillSet.has(skill.name)
    return {
      name: skill.name,
      ability: skill.ability,
      proficient,
      bonus:
        abilities[skill.ability].modifier +
        (proficient ? proficiencyBonus : 0),
    }
  })

  const perceptionSkill = skillDetails.find((s) => s.name === 'Perception')
  const passivePerception =
    10 + (perceptionSkill?.bonus ?? abilities.WIS.modifier)

  const initiativeValue = dexMod + (hasAlert ? proficiencyBonus : 0)
  const initiativeFormula = hasAlert
    ? `DEX (${formatSignedNumber(dexMod)}) + Alert (${formatSignedNumber(proficiencyBonus)})`
    : `DEX (${formatSignedNumber(dexMod)})`

  const hasWeaponMastery =
    characterClass?.features.some(
      (f) => f.name === 'Weapon Mastery' && f.level <= level,
    ) ?? false

  const unlockedClassFeatures: Array<
    ClassFeature & { source: 'Class' | 'Subclass' }
  > = [
    ...(characterClass?.features
      .filter((f) => f.level <= level)
      .map((f) => ({ ...f, source: 'Class' as const })) ?? []),
    ...(subclass?.features
      .filter((f) => f.level <= level)
      .map((f) => ({ ...f, source: 'Subclass' as const })) ?? []),
  ].sort((a, b) => a.level - b.level)

  return {
    level,
    species,
    background,
    characterClass,
    subclass,
    isSubclassUnlocked,
    unlockedAsiLevels,
    unlockedClassFeatures,
    proficiencyBonus,
    abilities,
    savingThrows,
    hp: {
      max: hpMax,
      formula: hpFormula,
    },
    ac: {
      value: acValue,
      formula: acFormula,
      activeMode,
      availableModes,
      equippedArmorName: equippedBodyArmor?.name ?? null,
      hasShield,
      warning: acWarning,
    },
    speed,
    speedPenalty,
    speedNote,
    darkvision,
    ruleWarnings,
    initiative: {
      value: initiativeValue,
      formula: initiativeFormula,
    },
    passivePerception,
    skills,
    skillDetails,
    feats,
    hasWeaponMastery,
    equippedWeapons,
  }
}
