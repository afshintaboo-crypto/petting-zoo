import { useState } from 'react'
import { BuildWorkspace } from './components/build/BuildWorkspace'
import { EquipmentWorkspace } from './components/equipment/EquipmentWorkspace'
import { HomeWorkspace } from './components/home/HomeWorkspace'
import { TopNav } from './components/layout/TopNav'
import { MagicWorkspace } from './components/magic/MagicWorkspace'
import { ManageWorkspace } from './components/manage/ManageWorkspace'
import { PlayWorkspace } from './components/play/PlayWorkspace'
import { SheetWorkspace } from './components/sheet/SheetWorkspace'
import type { TabId } from './config/tabs'
import { createInitialCharacterState } from './utils/characterCalculations'

/**
 * Root application shell for Petting Zoo.
 */
export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home')
  const [characterState, setCharacterState] = useState(
    createInitialCharacterState,
  )
  const [activeRosterId, setActiveRosterId] = useState<string | null>(null)

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <TopNav activeTab={activeTab} onSelectTab={setActiveTab} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 print:max-w-none print:px-0 print:py-0">
        {activeTab === 'home' ? (
          <HomeWorkspace
            state={characterState}
            activeRosterId={activeRosterId}
            onChangeState={setCharacterState}
            onSelectRosterId={setActiveRosterId}
            onNavigateTab={setActiveTab}
          />
        ) : activeTab === 'build' ? (
          <BuildWorkspace
            state={characterState}
            onChangeState={setCharacterState}
          />
        ) : activeTab === 'equipment' ? (
          <EquipmentWorkspace
            state={characterState}
            onChangeState={setCharacterState}
          />
        ) : activeTab === 'magic' ? (
          <MagicWorkspace
            state={characterState}
            onChangeState={setCharacterState}
          />
        ) : activeTab === 'manage' ? (
          <ManageWorkspace
            state={characterState}
            activeRosterId={activeRosterId}
            onChangeState={setCharacterState}
            onSelectRosterId={setActiveRosterId}
          />
        ) : activeTab === 'play' ? (
          <PlayWorkspace
            state={characterState}
            onChangeState={setCharacterState}
          />
        ) : (
          <SheetWorkspace
            state={characterState}
            onChangeState={setCharacterState}
          />
        )}
      </main>
      <footer className="border-t border-slate-800/80 bg-slate-900/60 px-4 py-5 text-center text-xs leading-relaxed text-slate-400 sm:px-6 lg:px-8 print:hidden">
        <div className="mx-auto max-w-4xl">
          <p>
            This work includes material from the System Reference Document 5.2.1
            (&ldquo;SRD 5.2.1&rdquo;) by Wizards of the Coast LLC, available at{' '}
            <a
              href="https://www.dndbeyond.com/srd"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-400 underline decoration-amber-400/40 underline-offset-2 hover:text-amber-300"
            >
              https://www.dndbeyond.com/srd
            </a>
            . The SRD 5.2.1 is licensed under the Creative Commons Attribution
            4.0 International License, available at{' '}
            <a
              href="https://creativecommons.org/licenses/by/4.0/legalcode"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-400 underline decoration-amber-400/40 underline-offset-2 hover:text-amber-300"
            >
              https://creativecommons.org/licenses/by/4.0/legalcode
            </a>
            .
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
