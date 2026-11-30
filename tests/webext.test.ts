import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Scope = { browser?: unknown; chrome?: unknown }

async function loadAdapter(): Promise<typeof import('../src/core/webext')> {
  vi.resetModules()
  return import('../src/core/webext')
}

function setGlobals(browser?: unknown, chrome?: unknown): void {
  const scope = globalThis as unknown as Scope
  delete scope.browser
  delete scope.chrome
  if (browser) scope.browser = browser
  if (chrome) scope.chrome = chrome
}

describe('webext 适配层', () => {
  beforeEach(() => {
    setGlobals()
  })

  afterEach(() => {
    setGlobals()
  })

  it('没有扩展环境时返回空', async () => {
    const adapter = await loadAdapter()
    expect(adapter.ext()).toBeNull()
    expect(adapter.hasExtension()).toBe(false)
    expect(adapter.menusApi()).toBeNull()
  })

  it('优先使用 browser 命名空间并映射 menus', async () => {
    const browser = { runtime: { id: 'yuyi@plumet.dev' }, menus: { removeAll: async () => undefined } }
    setGlobals(browser, { runtime: { id: 'chrome-id' }, contextMenus: {} })
    const adapter = await loadAdapter()
    expect(adapter.ext()).toBe(browser)
    expect(adapter.isBrowserApi()).toBe(true)
    expect(adapter.menusApi()).toBe(browser.menus)
  })

  it('没有 browser 时回退 chrome 命名空间', async () => {
    const chromeApi = { runtime: { id: 'abc' }, contextMenus: { removeAll: () => undefined } }
    setGlobals(undefined, chromeApi)
    const adapter = await loadAdapter()
    expect(adapter.ext()).toBe(chromeApi)
    expect(adapter.isBrowserApi()).toBe(false)
    expect(adapter.menusApi()).toBe(chromeApi.contextMenus)
  })

  it('chrome 路径的菜单清理走回调', async () => {
    let cleared = false
    const chromeApi = {
      runtime: { id: 'abc' },
      contextMenus: { removeAll: (done: () => void) => done() },
    }
    setGlobals(undefined, chromeApi)
    const adapter = await loadAdapter()
    adapter.clearMenus(() => {
      cleared = true
    })
    expect(cleared).toBe(true)
  })
})
