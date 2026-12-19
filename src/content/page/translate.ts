import type { PageCommandName, PageCommandResult, PageState } from '../../core/messaging'
import type { PageMode, Settings } from '../../storage/settings'
import { loadSettings } from '../../storage/settings'
import { resolveTargetLang } from '../../core/lang'
import { pageConversationContext } from '../structure'
import { isYuyiNode } from '../ui-mark'
import { ext } from '../../core/webext'
import { requestTextTranslation } from '../translate-client'
import type { PageUnit, SkipCounts } from './collect'
import { collectUnits } from './collect'
import type { Pill } from './pill'
import { createPill } from './pill'
import {
  ensurePageStyle,
  hasPageTranslations,
  markUnitFailed,
  renderTranslation,
  restorePage,
  switchPageMode,
} from './render'
import { MAX_UNITS, groupUnits, isTargetLanguageText, pickScanRoots } from './text'

const CONCURRENCY = 2
const DEBOUNCE_MS = 500
const SAMPLE_UNITS = 12

let state: PageState = { state: 'idle', done: 0, total: 0, failed: 0, mode: 'bilingual' }
let settings: Settings | null = null
let aborted = false
let running = false
let queue: PageUnit[][] = []
let active = new Map<string, () => void>()
let failedUnits: PageUnit[] = []
let seen = new Set<Element>()
let observer: MutationObserver | null = null
let observerTimer: ReturnType<typeof setTimeout> | null = null
let pending: MutationRecord[] = []
let lastHref = ''
let lastSkip: SkipCounts = {}
let pill: Pill | null = null
let pageTarget = ''

function batchTargetLang(): string {
  return pageTarget || settings?.targetLang || 'zh-CN'
}

function sampleText(units: PageUnit[]): string {
  const sample = units
    .slice(0, SAMPLE_UNITS)
    .map((unit) => unit.text)
    .join('\n')
  return sample || document.title
}

function ensurePill(): Pill {
  if (pill) return pill
  pill = createPill({
    onCancel: () => {
      cancelPageTranslation()
    },
    onRetry: () => {
      retryFailedPageTranslation()
    },
    onRestore: () => {
      void restorePageTranslation()
    },
    onClose: () => {
      pill?.hide()
    },
  })
  if (settings) pill.setTheme(settings.theme)
  return pill
}

function notifyPanel(): void {
  try {
    const api = ext()
    if (!api) return
    const response = api.runtime.sendMessage({ type: 'yuyi:page-state', state }) as unknown
    const promise = response as Promise<unknown> | undefined
    if (promise && typeof promise.catch === 'function') void promise.catch(() => undefined)
  } catch {
    // 没有扩展运行时（例如本地预览）时忽略
  }
}

function broadcast(): void {
  ensurePill().render(state)
  if (state.state === 'idle') pill?.hide()
  notifyPanel()
}

function emptyMessage(skipped: SkipCounts): string {
  const parts: string[] = []
  if ((skipped.targetLang ?? 0) > 0) parts.push(`本页 ${skipped.targetLang} 段内容已经是目标语言`)
  if ((skipped.tooLong ?? 0) > 0) parts.push(`${skipped.tooLong} 段文本过长已跳过`)
  if (parts.length === 0) parts.push('本页没有找到可翻译的正文（可能全是代码、图片或输入框）')
  return parts.join('；')
}

function resetRunState(): void {
  aborted = false
  running = false
  queue = []
  active = new Map()
  failedUnits = []
  seen = new Set()
  lastSkip = {}
}

