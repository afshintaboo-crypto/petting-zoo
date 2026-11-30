import { useEffect, useRef, useState } from 'react'
import { ImagePlus, RotateCcw, Sparkles, X } from 'lucide-react'
import { PORTRAIT_PRESETS } from '../../data/portraitPresets'
import type { CharacterPortraitRef } from '../../types/character'
import {
  generatePortraitId,
  processPortraitFile,
  savePortrait,
} from '../../utils/portraitStorage'
import { CharacterPortrait } from '../shared/CharacterPortrait'

interface PortraitPickerModalProps {
  isOpen: boolean
  characterName: string
  portrait?: CharacterPortraitRef | null
  onSelectPortrait: (portrait: CharacterPortraitRef | null) => void
  onClose: () => void
}

/**
 * Modal for uploading a custom character portrait (auto-cropped to 400x400 WebP/JPEG)
 * or choosing from the built-in fantasy silhouette and class icon gallery.
 */
export function PortraitPickerModal({
  isOpen,
  characterName,
  portrait,
  onSelectPortrait,
  onClose,
}: PortraitPickerModalProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setIsProcessing(true)
    setError(null)
    try {
      const dataUrl = await processPortraitFile(file)
      const portraitId = generatePortraitId()
      await savePortrait(portraitId, dataUrl)
      onSelectPortrait({ kind: 'custom', portraitId })
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to process portrait image.',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portrait-picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl shadow-black/60">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <CharacterPortrait
              portrait={portrait}
              name={characterName}
              sizeClass="h-12 w-12"
            />
            <div>
              <h2
                id="portrait-picker-title"
                className="text-base font-semibold text-slate-100"
              >
                Choose Character Portrait
              </h2>
              <p className="text-xs text-slate-400">
                Upload an image (auto-cropped to 400×400) or pick a fantasy icon.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
            aria-label="Close portrait picker"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Upload & Reset Actions */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>{isProcessing ? 'Processing Image…' : 'Upload Image'}</span>
          </button>

          {portrait && (
            <button
              type="button"
              onClick={() => {
                onSelectPortrait(null)
                onClose()
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset to Default</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Upload custom character portrait"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
          >
            {error}
          </div>
        )}

        {/* Built-in Fantasy Silhouette & Class Icons Gallery */}
        <div className="mt-5">
          <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>Fantasy Silhouettes &amp; Class Icons</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
            {PORTRAIT_PRESETS.map((preset) => {
              const isSelected =
                portrait?.kind === 'preset' && portrait.presetId === preset.id

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onSelectPortrait({ kind: 'preset', presetId: preset.id })
                    onClose()
                  }}
                  className={`group flex flex-col items-center gap-1.5 rounded-xl border p-2 text-center transition-all ${
                    isSelected
                      ? 'border-amber-400 bg-amber-500/10 ring-1 ring-amber-400/50'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-800/60'
                  }`}
                >
                  <CharacterPortrait
                    portrait={{ kind: 'preset', presetId: preset.id }}
                    name={preset.label}
                    sizeClass="h-11 w-11"
                  />
                  <span className="w-full text-[10px] leading-tight font-medium text-slate-300 group-hover:text-slate-100">
                    {preset.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
