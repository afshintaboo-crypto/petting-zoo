import type {
  ArmorPreviewMode,
  CharacterBuildState,
} from '../../types/character'
import { CharacterSummaryPanel } from '../build/CharacterSummaryPanel'
import { HomebrewSection } from './HomebrewSection'
import { RosterSection } from './RosterSection'

interface ManageWorkspaceProps {
  state: CharacterBuildState
  activeRosterId: string | null
  onChangeState: React.Dispatch<React.SetStateAction<CharacterBuildState>>
  onSelectRosterId: (id: string | null) => void
}

/**
 * Two-column Manage tab workspace: Character Roster and Custom Homebrew Content
 * on the left; live CharacterSummaryPanel on the right.
 */
export function ManageWorkspace({
  state,
  activeRosterId,
  onChangeState,
  onSelectRosterId,
}: ManageWorkspaceProps) {
  const handleChangeName = (name: string) => {
    onChangeState((prev) => ({ ...prev, name }))
  }

  const handleChangeLevel = (level: number) => {
    onChangeState((prev) => ({ ...prev, level }))
  }

  const handleChangeArmorMode = (armorMode: ArmorPreviewMode) => {
    onChangeState((prev) => ({ ...prev, armorMode }))
  }

  return (
    <section
      role="tabpanel"
      id="panel-manage"
      aria-labelledby="tab-manage"
      className="grid gap-6 lg:grid-cols-12"
    >
      <div className="space-y-6 lg:col-span-8">
        <RosterSection
          state={state}
          activeRosterId={activeRosterId}
          onChangeState={onChangeState}
          onSelectRosterId={onSelectRosterId}
        />
        <HomebrewSection />
      </div>

      <div className="lg:col-span-4">
        <CharacterSummaryPanel
          state={state}
          onChangeName={handleChangeName}
          onChangeLevel={handleChangeLevel}
          onChangeArmorMode={handleChangeArmorMode}
          onChangePortrait={(portrait) =>
            onChangeState((prev) => ({ ...prev, portrait }))
          }
        />
      </div>
    </section>
  )
}
