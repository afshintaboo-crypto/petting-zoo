import type { TabDefinition } from '../../config/tabs'

interface TabPlaceholderProps {
  tab: TabDefinition
}

/**
 * Minimal empty-state workspace panel shown for the currently selected tab.
 */
export function TabPlaceholder({ tab }: TabPlaceholderProps) {
  const Icon = tab.icon

  return (
    <section
      role="tabpanel"
      id={`panel-${tab.id}`}
      aria-labelledby={`tab-${tab.id}`}
      className="flex min-h-[calc(100vh-10rem)] items-center justify-center"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center shadow-lg shadow-black/20">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-400">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-100">
          {tab.label}
        </h1>
        <p className="mt-2 text-sm text-slate-400">{tab.description}</p>
        <p className="mt-5 inline-block rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1 text-xs font-medium text-slate-500">
          Empty workspace — Step 1 layout
        </p>
      </div>
    </section>
  )
}
