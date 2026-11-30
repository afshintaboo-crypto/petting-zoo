import { useState, type Dispatch, type SetStateAction } from 'react'
import {
  CheckSquare,
  Dices,
  Eye,
  Flame,
  Footprints,
  Heart,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Square,
  Sun,
  Swords,
  X,
} from 'lucide-react'
import { getSpellById } from '../../data'
import type { CharacterBuildState } from '../../types/character'
import type { Spell } from '../../types/dnd'
import {
  ABILITY_LABELS,
  ABILITY_ORDER,
  WEAPON_MASTERY_DESCRIPTIONS,
  computeCharacterSummary,
  formatSignedNumber,
} from '../../utils/characterCalculations'
import { computeClassResources } from '../../utils/classResources'
import {
  type RollLogEntry,
  rollD20,
  rollWeaponAttack,
} from '../../utils/diceRoller'
import { computeSpellcastingSummary } from '../../utils/spellcastingHelpers'
import { CharacterPortrait } from '../shared/CharacterPortrait'
import { RollHistoryDrawer } from './RollHistoryDrawer'

interface PlayWorkspaceProps {
  state: CharacterBuildState
  onChangeState: Dispatch<SetStateAction<CharacterBuildState>>
}

const MAX_EXHAUSTION = 6

/**
 * Interactive D&D Beyond-style playable character sheet with HP/Temp HP/Death Saves,
 * 2024 Exhaustion tracking, clickable dice rolls, resource checkboxes, and Short/Long Rest.
 */
