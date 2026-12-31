import { ext } from '../core/webext'
import type { Settings } from '../storage/settings'
import { POPUP_HEIGHT_MAX, POPUP_HEIGHT_MIN, POPUP_WIDTH_MAX, POPUP_WIDTH_MIN } from '../storage/settings'

const POPUP_SIZE_CACHE_KEY = 'yuyi.popup-size'

type PopupSizeSettings = Pick<Settings, 'popupWidth' | 'popupHeight'>

export function watchPopupViewport(): void {
  const root = document.documentElement
  const touch = window.matchMedia('(hover: none), (pointer: coarse)')
  const viewport = window.visualViewport
  let android = false
  let previousHeight = 0

  const update = () => {
    const mobile = android || touch.matches
    root.toggleAttribute('data-mobile', mobile)
    if (!mobile || (viewport && viewport.scale !== 1)) {
      root.style.removeProperty('--popup-viewport-height')
      previousHeight = 0
      return
    }

    const height = Math.min(window.innerHeight, viewport?.height || window.innerHeight)
    root.style.setProperty('--popup-viewport-height', `${height}px`)
    if (height < previousHeight) {
      const active = document.activeElement
      if (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) {
        const target = active.closest('.composer') ?? active
        target.scrollIntoView({ block: 'nearest' })
      }
    }
    previousHeight = height
  }

  update()
  touch.addEventListener('change', update)
  window.addEventListener('resize', update)
  viewport?.addEventListener('resize', update)
  void ext()?.runtime.getPlatformInfo?.().then(({ os }) => {
    android = os === 'android'
    update()
  }).catch(() => undefined)
}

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
