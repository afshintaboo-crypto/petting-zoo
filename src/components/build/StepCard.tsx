import { Check, ChevronDown, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

interface StepCardProps {
  stepNumber: number
  title: string
  subtitle: string
  summaryBadge?: string
  isComplete: boolean
  isOpen: boolean
  onToggle: () => void
  children: ReactNode
}

/**
 * Collapsible step container for each section of the left-hand character builder.
 */
export function StepCard({
  stepNumber,
  title,
  subtitle,
  summaryBadge,
  isComplete,
  isOpen,
  onToggle,
  children,
}: StepCardProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 focus-visible:ring-inset"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold ${
              isComplete
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                : isOpen
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
            }`}
          >
            {isComplete ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              stepNumber
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-100">
                {stepNumber}. {title}
              </h2>
              {summaryBadge && (
                <span className="truncate rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                  {summaryBadge}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs leading-snug text-slate-400">{subtitle}</p>
          </div>
        </div>

        <span className="shrink-0 text-slate-400">
          {isOpen ? (
            <ChevronDown className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-slate-800/80 px-5 py-5">{children}</div>
      )}
    </section>
  )
}
