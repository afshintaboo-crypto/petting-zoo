import { ChevronDown, ChevronUp, Dices, Trash2 } from 'lucide-react'
import { formatSignedNumber } from '../../utils/characterCalculations'
import type { RollLogEntry } from '../../utils/diceRoller'

interface RollHistoryDrawerProps {
  rolls: RollLogEntry[]
  isOpen: boolean
  onToggleOpen: () => void
  onClear: () => void
}

const CATEGORY_LABELS: Record<RollLogEntry['category'], string> = {
  save: 'Save',
  skill: 'Skill',
  initiative: 'Initiative',
  attack: 'Attack',
}

/**
 * Collapsible floating drawer displaying live d20 and weapon damage roll history.
 */
export function RollHistoryDrawer({
  rolls,
  isOpen,
  onToggleOpen,
  onClear,
}: RollHistoryDrawerProps) {
  const latestRoll = rolls[0]

  return (
    <aside
      aria-label="Dice Roll History"
      className={`fixed right-4 bottom-4 z-40 overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-900/95 shadow-2xl shadow-black/70 backdrop-blur ${
        isOpen
          ? 'w-[calc(100vw-2rem)] max-w-sm'
          : 'w-auto max-w-[calc(100vw-2rem)] sm:max-w-sm'
      }`}
    >
      {/* Collapsible Drawer Header */}
      <div className="flex items-center justify-between gap-2 bg-slate-950/90 px-3.5 py-2.5">
        <button
          type="button"
          onClick={onToggleOpen}
          className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          aria-expanded={isOpen}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
            <Dices className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-100">
                Roll History
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                {rolls.length}
              </span>
            </div>
            {!isOpen && latestRoll && (
              <p className="truncate text-[11px] text-amber-300">
                Last: {latestRoll.label} → {latestRoll.total}
                {latestRoll.damage
                  ? ` (${latestRoll.damage.total} ${latestRoll.damage.damageType})`
                  : ''}
              </p>
            )}
          </div>
          {isOpen ? (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          )}
        </button>

        {rolls.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-300"
            title="Clear roll history"
            aria-label="Clear roll history"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Expandable Roll List */}
      {isOpen && (
        <div className="max-h-80 space-y-2 overflow-y-auto border-t border-slate-800 p-3">
          {rolls.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Click any Saving Throw, Skill, Initiative, or Weapon Attack to roll dice.
            </p>
          ) : (
            rolls.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-xl border p-2.5 text-xs ${
                  entry.isCrit
                    ? 'border-amber-500/50 bg-amber-500/10'
                    : entry.isFumble
                      ? 'border-rose-500/40 bg-rose-500/10'
                      : 'border-slate-800 bg-slate-950/75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 uppercase">
                        {CATEGORY_LABELS[entry.category]}
                      </span>
                      <span className="truncate font-semibold text-slate-100">
                        {entry.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      d20 ({entry.d20Roll}) {formatSignedNumber(entry.baseModifier)}
                      {entry.exhaustionPenalty !== 0
                        ? ` ${entry.exhaustionPenalty} (Exhaustion)`
                        : ''}
                      {entry.isCrit && (
                        <span className="ml-1.5 font-bold text-amber-300">
                          CRIT!
                        </span>
                      )}
                      {entry.isFumble && (
                        <span className="ml-1.5 font-bold text-rose-300">
                          NAT 1
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="text-lg font-extrabold text-slate-100">
                      {entry.total}
                    </span>
                    <div className="text-[10px] text-slate-500">
                      {entry.timestamp}
                    </div>
                  </div>
                </div>

                {entry.damage && (
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-1.5 text-[11px]">
                    <span className="text-slate-300">
                      Damage: {entry.damage.expression} [{entry.damage.rolls.join('+')}]
                      {entry.damage.bonus !== 0
                        ? ` ${formatSignedNumber(entry.damage.bonus)}`
                        : ''}{' '}
                      <span className="text-slate-400">
                        {entry.damage.damageType}
                      </span>
                      {entry.damage.mastery && (
                        <span className="ml-1.5 rounded border border-amber-500/30 bg-amber-500/10 px-1 py-0.5 text-[10px] font-semibold text-amber-300">
                          {entry.damage.mastery}
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-amber-300">
                      {entry.damage.total}
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </aside>
  )
}
