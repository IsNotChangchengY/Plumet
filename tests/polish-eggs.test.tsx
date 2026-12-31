import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { TranslatePanel } from '../src/app/TranslatePanel'
import { POLISH_EGG_CLICK_INTERVAL_MS } from '../src/core/polish-eggs'
import { normalizeSettings } from '../src/storage/settings'
import { normalizePolishSession, type PolishSessionState } from '../src/storage/polish-session'

const globalWithAct = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
globalWithAct.IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
let onPolishPatch: (patch: Partial<PolishSessionState>) => void
let patches: Array<Partial<PolishSessionState>>
let now: number
let nowSpy: { mockRestore(): void }

beforeEach(() => {
  now = 1_000_000
  nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => now)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  patches = []
  onPolishPatch = (patch) => {
    patches.push(patch)
  }
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  nowSpy.mockRestore()
})

function renderPanel(settings = normalizeSettings({}), polish: Partial<PolishSessionState> = {}): void {
  act(() => {
    root.render(
      <TranslatePanel
        settings={settings}
        polish={normalizePolishSession(polish)}
        onPatch={() => undefined}
        onPolishPatch={onPolishPatch}
        external={null}
      />,
    )
  })
}

function details(): HTMLDetailsElement {
  const node = container.querySelector<HTMLDetailsElement>('details.polish-config')
  if (!node) throw new Error('missing polish config')
  return node
}

function summary(): HTMLElement {
  const node = details().querySelector<HTMLElement>('summary')
  if (!node) throw new Error('missing polish summary')
  return node
}

function clickSummary(gap: number): void {
  now += gap
  act(() => {
    summary().click()
  })
}

function chipButton(label: string): HTMLButtonElement {
  const button = Array.from(container.querySelectorAll<HTMLButtonElement>('.chip')).find(
    (item) => item.textContent === label,
  )
  if (!button) throw new Error(`missing chip ${label}`)
  return button
}

function clickChip(label: string): void {
  act(() => {
    chipButton(label).click()
  })
}

function eggButtons(): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>('.chip.egg'))
}

function lastChipsPatch(): string[] | undefined {
  return patches.at(-1)?.polishChips
}

describe('润色方向十连击彩蛋', () => {
  it('默认隐藏三枚彩蛋，连续点击九下仍不出现', () => {
    renderPanel()
    expect(container.querySelectorAll('.chip')).toHaveLength(8)
    expect(eggButtons()).toHaveLength(0)
    expect(container.textContent).not.toContain('防御龙')
    expect(container.textContent).not.toContain('极其猫')
    expect(container.textContent).not.toContain('八股鱼')

    clickSummary(100)
    expect(details().open).toBe(true)
    clickSummary(100)
    expect(details().open).toBe(false)
    for (let index = 0; index < 7; index += 1) clickSummary(100)

    expect(details().open).toBe(true)
    expect(eggButtons()).toHaveLength(0)
    expect(patches).toEqual([])
  })

  it('第十下连续点击解锁三枚胶囊、写入设置并保持展开', () => {
    renderPanel()
    for (let index = 0; index < 9; index += 1) clickSummary(150)
    expect(eggButtons()).toHaveLength(0)

    clickSummary(150)

    expect(eggButtons().map((button) => button.textContent)).toEqual(['防御龙', '极其猫', '八股鱼'])
    expect(eggButtons().map((button) => button.dataset.egg)).toEqual(['dragon', 'cat', 'fish'])
    expect(eggButtons().every((button) => button.getAttribute('aria-pressed') === 'false')).toBe(true)
    expect(details().open).toBe(true)
    expect(patches).toContainEqual({ polishEggUnlocked: true })
  })

  it('中途停顿超过连续窗口会重新计数', () => {
    renderPanel()
    for (let index = 0; index < 5; index += 1) clickSummary(100)
    clickSummary(POLISH_EGG_CLICK_INTERVAL_MS + 1)
    for (let index = 0; index < 4; index += 1) clickSummary(100)
    expect(eggButtons()).toHaveLength(0)
    expect(patches).toEqual([])

    for (let index = 0; index < 5; index += 1) clickSummary(100)
    expect(eggButtons().map((button) => button.textContent)).toEqual(['防御龙', '极其猫', '八股鱼'])
    expect(details().open).toBe(true)
    expect(patches).toContainEqual({ polishEggUnlocked: true })
  })

  it('间隔恰好等于连续窗口时仍计入连击', () => {
    renderPanel()
    for (let index = 0; index < 10; index += 1) clickSummary(POLISH_EGG_CLICK_INTERVAL_MS)
    expect(eggButtons()).toHaveLength(3)
  })

  it('已解锁的设置重开后直接显示彩蛋，折叠条恢复普通开关', () => {
    renderPanel(normalizeSettings({}), { polishEggUnlocked: true })
    expect(eggButtons().map((button) => button.textContent)).toEqual(['防御龙', '极其猫', '八股鱼'])
    expect(details().open).toBe(false)

    clickSummary(100)
    expect(details().open).toBe(true)
    clickSummary(100)
    expect(details().open).toBe(false)
    expect(patches).toEqual([])
  })

  it('导入时已选中彩蛋胶囊也会自动展示，仍可正常收起', () => {
    renderPanel(normalizeSettings({}), { polishChips: ['cat'] })
    expect(eggButtons()).toHaveLength(3)
    expect(chipButton('极其猫').classList.contains('active')).toBe(true)
    expect(chipButton('极其猫').getAttribute('aria-pressed')).toBe('true')
    expect(summary().textContent).toBe('润色方向（已选 1）')
  })

  it('彩蛋彼此互斥且会清掉普通方向，改选普通方向又清掉彩蛋', () => {
    renderPanel(normalizeSettings({}), { polishEggUnlocked: true })

    clickChip('更自然')
    expect(lastChipsPatch()).toEqual(['natural'])
    clickChip('更正式')
    expect(lastChipsPatch()).toEqual(['natural', 'formal'])
    expect(summary().textContent).toBe('润色方向（已选 2）')

    clickChip('防御龙')
    expect(lastChipsPatch()).toEqual(['dragon'])
    expect(chipButton('防御龙').classList.contains('active')).toBe(true)
    expect(chipButton('防御龙').getAttribute('aria-pressed')).toBe('true')
    expect(chipButton('更自然').classList.contains('active')).toBe(false)
    expect(summary().textContent).toBe('润色方向（已选 1）')

    clickChip('极其猫')
    expect(lastChipsPatch()).toEqual(['cat'])
    expect(chipButton('防御龙').classList.contains('active')).toBe(false)
    expect(chipButton('极其猫').classList.contains('active')).toBe(true)

    clickChip('八股鱼')
    expect(lastChipsPatch()).toEqual(['fish'])
    expect(chipButton('极其猫').classList.contains('active')).toBe(false)
    expect(chipButton('八股鱼').classList.contains('active')).toBe(true)

    clickChip('八股鱼')
    expect(lastChipsPatch()).toEqual([])
    expect(eggButtons().every((button) => !button.classList.contains('active'))).toBe(true)
    expect(summary().textContent).toBe('润色方向')

    clickChip('更自然')
    expect(lastChipsPatch()).toEqual(['natural'])
    expect(chipButton('更自然').classList.contains('active')).toBe(true)
    expect(chipButton('更自然').getAttribute('aria-pressed')).toBe('true')
    expect(eggButtons().every((button) => !button.classList.contains('active'))).toBe(true)
  })
})