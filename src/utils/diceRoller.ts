import type { ComputedWeaponAttack } from './characterCalculations'

export type RollCategory = 'save' | 'skill' | 'initiative' | 'attack'

export interface DamageRollResult {
  expression: string
  rolls: number[]
  bonus: number
  total: number
  damageType: string
  mastery?: string
}

export interface RollLogEntry {
  id: string
  timestamp: string
  label: string
  category: RollCategory
  d20Roll: number
  baseModifier: number
  exhaustionPenalty: number
  total: number
  isCrit: boolean
  isFumble: boolean
  damage?: DamageRollResult
}

function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1
}

function createRollId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `roll-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Rolls 1d20 + baseModifier with the D&D 2024 Exhaustion penalty (-2 per level).
 */
export function rollD20(
  label: string,
  category: Exclude<RollCategory, 'attack'>,
  baseModifier: number,
  exhaustionLevel: number,
  critThreshold = 20,
): RollLogEntry {
  const d20Roll = rollDie(20)
  const exhaustionPenalty = exhaustionLevel > 0 ? -2 * exhaustionLevel : 0
  const total = d20Roll + baseModifier + exhaustionPenalty

  return {
    id: createRollId(),
    timestamp: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    label,
    category,
    d20Roll,
    baseModifier,
    exhaustionPenalty,
    total,
    isCrit: d20Roll >= critThreshold,
    isFumble: d20Roll === 1,
  }
}

/**
 * Parses a dice expression like "1d8" or "2d6" and rolls it, doubling dice on a critical hit.
 */
export function rollDamageExpression(
  diceExpr: string,
  bonus: number,
  damageType: string,
  isCrit: boolean,
  mastery?: string,
): DamageRollResult {
  const match = /^(\d+)d(\d+)$/i.exec(diceExpr.trim())
  const baseCount = match ? Number(match[1]) : 1
  const sides = match ? Number(match[2]) : 4
  const count = isCrit ? baseCount * 2 : baseCount

  const rolls: number[] = []
  for (let i = 0; i < count; i += 1) {
    rolls.push(rollDie(sides))
  }

  const diceSum = rolls.reduce((sum, val) => sum + val, 0)
  const total = Math.max(0, diceSum + bonus)

  return {
    expression: `${count}d${sides}`,
    rolls,
    bonus,
    total,
    damageType,
    mastery,
  }
}

/**
 * Rolls a weapon's d20 attack roll (with 2024 Exhaustion penalty) and its damage roll.
 */
export function rollWeaponAttack(
  weapon: ComputedWeaponAttack,
  exhaustionLevel: number,
  hasWeaponMastery: boolean,
  critThreshold = 20,
): RollLogEntry {
  const d20Roll = rollDie(20)
  const exhaustionPenalty = exhaustionLevel > 0 ? -2 * exhaustionLevel : 0
  const total = d20Roll + weapon.attackBonus + exhaustionPenalty
  const isCrit = d20Roll >= critThreshold

  const damage = rollDamageExpression(
    weapon.damageDice,
    weapon.damageBonus,
    weapon.damageType,
    isCrit,
    hasWeaponMastery ? weapon.mastery : undefined,
  )

  return {
    id: createRollId(),
    timestamp: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    label: weapon.name,
    category: 'attack',
    d20Roll,
    baseModifier: weapon.attackBonus,
    exhaustionPenalty,
    total,
    isCrit,
    isFumble: d20Roll === 1,
    damage,
  }
}
