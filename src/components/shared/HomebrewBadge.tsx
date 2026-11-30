import type { SourceTag } from '../../types/dnd'

interface HomebrewBadgeProps {
  sourceTag?: SourceTag
}

/**
 * Small badge displayed on custom homebrew entities.
 */
export function HomebrewBadge({ sourceTag }: HomebrewBadgeProps) {
  if (sourceTag !== 'homebrew') return null

  return (
    <span className="inline-flex items-center rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-fuchsia-300">
      Homebrew
    </span>
  )
}
