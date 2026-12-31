import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyCachedPopupSize, applyPopupSize, watchPopupViewport } from '../src/ui/popup-size'

const root = document.documentElement

function width(): string {
  return root.style.getPropertyValue('--popup-width')
}

function height(): string {
  return root.style.getPropertyValue('--popup-height')
}

describe('弹窗尺寸', () => {
  beforeEach(() => {
    localStorage.clear()
    root.removeAttribute('style')
  })

  it('按设置写入 CSS 变量', () => {
    applyPopupSize({ popupWidth: 420, popupHeight: 480 })
    expect(width()).toBe('420px')
    expect(height()).toBe('480px')
  })

  it('缓存可在下一帧渲染前还原尺寸', () => {
    applyPopupSize({ popupWidth: 760, popupHeight: 540 })
    root.removeAttribute('style')
    applyCachedPopupSize()
    expect(width()).toBe('760px')
    expect(height()).toBe('540px')
  })

  it('缓存越界时收敛到上下限', () => {
    localStorage.setItem('yuyi.popup-size', '9999x100')
    applyCachedPopupSize()
    expect(width()).toBe('800px')
    expect(height()).toBe('400px')
  })

  it('坏缓存与空缓存都不改动样式', () => {
    localStorage.setItem('yuyi.popup-size', 'wide x tall')
    applyCachedPopupSize()
    expect(width()).toBe('')
    localStorage.removeItem('yuyi.popup-size')
    applyCachedPopupSize()
    expect(width()).toBe('')
  })
})

describe('弹窗宿主视口', () => {
  function setup(touch: boolean, os?: string) {
    const media = Object.assign(new EventTarget(), { matches: touch })
    const viewport = Object.assign(new EventTarget(), { height: 592, scale: 1 })
    const host = Object.assign(new EventTarget(), { innerHeight: 592, visualViewport: viewport, matchMedia: () => media })
    vi.stubGlobal('window', host)
    if (os) vi.stubGlobal('browser', { runtime: { id: 'test', getPlatformInfo: async () => ({ os }) } })
    watchPopupViewport()
    return { host, media, viewport }
  }

  afterEach(() => {
    vi.unstubAllGlobals()
    root.removeAttribute('data-mobile')
    root.removeAttribute('style')
    document.body.replaceChildren()
    localStorage.clear()
  })

  it('Android 即使报告精细指针也铺满宿主，保留桌面尺寸缓存', async () => {
    applyPopupSize({ popupWidth: 520, popupHeight: 450 })
    const { host } = setup(false, 'android')
    await Promise.resolve()
    expect(root.hasAttribute('data-mobile')).toBe(true)
    host.innerHeight = 280
    host.dispatchEvent(new Event('resize'))
    expect(root.style.getPropertyValue('--popup-viewport-height')).toBe('280px')
    expect(localStorage.getItem('yuyi.popup-size')).toBe('520x450')
  })

  it('桌面鼠标保留自定义尺寸，指针切换时可进入和退出触屏布局', async () => {
    applyPopupSize({ popupWidth: 800, popupHeight: 600 })
    const { media } = setup(false, 'linux')
    await Promise.resolve()
    expect(root.hasAttribute('data-mobile')).toBe(false)
    media.matches = true
    media.dispatchEvent(new Event('change'))
    expect(root.hasAttribute('data-mobile')).toBe(true)
    media.matches = false
    media.dispatchEvent(new Event('change'))
    expect(root.hasAttribute('data-mobile')).toBe(false)
    expect(root.style.getPropertyValue('--popup-viewport-height')).toBe('')
    expect([width(), height()]).toEqual(['800px', '600px'])
  })

  it('软键盘只缩小可见视口时把输入框和操作一起滚入视野，收起后恢复', () => {
    const { viewport } = setup(true)
    const composer = document.createElement('div')
    composer.className = 'composer'
    composer.scrollIntoView = vi.fn()
    const input = document.createElement('textarea')
    composer.append(input)
    document.body.append(composer)
    input.focus()
    viewport.height = 329
    viewport.dispatchEvent(new Event('resize'))
    expect(root.style.getPropertyValue('--popup-viewport-height')).toBe('329px')
    expect(composer.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
    viewport.height = 592
    viewport.dispatchEvent(new Event('resize'))
    expect(root.style.getPropertyValue('--popup-viewport-height')).toBe('592px')
    expect(composer.scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('双指缩放不把弹窗压缩为放大后的可见高度', () => {
    const { viewport } = setup(true)
    viewport.scale = 2
    viewport.height = 296
    viewport.dispatchEvent(new Event('resize'))
    expect(root.style.getPropertyValue('--popup-viewport-height')).toBe('')
  })
})
