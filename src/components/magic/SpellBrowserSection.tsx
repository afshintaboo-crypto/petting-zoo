import { useMemo, useState } from 'react'
import { AlertTriangle, BookOpen, Check, Plus, Search } from 'lucide-react'
import { type SourceFilter, useGameData } from '../../data'
import type { Spell } from '../../types/dnd'
import { formatSpellComponents } from '../../utils/spellcastingHelpers'
import { HomebrewBadge } from '../shared/HomebrewBadge'

interface SpellBrowserSectionProps {
  preparedCantripIds: string[]
  preparedSpellIds: string[]
  cantripLimit: number
  preparedLimit: number
  maxSpellLevel: number
  allowedSpellListClasses: string[]
  sourceFilter?: SourceFilter
  topSearchQuery?: string
  onTogglePrepareSpell: (spell: Spell) => void
}

type LevelFilter = 'all' | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'

/**
 * Interactive spell catalog browser for src/data/spells/, supporting search,
 * level/class/school filters, and prepare/unprepare toggles up to class limits.
 */
export function SpellBrowserSection({
  preparedCantripIds,
  preparedSpellIds,
  cantripLimit,
  preparedLimit,
  maxSpellLevel,
  allowedSpellListClasses,
  sourceFilter = 'all',
  topSearchQuery = '',
  onTogglePrepareSpell,
}: SpellBrowserSectionProps) {
  const { spells: allSpells } = useGameData()
  const [searchQuery, setSearchQuery] = useState('')
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all')
  const [classFilter, setClassFilter] = useState<string>('all')
  const [schoolFilter, setSchoolFilter] = useState<string>('all')

  const availableClasses = useMemo(() => {
    const set = new Set<string>()
    for (const spell of allSpells) {
      for (const cls of spell.classes) {
        set.add(cls)
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b))
  }, [allSpells])

  const availableSchools = useMemo(() => {
    const set = new Set<string>()
    for (const spell of allSpells) {
      set.add(spell.school)
    }
    return [...set].sort((a, b) => a.localeCompare(b))
  }, [allSpells])

  const filteredSpells = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const topQ = topSearchQuery.trim().toLowerCase()
    return allSpells.filter((spell) => {
      if (sourceFilter !== 'all' && spell.sourceTag !== sourceFilter) {
        return false
      }
      if (topQ && !spell.name.toLowerCase().includes(topQ)) {
        return false
      }
      if (levelFilter !== 'all' && spell.level !== Number(levelFilter)) {
        return false
      }
      if (schoolFilter !== 'all' && spell.school !== schoolFilter) {
        return false
      }
      if (classFilter === 'my-lists') {
        if (
          allowedSpellListClasses.length > 0 &&
          !spell.classes.some((c) => allowedSpellListClasses.includes(c))
        ) {
          return false
        }
      } else if (classFilter !== 'all') {
        if (!spell.classes.includes(classFilter)) {
          return false
        }
      }
      if (q) {
        const haystack =
          `${spell.name} ${spell.school} ${spell.description} ${spell.classes.join(' ')}`.toLowerCase()
        if (!haystack.includes(q)) {
          return false
        }
      }
      return true
    })
  }, [
    allSpells,
    searchQuery,
    topSearchQuery,
    sourceFilter,
    levelFilter,
    classFilter,
    schoolFilter,
    allowedSpellListClasses,
  ])

  const cantripsPreparedCount = preparedCantripIds.length
  const level1PreparedCount = preparedSpellIds.length

  return (
    <section
      aria-label="Spell Browser"
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-100">
            Spell Browser
          </h2>
        </div>
        <span className="text-xs text-slate-400">
          Showing {filteredSpells.length} of {allSpells.length} spells
        </span>
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search spells"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search spells..."
            className="w-full rounded-lg border border-slate-800 bg-slate-950 py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by spell level"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value as LevelFilter)}
          className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
        >
          <option value="all">All Levels</option>
          <option value="0">Cantrips (Level 0)</option>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
            <option key={lvl} value={String(lvl)}>
              Level {lvl} Spells
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by class spell list"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
        >
          <option value="all">All Classes</option>
          {allowedSpellListClasses.length > 0 && (
            <option value="my-lists">
              My Spell Lists ({allowedSpellListClasses.join(', ')})
            </option>
          )}
          {availableClasses.map((cls) => (
            <option key={cls} value={cls}>
              {cls}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by spell school"
          value={schoolFilter}
          onChange={(e) => setSchoolFilter(e.target.value)}
          className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
        >
          <option value="all">All Schools</option>
          {availableSchools.map((school) => (
            <option key={school} value={school}>
              {school}
            </option>
          ))}
        </select>
      </div>

      {/* Spell List */}
      {filteredSpells.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center text-xs text-slate-500">
          No spells match your current filters.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredSpells.map((spell) => {
            const isCantrip = spell.level === 0
            const isPrepared = isCantrip
              ? preparedCantripIds.includes(spell.id)
              : preparedSpellIds.includes(spell.id)

            const atLimit = isCantrip
              ? cantripsPreparedCount >= cantripLimit
              : level1PreparedCount >= preparedLimit

            const canPrepare = isPrepared || !atLimit
            const isOnAllowedList =
              allowedSpellListClasses.length === 0 ||
              spell.classes.some((c) => allowedSpellListClasses.includes(c))

            return (
              <article
                key={spell.id}
                className={`rounded-lg border p-3.5 transition ${
                  isPrepared
                    ? 'border-amber-400/40 bg-amber-400/5'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-100">
                        {spell.name}
                      </h3>
                      <HomebrewBadge sourceTag={spell.sourceTag} />
                      <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        {isCantrip ? 'Cantrip' : `Level ${spell.level}`}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                        {spell.school}
                      </span>
                      {spell.concentration && (
                        <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                          Concentration
                        </span>
                      )}
                      {spell.ritual && (
                        <span className="rounded border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 text-[10px] font-medium text-violet-300">
                          Ritual
                        </span>
                      )}
                      {!isOnAllowedList && (
                        <span className="inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          Not on Class List
                        </span>
                      )}
                      {!isCantrip && spell.level > maxSpellLevel && (
                        <span className="inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          Requires Lv. {spell.level} Slots
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400">
                      {spell.castingTime} • {spell.range} •{' '}
                      {formatSpellComponents(spell)} • {spell.duration}
                    </p>

                    <p className="text-xs leading-relaxed text-slate-300">
                      {spell.description}
                    </p>

                    {spell.higherLevel && (
                      <p className="text-[11px] text-slate-400">
                        <span className="font-semibold text-slate-300">
                          At Higher Levels:{' '}
                        </span>
                        {spell.higherLevel}
                      </p>
                    )}

                    <p className="text-[11px] text-slate-500">
                      Classes: {spell.classes.join(', ')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTogglePrepareSpell(spell)}
                    disabled={!canPrepare}
                    aria-pressed={isPrepared}
                    title={
                      !canPrepare
                        ? isCantrip
                          ? `Cantrip limit reached (${cantripsPreparedCount}/${cantripLimit})`
                          : `Prepared spell limit reached (${level1PreparedCount}/${preparedLimit})`
                        : undefined
                    }
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      isPrepared
                        ? 'border-amber-400/50 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                        : canPrepare
                          ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-400/60 hover:text-amber-300'
                          : 'cursor-not-allowed border-slate-800 bg-slate-900/40 text-slate-600'
                    }`}
                  >
                    {isPrepared ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Prepared</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {atLimit
                            ? isCantrip && cantripLimit === 0
                              ? 'Unavailable'
                              : !isCantrip && preparedLimit === 0
                                ? 'Unavailable'
                                : 'Limit Reached'
                            : 'Prepare'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
