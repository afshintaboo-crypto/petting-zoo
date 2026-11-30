import { Minus, Plus, RotateCcw, Wand2 } from 'lucide-react'
import { getBackgroundById, getClassById } from '../../data'
import type {
  AbilityGenerationMethod,
  CharacterBuildState,
  HpCalculationMethod,
} from '../../types/character'
import type { AbilityScore } from '../../types/dnd'
import {
  ABILITY_LABELS,
  ABILITY_ORDER,
  POINT_BUY_BUDGET,
  POINT_BUY_MAX,
  POINT_BUY_MIN,
  STANDARD_ARRAY,
  clampCharacterLevel,
  formatSignedNumber,
  getAbilityModifier,
  getBackgroundBoosts,
  getPointBuyCost,
  getPointBuySpent,
} from '../../utils/characterCalculations'

interface AbilityScoresSectionProps {
  state: CharacterBuildState
  onChangeMethod: (method: AbilityGenerationMethod) => void
  onChangeBaseAbility: (ability: AbilityScore, value: number) => void
  onResetAbilities: () => void
  onQuickAssignStandardArray: () => void
  onChangeHpMethod: (method: HpCalculationMethod) => void
  onChangeRolledHp: (level: number, value: number) => void
}

/**
 * Step 4: Ability Score generation via 27-Point Buy or Standard Array,
 * displaying Base + Background Boost = Total and Modifier.
 */
export function AbilityScoresSection({
  state,
  onChangeMethod,
  onChangeBaseAbility,
  onResetAbilities,
  onQuickAssignStandardArray,
  onChangeHpMethod,
  onChangeRolledHp,
}: AbilityScoresSectionProps) {
  const background = state.backgroundId
    ? getBackgroundById(state.backgroundId)
    : undefined
  const selectedClass = state.classId ? getClassById(state.classId) : undefined
  const boosts = getBackgroundBoosts(state, background)

  const pointsSpent = getPointBuySpent(state.baseAbilities)
  const pointsRemaining = POINT_BUY_BUDGET - pointsSpent

  // Track which Standard Array values are already assigned
  const assignedValues = new Map<number, AbilityScore[]>()
  for (const ability of ABILITY_ORDER) {
    const val = state.baseAbilities[ability]
    const list = assignedValues.get(val) ?? []
    list.push(ability)
    assignedValues.set(val, list)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
          <button
            type="button"
            onClick={() => onChangeMethod('point-buy')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              state.abilityMethod === 'point-buy'
                ? 'bg-amber-500/20 text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Point Buy (27 pts)
          </button>
          <button
            type="button"
            onClick={() => onChangeMethod('standard-array')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              state.abilityMethod === 'standard-array'
                ? 'bg-amber-500/20 text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Standard Array
          </button>
        </div>

        <div className="flex items-center gap-2">
          {state.abilityMethod === 'point-buy' ? (
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                pointsRemaining === 0
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : pointsRemaining < 0
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              }`}
            >
              {pointsRemaining} / {POINT_BUY_BUDGET} pts left
            </span>
          ) : (
            <button
              type="button"
              onClick={onQuickAssignStandardArray}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/20"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              Auto-Assign{selectedClass ? ` (${selectedClass.name})` : ''}
            </button>
          )}

          <button
            type="button"
            onClick={onResetAbilities}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {ABILITY_ORDER.map((ability) => {
          const base = state.baseAbilities[ability]
          const boost = boosts[ability]
          const total = base + boost
          const mod = getAbilityModifier(total)
          const isPrimary = selectedClass?.primaryAbilities.includes(ability)

          const nextCost = getPointBuyCost(base + 1) - getPointBuyCost(base)
          const canIncrement =
            base < POINT_BUY_MAX && pointsRemaining >= nextCost
          const canDecrement = base > POINT_BUY_MIN

          return (
            <div
              key={ability}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-slate-100">
                    {ability}
                  </span>
                  <span className="text-xs text-slate-400">
                    {ABILITY_LABELS[ability]}
                  </span>
                  {isPrimary && (
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                      Primary
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span>Base {base}</span>
                  {boost > 0 && (
                    <span className="font-medium text-emerald-400">
                      + {boost} BG
                    </span>
                  )}
                  <span className="text-slate-600">=</span>
                  <span className="font-semibold text-slate-200">{total}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-semibold text-amber-300">
                    {formatSignedNumber(mod)}
                  </span>
                </div>
              </div>

              {state.abilityMethod === 'point-buy' ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Decrease ${ABILITY_LABELS[ability]}`}
                    disabled={!canDecrement}
                    onClick={() => onChangeBaseAbility(ability, base - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-200 transition-colors hover:border-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="w-7 text-center text-sm font-semibold text-slate-100">
                    {base}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${ABILITY_LABELS[ability]}`}
                    disabled={!canIncrement}
                    onClick={() => onChangeBaseAbility(ability, base + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-200 transition-colors hover:border-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <select
                  aria-label={`${ABILITY_LABELS[ability]} score`}
                  value={base}
                  onChange={(e) =>
                    onChangeBaseAbility(ability, Number(e.target.value))
                  }
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
                >
                  {STANDARD_ARRAY.map((val) => {
                    const owners = assignedValues.get(val) ?? []
                    const usedElsewhere =
                      owners.length > 0 && !owners.includes(ability)
                    return (
                      <option key={val} value={val}>
                        {val}
                        {usedElsewhere ? ` (${owners.join(', ')})` : ''}
                      </option>
                    )
                  })}
                </select>
              )}
            </div>
          )
        })}
      </div>

      {selectedClass && clampCharacterLevel(state.level) > 1 && (
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
                Hit Points (Levels 2–{clampCharacterLevel(state.level)})
              </h4>
              <p className="text-[11px] text-slate-400">
                Level 1 uses full d{selectedClass.hitDie} ({selectedClass.hitDie}
                ). Higher levels use fixed average (
                {Math.floor(selectedClass.hitDie / 2) + 1}) or rolled Hit Die.
              </p>
            </div>

            <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
              <button
                type="button"
                onClick={() => onChangeHpMethod('average')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  (state.hpMethod ?? 'average') === 'average'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Fixed Average
              </button>
              <button
                type="button"
                onClick={() => onChangeHpMethod('rolled')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  state.hpMethod === 'rolled'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Rolled
              </button>
            </div>
          </div>

          {state.hpMethod === 'rolled' && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {Array.from(
                { length: clampCharacterLevel(state.level) - 1 },
                (_, idx) => idx + 2,
              ).map((lvl) => {
                const defaultAvg = Math.floor(selectedClass.hitDie / 2) + 1
                const currentVal = state.rolledHpByLevel?.[lvl] ?? defaultAvg
                return (
                  <label
                    key={lvl}
                    className="flex flex-col gap-1 rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-[11px]"
                  >
                    <span className="font-medium text-slate-400">Lv. {lvl}</span>
                    <input
                      type="number"
                      min={1}
                      max={selectedClass.hitDie}
                      value={currentVal}
                      onChange={(e) =>
                        onChangeRolledHp(
                          lvl,
                          Math.min(
                            selectedClass.hitDie,
                            Math.max(1, Number(e.target.value) || 1),
                          ),
                        )
                      }
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
