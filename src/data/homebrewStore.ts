import type {
  ArmorItem,
  Background,
  CharacterClass,
  EquipmentItem,
  EquipmentPackItem,
  Feat,
  Species,
  Spell,
  WeaponItem,
} from '../types/dnd'

export const HOMEBREW_STORAGE_KEY = 'pettingzoo.homebrew.v1'
export const HOMEBREW_PACKS_STORAGE_KEY = 'pettingzoo.homebrew.packs.v1'
export const HOMEBREW_SEEDED_STORAGE_KEY = 'pettingzoo.homebrew.seeded.v1'

export type HomebrewCategory =
  | 'species'
  | 'background'
  | 'class'
  | 'feat'
  | 'equipment'
  | 'spell'

export interface HomebrewBundle {
  species: Species[]
  backgrounds: Background[]
  classes: CharacterClass[]
  feats: Feat[]
  equipment: EquipmentItem[]
  spells: Spell[]
}

export interface HomebrewPack {
  id: string
  name: string
  enabled: boolean
  bundle: HomebrewBundle
}

export const HOMEBREW_CATEGORY_META: Record<
  HomebrewCategory,
  { label: string; pluralLabel: string; bundleKey: keyof HomebrewBundle }
> = {
  species: { label: 'Species', pluralLabel: 'Species', bundleKey: 'species' },
  background: {
    label: 'Background',
    pluralLabel: 'Backgrounds',
    bundleKey: 'backgrounds',
  },
  class: { label: 'Class', pluralLabel: 'Classes', bundleKey: 'classes' },
  feat: { label: 'Feat', pluralLabel: 'Feats', bundleKey: 'feats' },
  equipment: {
    label: 'Equipment',
    pluralLabel: 'Equipment',
    bundleKey: 'equipment',
  },
  spell: { label: 'Spell', pluralLabel: 'Spells', bundleKey: 'spells' },
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function emptyBundle(): HomebrewBundle {
  return {
    species: [],
    backgrounds: [],
    classes: [],
    feats: [],
    equipment: [],
    spells: [],
  }
}

function normalizeBundle(raw: unknown): HomebrewBundle {
  if (!isPlainObject(raw)) return emptyBundle()
  return {
    species: Array.isArray(raw.species) ? (raw.species as Species[]) : [],
    backgrounds: Array.isArray(raw.backgrounds)
      ? (raw.backgrounds as Background[])
      : [],
    classes: Array.isArray(raw.classes)
      ? (raw.classes as CharacterClass[])
      : [],
    feats: Array.isArray(raw.feats) ? (raw.feats as Feat[]) : [],
    equipment: Array.isArray(raw.equipment)
      ? (raw.equipment as EquipmentItem[])
      : [],
    spells: Array.isArray(raw.spells) ? (raw.spells as Spell[]) : [],
  }
}

export function countBundleItems(bundle: HomebrewBundle): number {
  return (
    bundle.species.length +
    bundle.backgrounds.length +
    bundle.classes.length +
    bundle.feats.length +
    bundle.equipment.length +
    bundle.spells.length
  )
}

function computeActiveBundle(packs: readonly HomebrewPack[]): HomebrewBundle {
  const merged = emptyBundle()
  for (const pack of packs) {
    if (!pack.enabled) continue
    merged.species = mergeById(merged.species, pack.bundle.species)
    merged.backgrounds = mergeById(merged.backgrounds, pack.bundle.backgrounds)
    merged.classes = mergeById(merged.classes, pack.bundle.classes)
    merged.feats = mergeById(merged.feats, pack.bundle.feats)
    merged.equipment = mergeById(merged.equipment, pack.bundle.equipment)
    merged.spells = mergeById(merged.spells, pack.bundle.spells)
  }
  return merged
}

const builtinHomebrewModules = import.meta.glob<Record<string, unknown>>(
  './homebrew/*.json',
  { eager: true, import: 'default' },
)

function loadBuiltinPacks(): HomebrewPack[] {
  const packs: HomebrewPack[] = []
  const entries = Object.entries(builtinHomebrewModules).sort(([a], [b]) =>
    a.localeCompare(b),
  )
  for (const [path, raw] of entries) {
    if (!isPlainObject(raw)) continue
    const fileName = path.split('/').pop() ?? 'homebrew-pack.json'
    const name = isNonEmptyString(raw.packName)
      ? raw.packName
      : isNonEmptyString(raw.name)
        ? raw.name
        : fileName.replace(/\.json$/i, '')
    const id = isNonEmptyString(raw.id) ? raw.id : slugifyPackId(name)
    const bundle = normalizeBundle(raw)
    if (countBundleItems(bundle) === 0) continue
    packs.push({
      id,
      name,
      enabled: true,
      bundle,
    })
  }
  return packs
}

function loadSeededIds(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = window.localStorage.getItem(HOMEBREW_SEEDED_STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? new Set(parsed.filter((id): id is string => isNonEmptyString(id)))
      : new Set()
  } catch {
    return new Set()
  }
}

function loadPacksFromStorage(): HomebrewPack[] {
  const builtinPacks = loadBuiltinPacks()
  if (typeof window === 'undefined') return builtinPacks

  let storedPacks: HomebrewPack[] = []
  try {
    const rawPacks = window.localStorage.getItem(HOMEBREW_PACKS_STORAGE_KEY)
    if (rawPacks) {
      const parsed = JSON.parse(rawPacks)
      if (Array.isArray(parsed)) {
        storedPacks = parsed
          .filter((p): p is Record<string, unknown> => isPlainObject(p))
          .map((p, idx) => ({
            id: isNonEmptyString(p.id) ? p.id : `pack-${idx + 1}`,
            name: isNonEmptyString(p.name) ? p.name : `Homebrew Pack ${idx + 1}`,
            enabled: typeof p.enabled === 'boolean' ? p.enabled : true,
            bundle: normalizeBundle(p.bundle),
          }))
      }
    } else {
      const rawLegacy = window.localStorage.getItem(HOMEBREW_STORAGE_KEY)
      if (rawLegacy) {
        const legacyBundle = normalizeBundle(JSON.parse(rawLegacy))
        if (countBundleItems(legacyBundle) > 0) {
          storedPacks = [
            {
              id: 'imported-homebrew',
              name: 'Imported Homebrew',
              enabled: true,
              bundle: legacyBundle,
            },
          ]
        }
      }
    }
  } catch {
    storedPacks = []
  }

  const seededIds = loadSeededIds()
  let didSeed = false
  for (const builtin of builtinPacks) {
    if (seededIds.has(builtin.id)) continue
    seededIds.add(builtin.id)
    didSeed = true
    if (!storedPacks.some((p) => p.id === builtin.id)) {
      storedPacks.push(builtin)
    }
  }

  if (didSeed) {
    try {
      window.localStorage.setItem(
        HOMEBREW_SEEDED_STORAGE_KEY,
        JSON.stringify(Array.from(seededIds)),
      )
      window.localStorage.setItem(
        HOMEBREW_PACKS_STORAGE_KEY,
        JSON.stringify(storedPacks),
      )
    } catch {
      // Ignore storage quota errors during initial seed
    }
  }

  return storedPacks
}

let currentPacks: HomebrewPack[] = loadPacksFromStorage()
let currentBundle: HomebrewBundle = computeActiveBundle(currentPacks)
const listeners = new Set<() => void>()

function persistAndNotify(nextPacks: HomebrewPack[]): void {
  currentPacks = nextPacks
  currentBundle = computeActiveBundle(nextPacks)
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(
      HOMEBREW_PACKS_STORAGE_KEY,
      JSON.stringify(nextPacks),
    )
    window.localStorage.setItem(
      HOMEBREW_STORAGE_KEY,
      JSON.stringify(currentBundle),
    )
  }
  for (const listener of listeners) {
    listener()
  }
}

