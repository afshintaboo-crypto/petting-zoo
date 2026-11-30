import { Search, X } from 'lucide-react'
import type { SourceFilter } from '../../data'

interface SourceFilterBarProps {
  sourceFilter: SourceFilter
  onChangeSourceFilter: (filter: SourceFilter) => void
  searchQuery: string
  onChangeSearchQuery: (query: string) => void
  searchPlaceholder?: string
}

const FILTER_OPTIONS: ReadonlyArray<{ id: SourceFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'srd-2024', label: '2024 Core SRD' },
  { id: 'homebrew', label: 'Custom Homebrew' },
]

/**
 * Filter bar with clickable source pills ("All", "2024 Core SRD", "Custom Homebrew")
 * and a name search input.
 */
export function SourceFilterBar({
  sourceFilter,
  onChangeSourceFilter,
  searchQuery,
  onChangeSearchQuery,
  searchPlaceholder = 'Filter options by name…',
}: SourceFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div
        role="group"
        aria-label="Filter by source"
        className="flex flex-wrap items-center gap-1.5"
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = sourceFilter === option.id
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChangeSourceFilter(option.id)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                isActive
                  ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                  : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-600 hover:text-slate-100'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      <div className="relative w-full sm:w-60">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
          aria-hidden="true"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onChangeSearchQuery(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="w-full rounded-lg border border-slate-700 bg-slate-950/80 py-1.5 pr-7 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onChangeSearchQuery('')}
            aria-label="Clear search"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-200"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}
