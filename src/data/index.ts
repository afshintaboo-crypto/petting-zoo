import { useMemo, useSyncExternalStore } from 'react'
import type {
  ArmorItem,
  Background,
  CharacterClass,
  EquipmentItem,
  EquipmentPackItem,
  Feat,
  SourceTag,
  Species,
  Spell,
  WeaponItem,
} from '../types/dnd'
import {
  getHomebrewPacksSnapshot,
  getHomebrewSnapshot,
  subscribeHomebrew,
} from './homebrewStore'

export type SourceFilter = 'all' | SourceTag

export function matchesSourceAndSearch(
  item: { name: string; sourceTag?: SourceTag },
  sourceFilter: SourceFilter,
  searchQuery: string,
): boolean {
  if (sourceFilter !== 'all' && item.sourceTag !== sourceFilter) {
    return false
  }
  const q = searchQuery.trim().toLowerCase()
  if (q && !item.name.toLowerCase().includes(q)) {
    return false
  }
  return true
}

function tagSource<T extends { sourceTag?: SourceTag }>(
  items: readonly T[],
  sourceTag: SourceTag,
): T[] {
  return items.map((item) => ({ ...item, sourceTag }))
}

function tagClassesSource(
  items: readonly CharacterClass[],
  sourceTag: SourceTag,
): CharacterClass[] {
  return items.map((cls) => ({
    ...cls,
    sourceTag,
    subclasses: cls.subclasses?.map((sub) => ({ ...sub, sourceTag })),
  }))
}

type JsonModuleValue<T> = T | T[]

/**
 * Flattens eager Vite JSON glob modules into a typed array, supporting both
 * single-entity JSON files and array-of-entities JSON files.
 */
function flattenModules<T>(modules: Record<string, JsonModuleValue<T>>): T[] {
  return Object.values(modules).flatMap((entry) =>
    Array.isArray(entry) ? entry : [entry],
  )
}

function sortByName<T extends { name: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.name.localeCompare(b.name))
}

function sortSpells(items: readonly Spell[]): Spell[] {
  return [...items].sort(
    (a, b) => a.level - b.level || a.name.localeCompare(b.name),
  )
}

function mergeEntities<T extends { id: string }>(
  builtin: readonly T[],
  homebrew: readonly T[],
): T[] {
  if (homebrew.length === 0) return [...builtin]
  const map = new Map<string, T>()
  for (const item of builtin) {
    map.set(item.id, item)
  }
  for (const item of homebrew) {
    map.set(item.id, item)
  }
  return Array.from(map.values())
}

const speciesModules = import.meta.glob<JsonModuleValue<Species>>(
  './species/*.json',
  { eager: true, import: 'default' },
)

const backgroundModules = import.meta.glob<JsonModuleValue<Background>>(
  './backgrounds/*.json',
  { eager: true, import: 'default' },
)

const classModules = import.meta.glob<JsonModuleValue<CharacterClass>>(
  './classes/*.json',
  { eager: true, import: 'default' },
)

const spellModules = import.meta.glob<JsonModuleValue<Spell>>(
  './spells/*.json',
  { eager: true, import: 'default' },
)

const featModules = import.meta.glob<JsonModuleValue<Feat>>(
  './feats/*.json',
  { eager: true, import: 'default' },
)

const weaponModules = import.meta.glob<JsonModuleValue<WeaponItem>>(
  './equipment/weapons.json',
  { eager: true, import: 'default' },
)

const armorModules = import.meta.glob<JsonModuleValue<ArmorItem>>(
  './equipment/armor.json',
  { eager: true, import: 'default' },
)

const packModules = import.meta.glob<JsonModuleValue<EquipmentPackItem>>(
  './equipment/packs.json',
  { eager: true, import: 'default' },
)

export const SPECIES: readonly Species[] = sortByName(
  tagSource(flattenModules(speciesModules), 'srd-2024'),
)

export const BACKGROUNDS: readonly Background[] = sortByName(
  tagSource(flattenModules(backgroundModules), 'srd-2024'),
)

export const CLASSES: readonly CharacterClass[] = sortByName(
  tagClassesSource(flattenModules(classModules), 'srd-2024'),
)

export const SPELLS: readonly Spell[] = sortSpells(
  tagSource(flattenModules(spellModules), 'srd-2024'),
)

export const FEATS: readonly Feat[] = sortByName(
  tagSource(flattenModules(featModules), 'srd-2024'),
)