export function subscribeHomebrew(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getHomebrewSnapshot(): HomebrewBundle {
  return currentBundle
}

export function getHomebrewPacksSnapshot(): HomebrewPack[] {
  return currentPacks
}

function validateBaseEntity(
  entry: unknown,
  indexLabel: string,
): { ok: true; obj: Record<string, unknown> } | { ok: false; error: string } {
  if (!isPlainObject(entry)) {
    return { ok: false, error: `${indexLabel}: expected a JSON object.` }
  }
  if (!isNonEmptyString(entry.id)) {
    return {
      ok: false,
      error: `${indexLabel}: missing required string field "id".`,
    }
  }
  if (!isNonEmptyString(entry.name)) {
    return {
      ok: false,
      error: `${indexLabel}: missing required string field "name".`,
    }
  }
  return { ok: true, obj: entry }
}

function withDefaultSource<T extends Record<string, unknown>>(obj: T): T {
  return {
    ...obj,
    source: isNonEmptyString(obj.source) ? obj.source : 'Homebrew',
  }
}

function validateSpecies(
  entry: unknown,
  label: string,
): { ok: true; item: Species } | { ok: false; error: string } {
  const base = validateBaseEntity(entry, label)
  if (!base.ok) return base
  const obj = base.obj

  if (!Array.isArray(obj.sizeOptions) || obj.sizeOptions.length === 0) {
    return {
      ok: false,
      error: `${label}: Species requires a non-empty "sizeOptions" array.`,
    }
  }
  if (typeof obj.speed !== 'number') {
    return {
      ok: false,
      error: `${label}: Species requires a numeric "speed".`,
    }
  }
  if (!Array.isArray(obj.traits)) {
    return {
      ok: false,
      error: `${label}: Species requires a "traits" array.`,
    }
  }

  return {
    ok: true,
    item: withDefaultSource({
      creatureType: 'Humanoid',
      darkvision: 0,
      description: '',
      ...obj,
    }) as unknown as Species,
  }
}

function validateBackground(
  entry: unknown,
  label: string,
): { ok: true; item: Background } | { ok: false; error: string } {
  const base = validateBaseEntity(entry, label)
  if (!base.ok) return base
  const obj = base.obj

  if (
    !isPlainObject(obj.abilityScoreBoost) ||
    !Array.isArray(obj.abilityScoreBoost.choices)
  ) {
    return {
      ok: false,
      error: `${label}: Background requires "abilityScoreBoost.choices".`,
    }
  }
  if (!isPlainObject(obj.originFeat) || !isNonEmptyString(obj.originFeat.id)) {
    return {
      ok: false,
      error: `${label}: Background requires an "originFeat" object with an "id".`,
    }
  }
  if (!Array.isArray(obj.skillProficiencies)) {
    return {
      ok: false,
      error: `${label}: Background requires a "skillProficiencies" array.`,
    }
  }

  return {
    ok: true,
    item: withDefaultSource({
      description: '',
      toolProficiency: 'None',
      equipmentOptions: [],
      ...obj,
    }) as unknown as Background,
  }
}

function validateClass(
  entry: unknown,
  label: string,
): { ok: true; item: CharacterClass } | { ok: false; error: string } {
  const base = validateBaseEntity(entry, label)
  if (!base.ok) return base
  const obj = base.obj

  if (typeof obj.hitDie !== 'number') {
    return {
      ok: false,
      error: `${label}: Class requires a numeric "hitDie" (e.g. 8, 10, 12).`,
    }
  }
  if (!Array.isArray(obj.savingThrowProficiencies)) {
    return {
      ok: false,
      error: `${label}: Class requires a "savingThrowProficiencies" array.`,
    }
  }
  if (
    !isPlainObject(obj.skillChoices) ||
    typeof obj.skillChoices.count !== 'number' ||
    !Array.isArray(obj.skillChoices.options)
  ) {
    return {
      ok: false,
      error: `${label}: Class requires "skillChoices" with "count" and "options".`,
    }
  }
  if (!Array.isArray(obj.features)) {
    return {
      ok: false,
      error: `${label}: Class requires a "features" array.`,
    }
  }

  return {
    ok: true,
    item: withDefaultSource({
      description: '',
      primaryAbilities: [],
      armorTraining: [],
      weaponProficiencies: [],
      spellcasting: null,
      startingEquipmentOptions: [],
      ...obj,
    }) as unknown as CharacterClass,
  }
}

function validateFeat(
  entry: unknown,
  label: string,
): { ok: true; item: Feat } | { ok: false; error: string } {
  const base = validateBaseEntity(entry, label)
  if (!base.ok) return base
  const obj = base.obj

  if (
    obj.category !== 'Origin' &&
    obj.category !== 'General' &&
    obj.category !== 'Fighting Style'
  ) {
    return {
      ok: false,
      error: `${label}: Feat "category" must be "Origin", "General", or "Fighting Style".`,
    }
  }
  if (!isNonEmptyString(obj.description)) {
    return {
      ok: false,
      error: `${label}: Feat requires a "description" string.`,
    }
  }

  return {
    ok: true,
    item: withDefaultSource(obj) as unknown as Feat,
  }
}

function validateEquipment(
  entry: unknown,
  label: string,
): { ok: true; item: EquipmentItem } | { ok: false; error: string } {
  const base = validateBaseEntity(entry, label)
  if (!base.ok) return base
  const obj = base.obj

  if (
    obj.category !== 'weapon' &&
    obj.category !== 'armor' &&
    obj.category !== 'pack'
  ) {
    return {
      ok: false,
      error: `${label}: Equipment "category" must be "weapon", "armor", or "pack".`,
    }
  }
  if (typeof obj.weight !== 'number' || typeof obj.costGp !== 'number') {
    return {
      ok: false,
      error: `${label}: Equipment requires numeric "weight" and "costGp".`,
    }
  }

  if (obj.category === 'weapon') {
    if (!isNonEmptyString(obj.damageDice) || !isNonEmptyString(obj.damageType)) {
      return {
        ok: false,
        error: `${label}: Weapon requires "damageDice" and "damageType".`,
      }
    }
    return {
      ok: true,
      item: withDefaultSource({
        weaponCategory: 'Simple',
        attackType: 'Melee',
        properties: [],
        range: null,
        mastery: 'Vex',
        ...obj,
      }) as unknown as WeaponItem,
    }
  }

  if (obj.category === 'armor') {
    if (typeof obj.baseAc !== 'number') {
      return {
        ok: false,
        error: `${label}: Armor requires a numeric "baseAc".`,
      }
    }
    return {
      ok: true,
      item: withDefaultSource({
        armorCategory: 'Light',
        dexCap: null,
        acBonus: 0,
        strengthRequirement: null,
        stealthDisadvantage: false,
        ...obj,
      }) as unknown as ArmorItem,
    }
  }

  return {
    ok: true,
    item: withDefaultSource({
      description: '',
      contents: [],
      ...obj,
    }) as unknown as EquipmentPackItem,
  }
}

function validateSpell(
  entry: unknown,
  label: string,
): { ok: true; item: Spell } | { ok: false; error: string } {
  const base = validateBaseEntity(entry, label)
  if (!base.ok) return base
  const obj = base.obj

  if (typeof obj.level !== 'number' || obj.level < 0 || obj.level > 9) {
    return {
      ok: false,
      error: `${label}: Spell requires numeric "level" (0-9).`,
    }
  }
  if (!isNonEmptyString(obj.school)) {
    return {
      ok: false,
      error: `${label}: Spell requires a "school" string.`,
    }
  }
  if (!Array.isArray(obj.classes)) {
    return {
      ok: false,
      error: `${label}: Spell requires a "classes" array.`,
    }
  }
  if (!isNonEmptyString(obj.description)) {
    return {
      ok: false,
      error: `${label}: Spell requires a "description" string.`,
    }
  }

  return {
    ok: true,
    item: withDefaultSource({
      castingTime: '1 Action',
      range: 'Self',
      components: { verbal: true, somatic: true, material: null },
      duration: 'Instantaneous',
      concentration: false,
      ritual: false,
      ...obj,
    }) as unknown as Spell,
  }
}

/**
 * Parses and validates a custom homebrew JSON file (single item or array) for a category.
 */
export function parseHomebrewJson<C extends HomebrewCategory>(
  category: C,
  rawText: string,
):
  | { ok: true; items: HomebrewBundle[keyof HomebrewBundle] }
  | { ok: false; error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { ok: false, error: 'File is not valid JSON.' }
  }

  const entries = Array.isArray(parsed) ? parsed : [parsed]
  if (entries.length === 0) {
    return { ok: false, error: 'JSON array is empty.' }
  }

  const validated: unknown[] = []
  for (let i = 0; i < entries.length; i += 1) {
    const label = entries.length > 1 ? `Item #${i + 1}` : 'Entry'
    let result:
      | { ok: true; item: unknown }
      | { ok: false; error: string }

    switch (category) {
      case 'species':
        result = validateSpecies(entries[i], label)
        break
      case 'background':
        result = validateBackground(entries[i], label)
        break
      case 'class':
        result = validateClass(entries[i], label)
        break
      case 'feat':
        result = validateFeat(entries[i], label)
        break
      case 'equipment':
        result = validateEquipment(entries[i], label)
        break
      case 'spell':
        result = validateSpell(entries[i], label)
        break
    }

    if (!result.ok) {
      return result
    }
    validated.push(result.item)
  }

  return {
    ok: true,
    items: validated as HomebrewBundle[keyof HomebrewBundle],
  }
}

