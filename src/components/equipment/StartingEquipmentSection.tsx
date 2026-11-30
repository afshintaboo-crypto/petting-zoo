import { Check, Coins, PackageCheck, ShieldAlert } from 'lucide-react'
import type { Background, CharacterClass, EquipmentOption } from '../../types/dnd'

interface StartingEquipmentSectionProps {
  characterClass: CharacterClass | undefined
  background: Background | undefined
  classEquipmentChoice: string | null
  backgroundEquipmentChoice: string | null
  onSelectClassEquipment: (option: EquipmentOption) => void
  onSelectBackgroundEquipment: (option: EquipmentOption) => void
}

function EquipmentOptionList({
  title,
  subtitle,
  emptyPrompt,
  options,
  selectedLabel,
  onSelect,
}: {
  title: string
  subtitle: string | null
  emptyPrompt: string
  options: EquipmentOption[] | undefined
  selectedLabel: string | null
  onSelect: (option: EquipmentOption) => void
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
          {title}
        </h3>
        {subtitle && (
          <span className="text-xs font-medium text-amber-400">{subtitle}</span>
        )}
      </div>

      {!options ? (
        <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-3 text-xs text-slate-400">
          <ShieldAlert className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <span>{emptyPrompt}</span>
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((option) => {
            const selected = selectedLabel === option.label
            return (
              <button
                key={option.label}
                type="button"
                onClick={() => onSelect(option)}
                className={`flex flex-col justify-between rounded-lg border p-3 text-left transition ${
                  selected
                    ? 'border-amber-400/70 bg-amber-500/10 ring-1 ring-amber-400/30'
                    : 'border-slate-800 bg-slate-950/70 hover:border-slate-700 hover:bg-slate-900/80'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      {option.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {option.gold > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          <Coins className="h-3 w-3" aria-hidden="true" />
                          {option.gold} GP
                        </span>
                      )}
                      {selected && (
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-slate-950">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  </div>

                  {option.items.length > 0 ? (
                    <p className="text-[11px] leading-relaxed text-slate-400">
                      {option.items.join(', ')}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Gold only (buy your own gear from the catalog)
                    </p>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/**
 * Allows selecting starting equipment bundles from the character's Class and Background.
 */
export function StartingEquipmentSection({
  characterClass,
  background,
  classEquipmentChoice,
  backgroundEquipmentChoice,
  onSelectClassEquipment,
  onSelectBackgroundEquipment,
}: StartingEquipmentSectionProps) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-black/20">
      <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400">
            <PackageCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Starting Equipment
            </h2>
            <p className="text-xs text-slate-400">
              Choose your Class and Background gear bundles to populate your pack and starting gold.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <EquipmentOptionList
          title="Class Starting Gear"
          subtitle={characterClass ? characterClass.name : null}
          emptyPrompt="Select a Class on the Build tab to unlock class starting equipment."
          options={characterClass?.startingEquipmentOptions}
          selectedLabel={classEquipmentChoice}
          onSelect={onSelectClassEquipment}
        />

        <EquipmentOptionList
          title="Background Starting Gear"
          subtitle={background ? background.name : null}
          emptyPrompt="Select a Background on the Build tab to unlock background starting equipment."
          options={background?.equipmentOptions}
          selectedLabel={backgroundEquipmentChoice}
          onSelect={onSelectBackgroundEquipment}
        />
      </div>
    </section>
  )
}
