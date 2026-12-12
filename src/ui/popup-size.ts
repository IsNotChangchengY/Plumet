import type { Settings } from '../storage/settings'
import { POPUP_HEIGHT_MAX, POPUP_HEIGHT_MIN, POPUP_WIDTH_MAX, POPUP_WIDTH_MIN } from '../storage/settings'

const POPUP_SIZE_CACHE_KEY = 'yuyi.popup-size'

type PopupSizeSettings = Pick<Settings, 'popupWidth' | 'popupHeight'>

function clampSize(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)))
}

function setSizeVars(width: number, height: number): void {
  const style = document.documentElement.style
  style.setProperty('--popup-width', `${width}px`)
  style.setProperty('--popup-height', `${height}px`)
}

export function rememberPopupSize(settings: PopupSizeSettings): void {
  try {
    localStorage.setItem(POPUP_SIZE_CACHE_KEY, `${settings.popupWidth}x${settings.popupHeight}`)
  } catch {
    return
  }
}

export function applyPopupSize(settings: PopupSizeSettings): void {
  setSizeVars(settings.popupWidth, settings.popupHeight)
  rememberPopupSize(settings)
}

export function applyCachedPopupSize(): void {
  let raw: string | null
  try {
    raw = localStorage.getItem(POPUP_SIZE_CACHE_KEY)
  } catch {
    return
  }
  if (!raw) return
  const [width, height] = raw.split('x').map((part) => Number(part))
  if (!Number.isFinite(width) || !Number.isFinite(height)) return
  setSizeVars(
    clampSize(width, POPUP_WIDTH_MIN, POPUP_WIDTH_MAX),
    clampSize(height, POPUP_HEIGHT_MIN, POPUP_HEIGHT_MAX),
  )
}