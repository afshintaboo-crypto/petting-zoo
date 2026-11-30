import { useState, type Dispatch, type SetStateAction } from 'react'
import { Download, Printer, ShieldAlert, Sparkles } from 'lucide-react'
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
import { downloadCharacterSheetPdf } from '../../utils/pdfExport'
import {
  computeSpellcastingSummary,
  formatSpellComponents,
} from '../../utils/spellcastingHelpers'
import { CharacterPortrait } from '../shared/CharacterPortrait'

interface SheetWorkspaceProps {
  state: CharacterBuildState
  onChangeState: Dispatch<SetStateAction<CharacterBuildState>>
}

/**
 * Clean, printable D&D 2024 character sheet displaying all computed stats,
 * proficiencies, attacks with Weapon Mastery, features, equipment, and spells.
 */
export function SheetWorkspace({ state, onChangeState }: SheetWorkspaceProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const summary = computeCharacterSummary(state)
  const spellcasting = computeSpellcastingSummary(state, summary)

  const preparedCantrips = state.preparedCantripIds
    .map((id) => getSpellById(id))
    .filter((spell): spell is Spell => Boolean(spell))

  const preparedLeveledSpells = state.preparedSpellIds
    .map((id) => getSpellById(id))
    .filter((spell): spell is Spell => Boolean(spell && spell.level >= 1))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))

  const activeLineage = summary.species?.lineages?.find(
    (l) => l.id === state.lineageId,
  )

  const speciesLabel = summary.species
    ? activeLineage
      ? `${state.speciesSize ?? summary.species.sizeOptions[0]} ${summary.species.name} (${activeLineage.name})`
      : `${state.speciesSize ?? summary.species.sizeOptions[0]} ${summary.species.name}`
    : 'No Species'

  const classLabel = summary.characterClass
    ? summary.subclass
      ? `${summary.characterClass.name} ${summary.level} (${summary.subclass.name})`
      : `${summary.characterClass.name} ${summary.level}`
    : `Level ${summary.level} Adventurer`

  const unlockedClassFeatures = summary.unlockedClassFeatures

  const hitDiceText = summary.characterClass
    ? `${state.level}d${summary.characterClass.hitDie}`
    : '—'

  const handleToggleInspiration = () => {
    onChangeState((prev) => ({
      ...prev,
      heroicInspiration: !prev.heroicInspiration,
    }))
  }

  const handleExportPdf = async () => {
    setIsExporting(true)
    setExportError(null)
    try {
      await downloadCharacterSheetPdf(state)
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Failed to generate PDF.',
      )
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <section
      id="panel-sheet"
      role="tabpanel"
      aria-labelledby="tab-sheet"
      className="space-y-5"
    >
      {/* Screen-only Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/80 px-5 py-4 print:hidden">
        <div>
          <h1 className="text-lg font-semibold text-slate-100">
            D&amp;D 2024 Character Sheet
          </h1>
          <p className="text-xs text-slate-400">
            Print-ready sheet for {state.name.trim() || 'Unnamed Adventurer'} (
            {classLabel})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print Sheet</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExporting}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{isExporting ? 'Generating PDF…' : 'Export to PDF'}</span>
          </button>
        </div>
      </div>

      {exportError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 print:hidden"
        >
          {exportError}
        </div>
      )}

      {/* Printable Character Sheet Paper */}
      <article className="mx-auto max-w-[1040px] rounded-xl border border-slate-300 bg-white p-6 text-slate-900 shadow-2xl shadow-black/40 sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        {/* Sheet Header Banner */}
        <header className="flex flex-col justify-between gap-4 border-b-2 border-slate-900 pb-4 sm:flex-row sm:items-end print:flex-row print:items-end">
          <div className="flex items-center gap-4">
            <CharacterPortrait
              portrait={state.portrait}
              name={state.name}
              sizeClass="h-16 w-16"
              variant="print"
            />
            <div className="space-y-1">
              <p className="text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase">
                Dungeons &amp; Dragons 2024 • Character Sheet
              </p>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                {state.name.trim() || 'Unnamed Adventurer'}
              </h2>
              <p className="text-sm font-medium text-slate-700">
                {classLabel} &bull; {speciesLabel} &bull;{' '}
                {summary.background?.name ?? 'No Background'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-center">
              <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                Proficiency
              </div>
              <div className="text-lg font-extrabold text-slate-900">
                {formatSignedNumber(summary.proficiencyBonus)}
              </div>
            </div>

            <div className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-center">
              <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                Hit Dice
              </div>
              <div className="text-lg font-extrabold text-slate-900">
                {hitDiceText}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border-2 border-slate-800 bg-amber-50/70 px-3.5 py-2 select-none">
              <input
                type="checkbox"
                checked={state.heroicInspiration}
                onChange={handleToggleInspiration}
                className="h-4 w-4 rounded border-slate-700 accent-amber-600"
              />
              <div>
                <div className="text-xs font-bold tracking-wide text-slate-900 uppercase">
                  Heroic Inspiration
                </div>
                <div className="text-[10px] text-slate-600">
                  {state.heroicInspiration ? 'Active' : 'Unused'}
                </div>
              </div>
            </label>
          </div>
        </header>

        {/* Main Sheet Grid */}
        <div className="mt-5 grid gap-5 lg:grid-cols-12 print:grid-cols-12">
          {/* Left Column: Abilities, Saving Throws, Skills */}
          <div className="min-w-0 space-y-5 lg:col-span-4 print:col-span-4">
            {/* Ability Scores */}
            <section aria-label="Ability Scores">
              <h3 className="mb-2 border-b border-slate-300 pb-1 text-xs font-bold tracking-wider text-slate-700 uppercase">
                Ability Scores
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 print:grid-cols-3">
                {ABILITY_ORDER.map((ability) => {
                  const detail = summary.abilities[ability]
                  return (
                    <div
                      key={ability}
                      className="flex flex-col items-center rounded-lg border border-slate-300 bg-slate-50/70 px-2 py-2.5 text-center"
                    >
                      <span className="text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                        {ABILITY_LABELS[ability]}
                      </span>
                      <span className="mt-0.5 text-2xl font-extrabold text-slate-900">
                        {formatSignedNumber(detail.modifier)}
                      </span>
                      <span className="mt-1 rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-bold text-slate-800">
                        {detail.total}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>

            {/* Saving Throws */}
            <section
              aria-label="Saving Throws"
              className="rounded-lg border border-slate-300 p-3"
            >
              <h3 className="mb-2 border-b border-slate-200 pb-1 text-xs font-bold tracking-wider text-slate-700 uppercase">
                Saving Throws
              </h3>
              <ul className="space-y-1.5">
                {ABILITY_ORDER.map((ability) => {
                  const save = summary.savingThrows[ability]
                  return (
                    <li
                      key={ability}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          aria-label={
                            save.proficient ? 'Proficient' : 'Not proficient'
                          }
                          className={`inline-block h-2.5 w-2.5 rounded-full border ${
                            save.proficient
                              ? 'border-slate-900 bg-slate-900'
                              : 'border-slate-400 bg-white'
                          }`}
                        />
                        <span
                          className={
                            save.proficient
                              ? 'font-semibold text-slate-900'
                              : 'text-slate-700'
                          }
                        >
                          {ABILITY_LABELS[ability]}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-slate-900">
                        {formatSignedNumber(save.bonus)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>

            {/* Skills */}
            <section
              aria-label="Skills"
              className="rounded-lg border border-slate-300 p-3"
            >
              <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-1">
                <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
                  Skills
                </h3>
                <span className="text-[10px] font-medium text-slate-500">
                  ● Proficient
                </span>
              </div>
              <ul className="space-y-1">
                {summary.skillDetails.map((skill) => (
                  <li
                    key={skill.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        aria-label={
                          skill.proficient ? 'Proficient' : 'Not proficient'
                        }
                        className={`inline-block h-2.5 w-2.5 rounded-full border ${
                          skill.proficient
                            ? 'border-slate-900 bg-slate-900'
                            : 'border-slate-400 bg-white'
                        }`}
                      />
                      <span
                        className={
                          skill.proficient
                            ? 'font-semibold text-slate-900'
                            : 'text-slate-700'
                        }
                      >
                        {skill.name}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        ({skill.ability})
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-900">
                      {formatSignedNumber(skill.bonus)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2 text-xs">
                <span className="font-bold tracking-wide text-slate-700 uppercase">
                  Passive Perception
                </span>
                <span className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono font-bold text-slate-900">
                  {summary.passivePerception}
                </span>
              </div>
            </section>
          </div>

          {/* Right/Main Column: Combat, Weapons, Spells, Features, Equipment */}
          <div className="min-w-0 space-y-5 lg:col-span-8 print:col-span-8">
            {/* Combat Vitals */}
            <section aria-label="Combat Vitals">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 print:grid-cols-4">
                <div className="rounded-lg border-2 border-slate-800 bg-slate-50 p-3 text-center">
                  <div className="text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                    Armor Class
                  </div>
                  <div className="mt-0.5 text-3xl font-extrabold text-slate-900">
                    {summary.ac.value}
                  </div>
                  <div className="mt-1 text-[10px] leading-tight text-slate-600">
                    {summary.ac.formula}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-300 bg-slate-50 p-3 text-center">
                  <div className="text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                    Initiative
                  </div>
                  <div className="mt-0.5 text-3xl font-extrabold text-slate-900">
                    {formatSignedNumber(summary.initiative.value)}
                  </div>
                  <div className="mt-1 text-[10px] leading-tight text-slate-600">
                    {summary.initiative.formula}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-300 bg-slate-50 p-3 text-center">
                  <div className="text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                    Speed
                  </div>
                  <div className="mt-0.5 text-3xl font-extrabold text-slate-900">
                    {summary.speed !== null ? `${summary.speed} ft.` : '—'}
                  </div>
                  <div className="mt-1 text-[10px] leading-tight text-slate-600">
                    {summary.speedNote
                      ? summary.speedNote
                      : summary.darkvision
                        ? `Darkvision ${summary.darkvision} ft.`
                        : 'Normal Vision'}
                  </div>
                </div>

                <div className="rounded-lg border-2 border-slate-800 bg-slate-50 p-3 text-center">
                  <div className="text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                    Max Hit Points
                  </div>
                  <div className="mt-0.5 text-3xl font-extrabold text-slate-900">
                    {summary.hp.max ?? '—'}
                  </div>
                  <div className="mt-1 text-[10px] leading-tight text-slate-600">
                    {summary.hp.formula}
                  </div>
                </div>
              </div>

              {summary.ruleWarnings.length > 0 && (
                <div className="mt-2 space-y-1">
                  {summary.ruleWarnings.map((warning) => (
                    <div
                      key={warning}
                      className="flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-900"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{warning}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Weapon Attacks & Weapon Mastery */}
            <section
              aria-label="Weapon Attacks"
              className="rounded-lg border border-slate-300 p-3.5"
            >
              <h3 className="mb-2.5 border-b border-slate-200 pb-1 text-xs font-bold tracking-wider text-slate-700 uppercase">
                {summary.hasWeaponMastery
                  ? 'Weapon Attacks & Mastery'
                  : 'Weapon Attacks'}
              </h3>

              {summary.equippedWeapons.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No weapons equipped. Equip weapons in the Equipment tab to
                  display attack rolls
                  {summary.hasWeaponMastery
                    ? ' and Weapon Mastery properties'
                    : ''}
                  .
                </p>
              ) : (
                <div className="space-y-2.5">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                          <th className="py-1.5 pr-3">Weapon</th>
                          <th className="px-2 py-1.5">Atk Bonus</th>
                          <th className="px-2 py-1.5">Damage</th>
                          {summary.hasWeaponMastery && (
                            <th className="px-2 py-1.5">Mastery</th>
                          )}
                          <th className="py-1.5 pl-2">Properties</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {summary.equippedWeapons.map((weapon) => (
                          <tr key={weapon.instanceId}>
                            <td className="py-2 pr-3 font-semibold text-slate-900">
                              {weapon.name}
                              {!weapon.proficient && (
                                <span className="ml-1 text-[10px] font-normal text-amber-700">
                                  (Not Prof.)
                                </span>
                              )}
                            </td>
                            <td className="px-2 py-2 font-mono font-bold text-slate-900">
                              {formatSignedNumber(weapon.attackBonus)}
                            </td>
                            <td className="px-2 py-2 font-medium text-slate-800">
                              {weapon.damageText}
                            </td>
                            {summary.hasWeaponMastery && (
                              <td className="px-2 py-2">
                                <span className="inline-block rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                  {weapon.mastery}
                                </span>
                              </td>
                            )}
                            <td className="py-2 pl-2 text-[11px] text-slate-600">
                              {[
                                ...weapon.properties,
                                ...(weapon.range
                                  ? [`Range ${weapon.range}`]
                                  : []),
                              ].join(', ') || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Unique Weapon Mastery Reference */}
                  {summary.hasWeaponMastery && (
                    <div className="rounded-md bg-slate-50 p-2.5 text-[11px] text-slate-700">
                      <div className="mb-1 font-bold text-slate-800">
                        Active Weapon Masteries
                      </div>
                      <ul className="space-y-1">
                        {Array.from(
                          new Set(
                            summary.equippedWeapons.map((w) => w.mastery),
                          ),
                        ).map((mastery) => (
                          <li key={mastery}>
                            <span className="font-semibold text-slate-900">
                              {mastery}:
                            </span>{' '}
                            {WEAPON_MASTERY_DESCRIPTIONS[mastery]}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Prepared Spells */}
            {(spellcasting.hasSpellcasting ||
              preparedCantrips.length > 0 ||
              preparedLeveledSpells.length > 0) && (
              <section
                aria-label="Prepared Spells"
                className="rounded-lg border border-slate-300 p-3.5"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles
                      className="h-3.5 w-3.5 text-amber-700"
                      aria-hidden="true"
                    />
                    <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Prepared Spells
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span>
                      <strong className="text-slate-600">Ability:</strong>{' '}
                      <span className="font-bold text-slate-900">
                        {spellcasting.spellcastingAbility ?? '—'}
                      </span>
                    </span>
                    <span>
                      <strong className="text-slate-600">Save DC:</strong>{' '}
                      <span className="font-bold text-slate-900">
                        {spellcasting.spellSaveDC ?? '—'}
                      </span>
                    </span>
                    <span>
                      <strong className="text-slate-600">Atk Bonus:</strong>{' '}
                      <span className="font-bold text-slate-900">
                        {spellcasting.spellAttackBonus !== null
                          ? formatSignedNumber(spellcasting.spellAttackBonus)
                          : '—'}
                      </span>
                    </span>
                    {spellcasting.slotsBySpellLevel.map((slotTier) => (
                      <span key={slotTier.spellLevel}>
                        <strong className="text-slate-600">
                          Lv. {slotTier.spellLevel}:
                        </strong>{' '}
                        <span className="font-bold text-slate-900">
                          {slotTier.available}/{slotTier.total}
                        </span>
                      </span>
                    ))}
                    {spellcasting.hasMagicInitiateFreeCast && (
                      <span className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        Magic Initiate Free Cast:{' '}
                        {spellcasting.magicInitiateFreeCastUsed
                          ? 'Used'
                          : 'Ready'}
                      </span>
                    )}
                  </div>
                </div>

                {preparedCantrips.length === 0 &&
                preparedLeveledSpells.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No spells prepared yet. Prepare cantrips and spells in the
                    Magic tab.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 print:grid-cols-2">
                    <div>
                      <h4 className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                        Cantrips ({preparedCantrips.length})
                      </h4>
                      {preparedCantrips.length === 0 ? (
                        <p className="text-xs text-slate-400">None prepared</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {preparedCantrips.map((spell) => (
                            <li
                              key={spell.id}
                              className="rounded border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-900">
                                  {spell.name}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  {spell.school}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-600">
                                {spell.castingTime} &bull; {spell.range} &bull;{' '}
                                {formatSpellComponents(spell)}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <h4 className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                        Prepared Spells ({preparedLeveledSpells.length})
                      </h4>
                      {preparedLeveledSpells.length === 0 ? (
                        <p className="text-xs text-slate-400">None prepared</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {preparedLeveledSpells.map((spell) => (
                            <li
                              key={spell.id}
                              className="rounded border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-900">
                                  {spell.name}
                                  {spell.concentration ? ' (C)' : ''}
                                  {spell.ritual ? ' (R)' : ''}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  Lv. {spell.level} &bull; {spell.school}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-600">
                                {spell.castingTime} &bull; {spell.range} &bull;{' '}
                                {formatSpellComponents(spell)}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Features & Equipment Two-Column Row */}
            <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
              {/* Features & Traits */}
              <section
                aria-label="Features and Traits"
                className="rounded-lg border border-slate-300 p-3.5"
              >
                <h3 className="mb-2.5 border-b border-slate-200 pb-1 text-xs font-bold tracking-wider text-slate-700 uppercase">
                  Class, Species &amp; Feat Features
                </h3>

                <div className="space-y-3 text-xs">
                  {/* Class Features */}
                  <div>
                    <h4 className="mb-1 text-[11px] font-bold text-slate-600 uppercase">
                      Class Features
                    </h4>
                    {unlockedClassFeatures.length === 0 ? (
                      <p className="text-slate-400">No class selected</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {unlockedClassFeatures.map((feature) => (
                          <li key={`${feature.source}-${feature.level}-${feature.name}`}>
                            <span className="font-semibold text-slate-900">
                              {feature.name} (
                              {feature.source === 'Subclass'
                                ? `${summary.subclass?.name ?? 'Subclass'} `
                                : ''}
                              Lv. {feature.level}):
                            </span>{' '}
                            <span className="text-slate-700">
                              {feature.description}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Species Traits */}
                  <div>
                    <h4 className="mb-1 text-[11px] font-bold text-slate-600 uppercase">
                      Species Traits
                    </h4>
                    {!summary.species ? (
                      <p className="text-slate-400">No species selected</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {summary.species.traits.map((trait) => (
                          <li key={trait.name}>
                            <span className="font-semibold text-slate-900">
                              {trait.name}:
                            </span>{' '}
                            <span className="text-slate-700">
                              {trait.description}
                            </span>
                          </li>
                        ))}
                        {activeLineage && (
                          <li>
                            <span className="font-semibold text-slate-900">
                              {activeLineage.name} Lineage:
                            </span>{' '}
                            <span className="text-slate-700">
                              {activeLineage.level1Benefit}
                              {state.level >= 3
                                ? ` Level 3 Spell: ${activeLineage.level3Spell}.`
                                : ''}
                              {state.level >= 5
                                ? ` Level 5 Spell: ${activeLineage.level5Spell}.`
                                : ''}
                            </span>
                          </li>
                        )}
                      </ul>
                    )}
                  </div>

                  {/* Feats */}
                  <div>
                    <h4 className="mb-1 text-[11px] font-bold text-slate-600 uppercase">
                      Origin &amp; Other Feats
                    </h4>
                    {summary.feats.length === 0 ? (
                      <p className="text-slate-400">No feats active</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {summary.feats.map((feat) => (
                          <li key={feat.id}>
                            <span className="font-semibold text-slate-900">
                              {feat.name}
                            </span>{' '}
                            <span className="text-[10px] text-slate-500">
                              [{feat.sourceLabel}]
                            </span>
                            : <span className="text-slate-700">{feat.description}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>

              {/* Equipment & Proficiencies */}
              <section
                aria-label="Equipment and Proficiencies"
                className="rounded-lg border border-slate-300 p-3.5"
              >
                <div className="mb-2.5 flex items-center justify-between border-b border-slate-200 pb-1">
                  <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
                    Equipment &amp; Proficiencies
                  </h3>
                  <span className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-900">
                    {state.gold} gp
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  {/* Proficiencies */}
                  <div className="space-y-1 rounded bg-slate-50 p-2 text-[11px] text-slate-700">
                    <div>
                      <span className="font-semibold text-slate-900">
                        Armor:
                      </span>{' '}
                      {summary.characterClass?.armorTraining.join(', ') || 'None'}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900">
                        Weapons:
                      </span>{' '}
                      {summary.characterClass?.weaponProficiencies.join(', ') ||
                        'None'}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900">
                        Tools:
                      </span>{' '}
                      {summary.background?.toolProficiency ?? 'None'}
                    </div>
                  </div>

                  {/* Inventory List */}
                  {(() => {
                    const groupedInventory = state.inventory.reduce<
                      Array<{
                        key: string
                        name: string
                        category: string
                        equipped: boolean
                        quantity: number
                      }>
                    >((acc, entry) => {
                      const key = `${entry.name.toLowerCase()}::${entry.category}::${entry.equipped}`
                      const existing = acc.find((item) => item.key === key)
                      if (existing) {
                        existing.quantity += entry.quantity
                      } else {
                        acc.push({
                          key,
                          name: entry.name,
                          category: entry.category,
                          equipped: entry.equipped,
                          quantity: entry.quantity,
                        })
                      }
                      return acc
                    }, [])

                    return (
                      <div>
                        <h4 className="mb-1 text-[11px] font-bold text-slate-600 uppercase">
                          Inventory ({groupedInventory.length})
                        </h4>
                        {groupedInventory.length === 0 ? (
                          <p className="text-slate-400">
                            No equipment in inventory. Add items in the Equipment
                            tab.
                          </p>
                        ) : (
                          <ul className="divide-y divide-slate-100">
                            {groupedInventory.map((entry) => (
                              <li
                                key={entry.key}
                                className="flex items-center justify-between gap-2 py-1"
                              >
                                <div className="flex items-center gap-1.5">
                                  <span className="font-medium text-slate-900">
                                    {entry.name}
                                  </span>
                                  {entry.quantity > 1 && (
                                    <span className="text-[11px] text-slate-500">
                                      &times;{entry.quantity}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {entry.equipped && (
                                    <span className="rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                                      Equipped
                                    </span>
                                  )}
                                  <span className="text-[10px] text-slate-400 capitalize">
                                    {entry.category}
                                  </span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )
                  })()}
                </div>
              </section>
            </div>
          </div>
        </div>
      </article>
    </section>
  )
}
