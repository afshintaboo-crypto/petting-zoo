import { AlertTriangle, Award, Check, Lock, Plus, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import {
  type SourceFilter,
  getBackgroundById,
  getClassById,
  matchesSourceAndSearch,
  useGameData,
} from '../../data'
import type { AsiSelection, CharacterBuildState } from '../../types/character'
import type { AbilityScore, FeatCategory } from '../../types/dnd'
import {
  ABILITY_ORDER,
  clampCharacterLevel,
  computeCharacterSummary,
  getAsiLevels,
} from '../../utils/characterCalculations'
import {
  evaluatePrerequisites,
  type PrerequisiteContext,
} from '../../utils/prerequisites'
import { HomebrewBadge } from '../shared/HomebrewBadge'

interface FeatsSectionProps {
  state: CharacterBuildState
  sourceFilter?: SourceFilter
  searchQuery?: string
  onSelectBonusOriginFeat: (featId: string) => void
  onToggleSelectedFeat: (featId: string) => void
  onChangeAsiSelection: (level: number, selection: AsiSelection) => void
}

/**
 * Step 5: Displays granted feats (Background Origin Feat, Fighter Fighting Style),
 * Human Versatile Origin feat selection, Level 4/8/12/16/19 ASI or Feat slots,
 * and optional bonus feats.
 */
export function FeatsSection({
  state,
  sourceFilter = 'all',
  searchQuery = '',
  onSelectBonusOriginFeat,
  onToggleSelectedFeat,
  onChangeAsiSelection,
}: FeatsSectionProps) {
  const { feats: allFeats } = useGameData()
  const originFeats = allFeats.filter((f) => f.category === 'Origin')
  const generalAndOriginFeats = allFeats.filter(
    (f) => f.category === 'General' || f.category === 'Origin',
  )
  const epicBoons = allFeats.filter((f) => f.category === 'Epic Boon')
  const [categoryFilter, setCategoryFilter] = useState<'All' | FeatCategory>(
    'All',
  )
  const background = state.backgroundId
    ? getBackgroundById(state.backgroundId)
    : undefined
  const selectedClass = state.classId ? getClassById(state.classId) : undefined
  const level = clampCharacterLevel(state.level)
  const asiLevels = getAsiLevels(selectedClass)
  const isHuman = state.speciesId === 'human'
  const summary = computeCharacterSummary(state)
  const hasSpellcasting =
    Boolean(selectedClass?.spellcasting) ||
    summary.feats.some((f) => f.id.startsWith('magic-initiate'))
  const abilityTotals = ABILITY_ORDER.reduce(
    (acc, ab) => {
      acc[ab] = summary.abilities[ab].total
      return acc
    },
    {} as Record<AbilityScore, number>,
  )
  const prereqContext: PrerequisiteContext = {
    level,
    abilities: abilityTotals,
    characterClass: selectedClass,
    hasSpellcasting,
  }

  const filteredFeats = allFeats.filter((feat) => {
    if (categoryFilter !== 'All' && feat.category !== categoryFilter) {
      return false
    }
    return matchesSourceAndSearch(feat, sourceFilter, searchQuery)
  })

  return (
    <div className="space-y-5">
      {background && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span className="text-xs font-semibold text-slate-100">
                {background.originFeat.name}
              </span>
            </div>
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
              Granted by {background.name}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {background.originFeat.description}
          </p>
        </div>
      )}

      {isHuman && (
        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <label
            htmlFor="human-versatile-feat"
            className="block text-xs font-semibold tracking-wider text-amber-400 uppercase"
          >
            Human Versatile: Bonus Origin Feat
          </label>
          <select
            id="human-versatile-feat"
            value={state.bonusOriginFeatId ?? ''}
            onChange={(e) => onSelectBonusOriginFeat(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
          >
            <option value="">Choose an Origin Feat (Skilled recommended)...</option>
            {originFeats.map((feat) => (
              <option key={feat.id} value={feat.id}>
                {feat.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Level-Up ASI & Feat Milestones */}
      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <h4 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
              Ability Score Improvements &amp; Level-Up Feats
            </h4>
          </div>
          <span className="text-[11px] text-slate-400">
            {asiLevels.filter((l) => l <= level).length} / {asiLevels.length}{' '}
            unlocked
          </span>
        </div>

        <div className="space-y-2.5">
          {asiLevels.map((asiLvl) => {
            const isUnlocked = level >= asiLvl
            const isEpicBoonLevel = asiLvl === 19
            const selection: AsiSelection = state.asiSelections?.[asiLvl] ?? {
              mode: 'asi',
              increases: {},
            }
            const totalPoints = Object.values(selection.increases ?? {}).reduce(
              (sum, val) => sum + (val ?? 0),
              0,
            )
            const featChoices = isEpicBoonLevel
              ? [...epicBoons, ...generalAndOriginFeats]
              : generalAndOriginFeats

            return (
              <div
                key={asiLvl}
                className={`rounded-lg border p-3 ${
                  isUnlocked
                    ? 'border-slate-700 bg-slate-900/70'
                    : 'border-slate-800/70 bg-slate-950/40 opacity-60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                      Level {asiLvl}
                    </span>
                    <span className="text-xs font-medium text-slate-200">
                      {isEpicBoonLevel
                        ? 'Epic Boon or ASI'
                        : 'Ability Score Improvement or Feat'}
                    </span>
                  </div>

                  {!isUnlocked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      Unlocks at Level {asiLvl}
                    </span>
                  ) : (
                    <div className="flex rounded-md border border-slate-700 bg-slate-950 p-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeAsiSelection(asiLvl, {
                            mode: 'asi',
                            increases: selection.increases ?? {},
                          })
                        }
                        className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                          selection.mode === 'asi'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        +2 / +1+1 ASI
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeAsiSelection(asiLvl, {
                            mode: 'feat',
                            featId: selection.featId ?? '',
                          })
                        }
                        className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                          selection.mode === 'feat'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {isEpicBoonLevel ? 'Epic Boon / Feat' : 'General Feat'}
                      </button>
                    </div>
                  )}
                </div>

                {isUnlocked && selection.mode === 'asi' && (
                  <div className="mt-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Distribute up to 2 points (max 20 per score)</span>
                      <span
                        className={
                          totalPoints === 2
                            ? 'font-semibold text-emerald-400'
                            : 'text-amber-300'
                        }
                      >
                        {totalPoints} / 2 pts
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                      {ABILITY_ORDER.map((ab: AbilityScore) => {
                        const val = selection.increases?.[ab] ?? 0
                        const canAdd =
                          val < 2 &&
                          totalPoints < 2 &&
                          summary.abilities[ab].total < 20
                        const canSub = val > 0
                        return (
                          <div
                            key={ab}
                            className="flex flex-col items-center rounded border border-slate-800 bg-slate-950/80 px-2 py-1.5"
                          >
                            <span className="text-[10px] font-semibold text-slate-400">
                              {ab}
                            </span>
                            <div className="mt-1 flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={!canSub}
                                onClick={() =>
                                  onChangeAsiSelection(asiLvl, {
                                    mode: 'asi',
                                    increases: {
                                      ...selection.increases,
                                      [ab]: Math.max(0, val - 1),
                                    },
                                  })
                                }
                                className="h-5 w-5 rounded border border-slate-700 bg-slate-900 text-xs text-slate-200 disabled:opacity-35"
                              >
                                -
                              </button>
                              <span className="w-4 text-center text-xs font-bold text-amber-300">
                                +{val}
                              </span>
                              <button
                                type="button"
                                disabled={!canAdd}
                                onClick={() =>
                                  onChangeAsiSelection(asiLvl, {
                                    mode: 'asi',
                                    increases: {
                                      ...selection.increases,
                                      [ab]: Math.min(2, val + 1),
                                    },
                                  })
                                }
                                className="h-5 w-5 rounded border border-slate-700 bg-slate-900 text-xs text-slate-200 disabled:opacity-35"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {isUnlocked && selection.mode === 'feat' && (
                  <div className="mt-2.5 space-y-1.5">
                    <select
                      aria-label={`Level ${asiLvl} Feat`}
                      value={selection.featId ?? ''}
                      onChange={(e) =>
                        onChangeAsiSelection(asiLvl, {
                          mode: 'feat',
                          featId: e.target.value || null,
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                    >
                      <option value="">
                        {isEpicBoonLevel
                          ? 'Choose an Epic Boon or Feat...'
                          : 'Choose a General or Origin Feat...'}
                      </option>
                      {featChoices.map((feat) => {
                        const evalResult = evaluatePrerequisites(
                          feat.prerequisites,
                          prereqContext,
                        )
                        return (
                          <option key={feat.id} value={feat.id}>
                            {feat.name} ({feat.category})
                            {!evalResult.met ? ` — ${evalResult.label}` : ''}
                          </option>
                        )
                      })}
                    </select>
                    {(() => {
                      const chosenFeat = selection.featId
                        ? featChoices.find((f) => f.id === selection.featId)
                        : undefined
                      const chosenEval = chosenFeat
                        ? evaluatePrerequisites(
                            chosenFeat.prerequisites,
                            prereqContext,
                          )
                        : null
                      if (!chosenEval || chosenEval.met) return null
                      return (
                        <div className="flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-300">
                          <AlertTriangle
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Unmet prerequisite: {chosenEval.label}</span>
                        </div>
                      )
                    })()}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
            Browse &amp; Add Additional Feats
          </h4>
          <div className="flex flex-wrap rounded-lg border border-slate-800 bg-slate-950 p-0.5">
            {(
              ['All', 'Origin', 'General', 'Fighting Style', 'Epic Boon'] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  categoryFilter === cat
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {filteredFeats.map((feat) => {
            const isGrantedByBg = background?.originFeat.id === feat.id
            const isGrantedByHuman = isHuman && state.bonusOriginFeatId === feat.id
            const isGrantedByStyle = state.fightingStyleFeatId === feat.id
            const isSelected = state.selectedFeatIds.includes(feat.id)
            const isActive =
              isGrantedByBg || isGrantedByHuman || isGrantedByStyle || isSelected
            const prereqEval = evaluatePrerequisites(
              feat.prerequisites,
              prereqContext,
            )

            return (
              <div
                key={feat.id}
                className={`flex flex-col justify-between rounded-xl border p-3.5 transition-colors ${
                  isActive
                    ? 'border-amber-500/50 bg-amber-500/10'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h5 className="text-xs font-semibold text-slate-100">
                        {feat.name}
                      </h5>
                      <HomebrewBadge sourceTag={feat.sourceTag} />
                    </div>
                    <span className="shrink-0 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-400">
                      {feat.category}
                    </span>
                  </div>
                  {!prereqEval.met && (
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{prereqEval.label}</span>
                    </div>
                  )}
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                    {feat.description}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-end border-t border-slate-800/70 pt-2">
                  {isGrantedByBg || isGrantedByHuman || isGrantedByStyle ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Granted
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleSelectedFeat(feat.id)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        isSelected
                          ? 'border-amber-500/60 bg-amber-500/20 text-amber-300'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Added
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          Add Feat
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