export async function startPageTranslation(): Promise<PageCommandResult> {
  if (running) return { ok: true, state }
  try {
    settings = await loadSettings()
  } catch {
    return { ok: false, reason: '读取设置失败，请刷新页面后再试', state }
  }
  pill?.setTheme(settings.theme)
  if (hasPageTranslations() || state.state !== 'idle') {
    restorePage()
    resetRunState()
  }
  aborted = false
  ensurePageStyle()
  const collected = collectUnits(document.body, {
    targetLang: settings.targetLang,
    limit: MAX_UNITS,
    seen,
  })
  pageTarget = resolveTargetLang(settings.targetLang, sampleText(collected.units))
  const units = collected.units.filter((unit) => !isTargetLanguageText(unit.text, pageTarget))
  const removed = collected.units.length - units.length
  lastSkip =
    removed > 0
      ? { ...collected.skipped, targetLang: (collected.skipped.targetLang ?? 0) + removed }
      : collected.skipped
  lastHref = location.href
  state = { state: 'running', done: 0, total: units.length, failed: 0, mode: settings.pageMode }
  ensurePill().render(state)
  startObserver()
  if (units.length === 0) {
    stopObserver()
    state = { ...state, state: 'done', message: emptyMessage(lastSkip) }
    broadcast()
    return { ok: true, state }
  }
  broadcast()
  enqueue(groupUnits(units))
  return { ok: true, state }
}

export function cancelPageTranslation(): PageCommandResult {
  aborted = true
  queue = []
  for (const cancel of Array.from(active.values())) cancel()
  active.clear()
  stopObserver()
  if (state.state === 'running') state = { ...state, state: 'cancelled' }
  broadcast()
  return { ok: true, state }
}

export function retryFailedPageTranslation(): PageCommandResult {
  if (running) return { ok: true, state }
  if (failedUnits.length === 0) return { ok: false, reason: '没有失败的段落', state }
  aborted = false
  const retry = failedUnits
  failedUnits = []
  state = { ...state, state: 'running', failed: 0, message: undefined }
  lastHref = location.href
  startObserver()
  broadcast()
  enqueue(groupUnits(retry))
  return { ok: true, state }
}

export async function restorePageTranslation(): Promise<PageCommandResult> {
  if (running) cancelPageTranslation()
  stopObserver()
  restorePage()
  resetRunState()
  pageTarget = ''
  state = { state: 'idle', done: 0, total: 0, failed: 0, mode: settings?.pageMode ?? 'bilingual' }
  broadcast()
  return { ok: true, state }
}

export function pageStatus(): PageCommandResult {
  return { ok: true, state }
}

async function applyPageMode(mode: PageMode): Promise<PageCommandResult> {
  const next: PageMode = mode === 'replace' ? 'replace' : 'bilingual'
  let current = settings
  if (!current) {
    try {
      current = await loadSettings()
    } catch {
      return { ok: false, reason: '读取设置失败，请刷新页面后再试', state }
    }
    settings = current
    pill?.setTheme(current.theme)
  }
  if (current.pageMode !== next) {
    current = { ...current, pageMode: next }
    settings = current
  }
  switchPageMode(next)
  state = { ...state, mode: next }
  if (state.state !== 'idle') broadcast()
  return { ok: true, state }
}

export async function handlePageCommand(
  command: PageCommandName,
  mode?: PageMode,
): Promise<PageCommandResult> {
  if (command === 'translate') return startPageTranslation()
  if (command === 'cancel') return cancelPageTranslation()
  if (command === 'restore') return restorePageTranslation()
  if (command === 'mode') return applyPageMode(mode ?? 'bilingual')
  return pageStatus()
}

function enqueue(groups: PageUnit[][]): void {
  queue.push(...groups)
  if (running) return
  running = true
  void pump()
}

async function pump(): Promise<void> {
  const workers: Promise<void>[] = []
  for (let index = 0; index < CONCURRENCY; index += 1) workers.push(worker())
  await Promise.all(workers)
  running = false
  if (aborted) {
    state = { ...state, state: 'cancelled' }
    broadcast()
    return
  }
  if (queue.length > 0) {
    enqueue(queue.splice(0, queue.length))
    return
  }
  if (state.state === 'running') {
    state = { ...state, state: 'done' }
    broadcast()
  }
}

