import { getArmorById } from '../../data'
import type {
  ArmorPreviewMode,
  CharacterBuildState,
  EquipmentSource,
} from '../../types/character'
import type { EquipmentItem, EquipmentOption } from '../../types/dnd'
import {
  ABILITY_ORDER,
  computeCharacterSummary,
} from '../../utils/characterCalculations'
import type { AbilityScore } from '../../types/dnd'
import type { PrerequisiteContext } from '../../utils/prerequisites'
import {
  addCatalogItemToInventory,
  resolveStartingEquipmentEntry,
  toggleInventoryItemEquipped,
} from '../../utils/equipmentHelpers'
import { CharacterSummaryPanel } from '../build/CharacterSummaryPanel'
import { EquipmentCatalogSection } from './EquipmentCatalogSection'
import { InventorySection } from './InventorySection'
import { StartingEquipmentSection } from './StartingEquipmentSection'

interface EquipmentWorkspaceProps {
  state: CharacterBuildState
  onChangeState: React.Dispatch<React.SetStateAction<CharacterBuildState>>
}

/**
 * Two-column Equipment tab workspace: starting gear, carried inventory,
 * and equipment catalog on the left; live CharacterSummaryPanel on the right.
 */
export function EquipmentWorkspace({
  state,
  onChangeState,
}: EquipmentWorkspaceProps) {
  const summary = computeCharacterSummary(state)

  const applyStartingOption = (
    source: Extract<EquipmentSource, 'class' | 'background'>,
    option: EquipmentOption,
  ) => {
    onChangeState((prev) => {
      const previousOptionGold =
        source === 'class'
          ? (summary.characterClass?.startingEquipmentOptions.find(
              (opt) => opt.label === prev.classEquipmentChoice,
            )?.gold ?? 0)
          : (summary.background?.equipmentOptions.find(
              (opt) => opt.label === prev.backgroundEquipmentChoice,
            )?.gold ?? 0)

      const remainingInventory = prev.inventory.filter(
        (entry) => entry.source !== source,
      )
      const hasEquippedBodyArmor = remainingInventory.some((entry) => {
        if (!entry.equipped || entry.category !== 'armor' || !entry.itemId) {
          return false
        }
        const armor = getArmorById(entry.itemId)
        return armor ? armor.armorCategory !== 'Shield' : false
      })

      let autoEquippedArmor = hasEquippedBodyArmor
      const newEntries = option.items.map((rawLabel) => {
        const entry = resolveStartingEquipmentEntry(rawLabel, source)
        if (!autoEquippedArmor && entry.category === 'armor' && entry.itemId) {
          const armor = getArmorById(entry.itemId)
          if (armor && armor.armorCategory !== 'Shield') {
            autoEquippedArmor = true
            return { ...entry, equipped: true }
          }
        }
        return entry
      })

      const nextGold = Math.max(0, prev.gold - previousOptionGold + option.gold)

      return {
        ...prev,
        classEquipmentChoice:
          source === 'class' ? option.label : prev.classEquipmentChoice,
        backgroundEquipmentChoice:
          source === 'background'
            ? option.label
            : prev.backgroundEquipmentChoice,
        gold: nextGold,
        inventory: [...remainingInventory, ...newEntries],
      }
    })
  }

  const handleToggleEquip = (instanceId: string) => {
    onChangeState((prev) => ({
      ...prev,
      inventory: toggleInventoryItemEquipped(prev.inventory, instanceId),
    }))
  }

  const handleChangeQuantity = (instanceId: string, delta: number) => {
    onChangeState((prev) => ({
      ...prev,
      inventory: prev.inventory
        .map((entry) =>
          entry.instanceId === instanceId
            ? { ...entry, quantity: entry.quantity + delta }
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    }))
  }

  const handleRemoveItem = (instanceId: string) => {
    onChangeState((prev) => ({
      ...prev,
      inventory: prev.inventory.filter(
        (entry) => entry.instanceId !== instanceId,
      ),
    }))
  }

  const handleAddCatalogItem = (item: EquipmentItem) => {
    onChangeState((prev) => ({
      ...prev,
      inventory: addCatalogItemToInventory(prev.inventory, item),
    }))
  }

  return (
    <section
      role="tabpanel"
      id="panel-equipment"
      aria-labelledby="tab-equipment"
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
    >
      <div className="space-y-4 lg:col-span-7 xl:col-span-8">
        <StartingEquipmentSection
          characterClass={summary.characterClass}
          background={summary.background}
          classEquipmentChoice={state.classEquipmentChoice}
          backgroundEquipmentChoice={state.backgroundEquipmentChoice}
          onSelectClassEquipment={(opt) => applyStartingOption('class', opt)}
          onSelectBackgroundEquipment={(opt) =>
            applyStartingOption('background', opt)
          }
        />

        <InventorySection
          inventory={state.inventory}
          gold={state.gold}
          characterClass={summary.characterClass}
          strScore={summary.abilities.STR.total}
          onChangeGold={(gold) => onChangeState((prev) => ({ ...prev, gold }))}
          onToggleEquip={handleToggleEquip}
          onChangeQuantity={handleChangeQuantity}
          onRemoveItem={handleRemoveItem}
        />

        <EquipmentCatalogSection
          onAddItem={handleAddCatalogItem}
          prereqContext={(() => {
            const abilities = ABILITY_ORDER.reduce(
              (acc, ab) => {
                acc[ab] = summary.abilities[ab].total
                return acc
              },
              {} as Record<AbilityScore, number>,
            )
            return {
              level: summary.level,
              abilities,
              characterClass: summary.characterClass,
              hasSpellcasting:
                Boolean(summary.characterClass?.spellcasting) ||
                summary.feats.some((f) => f.id.startsWith('magic-initiate')),
            } satisfies PrerequisiteContext
          })()}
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
