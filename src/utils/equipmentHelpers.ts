import { getArmorById, getEquipmentCatalog } from '../data'
import type { EquipmentSource, InventoryEntry } from '../types/character'
import type { EquipmentItem } from '../types/dnd'

const STARTING_ITEM_ALIASES: Record<string, string> = {
  'daggers (2)': 'dagger',
  'javelins (8)': 'javelin',
  'arcane focus (quarterstaff)': 'quarterstaff',
}

function createInstanceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `inv-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Parses a starting equipment label such as "Daggers (2)" or "Chain Mail"
 * and resolves it against EQUIPMENT_CATALOG when a matching item exists.
 */
export function resolveStartingEquipmentEntry(
  rawLabel: string,
  source: EquipmentSource,
): InventoryEntry {
  const trimmed = rawLabel.trim()
  const lower = trimmed.toLowerCase()

  let quantity = 1
  let lookupKey = lower

  const aliasId = STARTING_ITEM_ALIASES[lower]
  if (aliasId) {
    const countMatch = trimmed.match(/\((\d+)\)\s*$/)
    if (countMatch) {
      quantity = Number(countMatch[1]) || 1
    }
    lookupKey = aliasId
  }

  const catalogMatch = getEquipmentCatalog().find(
    (item) => item.id === lookupKey || item.name.toLowerCase() === lookupKey,
  )

  if (catalogMatch) {
    return {
      instanceId: createInstanceId(),
      itemId: catalogMatch.id,
      name: catalogMatch.name,
      category: catalogMatch.category,
      quantity,
      equipped: false,
      source,
    }
  }

  return {
    instanceId: createInstanceId(),
    itemId: null,
    name: trimmed,
    category: 'gear',
    quantity: 1,
    equipped: false,
    source,
  }
}

/**
 * Adds a catalog item to inventory, incrementing quantity if an entry from
 * the catalog already exists, or creating a new InventoryEntry.
 */
export function addCatalogItemToInventory(
  inventory: InventoryEntry[],
  item: EquipmentItem,
): InventoryEntry[] {
  const existingIndex = inventory.findIndex(
    (entry) => entry.itemId === item.id && entry.source === 'catalog',
  )
  if (existingIndex !== -1) {
    return inventory.map((entry, idx) =>
      idx === existingIndex
        ? { ...entry, quantity: entry.quantity + 1 }
        : entry,
    )
  }

  return [
    ...inventory,
    {
      instanceId: createInstanceId(),
      itemId: item.id,
      name: item.name,
      category: item.category,
      quantity: 1,
      equipped: false,
      source: 'catalog',
    },
  ]
}

/**
 * Toggles equipped state for an inventory entry, ensuring at most one body
 * armor and at most one shield are equipped at a time.
 */
export function toggleInventoryItemEquipped(
  inventory: InventoryEntry[],
  instanceId: string,
): InventoryEntry[] {
  const target = inventory.find((entry) => entry.instanceId === instanceId)
  if (!target) return inventory

  const nextEquipped = !target.equipped

  if (!nextEquipped || target.category !== 'armor' || !target.itemId) {
    return inventory.map((entry) =>
      entry.instanceId === instanceId
        ? { ...entry, equipped: nextEquipped }
        : entry,
    )
  }

  const targetArmor = getArmorById(target.itemId)
  if (!targetArmor) return inventory
  const isTargetShield = targetArmor.armorCategory === 'Shield'

  return inventory.map((entry) => {
    if (entry.instanceId === instanceId) {
      return { ...entry, equipped: true }
    }
    if (entry.equipped && entry.category === 'armor' && entry.itemId) {
      const otherArmor = getArmorById(entry.itemId)
      if (otherArmor) {
        const isOtherShield = otherArmor.armorCategory === 'Shield'
        if (isOtherShield === isTargetShield) {
          return { ...entry, equipped: false }
        }
      }
    }
    return entry
  })
}