export function isHomebrewPackJson(rawText: string): boolean {
  try {
    const parsed: unknown = JSON.parse(rawText)
    if (!isPlainObject(parsed)) return false
    const bundleKeys: Array<keyof HomebrewBundle> = [
      'species',
      'backgrounds',
      'classes',
      'feats',
      'equipment',
      'spells',
    ]
    return bundleKeys.some((key) => Array.isArray(parsed[key]))
  } catch {
    return false
  }
}

function slugifyPackId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/\.json$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || `pack-${Date.now()}`
}

function upsertPack(pack: HomebrewPack): void {
  const idx = currentPacks.findIndex((p) => p.id === pack.id)
  const nextPacks =
    idx >= 0
      ? currentPacks.map((p, i) => (i === idx ? pack : p))
      : [...currentPacks, pack]
  persistAndNotify(nextPacks)
}

export function parseAndImportHomebrewPack(
  rawText: string,
  fileName?: string,
):
  | {
      ok: true
      counts: Partial<Record<HomebrewCategory, number>>
      total: number
      packName: string
    }
  | { ok: false; error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { ok: false, error: 'File is not valid JSON.' }
  }
  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Pack JSON must be an object.' }
  }

  const packBundle = emptyBundle()
  const counts: Partial<Record<HomebrewCategory, number>> = {}
  let total = 0

  const categories: HomebrewCategory[] = [
    'species',
    'background',
    'class',
    'feat',
    'equipment',
    'spell',
  ]

  for (const cat of categories) {
    const key = HOMEBREW_CATEGORY_META[cat].bundleKey
    const rawList = parsed[key]
    if (rawList === undefined) continue
    if (!Array.isArray(rawList)) {
      return { ok: false, error: `"${key}" must be an array.` }
    }
    if (rawList.length === 0) continue

    const res = parseHomebrewJson(cat, JSON.stringify(rawList))
    if (!res.ok) return res

    packBundle[key] = res.items as never
    counts[cat] = res.items.length
    total += res.items.length
  }

  if (total === 0) {
    return { ok: false, error: 'Pack JSON contains no importable entries.' }
  }

  const rawName = isNonEmptyString(parsed.packName)
    ? parsed.packName
    : isNonEmptyString(parsed.name)
      ? parsed.name
      : isNonEmptyString(fileName)
        ? fileName.replace(/\.json$/i, '')
        : 'Custom Homebrew Pack'

  const packId = isNonEmptyString(parsed.id)
    ? parsed.id
    : slugifyPackId(rawName)

  upsertPack({
    id: packId,
    name: rawName,
    enabled: true,
    bundle: packBundle,
  })

  return { ok: true, counts, total, packName: rawName }
}

