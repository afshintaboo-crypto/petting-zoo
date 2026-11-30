import { PawPrint } from 'lucide-react'
import { TABS, type TabId } from '../../config/tabs'

interface TopNavProps {
  activeTab: TabId
  onSelectTab: (tab: TabId) => void
}

/**
 * Sticky top navigation bar with the Petting Zoo brand and primary workspace tabs.
 */
export function TopNav({ activeTab, onSelectTab }: TopNavProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-900/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 pt-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:pt-0 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex shrink-0 items-center gap-3 rounded-lg text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 lg:py-3"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
            <PawPrint className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <span className="text-base font-semibold tracking-tight text-slate-100">
              Petting Zoo
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium tracking-wide text-slate-300">
              D&amp;D 2024
            </span>
          </div>
        </button>

        <nav aria-label="Primary" className="min-w-0">
          <div role="tablist" className="flex flex-wrap items-stretch gap-1 lg:flex-nowrap">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = tab.id === activeTab

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={isActive}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative flex items-center gap-1.5 rounded-t-md px-2.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 focus-visible:ring-inset sm:gap-2 sm:px-3.5 sm:py-3 sm:text-sm ${
                    isActive
                      ? 'bg-slate-800/60 text-amber-400'
                      : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-amber-400' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{tab.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-400"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </nav>
      </div>
    </header>
  )
}
