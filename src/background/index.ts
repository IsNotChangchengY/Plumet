import { isLearningRequest, YUYI_PORT, type LearningReply } from '../core/messaging'
import { isDefaultShortcut } from '../core/shortcuts'
import { clearMenus, ext, menusApi } from '../core/webext'
import { loadSettings } from '../storage/settings'
import { executeLearning } from '../storage/learning'
import { handleJobMessage, removePort } from './jobs'
import { setupPageRouter } from './page'
import { setupUpdateRouter } from './update'

function setupMenus(): void {
  const menus = menusApi()
  if (!menus) return
  clearMenus(() => {
    menus.create({
      id: 'yuyi-translate-selection',
      title: '羽译：翻译选中内容',
      contexts: ['selection'],
    })
    menus.create({
      id: 'yuyi-translate-page',
      title: '羽译：翻译此页',
      contexts: ['page'],
    })
  })
}

async function tellContent(tabId: number, type: string, options?: { frameId?: number }): Promise<void> {
  const api = ext()
  if (!api) return
  try {
    await api.tabs.sendMessage(tabId, { type }, options)
  } catch {
    // 页面里没有 content script（例如浏览器内置页面）时忽略
  }
}

async function runCommand(command: string, tabId: number): Promise<void> {
  if (command !== 'translate-selection' && command !== 'translate-page') return
  const settings = await loadSettings().catch(() => null)
  if (!settings) return
  if (command === 'translate-selection') {
    if (!isDefaultShortcut('selection', settings.shortcuts.selection)) return
    await tellContent(tabId, 'yuyi:translate-selection')
    return
  }
  if (!isDefaultShortcut('page', settings.shortcuts.page)) return
  await tellContent(tabId, 'yuyi:translate-page', { frameId: 0 })
}

const api = ext()
const menus = menusApi()

if (api) {
  api.runtime.onInstalled.addListener(() => {
    setupMenus()
  })

  api.runtime.onStartup.addListener(() => {
    setupMenus()
  })

  setupPageRouter()
  setupUpdateRouter()

  api.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (!isLearningRequest(message) || sender.id !== api.runtime.id) return false
    if (message.command.action !== 'save' && !sender.url?.startsWith(api.runtime.getURL('learning/'))) return false
    void executeLearning(message.command)
      .catch((error): LearningReply => ({
        action: 'error',
        message: error instanceof Error ? error.message : '生词本写入失败',
      }))
      .then(sendResponse)
      .catch(() => undefined)
    return true
  })

  api.commands.onCommand.addListener((command, tab) => {
    const tabId = tab?.id
    if (tabId === undefined) return
    void runCommand(command, tabId)
  })

  api.runtime.onConnect.addListener((port) => {
    if (port.name !== YUYI_PORT) return
    port.onMessage.addListener((message: unknown) => {
      handleJobMessage(port, message)
    })
    port.onDisconnect.addListener(() => {
      removePort(port)
    })
  })
}

if (menus) {
  menus.onClicked.addListener((info, tab) => {
    const tabId = tab?.id
    if (info.menuItemId === 'yuyi-translate-selection' && tabId !== undefined) {
      const options = typeof info.frameId === 'number' ? { frameId: info.frameId } : undefined
      void tellContent(tabId, 'yuyi:translate-selection', options)
      return
    }
    if (info.menuItemId === 'yuyi-translate-page' && tabId !== undefined) {
      void tellContent(tabId, 'yuyi:translate-page', { frameId: 0 })
    }
  })
}
