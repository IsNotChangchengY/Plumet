import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import App from '../src/popup/App'
import { clearLocal, clearSession } from '../src/storage/local'
import { loadPolishSession, patchPolishSession } from '../src/storage/polish-session'

const globalWithAct = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
globalWithAct.IS_REACT_ACT_ENVIRONMENT = true

type Mounted = { container: HTMLDivElement; root: Root }

let mounted: Mounted | null = null

function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

async function openPopup(): Promise<Mounted> {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(<App />)
    await flush()
  })
  mounted = { container, root }
  return mounted
}

async function closePopup(): Promise<void> {
  if (!mounted) return
  const current = mounted
  mounted = null
  await act(async () => current.root.unmount())
  current.container.remove()
}

function chip(container: HTMLElement, label: string): HTMLButtonElement {
  const button = Array.from(container.querySelectorAll<HTMLButtonElement>('.chip')).find(
    (item) => item.textContent === label,
  )
  if (!button) throw new Error(`missing chip ${label}`)
  return button
}

function eggButtons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>('.chip.egg'))
}

function directionInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>('.polish-config input')
  if (!input) throw new Error('missing direction input')
  return input
}

beforeEach(async () => {
  await clearLocal()
  await clearSession()
  localStorage.clear()
})

afterEach(async () => {
  await closePopup()
})

describe('弹窗润色方向的浏览器会话生命周期', () => {
  it('同一次浏览器会话里重开弹窗保留解锁与选择，会话清空后恢复隐藏和未选', async () => {
    let popup = await openPopup()
    const summary = popup.container.querySelector<HTMLElement>('details.polish-config > summary')
    if (!summary) throw new Error('missing polish summary')

    for (let index = 0; index < 10; index += 1) {
      act(() => summary.click())
    }
    expect(eggButtons(popup.container)).toHaveLength(3)

    await act(async () => {
      chip(popup.container, '极其猫').click()
      await flush()
    })
    expect(await loadPolishSession()).toEqual({
      polishChips: ['cat'],
      polishDirection: '',
      polishEggUnlocked: true,
    })

    await closePopup()
    await patchPolishSession({ polishDirection: '更活泼一点' })
    popup = await openPopup()
    expect(eggButtons(popup.container).map((button) => button.textContent)).toEqual(['防御龙', '极其猫', '八股鱼'])
    expect(chip(popup.container, '极其猫').classList.contains('active')).toBe(true)
    expect(directionInput(popup.container).value).toBe('更活泼一点')

    await closePopup()
    await clearSession()
    popup = await openPopup()
    expect(eggButtons(popup.container)).toHaveLength(0)
    expect(popup.container.textContent).not.toContain('极其猫')
    expect(popup.container.querySelectorAll('.chip')).toHaveLength(8)
    expect(popup.container.querySelectorAll('.chip.active')).toHaveLength(0)
    expect(directionInput(popup.container).value).toBe('')
  })
})