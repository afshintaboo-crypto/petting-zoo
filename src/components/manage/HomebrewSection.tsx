import {
  Check,
  Download,
  PackagePlus,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { useGameData } from '../../data'
import {
  HOMEBREW_CATEGORY_META,
  type HomebrewCategory,
  addHomebrewItems,
  clearAllHomebrew,
  countBundleItems,
  getHomebrewTemplateJson,
  isHomebrewPackJson,
  parseAndImportHomebrewPack,
  parseHomebrewJson,
  removeHomebrewItem,
  removeHomebrewPack,
  toggleHomebrewPack,
} from '../../data/homebrewStore'
import { triggerJsonDownload } from '../../utils/rosterStorage'

const CATEGORIES: readonly HomebrewCategory[] = [
  'species',
  'background',
  'class',
  'feat',
  'equipment',
  'spell',
]

interface FeedbackMessage {
  kind: 'success' | 'error'
  text: string
}

/**
 * Custom Homebrew Content panel: upload .json files for Species, Backgrounds,
 * Classes, Feats, Equipment, or Spells so they immediately appear alongside SRD 5.2 data.
 */
export function HomebrewSection() {
  const { homebrew, homebrewPacks } = useGameData()
  const [selectedCategory, setSelectedCategory] =
    useState<HomebrewCategory>('species')
  const [confirmClearAll, setConfirmClearAll] = useState(false)
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const totalHomebrewCount = homebrewPacks.reduce(
    (sum, pack) => sum + countBundleItems(pack.bundle),
    0,
  )

  const handleUploadFiles = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) return

    let addedTotal = 0
    for (const file of files) {
      try {
        const text = await file.text()
        if (isHomebrewPackJson(text)) {
          const packResult = parseAndImportHomebrewPack(text, file.name)
          if (!packResult.ok) {
            setFeedback({
              kind: 'error',
              text: `${file.name}: ${packResult.error}`,
            })
            return
          }
          addedTotal += packResult.total
          continue
        }
        const parsed = parseHomebrewJson(selectedCategory, text)
        if (!parsed.ok) {
          setFeedback({
            kind: 'error',
            text: `${file.name}: ${parsed.error}`,
          })
          return
        }
        addedTotal += addHomebrewItems(selectedCategory, parsed.items, file.name)
      } catch {
        setFeedback({
          kind: 'error',
          text: `Failed to read ${file.name}.`,
        })
        return
      }
    }

    const meta = HOMEBREW_CATEGORY_META[selectedCategory]
    setFeedback({
      kind: 'success',
      text: `Added ${addedTotal} custom ${
        addedTotal === 1 ? meta.label.toLowerCase() : meta.pluralLabel.toLowerCase()
      } entry${addedTotal === 1 ? '' : 's'} to the builder.`,
    })
  }

  const handleDownloadTemplate = () => {
    const template = getHomebrewTemplateJson(selectedCategory)
    triggerJsonDownload(`${selectedCategory}-template.json`, template)
  }

  const handleClearAll = () => {
    clearAllHomebrew()
    setConfirmClearAll(false)
    setFeedback({
      kind: 'success',
      text: 'Removed all custom homebrew content.',
    })
  }

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-black/20">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400">
            <PackagePlus className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Custom Homebrew Content
            </h2>
            <p className="text-xs text-slate-400">
              Upload .json files (single entry or array) to add custom options alongside built-in SRD 5.2 data.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-slate-700 bg-slate-950/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
            {totalHomebrewCount} custom
          </span>
          {totalHomebrewCount > 0 &&
            (confirmClearAll ? (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/20 px-2.5 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
                >
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>Confirm Clear</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1 text-slate-400 hover:text-slate-200"
                  aria-label="Cancel clear all"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-xs font-medium text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-300"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>Clear All</span>
              </button>
            ))}
        </div>
      </div>

      {/* Category Selector */}
      <div className="mt-4">
        <span className="block text-xs font-medium text-slate-400">
          Content Type
        </span>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CATEGORIES.map((category) => {
            const meta = HOMEBREW_CATEGORY_META[category]
            const count = homebrew[meta.bundleKey].length
            const isSelected = selectedCategory === category
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span>{meta.pluralLabel}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-200'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Upload & Template Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Upload {HOMEBREW_CATEGORY_META[selectedCategory].label} .json
          </span>
        </button>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Download Template</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          multiple
          onChange={handleUploadFiles}
          className="hidden"
          aria-label="Upload custom homebrew JSON"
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

      {/* Installed Homebrew Packs & Items */}
      <div className="mt-5 space-y-4">
        {homebrewPacks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-6 text-center">
            <p className="text-sm font-medium text-slate-300">
              No custom homebrew loaded
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Select a content type above and upload a .json file, or download a template to see the expected structure.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Homebrew Packs ({homebrewPacks.length})
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {homebrewPacks.map((pack) => {
                  const itemCount = countBundleItems(pack.bundle)
                  return (
                    <div
                      key={pack.id}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                        pack.enabled
                          ? 'border-slate-700 bg-slate-950/80'
                          : 'border-slate-800/70 bg-slate-950/40 opacity-75'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-xs font-semibold text-slate-100">
                            {pack.name}
                          </span>
                          <span className="shrink-0 rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                            {itemCount} {itemCount === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {pack.enabled
                            ? 'Active in Build, Equipment & Magic'
                            : 'Hidden from Build, Equipment & Magic'}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={pack.enabled}
                          aria-label={`Toggle ${pack.name}`}
                          onClick={() => toggleHomebrewPack(pack.id)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                            pack.enabled
                              ? 'border-emerald-500/60 bg-emerald-500/30'
                              : 'border-slate-700 bg-slate-800'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                              pack.enabled
                                ? 'translate-x-4 bg-emerald-400'
                                : 'translate-x-0.5 bg-slate-400'
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => removeHomebrewPack(pack.id)}
                          className="shrink-0 rounded-md border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-300"
                          title={`Delete ${pack.name}`}
                          aria-label={`Delete ${pack.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {CATEGORIES.map((category) => {
              const meta = HOMEBREW_CATEGORY_META[category]
              const items = homebrew[meta.bundleKey]
              if (items.length === 0) return null

              return (
                <div key={category} className="space-y-2">
                  <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Active {meta.pluralLabel} ({items.length})
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-xs font-semibold text-slate-100">
                              {item.name}
                            </span>
                            <span className="shrink-0 rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                              {item.source}
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-slate-500">
                            id: {item.id}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeHomebrewItem(category, item.id)}
                          className="shrink-0 rounded-md border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-300"
                          title={`Remove ${item.name}`}
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </>
        )}
      </div>
    </section>
  )
}
