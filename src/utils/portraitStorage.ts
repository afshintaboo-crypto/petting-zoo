const PORTRAIT_DB_NAME = 'pettingzoo-portraits'
const PORTRAIT_DB_VERSION = 1
const PORTRAIT_STORE_NAME = 'portraits'

export const PORTRAIT_SIZE_PX = 400
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024
const WEBP_QUALITY = 0.85
const JPEG_QUALITY = 0.85

interface StoredPortraitRecord {
  id: string
  dataUrl: string
  updatedAt: string
}

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined'
}

function openPortraitDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB is not available in this browser.'))
      return
    }

    const request = window.indexedDB.open(
      PORTRAIT_DB_NAME,
      PORTRAIT_DB_VERSION,
    )

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(PORTRAIT_STORE_NAME)) {
        db.createObjectStore(PORTRAIT_STORE_NAME, { keyPath: 'id' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open portrait database.'))
  })
}

export function generatePortraitId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }
  return `portrait-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Persists a portrait data URL in IndexedDB keyed by portraitId.
 */
export async function savePortrait(
  portraitId: string,
  dataUrl: string,
): Promise<void> {
  if (!isIndexedDbAvailable()) {
    throw new Error('IndexedDB is not available for storing portraits.')
  }

  const db = await openPortraitDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PORTRAIT_STORE_NAME, 'readwrite')
      const store = tx.objectStore(PORTRAIT_STORE_NAME)
      const record: StoredPortraitRecord = {
        id: portraitId,
        dataUrl,
        updatedAt: new Date().toISOString(),
      }
      store.put(record)
      tx.oncomplete = () => resolve()
      tx.onerror = () =>
        reject(tx.error ?? new Error('Failed to save portrait to IndexedDB.'))
      tx.onabort = () =>
        reject(tx.error ?? new Error('Portrait save transaction aborted.'))
    })
  } finally {
    db.close()
  }
}

/**
 * Loads a portrait data URL from IndexedDB, returning null if missing or unavailable.
 */
export async function loadPortrait(portraitId: string): Promise<string | null> {
  if (!portraitId || !isIndexedDbAvailable()) return null

  try {
    const db = await openPortraitDb()
    try {
      return await new Promise<string | null>((resolve, reject) => {
        const tx = db.transaction(PORTRAIT_STORE_NAME, 'readonly')
        const store = tx.objectStore(PORTRAIT_STORE_NAME)
        const request = store.get(portraitId)
        request.onsuccess = () => {
          const result = request.result as StoredPortraitRecord | undefined
          resolve(typeof result?.dataUrl === 'string' ? result.dataUrl : null)
        }
        request.onerror = () =>
          reject(
            request.error ??
              new Error('Failed to load portrait from IndexedDB.'),
          )
      })
    } finally {
      db.close()
    }
  } catch {
    return null
  }
}

/**
 * Deletes a portrait from IndexedDB by portraitId.
 */
export async function deletePortrait(portraitId: string): Promise<void> {
  if (!portraitId || !isIndexedDbAvailable()) return

  try {
    const db = await openPortraitDb()
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PORTRAIT_STORE_NAME, 'readwrite')
        const store = tx.objectStore(PORTRAIT_STORE_NAME)
        store.delete(portraitId)
        tx.oncomplete = () => resolve()
        tx.onerror = () =>
          reject(
            tx.error ?? new Error('Failed to delete portrait from IndexedDB.'),
          )
      })
    } finally {
      db.close()
    }
  } catch {
    // Ignore cleanup errors when IndexedDB is unavailable
  }
}

/**
 * Copies a stored portrait to a new portraitId in IndexedDB.
 */
export async function copyPortrait(
  sourceId: string,
  targetId: string,
): Promise<string | null> {
  const dataUrl = await loadPortrait(sourceId)
  if (!dataUrl) return null
  await savePortrait(targetId, dataUrl)
  return dataUrl
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Could not decode the selected image file.'))
    }
    img.src = objectUrl
  })
}

async function decodeImageSource(
  file: File,
): Promise<{
  source: CanvasImageSource
  width: number
  height: number
  cleanup: () => void
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      }
    } catch {
      // Fall back to HTMLImageElement for formats createImageBitmap cannot decode
    }
  }

  const img = await loadImageElement(file)
  return {
    source: img,
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    cleanup: () => {},
  }
}

/**
 * Resizes and center-crops an uploaded image file to a 400x400 square
 * WebP (with JPEG fallback) data URL suitable for portrait storage.
 */
export async function processPortraitFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (PNG, JPEG, WebP, or GIF).')
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image file must be 20 MB or smaller.')
  }

  const decoded = await decodeImageSource(file)
  try {
    if (decoded.width <= 0 || decoded.height <= 0) {
      throw new Error('Selected image has invalid dimensions.')
    }

    const canvas = document.createElement('canvas')
    canvas.width = PORTRAIT_SIZE_PX
    canvas.height = PORTRAIT_SIZE_PX

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context is not available.')
    }

    const cropSize = Math.min(decoded.width, decoded.height)
    const sx = Math.floor((decoded.width - cropSize) / 2)
    const sy = Math.floor((decoded.height - cropSize) / 2)

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(
      decoded.source,
      sx,
      sy,
      cropSize,
      cropSize,
      0,
      0,
      PORTRAIT_SIZE_PX,
      PORTRAIT_SIZE_PX,
    )

    const webpDataUrl = canvas.toDataURL('image/webp', WEBP_QUALITY)
    if (webpDataUrl.startsWith('data:image/webp')) {
      return webpDataUrl
    }

    // Re-draw over a dark background before JPEG encoding so transparent PNGs don't turn black
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, PORTRAIT_SIZE_PX, PORTRAIT_SIZE_PX)
    return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
  } finally {
    decoded.cleanup()
  }
}
