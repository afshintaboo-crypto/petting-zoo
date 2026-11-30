import { Award, BookOpen, Wrench } from 'lucide-react'
import {
  type SourceFilter,
  matchesSourceAndSearch,
  useGameData,
} from '../../data'
import type {
  BackgroundBoostMode,
  CharacterBuildState,
} from '../../types/character'
import type { AbilityScore, Background } from '../../types/dnd'
import { ABILITY_LABELS } from '../../utils/characterCalculations'
import { HomebrewBadge } from '../shared/HomebrewBadge'

interface BackgroundSectionProps {
  state: CharacterBuildState
  sourceFilter?: SourceFilter
  searchQuery?: string
  onSelectBackground: (background: Background) => void
  onChangeBoostMode: (mode: BackgroundBoostMode) => void
  onSelectBoostPlus2: (ability: AbilityScore) => void
  onSelectBoostPlus1: (ability: AbilityScore) => void
}

/**
 * Step 2: Background selection, 2024 Ability Score Boosts (+2/+1 or +1/+1/+1), and Origin Feat.
 */
export function BackgroundSection({
  state,
  sourceFilter = 'all',
  searchQuery = '',
  onSelectBackground,
  onChangeBoostMode,
  onSelectBoostPlus2,
  onSelectBoostPlus1,
}: BackgroundSectionProps) {
  const { backgrounds: allBackgrounds } = useGameData()
  const filteredBackgrounds = allBackgrounds.filter((bg) =>
    matchesSourceAndSearch(bg, sourceFilter, searchQuery),
  )
  const selectedBackground = allBackgrounds.find(
    (bg) => bg.id === state.backgroundId,
  )

  return (
    <div className="space-y-5">
      {filteredBackgrounds.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-6 text-center text-xs text-slate-400">
          No backgrounds match the active source filter or search query.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredBackgrounds.map((bg) => {
            const isSelected = bg.id === state.backgroundId
            return (
              <button
                key={bg.id}
                type="button"
                onClick={() => onSelectBackground(bg)}
                className={`flex flex-col rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                  isSelected
                    ? 'border-amber-500/70 bg-amber-500/10 shadow-sm shadow-amber-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-semibold text-slate-100">
                        {bg.name}
                      </h3>
                      <HomebrewBadge sourceTag={bg.sourceTag} />
                    </div>
                    <p className="text-[11px] text-slate-400">{bg.source}</p>
                  </div>
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                  {bg.abilityScoreBoost.choices.join(' / ')}
                </span>
              </div>

              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                {bg.description}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  {bg.originFeat.name}
                </span>
                <span className="text-slate-600">•</span>
                <span>{bg.skillProficiencies.join(', ')}</span>
              </div>
            </button>
          )
        })}
        </div>
      )}

      {selectedBackground && (
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
                  2024 Ability Score Boosts
                </h4>
                <p className="mt-0.5 text-xs text-slate-400">
                  Allowed abilities:{' '}
                  {selectedBackground.abilityScoreBoost.choices
                    .map((a) => ABILITY_LABELS[a])
                    .join(', ')}
                </p>
              </div>

              <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
                <button
                  type="button"
                  onClick={() => onChangeBoostMode('2-1')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    state.boostMode === '2-1'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  +2 / +1
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBoostMode('1-1-1')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    state.boostMode === '1-1-1'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  +1 to All Three
                </button>
              </div>
            </div>

            {state.boostMode === '2-1' ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                  <span className="text-[11px] font-medium text-slate-400">
                    Assign +2 Boost
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedBackground.abilityScoreBoost.choices.map(
                      (ability) => {
                        const isSelected = state.boostPlus2 === ability
                        return (
                          <button
                            key={ability}
                            type="button"
                            onClick={() => onSelectBoostPlus2(ability)}
                            className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              isSelected
                                ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {ability} +2
                          </button>
                        )
                      },
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                  <span className="text-[11px] font-medium text-slate-400">
                    Assign +1 Boost
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedBackground.abilityScoreBoost.choices.map(
                      (ability) => {
                        const isSelected = state.boostPlus1 === ability
                        const disabled = state.boostPlus2 === ability
                        return (
                          <button
                            key={ability}
                            type="button"
                            disabled={disabled}
                            onClick={() => onSelectBoostPlus1(ability)}
                            className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              disabled
                                ? 'cursor-not-allowed border-slate-800 bg-slate-950 text-slate-600'
                                : isSelected
                                  ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {ability} +1
                          </button>
                        )
                      },
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {selectedBackground.abilityScoreBoost.choices.map((ability) => (
                  <span
                    key={ability}
                    className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300"
                  >
                    {ABILITY_LABELS[ability]} ({ability}) +1
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span className="text-xs font-semibold text-slate-100">
                  Origin Feat: {selectedBackground.originFeat.name}
                </span>
              </div>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                {selectedBackground.originFeat.category}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {selectedBackground.originFeat.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-4 border-t border-slate-800/80 pt-3 text-xs text-slate-300">
            <div className="flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="text-slate-400">Skills:</span>
              <span>{selectedBackground.skillProficiencies.join(', ')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="text-slate-400">Tool:</span>
              <span>{selectedBackground.toolProficiency}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