function mergeById<T extends { id: string }>(
  existing: readonly T[],
  incoming: readonly T[],
): T[] {
  const map = new Map<string, T>()
  for (const item of existing) {
    map.set(item.id, item)
  }
  for (const item of incoming) {
    map.set(item.id, item)
  }
  return Array.from(map.values())
}

export function addHomebrewItems(
  category: HomebrewCategory,
  items: HomebrewBundle[keyof HomebrewBundle],
  packName?: string,
): number {
  const key = HOMEBREW_CATEGORY_META[category].bundleKey
  const resolvedName = isNonEmptyString(packName)
    ? packName.replace(/\.json$/i, '')
    : items.length === 1 && isNonEmptyString(items[0]?.name)
      ? items[0].name
      : `Custom ${HOMEBREW_CATEGORY_META[category].pluralLabel}`

  const packId = slugifyPackId(resolvedName)
  const existing = currentPacks.find((p) => p.id === packId)
  const baseBundle = existing ? { ...existing.bundle } : emptyBundle()
  baseBundle[key] = mergeById(
    baseBundle[key] as Array<{ id: string }>,
    items as Array<{ id: string }>,
  ) as never

  upsertPack({
    id: packId,
    name: resolvedName,
    enabled: true,
    bundle: baseBundle,
  })
  return items.length
}

