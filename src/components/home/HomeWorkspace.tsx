import {
  Check,
  Copy,
  Download,
  Heart,
  Pencil,
  Play,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import type { TabId } from '../../config/tabs'
import type { CharacterBuildState } from '../../types/character'
import {
  computeCharacterSummary,
  createInitialCharacterState,
} from '../../utils/characterCalculations'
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
import { createSampleHeroState } from '../../utils/sampleHero'
import { CharacterPortrait } from '../shared/CharacterPortrait'

interface HomeWorkspaceProps {
  state: CharacterBuildState
  activeRosterId: string | null
  onChangeState: React.Dispatch<React.SetStateAction<CharacterBuildState>>
  onSelectRosterId: (id: string | null) => void
  onNavigateTab: (tab: TabId) => void
}

interface FeedbackMessage {
  kind: 'success' | 'error'
  text: string
}

/**
 * Default landing view ("My Characters") displaying saved characters as
 * visual cards with portrait, level, species, class/subclass, AC, Max HP,
 * and Play / Edit / Duplicate / Export / Delete actions.
 */
export function HomeWorkspace({
  state,
  activeRosterId,
  onChangeState,
  onSelectRosterId,
  onNavigateTab,
}: HomeWorkspaceProps) {
  const [roster, setRoster] = useState<SavedCharacterRecord[]>(loadRoster)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleOpenRecord = (record: SavedCharacterRecord, targetTab: TabId) => {
    onChangeState(cloneCharacterState(record.state))
    onSelectRosterId(record.id)
    setConfirmDeleteId(null)
    onNavigateTab(targetTab)
  }

  const handleCreateNew = () => {
    onChangeState(createInitialCharacterState())
    onSelectRosterId(null)
    onNavigateTab('build')
  }

  const handleQuickStartSample = () => {
    const sampleState = createSampleHeroState()
    const { records, savedRecord } = upsertRosterRecord(
      roster,
      sampleState,
      null,
    )
    setRoster(records)
    onChangeState(cloneCharacterState(savedRecord.state))
    onSelectRosterId(savedRecord.id)
    onNavigateTab('play')
  }

  const handleDuplicate = async (recordId: string) => {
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
      text: `Duplicated "${duplicated.state.name}".`,
    })
  }

  const handleExport = async (record: SavedCharacterRecord) => {
    const jsonText = await buildCharacterExportJson(record.state)
    triggerJsonDownload(getCharacterExportFilename(record.state.name), jsonText)
    setFeedback({
      kind: 'success',
      text: `Exported "${record.state.name}" as .json.`,
    })
  }

  const handleDelete = (recordId: string) => {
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
        ? `Deleted "${target.state.name}" from My Characters.`
        : 'Deleted character.',
    })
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
        text: `Imported "${savedRecord.state.name}" from ${file.name}.`,
      })
    } catch {
      setFeedback({
        kind: 'error',
        text: `Failed to read ${file.name}.`,
      })
    }
  }

  return (
    <section
      id="panel-home"
      role="tabpanel"
      aria-labelledby="tab-home"
      className="space-y-6"
    >
      {/* Page Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg shadow-black/20 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-100">
                My Characters
              </h1>
              <span className="rounded-full border border-slate-700 bg-slate-950/80 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                {roster.length} {roster.length === 1 ? 'hero' : 'heroes'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Launch a playable D&amp;D 2024 sheet, continue building, or start a new adventurer.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleQuickStartSample}
            className="inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Quick-Start Sample Hero</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Import .json</span>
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
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs ${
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

      {/* Visual Character Card Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* + Create New Character Card */}
        <button
          type="button"
          onClick={handleCreateNew}
          className="group flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-800 bg-slate-900/35 p-6 text-center transition-all hover:border-amber-500/60 hover:bg-slate-900/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-amber-400 transition-transform group-hover:scale-105 group-hover:border-amber-500/50">
            <Plus className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-100 group-hover:text-amber-300">
              + Create New Character
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Start a fresh D&amp;D 2024 hero in the step-by-step builder
            </p>
          </div>
        </button>

        {/* Saved Character Cards */}
        {roster.map((record) => {
          const isActive = record.id === activeRosterId
          const isConfirmingDelete = confirmDeleteId === record.id
          const summary = computeCharacterSummary(record.state)

          const speciesText = summary.species
            ? summary.species.name
            : 'No Species'
          const classText = summary.characterClass
            ? summary.subclass
              ? `${summary.characterClass.name} (${summary.subclass.name})`
              : summary.characterClass.name
            : 'No Class'

          return (
            <article
              key={record.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 shadow-lg shadow-black/20 transition-colors ${
                isActive
                  ? 'border-amber-500/50 bg-slate-900/90'
                  : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
              }`}
            >
              {/* Card Header: Portrait, Name, Level, Species & Class */}
              <div>
                <div className="flex items-start gap-3.5">
                  <CharacterPortrait
                    portrait={record.state.portrait}
                    name={record.state.name}
                    sizeClass="h-14 w-14"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-base font-bold text-slate-100">
                        {record.state.name.trim() || 'Unnamed Adventurer'}
                      </h2>
                      {isActive && (
                        <span className="shrink-0 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-amber-400/90">
                      Level {summary.level} {speciesText}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {classText}
                    </p>
                  </div>
                </div>

                {/* Vitals Row: AC & Max HP */}
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300">
                      <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>AC</span>
                    </span>
                    <span className="text-base font-bold text-slate-100">
                      {summary.ac.value}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300">
                      <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Max HP</span>
                    </span>
                    <span className="text-base font-bold text-slate-100">
                      {summary.hp.max ?? '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Actions: Play, Edit, Duplicate, Export, Delete */}
              <div className="mt-4 space-y-2.5 border-t border-slate-800/80 pt-3.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenRecord(record, 'play')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Play</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenRecord(record, 'build')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDuplicate(record.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100"
                      title="Duplicate character"
                    >
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Duplicate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExport(record)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100"
                      title="Export character JSON"
                    >
                      <Download className="h-3 w-3" aria-hidden="true" />
                      <span>Export JSON</span>
                    </button>
                  </div>

                  {isConfirmingDelete ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(record.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/20 px-2 py-1.5 text-[11px] font-semibold text-rose-200 transition-colors hover:bg-rose-500/30"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>Confirm</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-1.5 text-[11px] text-slate-400 hover:text-slate-200"
                        aria-label="Cancel delete"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(record.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/60 px-2 py-1.5 text-[11px] font-medium text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-300"
                      title="Delete character"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