export const WEAPONS: readonly WeaponItem[] = sortByName(
  tagSource(flattenModules(weaponModules), 'srd-2024'),
)

export const ARMOR: readonly ArmorItem[] = sortByName(
  tagSource(flattenModules(armorModules), 'srd-2024'),
)

export const PACKS: readonly EquipmentPackItem[] = sortByName(
  tagSource(flattenModules(packModules), 'srd-2024'),
)

export const EQUIPMENT_CATALOG: readonly EquipmentItem[] = [
  ...WEAPONS,
  ...ARMOR,
  ...PACKS,
]

export function getAllSpecies(): Species[] {
  const hb = tagSource(getHomebrewSnapshot().species, 'homebrew')
  return sortByName(mergeEntities(SPECIES, hb))
}

export function getAllBackgrounds(): Background[] {
  const hb = tagSource(getHomebrewSnapshot().backgrounds, 'homebrew')
  return sortByName(mergeEntities(BACKGROUNDS, hb))
}

export function getAllClasses(): CharacterClass[] {
  const hb = tagClassesSource(getHomebrewSnapshot().classes, 'homebrew')
  return sortByName(mergeEntities(CLASSES, hb))
}

export function getAllSpells(): Spell[] {
  const hb = tagSource(getHomebrewSnapshot().spells, 'homebrew')
  return sortSpells(mergeEntities(SPELLS, hb))
}

export function getAllFeats(): Feat[] {
  const hb = tagSource(getHomebrewSnapshot().feats, 'homebrew')
  return sortByName(mergeEntities(FEATS, hb))
}

export function getAllWeapons(): WeaponItem[] {
  const hb = tagSource(
    getHomebrewSnapshot().equipment.filter(
      (item): item is WeaponItem => item.category === 'weapon',
    ),
    'homebrew',
  )
  return sortByName(mergeEntities(WEAPONS, hb))
}

export function getAllArmor(): ArmorItem[] {
  const hb = tagSource(
    getHomebrewSnapshot().equipment.filter(
      (item): item is ArmorItem => item.category === 'armor',
    ),
    'homebrew',
  )
  return sortByName(mergeEntities(ARMOR, hb))
}

export function getAllPacks(): EquipmentPackItem[] {
  const hb = tagSource(
    getHomebrewSnapshot().equipment.filter(
      (item): item is EquipmentPackItem => item.category === 'pack',
    ),
    'homebrew',
  )
  return sortByName(mergeEntities(PACKS, hb))
}

export function getEquipmentCatalog(): EquipmentItem[] {
  return [...getAllWeapons(), ...getAllArmor(), ...getAllPacks()]
}

/**
 * React hook returning the merged SRD 5.2 + custom Homebrew collections,
 * automatically updating whenever homebrew content changes.
 */
export function useGameData() {
  const homebrew = useSyncExternalStore(
    subscribeHomebrew,
    getHomebrewSnapshot,
    getHomebrewSnapshot,
  )
  const homebrewPacks = useSyncExternalStore(
    subscribeHomebrew,
    getHomebrewPacksSnapshot,
    getHomebrewPacksSnapshot,
  )

  return useMemo(
    () => ({
      species: getAllSpecies(),
      backgrounds: getAllBackgrounds(),
      classes: getAllClasses(),
      spells: getAllSpells(),
      feats: getAllFeats(),
      weapons: getAllWeapons(),
      armor: getAllArmor(),
      packs: getAllPacks(),
      equipmentCatalog: getEquipmentCatalog(),
      homebrew,
      homebrewPacks,
    }),
    [homebrew, homebrewPacks],
  )
}

export function getWeaponById(id: string): WeaponItem | undefined {
  return getAllWeapons().find((item) => item.id === id)
}

export function getArmorById(id: string): ArmorItem | undefined {
  return getAllArmor().find((item) => item.id === id)
}

export function getEquipmentById(id: string): EquipmentItem | undefined {
  return getEquipmentCatalog().find((item) => item.id === id)
}

export function getSpeciesById(id: string): Species | undefined {
  return getAllSpecies().find((item) => item.id === id)
}

export function getBackgroundById(id: string): Background | undefined {
  return getAllBackgrounds().find((item) => item.id === id)
}

export function getClassById(id: string): CharacterClass | undefined {
  return getAllClasses().find((item) => item.id === id)
}

export function getSpellById(id: string): Spell | undefined {
  return getAllSpells().find((item) => item.id === id)
}

export function getFeatById(id: string): Feat | undefined {
  return getAllFeats().find((item) => item.id === id)
}
