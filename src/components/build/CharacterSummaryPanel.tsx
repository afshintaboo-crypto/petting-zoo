import { useState } from 'react'
import {
  AlertTriangle,
  Award,
  Camera,
  Coins,
  Eye,
  Footprints,
  Heart,
  Shield,
  Sparkles,
  Swords,
  User,
} from 'lucide-react'
import type {
  ArmorPreviewMode,
  CharacterBuildState,
  CharacterPortraitRef,
} from '../../types/character'
import {
  ABILITY_LABELS,
  ABILITY_ORDER,
  ARMOR_MODE_LABELS,
  WEAPON_MASTERY_DESCRIPTIONS,
  computeCharacterSummary,
  formatSignedNumber,
} from '../../utils/characterCalculations'
import { computeSpellcastingSummary } from '../../utils/spellcastingHelpers'
import { CharacterPortrait } from '../shared/CharacterPortrait'
import { PortraitPickerModal } from './PortraitPickerModal'

interface CharacterSummaryPanelProps {
  state: CharacterBuildState
  onChangeName: (name: string) => void
  onChangeLevel: (level: number) => void
  onChangeArmorMode: (mode: ArmorPreviewMode) => void
  onChangePortrait: (portrait: CharacterPortraitRef | null) => void
}

/**
 * Sticky right-hand live summary panel showing calculated HP, Armor Class,
 * Proficiency Bonus, Saving Throws, Ability Modifiers, and proficiencies.
 */
