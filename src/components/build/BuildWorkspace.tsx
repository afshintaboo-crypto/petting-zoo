import { useState } from 'react'
import { Minus, Plus, Sparkles } from 'lucide-react'
import {
  type SourceFilter,
  getBackgroundById,
  getClassById,
  getSpeciesById,
} from '../../data'
import { SourceFilterBar } from '../shared/SourceFilterBar'
import type {
  AbilityGenerationMethod,
  ArmorPreviewMode,
  AsiSelection,
  BackgroundBoostMode,
  CharacterBuildState,
  HpCalculationMethod,
} from '../../types/character'
import type {
  AbilityScore,
  Background,
  CharacterClass,
  SizeCategory,
  Species,
} from '../../types/dnd'
import {
  ABILITY_ORDER,
  MAX_CHARACTER_LEVEL,
  MIN_CHARACTER_LEVEL,
  POINT_BUY_BUDGET,
  STANDARD_ARRAY,
  SUBCLASS_UNLOCK_LEVEL,
  clampCharacterLevel,
  formatSignedNumber,
  getAsiLevels,
  getPointBuySpent,
  getProficiencyBonus,
} from '../../utils/characterCalculations'
import { AbilityScoresSection } from './AbilityScoresSection'
import { BackgroundSection } from './BackgroundSection'
import { CharacterSummaryPanel } from './CharacterSummaryPanel'
import { ClassSection } from './ClassSection'
import { FeatsSection } from './FeatsSection'
import { SpeciesSection } from './SpeciesSection'
import { StepCard } from './StepCard'

interface BuildWorkspaceProps {
  state: CharacterBuildState
  onChangeState: React.Dispatch<React.SetStateAction<CharacterBuildState>>
}

type BuildStep = 1 | 2 | 3 | 4 | 5

/**
 * Two-column Build tab workspace with 5 step-by-step builder sections on the left
 * and a live auto-calculating Character Summary panel on the right.
 */
