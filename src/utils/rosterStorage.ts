import type {
  CharacterBuildState,
  CharacterPortraitRef,
} from '../types/character'
import { createInitialCharacterState } from './characterCalculations'
import { deletePortrait, loadPortrait } from './portraitStorage'

export const ROSTER_STORAGE_KEY = 'pettingzoo.roster.v1'
export const CHARACTER_EXPORT_FORMAT = 'pettingzoo-character'
export const CHARACTER_EXPORT_VERSION = 1

export interface SavedCharacterRecord {
  id: string
  savedAt: string
  updatedAt: string
  state: CharacterBuildState
}

export interface CharacterExportEnvelope {
  format: typeof CHARACTER_EXPORT_FORMAT
  version: typeof CHARACTER_EXPORT_VERSION
  exportedAt: string
  character: CharacterBuildState
  portraitDataUrl?: string | null
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `char-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function cloneCharacterState(
  state: CharacterBuildState,
): CharacterBuildState {
  return JSON.parse(JSON.stringify(state)) as CharacterBuildState
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizePortraitRef(value: unknown): CharacterPortraitRef | null {
  if (!isPlainObject(value)) return null
  if (value.kind === 'preset' && typeof value.presetId === 'string' && value.presetId.trim()) {
    return { kind: 'preset', presetId: value.presetId }
  }
  if (value.kind === 'custom' && typeof value.portraitId === 'string' && value.portraitId.trim()) {
    return { kind: 'custom', portraitId: value.portraitId }
  }
  return null
}

/**
 * Normalizes and validates an imported character JSON object (either a versioned
 * export envelope or a raw CharacterBuildState).
 */
export function parseImportedCharacterJson(
  rawText: string,
):
  | {
      ok: true
      state: CharacterBuildState
      portraitDataUrl: string | null
    }
  | { ok: false; error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { ok: false, error: 'File is not valid JSON.' }
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Character JSON must be an object.' }
  }

  let candidate: unknown = parsed
  let portraitDataUrl: string | null = null
  if (parsed.format === CHARACTER_EXPORT_FORMAT) {
    if (!isPlainObject(parsed.character)) {
      return {
        ok: false,
        error: 'Export file is missing the "character" object.',
      }
    }
    candidate = parsed.character
    if (
      typeof parsed.portraitDataUrl === 'string' &&
      parsed.portraitDataUrl.startsWith('data:image/')
    ) {
      portraitDataUrl = parsed.portraitDataUrl
    }
  }

  if (!isPlainObject(candidate)) {
    return { ok: false, error: 'Invalid character data structure.' }
  }

  // Require at least one recognizable character field so arbitrary JSON isn't accepted silently
  const hasRecognizableField =
    typeof candidate.name === 'string' ||
    isPlainObject(candidate.baseAbilities) ||
    'speciesId' in candidate ||
    'classId' in candidate

  if (!hasRecognizableField) {
    return {
      ok: false,
      error:
        'JSON does not appear to be a Petting Zoo character (missing name, baseAbilities, speciesId, or classId).',
    }
  }

  const defaults = createInitialCharacterState()
  const baseAbilities = isPlainObject(candidate.baseAbilities)
    ? {
        STR:
          typeof candidate.baseAbilities.STR === 'number'
            ? candidate.baseAbilities.STR
            : defaults.baseAbilities.STR,
        DEX:
          typeof candidate.baseAbilities.DEX === 'number'
            ? candidate.baseAbilities.DEX
            : defaults.baseAbilities.DEX,
        CON:
          typeof candidate.baseAbilities.CON === 'number'
            ? candidate.baseAbilities.CON
            : defaults.baseAbilities.CON,
        INT:
          typeof candidate.baseAbilities.INT === 'number'
            ? candidate.baseAbilities.INT
            : defaults.baseAbilities.INT,
        WIS:
          typeof candidate.baseAbilities.WIS === 'number'
            ? candidate.baseAbilities.WIS
            : defaults.baseAbilities.WIS,
        CHA:
          typeof candidate.baseAbilities.CHA === 'number'
            ? candidate.baseAbilities.CHA
            : defaults.baseAbilities.CHA,
      }
    : defaults.baseAbilities

  const normalized: CharacterBuildState = {
    ...defaults,
    ...(candidate as Partial<CharacterBuildState>),
    name:
      typeof candidate.name === 'string' && candidate.name.trim()
        ? candidate.name
        : defaults.name,
    level:
      typeof candidate.level === 'number' &&
      Number.isFinite(candidate.level) &&
      candidate.level >= 1
        ? Math.floor(candidate.level)
        : defaults.level,
    baseAbilities,
    classSkills: Array.isArray(candidate.classSkills)
      ? candidate.classSkills.filter((s): s is string => typeof s === 'string')
      : defaults.classSkills,
    selectedFeatIds: Array.isArray(candidate.selectedFeatIds)
      ? candidate.selectedFeatIds.filter(
          (s): s is string => typeof s === 'string',
        )
      : defaults.selectedFeatIds,
    inventory: Array.isArray(candidate.inventory)
      ? (candidate.inventory as CharacterBuildState['inventory'])
      : defaults.inventory,
    preparedCantripIds: Array.isArray(candidate.preparedCantripIds)
      ? candidate.preparedCantripIds.filter(
          (s): s is string => typeof s === 'string',
        )
      : defaults.preparedCantripIds,
    preparedSpellIds: Array.isArray(candidate.preparedSpellIds)
      ? candidate.preparedSpellIds.filter(
          (s): s is string => typeof s === 'string',
        )
      : defaults.preparedSpellIds,
    gold:
      typeof candidate.gold === 'number' && Number.isFinite(candidate.gold)
        ? candidate.gold
        : defaults.gold,
    portrait: normalizePortraitRef(candidate.portrait),
  }

  return { ok: true, state: normalized, portraitDataUrl }
}

/**
 * Loads all saved character records from localStorage, sorted by most recently updated.
 */
export function loadRoster(): SavedCharacterRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(ROSTER_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (entry): entry is SavedCharacterRecord =>
          isPlainObject(entry) &&
          typeof entry.id === 'string' &&
          typeof entry.savedAt === 'string' &&
          typeof entry.updatedAt === 'string' &&
          isPlainObject(entry.state),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  } catch {
    return []
  }
}

export function saveRoster(records: SavedCharacterRecord[]): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(records))
}

export function upsertRosterRecord(
  records: SavedCharacterRecord[],
  state: CharacterBuildState,
  existingId?: string | null,
): { records: SavedCharacterRecord[]; savedRecord: SavedCharacterRecord } {
  const now = new Date().toISOString()
  const cloned = cloneCharacterState(state)

  if (existingId) {
    const existing = records.find((r) => r.id === existingId)
    if (existing) {
      const updated: SavedCharacterRecord = {
        ...existing,
        updatedAt: now,
        state: cloned,
      }
      const next = [updated, ...records.filter((r) => r.id !== existingId)]
      saveRoster(next)
      return { records: next, savedRecord: updated }
    }
  }

  const created: SavedCharacterRecord = {
    id: generateId(),
    savedAt: now,
    updatedAt: now,
    state: cloned,
  }
  const next = [created, ...records]
  saveRoster(next)
  return { records: next, savedRecord: created }
}

export function duplicateRosterRecord(
  records: SavedCharacterRecord[],
  recordId: string,
): { records: SavedCharacterRecord[]; duplicated: SavedCharacterRecord } | null {
  const source = records.find((r) => r.id === recordId)
  if (!source) return null

  const now = new Date().toISOString()
  const baseName = source.state.name.trim() || 'Unnamed Adventurer'
  const copyName = baseName.endsWith('(Copy)')
    ? baseName
    : `${baseName} (Copy)`

  const duplicated: SavedCharacterRecord = {
    id: generateId(),
    savedAt: now,
    updatedAt: now,
    state: {
      ...cloneCharacterState(source.state),
      name: copyName,
    },
  }

  const next = [duplicated, ...records]
  saveRoster(next)
  return { records: next, duplicated }
}

export function deleteRosterRecord(
  records: SavedCharacterRecord[],
  recordId: string,
): SavedCharacterRecord[] {
  const next = records.filter((r) => r.id !== recordId)
  saveRoster(next)
  return next
}

/**
 * Deletes a deleted record's custom portrait from IndexedDB if no remaining
 * roster record or active character state still references it.
 */
export function cleanupOrphanedPortrait(
  remainingRecords: SavedCharacterRecord[],
  deletedRecord: SavedCharacterRecord | undefined,
  activeState: CharacterBuildState,
  activeRosterId: string | null,
): void {
  if (deletedRecord?.state.portrait?.kind !== 'custom') return
  const targetPortraitId = deletedRecord.state.portrait.portraitId
  const stillInRoster = remainingRecords.some(
    (r) =>
      r.state.portrait?.kind === 'custom' &&
      r.state.portrait.portraitId === targetPortraitId,
  )
  const stillInActive =
    activeRosterId !== deletedRecord.id &&
    activeState.portrait?.kind === 'custom' &&
    activeState.portrait.portraitId === targetPortraitId
  if (!stillInRoster && !stillInActive) {
    void deletePortrait(targetPortraitId)
  }
}

export function serializeCharacterForExport(
  state: CharacterBuildState,
  portraitDataUrl?: string | null,
): string {
  const envelope: CharacterExportEnvelope = {
    format: CHARACTER_EXPORT_FORMAT,
    version: CHARACTER_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    character: cloneCharacterState(state),
    ...(portraitDataUrl ? { portraitDataUrl } : {}),
  }
  return JSON.stringify(envelope, null, 2)
}

/**
 * Serializes a character for .json export, embedding any custom portrait
 * stored in IndexedDB as a data URL so the export is self-contained.
 */
export async function buildCharacterExportJson(
  state: CharacterBuildState,
): Promise<string> {
  let portraitDataUrl: string | null = null
  if (state.portrait?.kind === 'custom') {
    portraitDataUrl = await loadPortrait(state.portrait.portraitId)
  }
  return serializeCharacterForExport(state, portraitDataUrl)
}

export function getCharacterExportFilename(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug || 'character'}.character.json`
}

export function triggerJsonDownload(filename: string, jsonText: string): void {
  const blob = new Blob([jsonText], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
