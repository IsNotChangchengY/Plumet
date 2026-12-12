import { beforeEach, describe, expect, it } from 'vitest'
import { applyCachedPopupSize, applyPopupSize } from '../src/ui/popup-size'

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