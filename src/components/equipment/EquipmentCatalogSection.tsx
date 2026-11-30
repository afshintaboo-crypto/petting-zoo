import { AlertTriangle, Plus, Search, Store } from 'lucide-react'
import { useState } from 'react'
import { useGameData } from '../../data'
import type { EquipmentCategory, EquipmentItem } from '../../types/dnd'
import { WEAPON_MASTERY_DESCRIPTIONS } from '../../utils/characterCalculations'
import {
  evaluateEquipmentItemRules,
  type PrerequisiteContext,
} from '../../utils/prerequisites'

interface EquipmentCatalogSectionProps {
  onAddItem: (item: EquipmentItem) => void
  prereqContext?: PrerequisiteContext
}

type CatalogFilter = 'all' | EquipmentCategory

const FILTER_TABS: Array<{ id: CatalogFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'weapon', label: 'Weapons' },
  { id: 'armor', label: 'Armor & Shields' },
  { id: 'pack', label: 'Packs' },
]

/**
 * Searchable, category-filtered D&D 2024 equipment catalog.
 */
export function EquipmentCatalogSection({
  onAddItem,
  prereqContext,
}: EquipmentCatalogSectionProps) {
  const { equipmentCatalog } = useGameData()
  const [filter, setFilter] = useState<CatalogFilter>('all')
  const [query, setQuery] = useState('')

  const normalizedQuery = query.trim().toLowerCase()
  const filteredItems = equipmentCatalog.filter((item) => {
    if (filter !== 'all' && item.category !== filter) {
      return false
    }
    if (!normalizedQuery) return true
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      (item.category === 'weapon' &&
        item.mastery.toLowerCase().includes(normalizedQuery))
    )
  })

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-black/20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400">
            <Store className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Equipment Catalog
            </h2>
            <p className="text-xs text-slate-400">
              Add D&D 2024 weapons, armor, shields, and adventuring packs to your inventory.
            </p>
          </div>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                filter === tab.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'border border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or mastery..."
            aria-label="Search equipment catalog"
            className="w-full rounded-lg border border-slate-800 bg-slate-950/80 py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none sm:w-56"
          />
        </div>
      </div>

      {/* Catalog Grid */}
      {filteredItems.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">
          No matching equipment found.
        </p>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3"
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-100">
                    {item.name}
                  </span>
                  <span className="shrink-0 text-[11px] font-medium text-amber-300">
                    {item.costGp} GP
                  </span>
                </div>

                {item.category === 'weapon' && (
                  <div className="space-y-1">
                    <p className="text-[11px] text-slate-400">
                      {item.weaponCategory} {item.attackType} • {item.damageDice}{' '}
                      {item.damageType}
                      {item.properties.length > 0 &&
                        ` • ${item.properties.join(', ')}`}
                      {item.range && ` (${item.range})`}
                    </p>
                    <span
                      title={WEAPON_MASTERY_DESCRIPTIONS[item.mastery]}
                      className="inline-block cursor-help rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300"
                    >
                      Mastery: {item.mastery}
                    </span>
                  </div>
                )}

                {item.category === 'armor' && (
                  <p className="text-[11px] text-slate-400">
                    {item.armorCategory === 'Shield'
                      ? 'Shield • +2 AC'
                      : `${item.armorCategory} Armor • AC ${item.baseAc}${
                          item.dexCap === 0
                            ? ''
                            : item.dexCap !== null
                              ? ` + DEX (max ${item.dexCap})`
                              : ' + DEX'
                        }`}
                    {item.strengthRequirement !== null &&
                      ` • Req STR ${item.strengthRequirement}`}
                    {item.stealthDisadvantage && ' • Stealth Disadv.'}
                  </p>
                )}

                {item.category === 'pack' && (
                  <p className="text-[11px] leading-relaxed text-slate-400">
                    {item.contents.join(', ')}
                  </p>
                )}

                {prereqContext &&
                  (() => {
                    const ruleEval = evaluateEquipmentItemRules(
                      item,
                      prereqContext,
                    )
                    if (ruleEval.met) return null
                    return (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {ruleEval.warnings.map((warn) => (
                          <span
                            key={warn}
                            className="inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300"
                          >
                            <AlertTriangle
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            {warn}
                          </span>
                        ))}
                      </div>
                    )
                  })()}
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/80 pt-2">
                <span className="text-[10px] text-slate-500">
                  {item.weight} lb.
                </span>
                <button
                  type="button"
                  onClick={() => onAddItem(item)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-amber-400/60 hover:text-amber-300"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
