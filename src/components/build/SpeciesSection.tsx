import { Eye, Footprints, Sparkles } from 'lucide-react'
import {
  type SourceFilter,
  matchesSourceAndSearch,
  useGameData,
} from '../../data'
import type { CharacterBuildState } from '../../types/character'
import type { AbilityScore, SizeCategory, Species } from '../../types/dnd'
import { HomebrewBadge } from '../shared/HomebrewBadge'

interface SpeciesSectionProps {
  state: CharacterBuildState
  sourceFilter?: SourceFilter
  searchQuery?: string
  onSelectSpecies: (species: Species) => void
  onChangeSize: (size: SizeCategory) => void
  onChangeLineage: (lineageId: string) => void
  onChangeLineageAbility: (ability: AbilityScore) => void
  onChangeSpeciesSkill: (skill: string) => void
}

const ELF_KEEN_SENSES_SKILLS = ['Insight', 'Perception', 'Survival'] as const
const HUMAN_SKILLFUL_OPTIONS = [
  'Acrobatics',
  'Animal Handling',
  'Arcana',
  'Athletics',
  'Deception',
  'History',
  'Insight',
  'Intimidation',
  'Investigation',
  'Medicine',
  'Nature',
  'Perception',
  'Performance',
  'Persuasion',
  'Religion',
  'Sleight of Hand',
  'Stealth',
  'Survival',
] as const

const LINEAGE_SPELL_ABILITIES: readonly AbilityScore[] = ['INT', 'WIS', 'CHA']

/**
 * Step 1: Species selection, including size, Elven Lineage, and species skill choices.
 */
export function SpeciesSection({
  state,
  sourceFilter = 'all',
  searchQuery = '',
  onSelectSpecies,
  onChangeSize,
  onChangeLineage,
  onChangeLineageAbility,
  onChangeSpeciesSkill,
}: SpeciesSectionProps) {
  const { species: allSpecies } = useGameData()
  const filteredSpecies = allSpecies.filter((s) =>
    matchesSourceAndSearch(s, sourceFilter, searchQuery),
  )
  const selectedSpecies = allSpecies.find((s) => s.id === state.speciesId)

  return (
    <div className="space-y-5">
      {filteredSpecies.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-6 text-center text-xs text-slate-400">
          No species match the active source filter or search query.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredSpecies.map((species) => {
            const isSelected = species.id === state.speciesId
            return (
              <button
                key={species.id}
                type="button"
                onClick={() => onSelectSpecies(species)}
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
                        {species.name}
                      </h3>
                      <HomebrewBadge sourceTag={species.sourceTag} />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {species.creatureType} • {species.source}
                    </p>
                  </div>
                <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                  {species.sizeOptions.join(' / ')}
                </span>
              </div>

              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                {species.description}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Footprints className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  {species.speed} ft.
                </span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  {species.darkvision > 0
                    ? `Darkvision ${species.darkvision} ft.`
                    : 'No Darkvision'}
                </span>
              </div>
            </button>
          )
        })}
        </div>
      )}

      {selectedSpecies && (
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
              {selectedSpecies.name} Options &amp; Traits
            </h4>
            {selectedSpecies.sizeOptions.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Size:</span>
                <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
                  {selectedSpecies.sizeOptions.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => onChangeSize(size)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        (state.speciesSize ?? selectedSpecies.sizeOptions[0]) === size
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {selectedSpecies.lineages && selectedSpecies.lineages.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-200">
                  Elven Lineage
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">
                    Spellcasting Ability:
                  </span>
                  {LINEAGE_SPELL_ABILITIES.map((ability) => (
                    <button
                      key={ability}
                      type="button"
                      onClick={() => onChangeLineageAbility(ability)}
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        (state.lineageSpellAbility ?? 'INT') === ability
                          ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                          : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {ability}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {selectedSpecies.lineages.map((lineage) => {
                  const active = state.lineageId === lineage.id
                  return (
                    <button
                      key={lineage.id}
                      type="button"
                      onClick={() => onChangeLineage(lineage.id)}
                      className={`rounded-lg border p-3 text-left transition-colors ${
                        active
                          ? 'border-amber-500/60 bg-amber-500/10'
                          : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                        <Sparkles
                          className="h-3.5 w-3.5 text-amber-400"
                          aria-hidden="true"
                        />
                        {lineage.name}
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                        {lineage.level1Benefit}
                      </p>
                      <p className="mt-1.5 text-[10px] text-slate-500">
                        Lv 3: {lineage.level3Spell} • Lv 5: {lineage.level5Spell}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {selectedSpecies.id === 'elf' && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
              <span className="text-xs font-medium text-slate-200">
                Keen Senses Skill Proficiency
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ELF_KEEN_SENSES_SKILLS.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => onChangeSpeciesSkill(skill)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      state.speciesSkillChoice === skill
                        ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {skill}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedSpecies.id === 'human' && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
              <label
                htmlFor="human-skillful-select"
                className="text-xs font-medium text-slate-200"
              >
                Skillful (Choose 1 Skill Proficiency)
              </label>
              <select
                id="human-skillful-select"
                value={state.speciesSkillChoice ?? ''}
                onChange={(e) => onChangeSpeciesSkill(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              >
                <option value="">Select a skill...</option>
                {HUMAN_SKILLFUL_OPTIONS.map((skill) => (
                  <option key={skill} value={skill}>
                    {skill}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2 border-t border-slate-800/80 pt-3">
            {selectedSpecies.traits.map((trait) => (
              <div key={trait.name} className="text-xs leading-relaxed">
                <span className="font-semibold text-slate-200">
                  {trait.name}:{' '}
                </span>
                <span className="text-slate-400">{trait.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
