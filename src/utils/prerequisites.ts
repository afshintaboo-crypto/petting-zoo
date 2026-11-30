import type {
  AbilityScore,
  CharacterClass,
  EquipmentItem,
  Prerequisites,
} from '../types/dnd'

export interface PrerequisiteContext {
  level: number
  abilities: Record<AbilityScore, number>
  characterClass: CharacterClass | undefined
  hasSpellcasting: boolean
}

export interface PrerequisiteEvaluation {
  met: boolean
  unmetReasons: string[]
  label: string
}

/**
 * Evaluates structured prerequisites (level, ability scores, class, spellcasting,
 * armor training, weapon proficiencies) against the current character build.
 */
export function evaluatePrerequisites(
  prereqs: Prerequisites | undefined,
  context: PrerequisiteContext,
): PrerequisiteEvaluation {
  if (!prereqs) {
    return { met: true, unmetReasons: [], label: '' }
  }

  const unmetReasons: string[] = []

  if (prereqs.minLevel !== undefined && context.level < prereqs.minLevel) {
    unmetReasons.push(`Requires Level ${prereqs.minLevel}+`)
  }

  if (prereqs.minAbilities) {
    for (const [ability, minVal] of Object.entries(prereqs.minAbilities) as Array<
      [AbilityScore, number | undefined]
    >) {
      if (minVal !== undefined && context.abilities[ability] < minVal) {
        unmetReasons.push(`Requires ${ability} ${minVal}+`)
      }
    }
  }

  if (prereqs.requiredClasses && prereqs.requiredClasses.length > 0) {
    const classId = context.characterClass?.id.toLowerCase()
    const className = context.characterClass?.name.toLowerCase()
    const matches = prereqs.requiredClasses.some(
      (req) => req.toLowerCase() === classId || req.toLowerCase() === className,
    )
    if (!matches) {
      unmetReasons.push(
        `Requires ${prereqs.requiredClasses
          .map((c) => c.charAt(0).toUpperCase() + c.slice(1))
          .join(' or ')}`,
      )
    }
  }

  if (prereqs.requiresSpellcasting && !context.hasSpellcasting) {
    unmetReasons.push('Requires Spellcasting')
  }

  if (prereqs.requiredArmorTraining && prereqs.requiredArmorTraining.length > 0) {
    const trained = context.characterClass?.armorTraining ?? []
    const missing = prereqs.requiredArmorTraining.filter(
      (req) => !trained.includes(req),
    )
    if (missing.length > 0) {
      unmetReasons.push(`Requires ${missing.join('/')} armor training`)
    }
  }

  if (
    prereqs.requiredWeaponProficiency &&
    prereqs.requiredWeaponProficiency.length > 0
  ) {
    const profs = context.characterClass?.weaponProficiencies ?? []
    const missing = prereqs.requiredWeaponProficiency.filter(
      (req) => !profs.includes(req),
    )
    if (missing.length > 0) {
      unmetReasons.push(`Requires ${missing.join('/')} weapon proficiency`)
    }
  }

  return {
    met: unmetReasons.length === 0,
    unmetReasons,
    label: unmetReasons.join(' • '),
  }
}

export interface EquipmentRuleEvaluation {
  met: boolean
  warnings: string[]
  speedPenalty: number
}

/**
 * Evaluates equipment-specific conditional rules (armor training, weapon proficiency,
 * heavy armor Strength requirement, and optional item prerequisites).
 */
export function evaluateEquipmentItemRules(
  item: EquipmentItem,
  context: PrerequisiteContext,
): EquipmentRuleEvaluation {
  const warnings: string[] = []
  let speedPenalty = 0

  if (item.category === 'armor') {
    if (
      context.characterClass &&
      !context.characterClass.armorTraining.includes(item.armorCategory)
    ) {
      warnings.push(
        item.armorCategory === 'Shield'
          ? 'Not trained with Shields'
          : `Not trained in ${item.armorCategory} armor`,
      )
    }

    if (
      item.strengthRequirement !== null &&
      context.abilities.STR < item.strengthRequirement
    ) {
      speedPenalty = 10
      warnings.push(
        `Requires STR ${item.strengthRequirement} (-10 ft. speed)`,
      )
    }
  } else if (item.category === 'weapon') {
    if (
      context.characterClass &&
      !context.characterClass.weaponProficiencies.includes(item.weaponCategory)
    ) {
      warnings.push(`Not proficient (${item.weaponCategory})`)
    }
  }

  const prereqEval = evaluatePrerequisites(item.prerequisites, context)
  if (!prereqEval.met) {
    warnings.push(...prereqEval.unmetReasons)
  }

  return {
    met: warnings.length === 0,
    warnings,
    speedPenalty,
  }
}
