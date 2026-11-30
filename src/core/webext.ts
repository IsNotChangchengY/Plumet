type ExtensionApi = typeof chrome
type ExtensionScope = { browser?: Partial<ExtensionApi>; chrome?: Partial<ExtensionApi> }

const scope = globalThis as unknown as ExtensionScope

function pick(api: Partial<ExtensionApi> | undefined): ExtensionApi | null {
  if (api && api.runtime && typeof api.runtime.id === 'string') return api as ExtensionApi
  return null
}

function browserNamespace(): ExtensionApi | null {
  return pick(scope.browser)
}

function chromeNamespace(): ExtensionApi | null {
  return pick(scope.chrome)
}

export function ext(): ExtensionApi | null {
  return browserNamespace() ?? chromeNamespace()
}

export function hasExtension(): boolean {
  return ext() !== null
}

export function isBrowserApi(): boolean {
  return browserNamespace() !== null
}

export function menusApi(): typeof chrome.contextMenus | null {
  const browser = browserNamespace()
  if (browser) {
    const menus = (browser as unknown as { menus?: typeof chrome.contextMenus }).menus
    if (menus) return menus
  }
  const chromeApi = chromeNamespace()
  if (chromeApi && chromeApi.contextMenus) return chromeApi.contextMenus
  return null
}

export function clearMenus(done: () => void): void {
  const menus = menusApi()
  if (!menus) {
    done()
    return
  }
  if (browserNamespace()) {
    const result = menus.removeAll() as unknown as Promise<void>
    if (result && typeof result.then === 'function') result.then(done, done)
    else done()
    return
  }
  menus.removeAll(done)
}
