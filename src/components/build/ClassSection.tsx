import { Heart, Lock, Shield, Sparkles, Swords } from 'lucide-react'
import {
  type SourceFilter,
  matchesSourceAndSearch,
  useGameData,
} from '../../data'
import type { CharacterBuildState } from '../../types/character'
import type { CharacterClass } from '../../types/dnd'
import {
  SUBCLASS_UNLOCK_LEVEL,
  clampCharacterLevel,
} from '../../utils/characterCalculations'
import { HomebrewBadge } from '../shared/HomebrewBadge'

interface ClassSectionProps {
  state: CharacterBuildState
  sourceFilter?: SourceFilter
  searchQuery?: string
  onSelectClass: (characterClass: CharacterClass) => void
  onSelectSubclass: (subclassId: string) => void
  onToggleClassSkill: (skill: string) => void
  onSelectFightingStyle: (featId: string) => void
}

/**
 * Step 3: Class selection, Subclass (Level 3+), skill proficiencies, Fighting Style (Fighter), and unlocked features.
 */
export function ClassSection({
  state,
  sourceFilter = 'all',
  searchQuery = '',
  onSelectClass,
  onSelectSubclass,
  onToggleClassSkill,
  onSelectFightingStyle,
}: ClassSectionProps) {
  const { classes: allClasses, feats: allFeats } = useGameData()
  const filteredClasses = allClasses.filter((cls) =>
    matchesSourceAndSearch(cls, sourceFilter, searchQuery),
  )
  const fightingStyleFeats = allFeats.filter(
    (feat) =>
      feat.category === 'Fighting Style' &&
      matchesSourceAndSearch(feat, sourceFilter, ''),
  )
  const selectedClass = allClasses.find((c) => c.id === state.classId)
  const level = clampCharacterLevel(state.level)
  const isSubclassUnlocked = level >= SUBCLASS_UNLOCK_LEVEL
  const selectedSubclass = isSubclassUnlocked
    ? selectedClass?.subclasses?.find((s) => s.id === state.subclassId)
    : undefined

  return (
    <div className="space-y-5">
      {filteredClasses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-6 text-center text-xs text-slate-400">
          No classes match the active source filter or search query.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredClasses.map((cls) => {
            const isSelected = cls.id === state.classId
            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => onSelectClass(cls)}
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
                        {cls.name}
                      </h3>
                      <HomebrewBadge sourceTag={cls.sourceTag} />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Primary: {cls.primaryAbilities.join(' / ')}
                    </p>
                  </div>
                <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                  <Heart className="h-3 w-3" aria-hidden="true" />d{cls.hitDie}
                </span>
              </div>

              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                {cls.description}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Shield className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  Saves: {cls.savingThrowProficiencies.join(', ')}
                </span>
                {cls.spellcasting && (
                  <span className="inline-flex items-center gap-1 text-indigo-300">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {cls.spellcasting.ability} Caster
                  </span>
                )}
              </div>
            </button>
          )
        })}
        </div>
      )}

      {selectedClass && (
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <div className="flex items-center gap-1.5 font-medium text-slate-200">
                <Shield className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                Armor Training
              </div>
              <p className="mt-1 text-slate-400">
                {selectedClass.armorTraining.length > 0
                  ? selectedClass.armorTraining.join(', ')
                  : 'None'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <div className="flex items-center gap-1.5 font-medium text-slate-200">
                <Swords className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                Weapon Proficiencies
              </div>
              <p className="mt-1 text-slate-400">
                {selectedClass.weaponProficiencies.join(', ')}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
                Class Skill Proficiencies
              </span>
              <span className="text-xs text-slate-400">
                {state.classSkills.length} / {selectedClass.skillChoices.count}{' '}
                selected
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {selectedClass.skillChoices.options.map((skill) => {
                const isSelected = state.classSkills.includes(skill)
                const atLimit =
                  !isSelected &&
                  state.classSkills.length >= selectedClass.skillChoices.count

                return (
                  <button
                    key={skill}
                    type="button"
                    disabled={atLimit}
                    onClick={() => onToggleClassSkill(skill)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-amber-500/70 bg-amber-500/20 text-amber-300'
                        : atLimit
                          ? 'cursor-not-allowed border-slate-800 bg-slate-950 text-slate-600'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {skill}
                  </button>
                )
              })}
            </div>
          </div>

          {selectedClass.subclasses && selectedClass.subclasses.length > 0 && (
            <div className="space-y-2 border-t border-slate-800/80 pt-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="class-subclass-select"
                  className="text-xs font-semibold tracking-wider text-amber-400 uppercase"
                >
                  Subclass (Level 3+)
                </label>
                {!isSubclassUnlocked && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Unlocks at Level {SUBCLASS_UNLOCK_LEVEL}
                  </span>
                )}
              </div>

              {isSubclassUnlocked ? (
                <div className="space-y-2">
                  <select
                    id="class-subclass-select"
                    value={state.subclassId ?? ''}
                    onChange={(e) => onSelectSubclass(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    <option value="">Choose a Subclass...</option>
                    {selectedClass.subclasses.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                  {selectedSubclass && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-200">
                          {selectedSubclass.name}
                        </span>
                        <HomebrewBadge sourceTag={selectedSubclass.sourceTag} />
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-400">
                        {selectedSubclass.description}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-slate-800 bg-slate-900/40 px-3 py-2 text-[11px] text-slate-400">
                  Reach Level {SUBCLASS_UNLOCK_LEVEL} to choose a{' '}
                  {selectedClass.name} subclass (e.g.{' '}
                  {selectedClass.subclasses.map((s) => s.name).join(', ')}).
                </p>
              )}
            </div>
          )}

          {selectedClass.id === 'fighter' && (
            <div className="space-y-2 border-t border-slate-800/80 pt-3">
              <label
                htmlFor="fighter-style-select"
                className="block text-xs font-semibold tracking-wider text-amber-400 uppercase"
              >
                Level 1 Fighting Style Feat
              </label>
              <select
                id="fighter-style-select"
                value={state.fightingStyleFeatId ?? ''}
                onChange={(e) => onSelectFightingStyle(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              >
                <option value="">Choose a Fighting Style...</option>
                {fightingStyleFeats.map((feat) => (
                  <option key={feat.id} value={feat.id}>
                    {feat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2 border-t border-slate-800/80 pt-3">
            <h4 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
              Class Features (Levels 1–20)
            </h4>
            <div className="space-y-2">
              {selectedClass.features.map((feature) => (
                <div
                  key={`${feature.level}-${feature.name}`}
                  className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                      Lv {feature.level}
                    </span>
                    <span className="font-semibold text-slate-200">
                      {feature.name}
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-400">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
