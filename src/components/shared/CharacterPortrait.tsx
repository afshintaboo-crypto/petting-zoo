import { useEffect, useState } from 'react'
import { User } from 'lucide-react'
import { getPortraitPresetById } from '../../data/portraitPresets'
import type { CharacterPortraitRef } from '../../types/character'
import { loadPortrait } from '../../utils/portraitStorage'

interface CharacterPortraitProps {
  portrait?: CharacterPortraitRef | null
  name: string
  sizeClass?: string
  className?: string
  variant?: 'dark' | 'print'
}

/**
 * Renders a character's portrait: custom IndexedDB image, built-in fantasy
 * silhouette/class icon, or a clean default adventurer fallback.
 */
export function CharacterPortrait({
  portrait,
  name,
  sizeClass = 'h-12 w-12',
  className = '',
  variant = 'dark',
}: CharacterPortraitProps) {
  const [loaded, setLoaded] = useState<{
    portraitId: string
    url: string | null
  } | null>(null)

  const customPortraitId =
    portrait?.kind === 'custom' ? portrait.portraitId : null

  useEffect(() => {
    if (!customPortraitId) return
    let cancelled = false

    loadPortrait(customPortraitId).then((url) => {
      if (!cancelled) {
        setLoaded({ portraitId: customPortraitId, url })
      }
    })

    return () => {
      cancelled = true
    }
  }, [customPortraitId])

  const customUrl =
    customPortraitId && loaded?.portraitId === customPortraitId
      ? loaded.url
      : null

  const altText = name.trim() ? `${name.trim()} portrait` : 'Character portrait'

  if (customPortraitId && customUrl) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl border ${
          variant === 'print'
            ? 'border-slate-400 bg-slate-100'
            : 'border-slate-700 bg-slate-950'
        } ${sizeClass} ${className}`}
      >
        <img
          src={customUrl}
          alt={altText}
          className="h-full w-full object-cover"
        />
      </div>
    )
  }

  const preset =
    portrait?.kind === 'preset' ? getPortraitPresetById(portrait.presetId) : null

  if (preset) {
    return (
      <div
        aria-label={altText}
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border ${
          variant === 'print'
            ? 'border-slate-400 bg-slate-100 text-slate-800'
            : `border-slate-700/80 ${preset.bgClass} ${preset.accentClass}`
        } ${sizeClass} ${className}`}
      >
        <svg
          viewBox="0 0 64 64"
          className="h-[76%] w-[76%]"
          aria-hidden="true"
        >
          {preset.paths.map((item, idx) => (
            <path
              key={idx}
              d={item.d}
              fill={item.fill ? 'currentColor' : 'none'}
              stroke={item.stroke ? 'currentColor' : 'none'}
              strokeWidth={item.strokeWidth ?? 2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </svg>
      </div>
    )
  }

  return (
    <div
      aria-label={altText}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border ${
        variant === 'print'
          ? 'border-slate-300 bg-slate-100 text-slate-500'
          : 'border-slate-700/80 bg-slate-950/90 text-slate-500'
      } ${sizeClass} ${className}`}
    >
      <User className="h-1/2 w-1/2" aria-hidden="true" />
    </div>
  )
}
