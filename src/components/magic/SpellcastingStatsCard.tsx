import { BookOpen, RotateCcw, Sparkles, Wand2 } from 'lucide-react'
import type { AbilityScore } from '../../types/dnd'
import {
  ABILITY_LABELS,
  formatSignedNumber,
} from '../../utils/characterCalculations'
import {
  MAGIC_INITIATE_ABILITIES,
  type ComputedSpellcastingSummary,
} from '../../utils/spellcastingHelpers'

interface SpellcastingStatsCardProps {
  spellcasting: ComputedSpellcastingSummary
  onToggleSpellSlot: (spellLevel: number, isCurrentlyUsed: boolean) => void
  onToggleMagicInitiateFreeCast: () => void
  onLongRest: () => void
  onChangeMagicInitiateAbility: (ability: AbilityScore) => void
}

/**
 * Displays Spellcasting Ability, Spell Save DC, Spell Attack Bonus,
 * and interactive Spell Slot tracking across Levels 1–9.
 */
export function SpellcastingStatsCard({
  spellcasting,
  onToggleSpellSlot,
  onToggleMagicInitiateFreeCast,
  onLongRest,
  onChangeMagicInitiateAbility,
}: SpellcastingStatsCardProps) {
  const {
    hasSpellcasting,
    classSpellcasting,
    magicInitiateSources,
    spellcastingAbility,
    abilityModifier,
    spellSaveDC,
    spellAttackBonus,
    maxSpellLevel,
    slotsBySpellLevel,
    level1SlotsTotal,
    hasMagicInitiateFreeCast,
    magicInitiateFreeCastUsed,
  } = spellcasting

  const showMagicInitiateAbilityPicker =
    !classSpellcasting && magicInitiateSources.length > 0

  const totalSlotsAllLevels = slotsBySpellLevel.reduce(
    (sum, s) => sum + s.total,
    0,
  )
  const totalAvailableAllLevels = slotsBySpellLevel.reduce(
    (sum, s) => sum + s.available,
    0,
  )
  const hasAnyResettableResource =
    slotsBySpellLevel.some((s) => s.used > 0) || magicInitiateFreeCastUsed

  return (
    <section
      aria-label="Spellcasting Overview"
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-100">
            Spellcasting Overview
          </h2>
        </div>

        {(level1SlotsTotal > 0 || hasMagicInitiateFreeCast) && (
          <button
            type="button"
            onClick={onLongRest}
            disabled={!hasAnyResettableResource}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-400/60 hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Long Rest (Reset Slots)</span>
          </button>
        )}
      </div>

      {/* 4 Core Spellcasting Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            Spellcasting Ability
          </p>
          {spellcastingAbility && abilityModifier !== null ? (
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-100">
                {spellcastingAbility}
              </span>
              <span className="text-xs font-semibold text-amber-300">
                ({formatSignedNumber(abilityModifier)})
              </span>
            </div>
          ) : (
            <p className="mt-1 text-lg font-bold text-slate-500">—</p>
          )}
          {spellcastingAbility && (
            <p className="mt-0.5 text-[11px] text-slate-500">
              {ABILITY_LABELS[spellcastingAbility]}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            Spell Save DC
          </p>
          <p
            className={`mt-1 text-lg font-bold ${
              spellSaveDC !== null ? 'text-amber-300' : 'text-slate-500'
            }`}
          >
            {spellSaveDC !== null ? spellSaveDC : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            8 + PB + Mod
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            Spell Attack
          </p>
          <p
            className={`mt-1 text-lg font-bold ${
              spellAttackBonus !== null ? 'text-amber-300' : 'text-slate-500'
            }`}
          >
            {spellAttackBonus !== null
              ? formatSignedNumber(spellAttackBonus)
              : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">PB + Mod</p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            Spell Slots
          </p>
          <p
            className={`mt-1 text-lg font-bold ${
              totalSlotsAllLevels > 0 ? 'text-slate-100' : 'text-slate-500'
            }`}
          >
            {totalSlotsAllLevels > 0
              ? `${totalAvailableAllLevels} / ${totalSlotsAllLevels}`
              : hasMagicInitiateFreeCast
                ? '1 Free'
                : '0'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {maxSpellLevel > 0
              ? `Up to Lv. ${maxSpellLevel}`
              : 'From Class'}
          </p>
        </div>
      </div>

      {/* Interactive Spell Slot Tracker */}
      {(slotsBySpellLevel.length > 0 || hasMagicInitiateFreeCast) && (
        <div className="space-y-3 rounded-lg border border-slate-800/80 bg-slate-950/50 p-3.5">
          {slotsBySpellLevel.map((slotTier) => (
            <div
              key={slotTier.spellLevel}
              className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/60 pt-2.5 first:border-t-0 first:pt-0"
            >
              <div>
                <p className="text-xs font-semibold text-slate-200">
                  Level {slotTier.spellLevel} Spell Slots ({slotTier.available}/
                  {slotTier.total})
                </p>
                <p className="text-[11px] text-slate-400">
                  Click a slot to mark it used or restore it.
                </p>
              </div>
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label={`Level ${slotTier.spellLevel} Spell Slots`}
              >
                {Array.from({ length: slotTier.total }, (_, index) => {
                  const isUsed = index >= slotTier.available
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() =>
                        onToggleSpellSlot(slotTier.spellLevel, isUsed)
                      }
                      aria-pressed={!isUsed}
                      aria-label={`Level ${slotTier.spellLevel} Spell Slot ${index + 1}: ${
                        isUsed
                          ? 'Used (click to restore)'
                          : 'Available (click to use)'
                      }`}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        isUsed
                          ? 'border-slate-700/80 bg-slate-900/60 text-slate-500 line-through hover:border-slate-600 hover:text-slate-300'
                          : 'border-amber-400/50 bg-amber-400/15 text-amber-200 shadow-sm shadow-amber-500/10 hover:bg-amber-400/25'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isUsed
                            ? 'border border-slate-600 bg-transparent'
                            : 'bg-amber-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{isUsed ? 'Used' : 'Available'}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          {hasMagicInitiateFreeCast && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-3 first:border-t-0 first:pt-0">
              <div>
                <p className="text-xs font-semibold text-slate-200">
                  Magic Initiate Free Cast (1/Long Rest)
                </p>
                <p className="text-[11px] text-slate-400">
                  Cast your Magic Initiate Level 1 spell once without spending a
                  slot.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleMagicInitiateFreeCast}
                aria-pressed={!magicInitiateFreeCastUsed}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  magicInitiateFreeCastUsed
                    ? 'border-slate-700/80 bg-slate-900/60 text-slate-500 line-through hover:border-slate-600 hover:text-slate-300'
                    : 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200 hover:bg-emerald-400/25'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    magicInitiateFreeCastUsed
                      ? 'border border-slate-600 bg-transparent'
                      : 'bg-emerald-400'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {magicInitiateFreeCastUsed ? 'Used' : 'Free Cast Ready'}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Active Sources & Magic Initiate Ability Selector */}
      {hasSpellcasting ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            {classSpellcasting && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1 text-slate-300">
                <BookOpen
                  className="h-3.5 w-3.5 text-amber-400"
                  aria-hidden="true"
                />
                <span>
                  {classSpellcasting.className} • Focus:{' '}
                  {classSpellcasting.focus}
                  {classSpellcasting.ritualCasting ? ' • Ritual Casting' : ''}
                </span>
              </span>
            )}
            {magicInitiateSources.map((src) => (
              <span
                key={src.featId}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1 text-slate-300"
              >
                <Wand2
                  className="h-3.5 w-3.5 text-amber-400"
                  aria-hidden="true"
                />
                <span>{src.featName}</span>
              </span>
            ))}
          </div>

          {showMagicInitiateAbilityPicker && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400">Feat Ability:</span>
              <div className="inline-flex rounded-md border border-slate-800 bg-slate-950 p-0.5">
                {MAGIC_INITIATE_ABILITIES.map((ability) => {
                  const active = spellcastingAbility === ability
                  return (
                    <button
                      key={ability}
                      type="button"
                      onClick={() => onChangeMagicInitiateAbility(ability)}
                      aria-pressed={active}
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {ability}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-800 bg-slate-950/40 p-4 text-xs text-slate-400">
          Your current build has no spellcasting class or Origin Feat. Select a
          spellcasting class (such as <span className="text-slate-200">Wizard</span>)
          or a background/feat granting{' '}
          <span className="text-slate-200">Magic Initiate</span> (such as{' '}
          <span className="text-slate-200">Acolyte</span>) in the{' '}
          <span className="text-amber-300">Build</span> tab to unlock
          spellcasting stats, preparation limits, and spell slots. You can still
          browse the spell catalog below.
        </div>
      )}
    </section>
  )
}