export function CharacterSummaryPanel({
  state,
  onChangeName,
  onChangeLevel,
  onChangeArmorMode,
  onChangePortrait,
}: CharacterSummaryPanelProps) {
  const [isPortraitPickerOpen, setIsPortraitPickerOpen] = useState(false)
  const summary = computeCharacterSummary(state)
  const spellcasting = computeSpellcastingSummary(state, summary)

  const identityParts: string[] = []
  if (summary.species) {
    const size = state.speciesSize ?? summary.species.sizeOptions[0]
    const lineage = summary.species.lineages?.find(
      (l) => l.id === state.lineageId,
    )
    identityParts.push(
      lineage
        ? `${size} ${summary.species.name} (${lineage.name})`
        : `${size} ${summary.species.name}`,
    )
  }
  if (summary.background) {
    identityParts.push(summary.background.name)
  }
  if (summary.characterClass) {
    identityParts.push(
      summary.subclass
        ? `${summary.characterClass.name} ${summary.level} (${summary.subclass.name})`
        : `${summary.characterClass.name} ${summary.level}`,
    )
  }

  return (
    <aside
      aria-label="Live Character Summary"
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-black/20"
    >
      {/* Header: Name & Level */}
      <div className="space-y-3 border-b border-slate-800 pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-400 uppercase">
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Character Summary</span>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="character-level" className="text-xs text-slate-400">
              Level
            </label>
            <select
              id="character-level"
              value={state.level}
              onChange={(e) => onChangeLevel(Number(e.target.value))}
              className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-semibold text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              {[
                1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18,
                19, 20,
              ].map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsPortraitPickerOpen(true)}
            className="group relative shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            title="Choose or upload character portrait"
            aria-label="Choose or upload character portrait"
          >
            <CharacterPortrait
              portrait={state.portrait}
              name={state.name}
              sizeClass="h-14 w-14"
              className="transition-colors group-hover:border-amber-400/70"
            />
            <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-amber-400 shadow transition-colors group-hover:border-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950">
              <Camera className="h-3 w-3" aria-hidden="true" />
            </span>
          </button>

          <div className="min-w-0 flex-1 space-y-1.5">
            <input
              type="text"
              aria-label="Character Name"
              value={state.name}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="Character Name"
              className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-base font-semibold text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <PortraitPickerModal
          isOpen={isPortraitPickerOpen}
          characterName={state.name}
          portrait={state.portrait}
          onSelectPortrait={onChangePortrait}
          onClose={() => setIsPortraitPickerOpen(false)}
        />

        <p className="text-xs text-slate-400">
          {identityParts.length > 0
            ? identityParts.join(' • ')
            : 'Choose a Species, Background, and Class to begin'}
        </p>
      </div>

      {/* Core Vitals: HP, AC, Proficiency Bonus */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-rose-300">
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Max HP</span>
          </div>
          <div className="mt-1 text-2xl font-bold tracking-tight text-slate-100">
            {summary.hp.max ?? '—'}
          </div>
          <p className="mt-0.5 truncate text-[10px] text-slate-500" title={summary.hp.formula}>
            {summary.hp.formula}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-sky-300">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Armor Class</span>
          </div>
          <div className="mt-1 text-2xl font-bold tracking-tight text-slate-100">
            {summary.ac.value}
          </div>
          <p className="mt-0.5 truncate text-[10px] text-slate-500" title={summary.ac.formula}>
            {summary.ac.formula}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-amber-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Proficiency</span>
          </div>
          <div className="mt-1 text-2xl font-bold tracking-tight text-amber-400">
            {formatSignedNumber(summary.proficiencyBonus)}
          </div>
          <p className="mt-0.5 text-[10px] text-slate-500">
            Level {state.level} Bonus
          </p>
        </div>
      </div>

      {/* Armor Preview Selector & Movement/Senses */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-xs">
        <div className="flex items-center gap-3 text-slate-300">
          <span
            className="inline-flex items-center gap-1"
            title={summary.speedNote ?? undefined}
          >
            <Footprints className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            {summary.speed !== null ? `${summary.speed} ft.` : '—'}
            {summary.speedPenalty > 0 && (
              <span className="text-[10px] font-semibold text-rose-300">
                (-{summary.speedPenalty} ft.)
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1">
            <Eye className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            {summary.darkvision !== null
              ? summary.darkvision > 0
                ? `${summary.darkvision} ft.`
                : 'None'
              : '—'}
          </span>
        </div>

        {summary.ac.equippedArmorName || summary.ac.hasShield ? (
          <span className="inline-flex items-center gap-1 rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300">
            <Shield className="h-3 w-3" aria-hidden="true" />
            {[
              summary.ac.equippedArmorName,
              summary.ac.hasShield ? 'Shield (+2)' : null,
            ]
              .filter(Boolean)
              .join(' + ')}
          </span>
        ) : (
          summary.ac.availableModes.length > 1 && (
            <select
              aria-label="Armor Preview"
              value={summary.ac.activeMode}
              onChange={(e) =>
                onChangeArmorMode(e.target.value as ArmorPreviewMode)
              }
              className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 focus:border-amber-400 focus:outline-none"
            >
              {summary.ac.availableModes.map((mode) => (
                <option key={mode} value={mode}>
                  {ARMOR_MODE_LABELS[mode]}
                </option>
              ))}
            </select>
          )
        )}
      </div>

      {summary.ruleWarnings.length > 0 && (
        <div className="space-y-1">
          {summary.ruleWarnings.map((warning) => (
            <div
              key={warning}
              className="flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-300"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{warning}</span>
            </div>
          ))}
        </div>
      )}

      {/* Equipped Weapons & Attacks */}
      {(summary.equippedWeapons.length > 0 || state.gold > 0) && (
        <div className="space-y-2 border-t border-slate-800 pt-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-300 uppercase">
              <Swords className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>Attacks ({summary.equippedWeapons.length})</span>
            </h3>
            {state.gold > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                <Coins className="h-3 w-3" aria-hidden="true" />
                {state.gold} GP
              </span>
            )}
          </div>

          {summary.equippedWeapons.length > 0 && (
            <div className="space-y-1.5">
              {summary.equippedWeapons.map((weapon) => (
                <div
                  key={weapon.instanceId}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-100">
                        {weapon.name}
                      </span>
                      {summary.hasWeaponMastery && (
                        <span
                          title={WEAPON_MASTERY_DESCRIPTIONS[weapon.mastery]}
                          className="cursor-help rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300"
                        >
                          {weapon.mastery}
                        </span>
                      )}
                    </div>
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-bold text-amber-300">
                      {formatSignedNumber(weapon.attackBonus)} to hit
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{weapon.damageText}</span>
                    <span>
                      {weapon.abilityUsed}
                      {!weapon.proficient && ' • Not prof.'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Ability Modifiers & Scores */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
          Ability Modifiers
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {ABILITY_ORDER.map((ability) => {
            const detail = summary.abilities[ability]
            return (
              <div
                key={ability}
                className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-center"
              >
                <div className="text-[11px] font-semibold text-slate-400">
                  {ability}
                </div>
                <div className="mt-0.5 text-lg font-bold text-slate-100">
                  {formatSignedNumber(detail.modifier)}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  Score {detail.total}
                  {detail.boost > 0 && (
                    <span className="text-emerald-400"> (+{detail.boost})</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Saving Throws */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
          Saving Throws
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {ABILITY_ORDER.map((ability) => {
            const save = summary.savingThrows[ability]
            return (
              <div
                key={ability}
                className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-1.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      save.proficient
                        ? 'bg-amber-400'
                        : 'border border-slate-600 bg-transparent'
                    }`}
                    title={save.proficient ? 'Proficient' : 'Not proficient'}
                  />
                  <span
                    className={
                      save.proficient
                        ? 'font-medium text-slate-100'
                        : 'text-slate-400'
                    }
                  >
                    {ABILITY_LABELS[ability]}
                  </span>
                </div>
                <span
                  className={`font-semibold ${
                    save.proficient ? 'text-amber-300' : 'text-slate-300'
                  }`}
                >
                  {formatSignedNumber(save.bonus)}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Spellcasting Summary */}
      {spellcasting.hasSpellcasting && (
        <div className="space-y-2 border-t border-slate-800 pt-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <Sparkles
                className="h-3.5 w-3.5 text-amber-400"
                aria-hidden="true"
              />
              <span>Spellcasting ({spellcasting.spellcastingAbility})</span>
            </h3>
            <span className="text-[11px] text-slate-400">
              {(() => {
                const totalSlots = spellcasting.slotsBySpellLevel.reduce(
                  (sum, s) => sum + s.total,
                  0,
                )
                const availableSlots = spellcasting.slotsBySpellLevel.reduce(
                  (sum, s) => sum + s.available,
                  0,
                )
                return totalSlots > 0
                  ? `${availableSlots}/${totalSlots} Slots`
                  : '1 Free Cast'
              })()}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-md border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
              <p className="text-[10px] text-slate-400 uppercase">Save DC</p>
              <p className="text-sm font-bold text-amber-300">
                {spellcasting.spellSaveDC}
              </p>
            </div>
            <div className="rounded-md border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
              <p className="text-[10px] text-slate-400 uppercase">
                Spell Attack
              </p>
              <p className="text-sm font-bold text-amber-300">
                {spellcasting.spellAttackBonus !== null
                  ? formatSignedNumber(spellcasting.spellAttackBonus)
                  : '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Skills & Feats */}
      {(summary.skills.length > 0 || summary.feats.length > 0) && (
        <div className="space-y-3 border-t border-slate-800 pt-3">
          {summary.skills.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Skill Proficiencies ({summary.skills.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {summary.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {summary.feats.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Active Feats ({summary.feats.length})
              </h3>
              <div className="space-y-1">
                {summary.feats.map((feat) => (
                  <div
                    key={feat.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                      <Award
                        className="h-3 w-3 text-amber-400"
                        aria-hidden="true"
                      />
                      {feat.name}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {feat.sourceLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
