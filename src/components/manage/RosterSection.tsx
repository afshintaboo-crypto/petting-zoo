import {
  Check,
  Copy,
  Download,
  FolderOpen,
  PlusCircle,
  Save,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { getBackgroundById, getClassById, getSpeciesById } from '../../data'
import type { CharacterBuildState } from '../../types/character'
import { createInitialCharacterState } from '../../utils/characterCalculations'
import {
  copyPortrait,
  generatePortraitId,
  savePortrait,
} from '../../utils/portraitStorage'
import {
  type SavedCharacterRecord,
  buildCharacterExportJson,
  cleanupOrphanedPortrait,
  cloneCharacterState,
  deleteRosterRecord,
  duplicateRosterRecord,
  getCharacterExportFilename,
  loadRoster,
  parseImportedCharacterJson,
  triggerJsonDownload,
  upsertRosterRecord,
} from '../../utils/rosterStorage'
import { CharacterPortrait } from '../shared/CharacterPortrait'

interface RosterSectionProps {
  state: CharacterBuildState
  activeRosterId: string | null
  onChangeState: React.Dispatch<React.SetStateAction<CharacterBuildState>>
  onSelectRosterId: (id: string | null) => void
}

interface FeedbackMessage {
  kind: 'success' | 'error'
  text: string
}

function formatSavedDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Unknown date'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/**
 * Character Roster panel: save to localStorage, load, duplicate, delete,
 * and export/import characters as .json files.
 */
export function RosterSection({
  state,
  activeRosterId,
  onChangeState,
  onSelectRosterId,
}: RosterSectionProps) {
  const [roster, setRoster] = useState<SavedCharacterRecord[]>(loadRoster)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleSaveUpdate = () => {
    const { records, savedRecord } = upsertRosterRecord(
      roster,
      state,
      activeRosterId,
    )
    setRoster(records)
    onSelectRosterId(savedRecord.id)
    setFeedback({
      kind: 'success',
      text: activeRosterId
        ? `Updated "${savedRecord.state.name}" in roster.`
        : `Saved "${savedRecord.state.name}" to roster.`,
    })
  }

  const handleSaveAsNew = () => {
    const { records, savedRecord } = upsertRosterRecord(roster, state, null)
    setRoster(records)
    onSelectRosterId(savedRecord.id)
    setFeedback({
      kind: 'success',
      text: `Saved "${savedRecord.state.name}" as a new roster entry.`,
    })
  }

  const handleLoadRecord = (record: SavedCharacterRecord) => {
    onChangeState(cloneCharacterState(record.state))
    onSelectRosterId(record.id)
    setConfirmDeleteId(null)
    setFeedback({
      kind: 'success',
      text: `Loaded "${record.state.name}" into the builder.`,
    })
  }

  const handleDuplicateRecord = async (recordId: string) => {
    const result = duplicateRosterRecord(roster, recordId)
    if (!result) return

    let nextRecords = result.records
    const duplicated = result.duplicated
    if (duplicated.state.portrait?.kind === 'custom') {
      const newPortraitId = generatePortraitId()
      const copied = await copyPortrait(
        duplicated.state.portrait.portraitId,
        newPortraitId,
      )
      const updatedState: CharacterBuildState = {
        ...duplicated.state,
        portrait: copied ? { kind: 'custom', portraitId: newPortraitId } : null,
      }
      const updated = upsertRosterRecord(nextRecords, updatedState, duplicated.id)
      nextRecords = updated.records
    }

    setRoster(nextRecords)
    setFeedback({
      kind: 'success',
      text: `Duplicated as "${duplicated.state.name}".`,
    })
  }

  const handleDeleteRecord = (recordId: string) => {
    const target = roster.find((r) => r.id === recordId)
    const next = deleteRosterRecord(roster, recordId)
    setRoster(next)
    if (activeRosterId === recordId) {
      onSelectRosterId(null)
    }
    cleanupOrphanedPortrait(next, target, state, activeRosterId)
    setConfirmDeleteId(null)
    setFeedback({
      kind: 'success',
      text: target
        ? `Deleted "${target.state.name}" from roster.`
        : 'Deleted character from roster.',
    })
  }

  const handleNewCharacter = () => {
    onChangeState(createInitialCharacterState())
    onSelectRosterId(null)
    setFeedback({
      kind: 'success',
      text: 'Started a fresh character.',
    })
  }

  const handleExportCurrent = async () => {
    const jsonText = await buildCharacterExportJson(state)
    triggerJsonDownload(getCharacterExportFilename(state.name), jsonText)
    setFeedback({
      kind: 'success',
      text: `Exported "${state.name}" as .json.`,
    })
  }

  const handleExportRecord = async (record: SavedCharacterRecord) => {
    const jsonText = await buildCharacterExportJson(record.state)
    triggerJsonDownload(
      getCharacterExportFilename(record.state.name),
      jsonText,
    )
  }

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const parsed = parseImportedCharacterJson(text)
      if (!parsed.ok) {
        setFeedback({ kind: 'error', text: parsed.error })
        return
      }

      const importedState = cloneCharacterState(parsed.state)
      if (parsed.portraitDataUrl) {
        const newPortraitId = generatePortraitId()
        await savePortrait(newPortraitId, parsed.portraitDataUrl)
        importedState.portrait = { kind: 'custom', portraitId: newPortraitId }
      } else if (importedState.portrait?.kind === 'custom') {
        importedState.portrait = null
      }

      const { records, savedRecord } = upsertRosterRecord(
        roster,
        importedState,
        null,
      )
      setRoster(records)
      onChangeState(cloneCharacterState(savedRecord.state))
      onSelectRosterId(savedRecord.id)
      setFeedback({
        kind: 'success',
        text: `Imported and loaded "${savedRecord.state.name}" from ${file.name}.`,
      })
    } catch {
      setFeedback({
        kind: 'error',
        text: `Failed to read ${file.name}.`,
      })
    }
  }

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-black/20">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400">
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Character Roster
            </h2>
            <p className="text-xs text-slate-400">
              Save characters to browser storage, switch between builds, or export and import .json files.
            </p>
          </div>
        </div>

        <span className="rounded-full border border-slate-700 bg-slate-950/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
          {roster.length} saved
        </span>
      </div>

      {/* Primary Action Toolbar */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleSaveUpdate}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{activeRosterId ? 'Update Saved' : 'Save to Roster'}</span>
        </button>

        {activeRosterId && (
          <button
            type="button"
            onClick={handleSaveAsNew}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save as New</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleExportCurrent}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export .json</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Import .json</span>
        </button>

        <button
          type="button"
          onClick={handleNewCharacter}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
        >
          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Character</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportFile}
          className="hidden"
          aria-label="Import character JSON file"
        />
      </div>

      {feedback && (
        <div
          role="status"
          className={`mt-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
            feedback.kind === 'error'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-0.5 text-current/70 hover:text-current"
            aria-label="Dismiss message"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Saved Roster List */}
      <div className="mt-4 space-y-2.5">
        {roster.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-8 text-center">
            <p className="text-sm font-medium text-slate-300">
              No saved characters yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Click <span className="text-amber-400">Save to Roster</span> to store your current build in this browser, or import a .json character file.
            </p>
          </div>
        ) : (
          roster.map((record) => {
            const isActive = record.id === activeRosterId
            const isConfirmingDelete = confirmDeleteId === record.id
            const speciesName = record.state.speciesId
              ? (getSpeciesById(record.state.speciesId)?.name ??
                record.state.speciesId)
              : 'No Species'
            const className = record.state.classId
              ? (getClassById(record.state.classId)?.name ??
                record.state.classId)
              : 'No Class'
            const backgroundName = record.state.backgroundId
              ? (getBackgroundById(record.state.backgroundId)?.name ??
                record.state.backgroundId)
              : null

            return (
              <div
                key={record.id}
                className={`flex flex-col gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  isActive
                    ? 'border-amber-500/50 bg-amber-500/5'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <CharacterPortrait
                    portrait={record.state.portrait}
                    name={record.state.name}
                    sizeClass="h-11 w-11"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-slate-100">
                        {record.state.name || 'Unnamed Adventurer'}
                      </h3>
                      {isActive && (
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Level {record.state.level} {speciesName} {className}
                      {backgroundName ? ` · ${backgroundName}` : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Updated {formatSavedDate(record.updatedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleLoadRecord(record)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-500/50 hover:text-amber-300"
                  >
                    <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Load</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDuplicateRecord(record.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
                    title="Duplicate character"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Duplicate</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportRecord(record)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
                    title="Export character as JSON"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export</span>
                  </button>

                  {isConfirmingDelete ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDeleteRecord(record.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/20 px-2.5 py-1.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/30"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Confirm</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-400 hover:text-slate-200"
                        aria-label="Cancel delete"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(record.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-300"
                      title="Delete character"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}
