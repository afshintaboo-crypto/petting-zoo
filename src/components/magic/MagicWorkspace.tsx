import { useState } from 'react'
import { type SourceFilter, getSpellById } from '../../data'
import { SourceFilterBar } from '../shared/SourceFilterBar'
import type {
  ArmorPreviewMode,
  CharacterBuildState,
} from '../../types/character'
import type { AbilityScore, Spell } from '../../types/dnd'
import { computeCharacterSummary } from '../../utils/characterCalculations'
import { computeSpellcastingSummary } from '../../utils/spellcastingHelpers'
import { CharacterSummaryPanel } from '../build/CharacterSummaryPanel'
import { PreparedSpellsSection } from './PreparedSpellsSection'
import { SpellBrowserSection } from './SpellBrowserSection'
import { SpellcastingStatsCard } from './SpellcastingStatsCard'

interface MagicWorkspaceProps {
  state: CharacterBuildState
  onChangeState: React.Dispatch<React.SetStateAction<CharacterBuildState>>
}

/**
 * Two-column Magic tab workspace: Spellcasting stats & slot tracker,
 * prepared spells, and spell browser on the left; live CharacterSummaryPanel on the right.
 */
export function MagicWorkspace({ state, onChangeState }: MagicWorkspaceProps) {
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const summary = computeCharacterSummary(state)
  const spellcasting = computeSpellcastingSummary(state, summary)

  const preparedCantrips = state.preparedCantripIds
    .map((id) => getSpellById(id))
    .filter((spell): spell is Spell => Boolean(spell && spell.level === 0))

  const preparedLeveledSpells = state.preparedSpellIds
    .map((id) => getSpellById(id))
    .filter((spell): spell is Spell => Boolean(spell && spell.level >= 1))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))

  const handleTogglePrepareSpell = (spell: Spell) => {
    onChangeState((prev) => {
      const isCantrip = spell.level === 0
      if (isCantrip) {
        const exists = prev.preparedCantripIds.includes(spell.id)
        if (exists) {
          return {
            ...prev,
            preparedCantripIds: prev.preparedCantripIds.filter(
              (id) => id !== spell.id,
            ),
          }
        }
        if (prev.preparedCantripIds.length >= spellcasting.cantripLimit) {
          return prev
        }
        return {
          ...prev,
          preparedCantripIds: [...prev.preparedCantripIds, spell.id],
        }
      }

      const exists = prev.preparedSpellIds.includes(spell.id)
      if (exists) {
        return {
          ...prev,
          preparedSpellIds: prev.preparedSpellIds.filter(
            (id) => id !== spell.id,
          ),
        }
      }
      if (prev.preparedSpellIds.length >= spellcasting.preparedLimit) {
        return prev
      }
      return {
        ...prev,
        preparedSpellIds: [...prev.preparedSpellIds, spell.id],
      }
    })
  }

  const handleToggleSpellSlot = (spellLevel: number, isCurrentlyUsed: boolean) => {
    const slotInfo = spellcasting.slotsBySpellLevel.find(
      (s) => s.spellLevel === spellLevel,
    )
    const total = slotInfo?.total ?? 0
    onChangeState((prev) => {
      const currentUsed = Math.min(
        Math.max(
          0,
          spellLevel === 1
            ? (prev.usedSpellSlots?.[1] ?? prev.usedLevel1Slots ?? 0)
            : (prev.usedSpellSlots?.[spellLevel] ?? 0),
        ),
        total,
      )
      const nextUsed = isCurrentlyUsed
        ? Math.max(0, currentUsed - 1)
        : Math.min(total, currentUsed + 1)
      return {
        ...prev,
        usedLevel1Slots: spellLevel === 1 ? nextUsed : prev.usedLevel1Slots,
        usedSpellSlots: {
          ...(prev.usedSpellSlots ?? {}),
          [spellLevel]: nextUsed,
        },
      }
    })
  }

  const handleToggleMagicInitiateFreeCast = () => {
    onChangeState((prev) => ({
      ...prev,
      magicInitiateFreeCastUsed: !prev.magicInitiateFreeCastUsed,
    }))
  }

  const handleLongRest = () => {
    onChangeState((prev) => ({
      ...prev,
      usedLevel1Slots: 0,
      usedSpellSlots: {},
      magicInitiateFreeCastUsed: false,
    }))
  }

  const handleChangeMagicInitiateAbility = (ability: AbilityScore) => {
    onChangeState((prev) => ({
      ...prev,
      magicInitiateAbility: ability,
    }))
  }

  return (
    <section
      role="tabpanel"
      id="panel-magic"
      aria-labelledby="tab-magic"
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
    >
      <div className="space-y-4 lg:col-span-7 xl:col-span-8">
        <SourceFilterBar
          sourceFilter={sourceFilter}
          onChangeSourceFilter={setSourceFilter}
          searchQuery={searchQuery}
          onChangeSearchQuery={setSearchQuery}
          searchPlaceholder="Search spells by name…"
        />

        <SpellcastingStatsCard
          spellcasting={spellcasting}
          onToggleSpellSlot={handleToggleSpellSlot}
          onToggleMagicInitiateFreeCast={handleToggleMagicInitiateFreeCast}
          onLongRest={handleLongRest}
          onChangeMagicInitiateAbility={handleChangeMagicInitiateAbility}
        />

        <PreparedSpellsSection
          preparedCantrips={preparedCantrips}
          preparedLevel1Spells={preparedLeveledSpells}
          cantripLimit={spellcasting.cantripLimit}
          preparedLimit={spellcasting.preparedLimit}
          onUnprepareSpell={handleTogglePrepareSpell}
        />

        <SpellBrowserSection
          preparedCantripIds={state.preparedCantripIds}
          preparedSpellIds={state.preparedSpellIds}
          cantripLimit={spellcasting.cantripLimit}
          preparedLimit={spellcasting.preparedLimit}
          maxSpellLevel={spellcasting.maxSpellLevel}
          allowedSpellListClasses={spellcasting.allowedSpellListClasses}
          sourceFilter={sourceFilter}
          topSearchQuery={searchQuery}
          onTogglePrepareSpell={handleTogglePrepareSpell}
        />
      </div>

      <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
        <CharacterSummaryPanel
          state={state}
          onChangeName={(name) => onChangeState((prev) => ({ ...prev, name }))}
          onChangeLevel={(level) =>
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
