import {
  AlertTriangle,
  Backpack,
  Coins,
  Minus,
  Plus,
  Shield,
  Swords,
  Trash2,
} from 'lucide-react'
import { getArmorById, getEquipmentById, getWeaponById } from '../../data'
import type { InventoryEntry } from '../../types/character'
import type { CharacterClass } from '../../types/dnd'
import { WEAPON_MASTERY_DESCRIPTIONS } from '../../utils/characterCalculations'

interface InventorySectionProps {
  inventory: InventoryEntry[]
  gold: number
  characterClass: CharacterClass | undefined
  strScore: number
  onChangeGold: (gold: number) => void
  onToggleEquip: (instanceId: string) => void
  onChangeQuantity: (instanceId: string, delta: number) => void
  onRemoveItem: (instanceId: string) => void
}

/**
 * Displays carried inventory, gold, equip/unequip controls, and D&D 2024 mastery/proficiency details.
 */
export function InventorySection({
  inventory,
  gold,
  characterClass,
  strScore,
  onChangeGold,
  onToggleEquip,
  onChangeQuantity,
  onRemoveItem,
}: InventorySectionProps) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-black/20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400">
            <Backpack className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Carried Inventory ({inventory.length})
            </h2>
            <p className="text-xs text-slate-400">
              Equip weapons, armor, and a shield to update AC and attack bonuses automatically.
            </p>
          </div>
        </div>

        {/* Gold Pouch */}
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5">
          <Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <label htmlFor="character-gold" className="text-xs font-medium text-amber-200">
            Gold (GP)
          </label>
          <input
            id="character-gold"
            type="number"
            min={0}
            value={gold}
            onChange={(e) =>
              onChangeGold(Math.max(0, Math.floor(Number(e.target.value) || 0)))
            }
            className="w-20 rounded border border-amber-500/30 bg-slate-950 px-2 py-0.5 text-right text-xs font-semibold text-amber-300 focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>

      {inventory.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-800 bg-slate-950/50 px-4 py-8 text-center text-xs text-slate-400">
          Your pack is empty. Pick starting equipment above or add items from the catalog below.
        </div>
      ) : (
        <div className="space-y-2">
          {inventory.map((entry) => {
            const weapon = entry.itemId ? getWeaponById(entry.itemId) : undefined
            const armor = entry.itemId ? getArmorById(entry.itemId) : undefined
            const catalogItem = entry.itemId
              ? getEquipmentById(entry.itemId)
              : undefined
            const canEquip = entry.category === 'weapon' || entry.category === 'armor'

            let warning: string | null = null
            if (weapon && characterClass) {
              if (!characterClass.weaponProficiencies.includes(weapon.weaponCategory)) {
                warning = `Not proficient (${weapon.weaponCategory})`
              }
            }
            if (armor) {
              const armorWarnings: string[] = []
              if (
                characterClass &&
                armor.armorCategory === 'Shield' &&
                !characterClass.armorTraining.includes('Shields')
              ) {
                armorWarnings.push('Not trained with Shields')
              } else if (
                characterClass &&
                armor.armorCategory !== 'Shield' &&
                !characterClass.armorTraining.includes(armor.armorCategory)
              ) {
                armorWarnings.push(`Not trained (${armor.armorCategory})`)
              }
              if (
                armor.strengthRequirement !== null &&
                strScore < armor.strengthRequirement
              ) {
                armorWarnings.push(`Req STR ${armor.strengthRequirement}`)
              }
              if (armorWarnings.length > 0) {
                warning = armorWarnings.join(' • ')
              }
            }

            return (
              <div
                key={entry.instanceId}
                className={`flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${
                  entry.equipped
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.category === 'weapon' && (
                      <Swords className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    )}
                    {entry.category === 'armor' && (
                      <Shield className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                    )}
                    <span className="text-sm font-medium text-slate-100">
                      {entry.name}
                    </span>

                    {entry.source !== 'catalog' && (
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 capitalize">
                        {entry.source}
                      </span>
                    )}

                    {weapon && (
                      <span
                        title={WEAPON_MASTERY_DESCRIPTIONS[weapon.mastery]}
                        className="cursor-help rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300"
                      >
                        Mastery: {weapon.mastery}
                      </span>
                    )}

                    {warning && (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        {warning}
                      </span>
                    )}
                  </div>

                  {/* Subtitle stats */}
                  <div className="text-[11px] text-slate-400">
                    {weapon && (
                      <span>
                        {weapon.weaponCategory} {weapon.attackType} • {weapon.damageDice}{' '}
                        {weapon.damageType}
                        {weapon.properties.length > 0 &&
                          ` • ${weapon.properties.join(', ')}`}
                        {weapon.range && ` (${weapon.range})`}
                      </span>
                    )}
                    {armor && (
                      <span>
                        {armor.armorCategory === 'Shield'
                          ? 'Shield (+2 AC)'
                          : `${armor.armorCategory} Armor (AC ${armor.baseAc}${
                              armor.dexCap === 0
                                ? ''
                                : armor.dexCap !== null
                                  ? ` + DEX, max ${armor.dexCap}`
                                  : ' + DEX'
                            })`}
                        {armor.stealthDisadvantage && ' • Stealth Disadvantage'}
                      </span>
                    )}
                    {catalogItem?.category === 'pack' && (
                      <span>{catalogItem.contents.join(', ')}</span>
                    )}
                  </div>
                </div>

                {/* Controls */}
                <div className="flex shrink-0 items-center gap-2">
                  {canEquip && (
                    <button
                      type="button"
                      onClick={() => onToggleEquip(entry.instanceId)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        entry.equipped
                          ? 'border border-emerald-500/40 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                          : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400/50 hover:text-amber-300'
                      }`}
                    >
                      {entry.equipped ? 'Equipped' : 'Equip'}
                    </button>
                  )}

                  <div className="flex items-center rounded-md border border-slate-800 bg-slate-900">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${entry.name}`}
                      onClick={() => onChangeQuantity(entry.instanceId, -1)}
                      className="p-1.5 text-slate-400 hover:text-slate-100"
                    >
                      <Minus className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <span className="min-w-[1.5rem] text-center text-xs font-semibold text-slate-200">
                      {entry.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${entry.name}`}
                      onClick={() => onChangeQuantity(entry.instanceId, 1)}
                      className="p-1.5 text-slate-400 hover:text-slate-100"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label={`Remove ${entry.name}`}
                    onClick={() => onRemoveItem(entry.instanceId)}
                    className="rounded-md border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-rose-500/40 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