export function toggleHomebrewPack(packId: string): void {
  const nextPacks = currentPacks.map((pack) =>
    pack.id === packId ? { ...pack, enabled: !pack.enabled } : pack,
  )
  persistAndNotify(nextPacks)
}

export function removeHomebrewPack(packId: string): void {
  persistAndNotify(currentPacks.filter((pack) => pack.id !== packId))
}

export function removeHomebrewItem(
  category: HomebrewCategory,
  id: string,
): void {
  const key = HOMEBREW_CATEGORY_META[category].bundleKey
  const nextPacks = currentPacks
    .map((pack) => {
      const filtered = (pack.bundle[key] as Array<{ id: string }>).filter(
        (item) => item.id !== id,
      )
      return {
        ...pack,
        bundle: {
          ...pack.bundle,
          [key]: filtered,
        },
      }
    })
    .filter((pack) => countBundleItems(pack.bundle) > 0)

  persistAndNotify(nextPacks)
}

export function clearAllHomebrew(): void {
  persistAndNotify([])
}

export function getHomebrewTemplateJson(category: HomebrewCategory): string {
  switch (category) {
    case 'species':
      return JSON.stringify(
        {
          id: 'custom-foxfolk',
          name: 'Foxfolk',
          source: 'Homebrew',
          creatureType: 'Humanoid',
          sizeOptions: ['Medium', 'Small'],
          speed: 35,
          darkvision: 60,
          description: 'Agile, keen-sensed wanderers of twilight forests.',
          traits: [
            {
              name: 'Keen Hearing',
              description: 'You have Advantage on Perception checks that rely on hearing.',
            },
          ],
        },
        null,
        2,
      )
    case 'background':
      return JSON.stringify(
        {
          id: 'custom-archivist',
          name: 'Archivist',
          source: 'Homebrew',
          description: 'Keeper of forgotten lore and ancient ledgers.',
          abilityScoreBoost: {
            choices: ['INT', 'WIS', 'CHA'],
            options: [
              { label: '+2 / +1', distribution: [2, 1] },
              { label: '+1 / +1 / +1', distribution: [1, 1, 1] },
            ],
          },
          originFeat: {
            id: 'skilled',
            name: 'Skilled',
            category: 'Origin',
            description: 'You gain proficiency in any combination of three skills or tools.',
          },
          skillProficiencies: ['History', 'Investigation'],
          toolProficiency: "Calligrapher's Supplies",
          equipmentOptions: [
            {
              label: 'A: Scholar Gear + 15 GP',
              items: ['Dagger'],
              gold: 15,
            },
          ],
        },
        null,
        2,
      )
    case 'class':
      return JSON.stringify(
        {
          id: 'custom-warden',
          name: 'Warden',
          source: 'Homebrew',
          description: 'Stalwart guardian of wild places and ancient groves.',
          hitDie: 10,
          primaryAbilities: ['STR', 'WIS'],
          savingThrowProficiencies: ['STR', 'CON'],
          armorTraining: ['Light', 'Medium', 'Shields'],
          weaponProficiencies: ['Simple', 'Martial'],
          skillChoices: {
            count: 2,
            options: ['Athletics', 'Nature', 'Perception', 'Survival'],
          },
          spellcasting: null,
          startingEquipmentOptions: [
            {
              label: 'A: Scale Mail, Longsword, Shield & 10 GP',
              items: ['Scale Mail', 'Longsword', 'Shield'],
              gold: 10,
            },
          ],
          features: [
            {
              level: 1,
              name: 'Rooted Stance',
              description: 'You have Advantage on saving throws against being moved against your will.',
            },
          ],
        },
        null,
        2,
      )
    case 'feat':
      return JSON.stringify(
        {
          id: 'custom-quick-step',
          name: 'Quick Step',
          source: 'Homebrew',
          category: 'Origin',
          prerequisite: null,
          description: 'Your Speed increases by 5 feet, and Opportunity Attacks against you have Disadvantage.',
        },
        null,
        2,
      )
    case 'equipment':
      return JSON.stringify(
        {
          id: 'custom-moonblade',
          name: 'Moonblade',
          source: 'Homebrew',
          category: 'weapon',
          weaponCategory: 'Martial',
          attackType: 'Melee',
          damageDice: '1d8',
          damageType: 'Slashing',
          properties: ['Finesse', 'Light'],
          range: null,
          mastery: 'Vex',
          weight: 2,
          costGp: 50,
        },
        null,
        2,
      )
    case 'spell':
      return JSON.stringify(
        {
          id: 'custom-spark-bolt',
          name: 'Spark Bolt',
          source: 'Homebrew',
          level: 1,
          school: 'Evocation',
          castingTime: '1 Action',
          range: '60 feet',
          components: {
            verbal: true,
            somatic: true,
            material: null,
          },
          duration: 'Instantaneous',
          concentration: false,
          ritual: false,
          classes: ['Wizard'],
          description: 'Hurl a crackling arc of lightning at a target within range, dealing 3d6 Lightning damage on a hit.',
          higherLevel: 'When cast using a spell slot of 2nd level or higher, the damage increases by 1d6 per slot level above 1st.',
        },
        null,
        2,
      )
  }
}