export function BuildWorkspace({ state, onChangeState }: BuildWorkspaceProps) {
  const [openStep, setOpenStep] = useState<BuildStep>(1)
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const selectedSpecies = state.speciesId
    ? getSpeciesById(state.speciesId)
    : undefined
  const selectedBackground = state.backgroundId
    ? getBackgroundById(state.backgroundId)
    : undefined
  const selectedClass = state.classId
    ? getClassById(state.classId)
    : undefined

  const toggleStep = (step: BuildStep) => {
    setOpenStep((prev) => (prev === step ? prev : step))
  }

  const handleSelectSpecies = (species: Species) => {
    onChangeState((prev) => ({
      ...prev,
      speciesId: species.id,
      speciesSize: species.sizeOptions[0] ?? 'Medium',
      lineageId: species.lineages?.[0]?.id ?? null,
      lineageSpellAbility: species.lineages ? 'INT' : null,
      speciesSkillChoice: null,
      bonusOriginFeatId: species.id === 'human' ? prev.bonusOriginFeatId : null,
    }))
  }

  const handleSelectBackground = (background: Background) => {
    const choices = background.abilityScoreBoost.choices
    onChangeState((prev) => ({
      ...prev,
      backgroundId: background.id,
      boostPlus2: choices[0] ?? null,
      boostPlus1: choices[1] ?? null,
      backgroundEquipmentChoice: null,
    }))
  }

  const handleChangeBoostMode = (mode: BackgroundBoostMode) => {
    onChangeState((prev) => ({
      ...prev,
      boostMode: mode,
    }))
  }

  const handleSelectBoostPlus2 = (ability: AbilityScore) => {
    onChangeState((prev) => ({
      ...prev,
      boostPlus2: ability,
      boostPlus1: prev.boostPlus1 === ability ? null : prev.boostPlus1,
    }))
  }

  const handleSelectBoostPlus1 = (ability: AbilityScore) => {
    onChangeState((prev) => ({
      ...prev,
      boostPlus1: ability,
    }))
  }

  const handleSelectClass = (characterClass: CharacterClass) => {
    onChangeState((prev) => {
      let defaultArmor: ArmorPreviewMode = 'unarmored'
      if (characterClass.armorTraining.includes('Heavy')) {
        defaultArmor = 'chain-mail'
      } else if (characterClass.armorTraining.includes('Light')) {
        defaultArmor = 'studded-leather'
      }

      return {
        ...prev,
        classId: characterClass.id,
        subclassId: null,
        classSkills: [],
        fightingStyleFeatId:
          characterClass.id === 'fighter' ? prev.fightingStyleFeatId : null,
        armorMode: defaultArmor,
        classEquipmentChoice: null,
      }
    })
  }

  const handleToggleClassSkill = (skill: string) => {
    onChangeState((prev) => {
      const exists = prev.classSkills.includes(skill)
      if (exists) {
        return {
          ...prev,
          classSkills: prev.classSkills.filter((s) => s !== skill),
        }
      }
      const maxCount = selectedClass?.skillChoices.count ?? 2
      if (prev.classSkills.length >= maxCount) {
        return prev
      }
      return {
        ...prev,
        classSkills: [...prev.classSkills, skill],
      }
    })
  }

  const handleChangeAbilityMethod = (method: AbilityGenerationMethod) => {
    onChangeState((prev) => {
      if (method === 'standard-array') {
        return {
          ...prev,
          abilityMethod: method,
          baseAbilities: {
            STR: 15,
            DEX: 14,
            CON: 13,
            INT: 12,
            WIS: 10,
            CHA: 8,
          },
        }
      }
      return {
        ...prev,
        abilityMethod: method,
        baseAbilities: {
          STR: 8,
          DEX: 8,
          CON: 8,
          INT: 8,
          WIS: 8,
          CHA: 8,
        },
      }
    })
  }

  const handleChangeBaseAbility = (ability: AbilityScore, value: number) => {
    onChangeState((prev) => {
      if (prev.abilityMethod === 'standard-array') {
        // Swap with whichever ability currently holds `value` so Standard Array stays a permutation
        const existingOwner = ABILITY_ORDER.find(
          (a) => a !== ability && prev.baseAbilities[a] === value,
        )
        const nextAbilities = { ...prev.baseAbilities }
        if (existingOwner) {
          nextAbilities[existingOwner] = prev.baseAbilities[ability]
        }
        nextAbilities[ability] = value
        return {
          ...prev,
          baseAbilities: nextAbilities,
        }
      }

      return {
        ...prev,
        baseAbilities: {
          ...prev.baseAbilities,
          [ability]: value,
        },
      }
    })
  }

  const handleResetAbilities = () => {
    handleChangeAbilityMethod(state.abilityMethod)
  }

  const handleQuickAssignStandardArray = () => {
    onChangeState((prev) => {
      const priorities: AbilityScore[] = []
      if (selectedClass) {
        for (const ab of selectedClass.primaryAbilities) {
          priorities.push(ab)
        }
      }
      const fallbackOrder: readonly AbilityScore[] = [
        'DEX',
        'CON',
        'WIS',
        'CHA',
        'INT',
        'STR',
      ]
      for (const ab of fallbackOrder) {
        if (!priorities.includes(ab)) {
          priorities.push(ab)
        }
      }
      const nextAbilities = { ...prev.baseAbilities }
      priorities.forEach((ab, idx) => {
        nextAbilities[ab] = STANDARD_ARRAY[idx]
      })
      return {
        ...prev,
        abilityMethod: 'standard-array',
        baseAbilities: nextAbilities,
      }
    })
  }

  const handleToggleSelectedFeat = (featId: string) => {
    onChangeState((prev) => {
      const exists = prev.selectedFeatIds.includes(featId)
      return {
        ...prev,
        selectedFeatIds: exists
          ? prev.selectedFeatIds.filter((id) => id !== featId)
          : [...prev.selectedFeatIds, featId],
      }
    })
  }

  const handleChangeLevel = (nextLevel: number) => {
    onChangeState((prev) => ({
      ...prev,
      level: clampCharacterLevel(nextLevel),
    }))
  }

  const handleChangeHpMethod = (hpMethod: HpCalculationMethod) => {
    onChangeState((prev) => ({ ...prev, hpMethod }))
  }

  const handleChangeRolledHp = (lvl: number, value: number) => {
    onChangeState((prev) => ({
      ...prev,
      rolledHpByLevel: {
        ...(prev.rolledHpByLevel ?? {}),
        [lvl]: value,
      },
    }))
  }

  const handleChangeAsiSelection = (lvl: number, selection: AsiSelection) => {
    onChangeState((prev) => ({
      ...prev,
      asiSelections: {
        ...(prev.asiSelections ?? {}),
        [lvl]: selection,
      },
    }))
  }

  const currentLevel = clampCharacterLevel(state.level)
  const unlockedAsiCount = getAsiLevels(selectedClass).filter(
    (l) => l <= currentLevel,
  ).length

  // Step completion indicators
  const isStep1Complete = Boolean(
    selectedSpecies &&
      (!selectedSpecies.lineages || state.lineageId) &&
      (selectedSpecies.id !== 'elf' || state.speciesSkillChoice) &&
      (selectedSpecies.id !== 'human' || state.speciesSkillChoice),
  )
  const isStep2Complete = Boolean(
    selectedBackground &&
      (state.boostMode === '1-1-1' ||
        (state.boostPlus2 &&
          state.boostPlus1 &&
          state.boostPlus2 !== state.boostPlus1)),
  )
  const isStep3Complete = Boolean(
    selectedClass &&
      state.classSkills.length === selectedClass.skillChoices.count,
  )
  const isStep4Complete =
    state.abilityMethod === 'standard-array'
      ? true
      : getPointBuySpent(state.baseAbilities) === POINT_BUY_BUDGET
  const isStep5Complete = Boolean(
    selectedBackground || state.selectedFeatIds.length > 0,
  )

  return (
    <section
      role="tabpanel"
      id="panel-build"
      aria-labelledby="tab-build"
      className="grid items-start gap-6 lg:grid-cols-12"
    >
      <div className="min-w-0 space-y-4 lg:col-span-7 xl:col-span-8">
        {/* Top Character Level Selector (1-20) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <div className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
                Character Level
              </div>
              <div className="text-[11px] text-slate-400">
                PB {formatSignedNumber(getProficiencyBonus(currentLevel))} &bull;{' '}
                {currentLevel >= SUBCLASS_UNLOCK_LEVEL
                  ? 'Subclass Unlocked'
                  : `Subclass at Lv. ${SUBCLASS_UNLOCK_LEVEL}`}{' '}
                &bull; {unlockedAsiCount} ASI / Feat
                {unlockedAsiCount === 1 ? '' : 's'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Decrease character level"
              disabled={currentLevel <= MIN_CHARACTER_LEVEL}
              onClick={() => handleChangeLevel(currentLevel - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-slate-200 transition hover:border-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <select
              aria-label="Build Character Level"
              value={currentLevel}
              onChange={(e) => handleChangeLevel(Number(e.target.value))}
              className="h-8 rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs font-bold text-amber-300 focus:border-amber-400 focus:outline-none"
            >
              {Array.from(
                { length: MAX_CHARACTER_LEVEL },
                (_, idx) => idx + 1,
              ).map((lvl) => (
                <option key={lvl} value={lvl}>
                  Level {lvl}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Increase character level"
              disabled={currentLevel >= MAX_CHARACTER_LEVEL}
              onClick={() => handleChangeLevel(currentLevel + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-slate-200 transition hover:border-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Source Filter Pills & Search */}
        <SourceFilterBar
          sourceFilter={sourceFilter}
          onChangeSourceFilter={setSourceFilter}
          searchQuery={searchQuery}
          onChangeSearchQuery={setSearchQuery}
          searchPlaceholder="Search species, backgrounds, classes, feats…"
        />

        <StepCard
          stepNumber={1}
          title="Species"
          subtitle="Choose your character's biological heritage and traits"
          summaryBadge={selectedSpecies?.name}
          isComplete={isStep1Complete}
          isOpen={openStep === 1}
          onToggle={() => toggleStep(1)}
        >
          <SpeciesSection
            state={state}
            sourceFilter={sourceFilter}
            searchQuery={searchQuery}
            onSelectSpecies={handleSelectSpecies}
            onChangeSize={(size: SizeCategory) =>
              onChangeState((prev) => ({ ...prev, speciesSize: size }))
            }
            onChangeLineage={(lineageId: string) =>
              onChangeState((prev) => ({ ...prev, lineageId }))
            }
            onChangeLineageAbility={(ability: AbilityScore) =>
              onChangeState((prev) => ({
                ...prev,
                lineageSpellAbility: ability,
              }))
            }
            onChangeSpeciesSkill={(skill: string) =>
              onChangeState((prev) => ({
                ...prev,
                speciesSkillChoice: skill || null,
              }))
            }
          />
        </StepCard>

        <StepCard
          stepNumber={2}
          title="Background"
          subtitle="Apply 2024 Ability Score boosts, Origin Feat, and proficiencies"
          summaryBadge={selectedBackground?.name}
          isComplete={isStep2Complete}
          isOpen={openStep === 2}
          onToggle={() => toggleStep(2)}
        >
          <BackgroundSection
            state={state}
            sourceFilter={sourceFilter}
            searchQuery={searchQuery}
            onSelectBackground={handleSelectBackground}
            onChangeBoostMode={handleChangeBoostMode}
            onSelectBoostPlus2={handleSelectBoostPlus2}
            onSelectBoostPlus1={handleSelectBoostPlus1}
          />
        </StepCard>

        <StepCard
          stepNumber={3}
          title="Class"
          subtitle="Select your primary class, Hit Die, and starting skills"
          summaryBadge={selectedClass?.name}
          isComplete={isStep3Complete}
          isOpen={openStep === 3}
          onToggle={() => toggleStep(3)}
        >
          <ClassSection
            state={state}
            sourceFilter={sourceFilter}
            searchQuery={searchQuery}
            onSelectClass={handleSelectClass}
            onSelectSubclass={(subclassId: string) =>
              onChangeState((prev) => ({
                ...prev,
                subclassId: subclassId || null,
              }))
            }
            onToggleClassSkill={handleToggleClassSkill}
            onSelectFightingStyle={(featId: string) =>
              onChangeState((prev) => ({
                ...prev,
                fightingStyleFeatId: featId || null,
              }))
            }
          />
        </StepCard>

        <StepCard
          stepNumber={4}
          title="Ability Scores"
          subtitle="Assign base scores using 27-Point Buy or Standard Array"
          summaryBadge={
            state.abilityMethod === 'point-buy'
              ? `${POINT_BUY_BUDGET - getPointBuySpent(state.baseAbilities)} pts left`
              : 'Standard Array'
          }
          isComplete={isStep4Complete}
          isOpen={openStep === 4}
          onToggle={() => toggleStep(4)}
        >
          <AbilityScoresSection
            state={state}
            onChangeMethod={handleChangeAbilityMethod}
            onChangeBaseAbility={handleChangeBaseAbility}
            onResetAbilities={handleResetAbilities}
            onQuickAssignStandardArray={handleQuickAssignStandardArray}
            onChangeHpMethod={handleChangeHpMethod}
            onChangeRolledHp={handleChangeRolledHp}
          />
        </StepCard>

        <StepCard
          stepNumber={5}
          title="Feats"
          subtitle="Review granted Origin feats and add bonus feats"
          summaryBadge={
            state.selectedFeatIds.length > 0
              ? `+${state.selectedFeatIds.length} added`
              : selectedBackground?.originFeat.name
          }
          isComplete={isStep5Complete}
          isOpen={openStep === 5}
          onToggle={() => toggleStep(5)}
        >
          <FeatsSection
            state={state}
            sourceFilter={sourceFilter}
            searchQuery={searchQuery}
            onSelectBonusOriginFeat={(featId: string) =>
              onChangeState((prev) => ({
                ...prev,
                bonusOriginFeatId: featId || null,
              }))
            }
            onToggleSelectedFeat={handleToggleSelectedFeat}
            onChangeAsiSelection={handleChangeAsiSelection}
          />
        </StepCard>
      </div>

      <div className="min-w-0 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
        <CharacterSummaryPanel
          state={state}
          onChangeName={(name: string) =>
            onChangeState((prev) => ({ ...prev, name }))
          }
          onChangeLevel={(level: number) =>
            onChangeState((prev) => ({ ...prev, level }))
          }
          onChangeArmorMode={(armorMode: ArmorPreviewMode) =>
            onChangeState((prev) => ({ ...prev, armorMode }))
          }
          onChangePortrait={(portrait) =>
            onChangeState((prev) => ({ ...prev, portrait }))
          }
        />
      </div>
    </section>
  )
}
