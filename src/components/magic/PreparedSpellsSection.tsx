import { CheckCircle2, Sparkles, X } from 'lucide-react'
import type { Spell } from '../../types/dnd'
import { formatSpellComponents } from '../../utils/spellcastingHelpers'

interface PreparedSpellsSectionProps {
  preparedCantrips: Spell[]
  preparedLevel1Spells: Spell[]
  cantripLimit: number
  preparedLimit: number
  onUnprepareSpell: (spell: Spell) => void
}

/**
 * Displays the character's currently prepared Cantrips and Level 1 Spells
 * along with class/feat preparation limits and quick unprepare actions.
 */
export function PreparedSpellsSection({
  preparedCantrips,
  preparedLevel1Spells,
  cantripLimit,
  preparedLimit,
  onUnprepareSpell,
}: PreparedSpellsSectionProps) {
  const cantripsOverLimit = preparedCantrips.length > cantripLimit
  const level1OverLimit = preparedLevel1Spells.length > preparedLimit

  const renderGroup = (
    title: string,
    spells: Spell[],
    limit: number,
    overLimit: boolean,
    emptyLabel: string,
  ) => (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
          {title}
        </h3>
        <span
          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
            overLimit
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              : spells.length === limit && limit > 0
                ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                : 'border-slate-800 bg-slate-950 text-slate-300'
          }`}
        >
          {spells.length} / {limit}
        </span>
      </div>

      {spells.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-800 bg-slate-950/40 px-3 py-3 text-xs text-slate-500">
          {emptyLabel}
        </p>
      ) : (
        <div className="space-y-2">
          {spells.map((spell) => (
            <div
              key={spell.id}
              className="flex items-start justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-slate-100">
                    {spell.name}
                  </span>
                  {spell.level > 0 && (
                    <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                      Lv. {spell.level}
                    </span>
                  )}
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
                </div>
                <p className="text-[11px] text-slate-400">
                  {spell.castingTime} • {spell.range} •{' '}
                  {formatSpellComponents(spell)} • {spell.duration}
                </p>
                <p className="text-xs leading-relaxed text-slate-300">
                  {spell.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onUnprepareSpell(spell)}
                aria-label={`Unprepare ${spell.name}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Unprepare</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  return (
    <section
      aria-label="Prepared Spells"
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5"
    >
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-amber-400" aria-hidden="true" />
        <h2 className="text-base font-semibold text-slate-100">
          Prepared Spells
        </h2>
      </div>

      <div className="space-y-5">
        {renderGroup(
          'Cantrips (Level 0)',
          preparedCantrips,
          cantripLimit,
          cantripsOverLimit,
          cantripLimit > 0
            ? 'No cantrips prepared yet. Prepare cantrips from the Spell Browser below.'
            : 'Your current build has 0 cantrip slots.',
        )}

        {renderGroup(
          'Prepared Spells (Levels 1–9)',
          preparedLevel1Spells,
          preparedLimit,
          level1OverLimit,
          preparedLimit > 0
            ? 'No leveled spells prepared yet. Prepare spells from the Spell Browser below.'
            : 'Your current build has 0 prepared spell slots.',
        )}
      </div>
    </section>
  )
}