async function worker(): Promise<void> {
  while (!aborted) {
    const batch = queue.shift()
    if (!batch) return
    await runBatch(batch)
  }
}

function markFailed(batch: PageUnit[], message: string): void {
  for (const unit of batch) {
    markUnitFailed(unit)
    failedUnits.push(unit)
  }
  state = { ...state, failed: state.failed + batch.length, message }
}

function conversationContexts(batch: PageUnit[]): string[] | undefined {
  if (!settings?.selectionContextChars || settings.selectionContextScope === 'segment') return
  const engine = settings.pageEngine || settings.translateEngines[0]
  if (!engine?.startsWith('ai:')) return
  const contexts = batch.map((unit) => pageConversationContext(unit.element, unit.text, document.title))
  return contexts.some(Boolean) ? contexts : undefined
}

function runBatch(batch: PageUnit[]): Promise<void> {
  return new Promise((resolve) => {
    const key = batch[0]?.id ?? ''
    const targetLang = batchTargetLang()
    let finished = false
    const finish = (): void => {
      if (finished) return
      finished = true
      active.delete(key)
      resolve()
    }
    const cancel = requestTextTranslation(
      {
        segments: batch.map((unit) => unit.inline?.marked ?? unit.text),
        segmentContexts: conversationContexts(batch),
        sourceLang: settings?.sourceLang ?? 'auto',
        targetLang,
        engineId: settings?.pageEngine,
        silent: true,
        cacheSegments: true,
      },
      {
        onDone(result) {
          if (!aborted) {
            if (result.segments.length !== batch.length) {
              markFailed(batch, '这一批返回的译文段数不对，已跳过')
            } else {
              const mode = settings?.pageMode ?? 'bilingual'
              for (let index = 0; index < batch.length; index += 1) {
                const unit = batch[index] as PageUnit
                renderTranslation(unit, result.segments[index] ?? '', mode, targetLang)
              }
              state = { ...state, done: state.done + batch.length, engineLabel: result.engineLabel }
            }
          }
          finish()
          if (!aborted) broadcast()
        },
        onError(message) {
          if (!aborted) {
            markFailed(batch, message)
            broadcast()
          }
          finish()
        },
      },
    )
    active.set(key, cancel)
    if (aborted) cancel()
  })
}

function startObserver(): void {
  if (observer || typeof MutationObserver === 'undefined' || !document.body) return
  observer = new MutationObserver((records) => {
    if (aborted) return
    for (const record of records) pending.push(record)
    if (observerTimer !== null) return
    observerTimer = setTimeout(() => {
      observerTimer = null
      const batch = pending.splice(0, pending.length)
      flushMutations(batch)
    }, DEBOUNCE_MS)
  })
  observer.observe(document.body, { childList: true, subtree: true })
}

function stopObserver(): void {
  if (observerTimer !== null) {
    clearTimeout(observerTimer)
    observerTimer = null
  }
  pending = []
  observer?.disconnect()
  observer = null
}

function flushMutations(records: MutationRecord[]): void {
  if (aborted || !settings) return
  if (state.total >= MAX_UNITS) return
  const urlChanged = location.href !== lastHref
  if (urlChanged) lastHref = location.href
  const roots = urlChanged ? [document.body] : pickScanRoots(records, (element) => isYuyiNode(element))
  if (roots.length === 0) return
  let remaining = MAX_UNITS - state.total
  const units: PageUnit[] = []
  for (const root of roots) {
    if (remaining <= 0) break
    const collected = collectUnits(root, {
      targetLang: pageTarget || settings.targetLang,
      limit: remaining,
      seen,
    })
    units.push(...collected.units)
    remaining -= collected.units.length
  }
  if (units.length === 0) return
  state = { ...state, total: state.total + units.length, state: 'running' }
  broadcast()
  enqueue(groupUnits(units))
}