export function PlayWorkspace({ state, onChangeState }: PlayWorkspaceProps) {
  const [hpInput, setHpInput] = useState('5')
  const [rolls, setRolls] = useState<RollLogEntry[]>([])
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [restNotice, setRestNotice] = useState<string | null>(null)

  const summary = computeCharacterSummary(state)
  const spellcasting = computeSpellcastingSummary(state, summary)
  const classResources = computeClassResources(summary)

  const maxHp = summary.hp.max ?? 0
  const currentHp =
    state.currentHp === null || state.currentHp === undefined
      ? maxHp
      : Math.min(maxHp, Math.max(0, state.currentHp))
  const tempHp = Math.max(0, state.tempHp ?? 0)
  const deathSaves = state.deathSaves ?? { successes: 0, failures: 0 }
  const exhaustionLevel = Math.min(
    MAX_EXHAUSTION,
    Math.max(0, state.exhaustionLevel ?? 0),
  )
  const usedClassResources = state.usedClassResources ?? {}

  const d20ExhaustionPenalty = exhaustionLevel * -2
  const effectiveSpeed =
    summary.speed !== null
      ? Math.max(0, summary.speed - exhaustionLevel * 5)
      : null

  const critThreshold =
    summary.characterClass?.id === 'fighter' &&
    summary.subclass?.id === 'champion' &&
    summary.level >= 3
      ? summary.level >= 15
        ? 18
        : 19
      : 20

  const appendRoll = (entry: RollLogEntry) => {
    setRolls((prev) => [entry, ...prev].slice(0, 40))
    setIsDrawerOpen(true)
  }

  const parsedHpAmount = Math.max(1, Math.floor(Number(hpInput) || 0))

  const handleDamage = () => {
    const amount = parsedHpAmount
    onChangeState((prev) => {
      const prevMax = computeCharacterSummary(prev).hp.max ?? 0
      const prevCurr =
        prev.currentHp === null || prev.currentHp === undefined
          ? prevMax
          : prev.currentHp
      const prevTemp = Math.max(0, prev.tempHp ?? 0)
      const absorbed = Math.min(prevTemp, amount)
      const remainingDamage = amount - absorbed
      return {
        ...prev,
        tempHp: prevTemp - absorbed,
        currentHp: Math.max(0, prevCurr - remainingDamage),
      }
    })
  }

  const handleHeal = () => {
    const amount = parsedHpAmount
    onChangeState((prev) => {
      const prevMax = computeCharacterSummary(prev).hp.max ?? 0
      const prevCurr =
        prev.currentHp === null || prev.currentHp === undefined
          ? prevMax
          : prev.currentHp
      const nextHp = Math.min(prevMax, prevCurr + amount)
      return {
        ...prev,
        currentHp: nextHp,
        deathSaves:
          nextHp > 0 ? { successes: 0, failures: 0 } : prev.deathSaves,
      }
    })
  }

  const handleSetTempHp = () => {
    const amount = parsedHpAmount
    onChangeState((prev) => ({
      ...prev,
      tempHp: Math.max(prev.tempHp ?? 0, amount),
    }))
  }

  const handleClearTempHp = () => {
    onChangeState((prev) => ({ ...prev, tempHp: 0 }))
  }

  const handleToggleDeathSave = (
    kind: 'successes' | 'failures',
    index: number,
  ) => {
    onChangeState((prev) => {
      const current = prev.deathSaves ?? { successes: 0, failures: 0 }
      const currentCount = current[kind]
      const nextCount = index < currentCount ? index : index + 1
      return {
        ...prev,
        deathSaves: {
          ...current,
          [kind]: nextCount,
        },
      }
    })
  }

  const handleChangeExhaustion = (delta: number) => {
    onChangeState((prev) => ({
      ...prev,
      exhaustionLevel: Math.min(
        MAX_EXHAUSTION,
        Math.max(0, (prev.exhaustionLevel ?? 0) + delta),
      ),
    }))
  }

  const handleToggleResourceBox = (
    resourceId: string,
    index: number,
    max: number,
  ) => {
    onChangeState((prev) => {
      const usedMap = prev.usedClassResources ?? {}
      const currentUsed = Math.min(max, Math.max(0, usedMap[resourceId] ?? 0))
      const nextUsed = index < currentUsed ? index : index + 1
      return {
        ...prev,
        usedClassResources: {
          ...usedMap,
          [resourceId]: nextUsed,
        },
      }
    })
  }

  const handleToggleSpellSlot = (
    spellLevel: number,
    index: number,
    total: number,
  ) => {
    onChangeState((prev) => {
      const currentMap = prev.usedSpellSlots ?? {}
      const currentUsed =
        spellLevel === 1
          ? (currentMap[1] ?? prev.usedLevel1Slots ?? 0)
          : (currentMap[spellLevel] ?? 0)
      const clampedUsed = Math.min(total, Math.max(0, currentUsed))
      const nextUsed = index < clampedUsed ? index : index + 1
      return {
        ...prev,
        usedLevel1Slots: spellLevel === 1 ? nextUsed : prev.usedLevel1Slots,
        usedSpellSlots: {
          ...currentMap,
          [spellLevel]: nextUsed,
        },
      }
    })
  }

  const handleShortRest = () => {
    const restoredNames: string[] = []

    onChangeState((prev) => {
      const nextResources = { ...(prev.usedClassResources ?? {}) }
      for (const pool of classResources) {
        const used = nextResources[pool.id] ?? 0
        if (used > 0 && pool.resetOn === 'short') {
          nextResources[pool.id] = 0
          restoredNames.push(pool.name)
        } else if (used > 0 && pool.resetOn === 'short-one-long-all') {
          nextResources[pool.id] = Math.max(0, used - 1)
          restoredNames.push(`${pool.name} (+1)`)
        }
      }

      // Warlock Pact Magic resets on Short Rest
      const isWarlock = summary.characterClass?.id === 'warlock'
      const nextSpellSlots = isWarlock ? {} : prev.usedSpellSlots
      const nextLevel1 = isWarlock ? 0 : prev.usedLevel1Slots
      if (isWarlock) {
        restoredNames.push('Pact Magic Slots')
      }

      return {
        ...prev,
        usedClassResources: nextResources,
        usedSpellSlots: nextSpellSlots,
        usedLevel1Slots: nextLevel1,
      }
    })

    setRestNotice(
      restoredNames.length > 0
        ? `Short Rest complete. Restored: ${restoredNames.join(', ')}.`
        : 'Short Rest complete. Short-rest resources are already full.',
    )
  }

  const handleLongRest = () => {
    onChangeState((prev) => {
      const prevMax = computeCharacterSummary(prev).hp.max ?? 0
      const prevExhaustion = prev.exhaustionLevel ?? 0
      return {
        ...prev,
        currentHp: prevMax,
        tempHp: 0,
        deathSaves: { successes: 0, failures: 0 },
        exhaustionLevel: Math.max(0, prevExhaustion - 1),
        usedClassResources: {},
        usedSpellSlots: {},
        usedLevel1Slots: 0,
        magicInitiateFreeCastUsed: false,
      }
    })

    setRestNotice(
      exhaustionLevel > 0
        ? 'Long Rest complete: HP, Spell Slots, and Class Resources restored, and Exhaustion reduced by 1.'
        : 'Long Rest complete: HP, Spell Slots, and all Class Resources fully restored.',
    )
  }

  const preparedCantrips = state.preparedCantripIds
    .map((id) => getSpellById(id))
    .filter((s): s is Spell => Boolean(s))
  const preparedLeveledSpells = state.preparedSpellIds
    .map((id) => getSpellById(id))
    .filter((s): s is Spell => Boolean(s && s.level >= 1))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))

  const hpPercent =
    maxHp > 0 ? Math.min(100, Math.round((currentHp / maxHp) * 100)) : 0

  const speciesLabel = summary.species ? summary.species.name : 'No Species'
  const classLabel = summary.characterClass
    ? summary.subclass
      ? `${summary.characterClass.name} ${summary.level} (${summary.subclass.name})`
      : `${summary.characterClass.name} ${summary.level}`
    : `Level ${summary.level} Adventurer`

  return (
    <section
      id="panel-play"
      role="tabpanel"
      aria-labelledby="tab-play"
      className="space-y-5 pb-24"
    >
      {/* Top Play Header & Rest Controls */}
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-black/20 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <CharacterPortrait
            portrait={state.portrait}
            name={state.name}
            sizeClass="h-16 w-16"
          />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100">
              {state.name.trim() || 'Unnamed Adventurer'}
            </h1>
            <p className="text-xs font-medium text-slate-400">
              {speciesLabel} &bull; {classLabel}
              {summary.background ? ` • ${summary.background.name}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              onChangeState((prev) => ({
                ...prev,
                heroicInspiration: !prev.heroicInspiration,
              }))
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              state.heroicInspiration
                ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                : 'border-slate-700 bg-slate-950/80 text-slate-300 hover:border-slate-600'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Heroic Inspiration: {state.heroicInspiration ? 'Active' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleShortRest}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
          >
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Short Rest</span>
          </button>

          <button
            type="button"
            onClick={handleLongRest}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-500/25"
          >
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Long Rest</span>
          </button>
        </div>
      </header>

      {restNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200"
        >
          <span>{restNotice}</span>
          <button
            type="button"
            onClick={() => setRestNotice(null)}
            className="rounded p-0.5 text-current/70 hover:text-current"
            aria-label="Dismiss rest notice"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Row 1: HP Manager + Combat Vitals & Exhaustion */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Interactive HP Manager */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-rose-300 uppercase">
              <Heart className="h-4 w-4" aria-hidden="true" />
              <span>Hit Points &amp; Death Saves</span>
            </div>
            <div className="text-right">
              <span className="text-2xl font-extrabold text-slate-100">
                {currentHp}
              </span>
              <span className="text-sm text-slate-400"> / {maxHp}</span>
              {tempHp > 0 && (
                <span className="ml-2 rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-xs font-semibold text-cyan-300">
                  +{tempHp} Temp
                </span>
              )}
            </div>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-950">
            <div
              className={`h-full transition-all ${
                hpPercent > 50
                  ? 'bg-emerald-500'
                  : hpPercent > 25
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
              }`}
              style={{ width: `${hpPercent}%` }}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={1}
              value={hpInput}
              onChange={(e) => setHpInput(e.target.value)}
              aria-label="HP adjustment amount"
              className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-center text-sm font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleDamage}
              className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/25"
            >
              Damage
            </button>
            <button
              type="button"
              onClick={handleHeal}
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25"
            >
              Heal
            </button>
            <button
              type="button"
              onClick={handleSetTempHp}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25"
            >
              Temp HP
            </button>
            {tempHp > 0 && (
              <button
                type="button"
                onClick={handleClearTempHp}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-400 hover:text-slate-200"
              >
                Clear Temp
              </button>
            )}
          </div>

          {/* Death Saves */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3.5">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-medium text-emerald-300">Successes</span>
                {[0, 1, 2].map((idx) => {
                  const checked = idx < deathSaves.successes
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggleDeathSave('successes', idx)}
                      aria-label={`Death save success ${idx + 1}`}
                      aria-pressed={checked}
                      className="text-emerald-400 hover:text-emerald-300"
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-600" />
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-medium text-rose-300">Failures</span>
                {[0, 1, 2].map((idx) => {
                  const checked = idx < deathSaves.failures
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggleDeathSave('failures', idx)}
                      aria-label={`Death save failure ${idx + 1}`}
                      aria-pressed={checked}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-600" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {(deathSaves.successes > 0 || deathSaves.failures > 0) && (
              <button
                type="button"
                onClick={() =>
                  onChangeState((prev) => ({
                    ...prev,
                    deathSaves: { successes: 0, failures: 0 },
                  }))
                }
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Combat Vitals & 2024 Exhaustion */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 lg:col-span-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-sky-300">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>AC</span>
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-100">
                {summary.ac.value}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-emerald-300">
                <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Speed</span>
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-100">
                {effectiveSpeed !== null ? `${effectiveSpeed} ft` : '—'}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                appendRoll(
                  rollD20(
                    'Initiative',
                    'initiative',
                    summary.initiative.value,
                    exhaustionLevel,
                  ),
                )
              }
              className="rounded-xl border border-slate-700 bg-slate-950/75 p-3 text-center transition-colors hover:border-amber-400/60 hover:bg-slate-900"
              title="Click to roll Initiative"
            >
              <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-amber-300">
                <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Initiative</span>
              </div>
              <div className="mt-1 text-2xl font-bold text-amber-300">
                {formatSignedNumber(
                  summary.initiative.value + d20ExhaustionPenalty,
                )}
              </div>
            </button>

            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-300">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Passive Perc.</span>
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-100">
                {summary.passivePerception}
              </div>
            </div>
          </div>

          {/* 2024 Exhaustion Tracker */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <ShieldAlert
                  className={`h-4 w-4 ${
                    exhaustionLevel > 0 ? 'text-amber-400' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span>2024 Exhaustion (Level {exhaustionLevel}/6)</span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {exhaustionLevel > 0
                  ? `Active penalty: ${d20ExhaustionPenalty} to all d20 rolls, -${exhaustionLevel * 5} ft speed`
                  : 'No exhaustion penalties (-2/level d20, -5 ft/level speed).'}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={exhaustionLevel <= 0}
                onClick={() => handleChangeExhaustion(-1)}
                aria-label="Decrease exhaustion level"
                className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:border-slate-600 disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="w-7 text-center text-sm font-bold text-slate-100">
                {exhaustionLevel}
              </span>
              <button
                type="button"
                disabled={exhaustionLevel >= MAX_EXHAUSTION}
                onClick={() => handleChangeExhaustion(1)}
                aria-label="Increase exhaustion level"
                className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:border-slate-600 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Saving Throws & Skills + Weapon Attacks & Resources */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Column: Saving Throws & Skills */}
        <div className="space-y-5 lg:col-span-5">
          {/* Saving Throws */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                Saving Throws
              </h2>
              <span className="text-[11px] text-slate-500">Click to roll</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ABILITY_ORDER.map((ab) => {
                const save = summary.savingThrows[ab]
                const effectiveBonus = save.bonus + d20ExhaustionPenalty
                return (
                  <button
                    key={ab}
                    type="button"
                    onClick={() =>
                      appendRoll(
                        rollD20(
                          `${ABILITY_LABELS[ab]} Save`,
                          'save',
                          save.bonus,
                          exhaustionLevel,
                        ),
                      )
                    }
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors hover:border-amber-400/60 hover:bg-slate-800/70 ${
                      save.proficient
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                        : 'border-slate-800 bg-slate-950/70 text-slate-200'
                    }`}
                  >
                    <span className="font-semibold">{ab}</span>
                    <span className="font-mono font-bold">
                      {formatSignedNumber(effectiveBonus)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Skills */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                Skills
              </h2>
              <span className="text-[11px] text-slate-500">Click to roll</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {summary.skillDetails.map((skill) => {
                const effectiveBonus = skill.bonus + d20ExhaustionPenalty
                return (
                  <button
                    key={skill.name}
                    type="button"
                    onClick={() =>
                      appendRoll(
                        rollD20(
                          skill.name,
                          'skill',
                          skill.bonus,
                          exhaustionLevel,
                        ),
                      )
                    }
                    className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs transition-colors hover:border-amber-400/60 hover:bg-slate-800/70 ${
                      skill.proficient
                        ? 'border-amber-500/35 bg-amber-500/10 text-slate-100'
                        : 'border-slate-800/80 bg-slate-950/60 text-slate-300'
                    }`}
                  >
                    <span className="truncate">
                      {skill.name}{' '}
                      <span className="text-[10px] text-slate-500">
                        ({skill.ability})
                      </span>
                    </span>
                    <span className="ml-2 font-mono font-bold text-slate-100">
                      {formatSignedNumber(effectiveBonus)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Weapon Attacks, Class Resources & Spell Slots */}
        <div className="space-y-5 lg:col-span-7">
          {/* Weapon Attacks & 2024 Mastery */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-300 uppercase">
                <Swords className="h-4 w-4" aria-hidden="true" />
                <span>
                  Weapon Attacks{' '}
                  {summary.hasWeaponMastery ? '& 2024 Mastery' : ''}
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                Click weapon to roll attack &amp; damage
              </span>
            </div>

            {summary.equippedWeapons.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-6 text-center text-xs text-slate-400">
                No weapons equipped. Equip weapons in the Equipment tab to roll attacks here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {summary.equippedWeapons.map((weapon) => {
                  const effectiveAtk =
                    weapon.attackBonus + d20ExhaustionPenalty
                  return (
                    <button
                      key={weapon.instanceId}
                      type="button"
                      onClick={() =>
                        appendRoll(
                          rollWeaponAttack(
                            weapon,
                            exhaustionLevel,
                            summary.hasWeaponMastery,
                            critThreshold,
                          ),
                        )
                      }
                      className="w-full rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 text-left transition-colors hover:border-amber-400/60 hover:bg-slate-900"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-100">
                            {weapon.name}
                          </span>
                          {summary.hasWeaponMastery && (
                            <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                              Mastery: {weapon.mastery}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono font-bold text-amber-300">
                            {formatSignedNumber(effectiveAtk)} to hit
                          </span>
                          <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono font-semibold text-slate-200">
                            {weapon.damageText}
                          </span>
                        </div>
                      </div>

                      {summary.hasWeaponMastery && (
                        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                          <span className="font-semibold text-slate-300">
                            {weapon.mastery}:
                          </span>{' '}
                          {WEAPON_MASTERY_DESCRIPTIONS[weapon.mastery]}
                        </p>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Class Resource Pools */}
          {classResources.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-emerald-300 uppercase">
                <Flame className="h-4 w-4" aria-hidden="true" />
                <span>Class Resources</span>
              </div>

              <div className="space-y-3">
                {classResources.map((pool) => {
                  const usedCount = Math.min(
                    pool.max,
                    Math.max(0, usedClassResources[pool.id] ?? 0),
                  )
                  const remaining = pool.max - usedCount
                  return (
                    <div
                      key={pool.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-semibold text-slate-100">
                            {pool.name}
                          </span>
                          <p className="text-[11px] text-slate-400">
                            {pool.description}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-emerald-300">
                          {remaining} / {pool.max} left
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {Array.from({ length: pool.max }, (_, idx) => {
                          const isUsed = idx < usedCount
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                handleToggleResourceBox(pool.id, idx, pool.max)
                              }
                              aria-label={`${pool.name} use ${idx + 1}`}
                              aria-pressed={isUsed}
                              className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
                                isUsed
                                  ? 'border-slate-700 bg-slate-900 text-slate-500'
                                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                              }`}
                            >
                              {isUsed ? (
                                <CheckSquare className="h-4 w-4" />
                              ) : (
                                <Square className="h-4 w-4" />
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Spell Slots & Prepared Spells */}
          {(spellcasting.hasSpellcasting ||
            preparedCantrips.length > 0 ||
            preparedLeveledSpells.length > 0) && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-indigo-300 uppercase">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Spell Slots &amp; Magic</span>
                </div>
                {spellcasting.spellSaveDC !== null &&
                  spellcasting.spellAttackBonus !== null && (
                    <span className="text-xs font-semibold text-slate-300">
                      Save DC {spellcasting.spellSaveDC} &bull; Atk{' '}
                      {formatSignedNumber(spellcasting.spellAttackBonus)}
                    </span>
                  )}
              </div>

              <div className="space-y-3">
                {spellcasting.slotsBySpellLevel.map((slot) => (
                  <div
                    key={slot.spellLevel}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5"
                  >
                    <div>
                      <span className="text-xs font-semibold text-slate-100">
                        Level {slot.spellLevel} Slots
                      </span>
                      <span className="ml-2 text-[11px] text-indigo-300">
                        {slot.available} / {slot.total} left
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {Array.from({ length: slot.total }, (_, idx) => {
                        const isUsed = idx < slot.used
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              handleToggleSpellSlot(
                                slot.spellLevel,
                                idx,
                                slot.total,
                              )
                            }
                            aria-label={`Level ${slot.spellLevel} spell slot ${idx + 1}`}
                            aria-pressed={isUsed}
                            className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
                              isUsed
                                ? 'border-slate-700 bg-slate-900 text-slate-500'
                                : 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25'
                            }`}
                          >
                            {isUsed ? (
                              <CheckSquare className="h-4 w-4" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}

                {spellcasting.hasMagicInitiateFreeCast && (
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
                    <span className="text-xs font-semibold text-slate-200">
                      Magic Initiate Free Level 1 Cast
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeState((prev) => ({
                          ...prev,
                          magicInitiateFreeCastUsed:
                            !prev.magicInitiateFreeCastUsed,
                        }))
                      }
                      aria-pressed={spellcasting.magicInitiateFreeCastUsed}
                      className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                        spellcasting.magicInitiateFreeCastUsed
                          ? 'border-slate-700 bg-slate-900 text-slate-500'
                          : 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300'
                      }`}
                    >
                      {spellcasting.magicInitiateFreeCastUsed ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                )}

                {(preparedCantrips.length > 0 ||
                  preparedLeveledSpells.length > 0) && (
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-3 text-xs">
                    {preparedCantrips.length > 0 && (
                      <p className="text-slate-300">
                        <span className="font-semibold text-slate-200">
                          Cantrips:
                        </span>{' '}
                        {preparedCantrips.map((s) => s.name).join(', ')}
                      </p>
                    )}
                    {preparedLeveledSpells.length > 0 && (
                      <p className="mt-1 text-slate-300">
                        <span className="font-semibold text-slate-200">
                          Prepared Spells:
                        </span>{' '}
                        {preparedLeveledSpells
                          .map((s) => `${s.name} (L${s.level})`)
                          .join(', ')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Roll History Drawer */}
      <RollHistoryDrawer
        rolls={rolls}
        isOpen={isDrawerOpen}
        onToggleOpen={() => setIsDrawerOpen((prev) => !prev)}
        onClear={() => setRolls([])}
      />
    </section>
  )
}
