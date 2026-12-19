// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handleJobMessage } from '../src/background/jobs'
import { clearCache, makeSegmentCacheKey, setCachedSegment } from '../src/core/cache'
import type { EngineRunResult, JobEvent } from '../src/core/messaging'
import { clearLocal, readLocal } from '../src/storage/local'
import { DEFAULT_SETTINGS, defaultServices, saveSettings } from '../src/storage/settings'
import type { HistoryEntry } from '../src/storage/history'

function fakePort(events: JobEvent[]): chrome.runtime.Port {
  return {
    postMessage: (event: JobEvent) => events.push(event),
  } as unknown as chrome.runtime.Port
}

async function waitForTerminal(events: JobEvent[]): Promise<JobEvent> {
  for (let index = 0; index < 400; index += 1) {
    const terminal = events.find((event) => event.kind === 'done' || event.kind === 'error')
    if (terminal) return terminal
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  throw new Error('没有收到任务结束事件')
}

function engineResults(events: JobEvent[]): EngineRunResult[] {
  return events
    .filter((event): event is Extract<JobEvent, { kind: 'engineDone' }> => event.kind === 'engineDone')
    .map((event) => event.result)
}

async function historyEntries(min: number): Promise<HistoryEntry[]> {
  for (let index = 0; index < 200; index += 1) {
    const entries = await readLocal<HistoryEntry[]>('history.v1', [])
    if (entries.length >= min) return entries
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  return readLocal<HistoryEntry[]>('history.v1', [])
}

function googleResponse(text = '你好'): Response {
  return new Response(JSON.stringify([[text, 'en']]), { status: 200 })
}

function myMemoryResponse(text = '嗨'): Response {
  return new Response(JSON.stringify({ responseData: { translatedText: text } }), { status: 200 })
}

function upstreamError(): Response {
  return new Response('upstream boom', { status: 500 })
}

async function saveMultiEngineSettings(): Promise<void> {
  await saveSettings({
    ...DEFAULT_SETTINGS,
    services: defaultServices(),
    translateEngines: ['mt:google-free', 'mt:mymemory'],
  })
}

beforeEach(async () => {
  await clearLocal()
  await clearCache()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('多引擎翻译任务', () => {
  it('勾选多个引擎时各自回 engineDone，历史只写主引擎一条', async () => {
    await saveMultiEngineSettings()
    const urls: string[] = []
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      urls.push(url)
      if (url.includes('clients5.google.com')) return googleResponse()
      if (url.includes('api.mymemory.translated.net')) return myMemoryResponse()
      throw new Error(`意外的请求 ${url}`)
    })

    const events: JobEvent[] = []
    handleJobMessage(fakePort(events), {
      kind: 'translate',
      requestId: 'multi-1',
      segments: ['hello'],
      sourceLang: 'en',
      targetLang: 'zh-CN',
      engineIds: ['mt:google-free', 'mt:mymemory'],
    })
    const terminal = await waitForTerminal(events)
    expect(terminal.kind).toBe('done')

    const results = engineResults(events)
    expect(results).toHaveLength(2)
    expect(results.find((item) => item.engineId === 'mt:google-free')).toMatchObject({
      ok: true,
      segments: ['你好'],
    })
    expect(results.find((item) => item.engineId === 'mt:mymemory')).toMatchObject({
      ok: true,
      segments: ['嗨'],
    })

    if (terminal.kind !== 'done') return
    expect(terminal.result.segments).toEqual(['你好'])
    expect(terminal.result.engineLabel).toContain('谷歌')
    expect(urls).toHaveLength(2)

    const history = await historyEntries(1)
    expect(history).toHaveLength(1)
    expect(history[0]?.resultText).toBe('你好')
    expect(history[0]?.engineLabel).toContain('谷歌')
  })

  it('请求没带 engineIds 时只走主引擎，不默认铺开全部勾选', async () => {
    await saveMultiEngineSettings()
    const urls: string[] = []
    vi.stubGlobal('fetch', async (input: string) => {
      urls.push(String(input))
      return googleResponse()
    })

    const events: JobEvent[] = []
    handleJobMessage(fakePort(events), {
      kind: 'translate',
      requestId: 'single-1',
      segments: ['hello'],
      sourceLang: 'en',
      targetLang: 'zh-CN',
    })
    const terminal = await waitForTerminal(events)
    expect(terminal.kind).toBe('done')
    expect(engineResults(events)).toHaveLength(1)
    expect(urls).toHaveLength(1)
    expect(urls[0]).toContain('clients5.google.com')
    if (terminal.kind !== 'done') return
    expect(terminal.result.engineLabel).toContain('谷歌')
  })

  it('单个引擎失败不影响其他引擎，done 取第一个成功结果', async () => {
    await saveMultiEngineSettings()
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      if (url.includes('clients5.google.com')) return upstreamError()
      return myMemoryResponse()
    })

    const events: JobEvent[] = []
    handleJobMessage(fakePort(events), {
      kind: 'translate',
      requestId: 'partial-1',
      segments: ['hello'],
      sourceLang: 'en',
      targetLang: 'zh-CN',
      engineIds: ['mt:google-free', 'mt:mymemory'],
    })
    const terminal = await waitForTerminal(events)
    expect(terminal.kind).toBe('done')

    const results = engineResults(events)
    expect(results).toHaveLength(2)
    const failed = results.find((item) => item.engineId === 'mt:google-free')
    expect(failed?.ok).toBe(false)
    if (failed && !failed.ok) expect(failed.code).toBe('network')
    expect(results.find((item) => item.engineId === 'mt:mymemory')).toMatchObject({
      ok: true,
      segments: ['嗨'],
    })

    if (terminal.kind !== 'done') return
    expect(terminal.result.segments).toEqual(['嗨'])
    expect(terminal.result.engineLabel).toContain('MyMemory')

    const history = await historyEntries(1)
    expect(history).toHaveLength(1)
    expect(history[0]?.engineLabel).toContain('MyMemory')
  })

  it('全部引擎失败时报错，不显示部分结果', async () => {
    await saveMultiEngineSettings()
    vi.stubGlobal('fetch', async () => upstreamError())

    const events: JobEvent[] = []
    handleJobMessage(fakePort(events), {
      kind: 'translate',
      requestId: 'fail-1',
      segments: ['hello'],
      sourceLang: 'en',
      targetLang: 'zh-CN',
      engineIds: ['mt:google-free', 'mt:mymemory'],
    })
    const terminal = await waitForTerminal(events)
    expect(terminal.kind).toBe('error')
    if (terminal.kind !== 'error') return
    expect(terminal.code).toBe('network')

    const results = engineResults(events)
    expect(results).toHaveLength(2)
    expect(results.every((item) => !item.ok)).toBe(true)
  })

  it('MT 引擎的缓存键忽略上下文，同一句跨上下文复用', async () => {
    await saveMultiEngineSettings()
    let calls = 0
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      if (url.includes('clients5.google.com')) {
        calls += 1
        return googleResponse()
      }
      throw new Error(`意外的请求 ${url}`)
    })

    const first: JobEvent[] = []
    handleJobMessage(fakePort(first), {
      kind: 'translate',
      requestId: 'ctx-1',
      segments: ['hello'],
      sourceLang: 'en',
      targetLang: 'zh-CN',
      context: '页面标题：甲',
    })
    expect((await waitForTerminal(first)).kind).toBe('done')

    const second: JobEvent[] = []
    handleJobMessage(fakePort(second), {
      kind: 'translate',
      requestId: 'ctx-2',
      segments: ['hello'],
      sourceLang: 'en',
      targetLang: 'zh-CN',
      context: '页面标题：乙',
    })
    expect((await waitForTerminal(second)).kind).toBe('done')

    expect(calls).toBe(1)
    expect(engineResults(second)[0]).toMatchObject({ ok: true, cached: true })
  })
})

describe('网页翻译的段缓存', () => {
  function translated(text: string): string {
    return `中:${text}`
  }

  function batchResponse(segments: string[]): Response {
    return new Response(JSON.stringify(segments.map((text) => [translated(text), 'en'])), {
      status: 200,
    })
  }

  function requestedSegments(url: string): string[] {
    return new URL(url).searchParams.getAll('q')
  }

  it('跨批次只请求没命中过的段落，组装结果与命中批次缓存', async () => {
    await saveMultiEngineSettings()
    const requests: string[][] = []
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      if (!url.includes('clients5.google.com')) throw new Error(`意外的请求 ${url}`)
      const segments = requestedSegments(url)
      requests.push(segments)
      return batchResponse(segments)
    })

    const first: JobEvent[] = []
    handleJobMessage(fakePort(first), {
      kind: 'translate',
      requestId: 'page-1',
      segments: ['Alpha line', 'Beta line', 'Gamma line'],
      sourceLang: 'en',
      targetLang: 'zh-CN',
      engineId: 'mt:google-free',
      engineIds: ['mt:google-free'],
      silent: true,
      cacheSegments: true,
    })
    expect((await waitForTerminal(first)).kind).toBe('done')
    expect(engineResults(first)[0]).toMatchObject({
      ok: true,
      cached: false,
      segments: ['中:Alpha line', '中:Beta line', '中:Gamma line'],
    })
    expect(requests).toHaveLength(1)

    const second: JobEvent[] = []
    handleJobMessage(fakePort(second), {
      kind: 'translate',
      requestId: 'page-2',
      segments: ['Beta line', 'Delta line'],
      sourceLang: 'en',
      targetLang: 'zh-CN',
      engineId: 'mt:google-free',
      engineIds: ['mt:google-free'],
      silent: true,
      cacheSegments: true,
    })
    expect((await waitForTerminal(second)).kind).toBe('done')
    expect(engineResults(second)[0]).toMatchObject({
      ok: true,
      cached: false,
      segments: ['中:Beta line', '中:Delta line'],
    })
    expect(requests).toHaveLength(2)
    expect(requests[1]).toEqual(['Delta line'])

    const third: JobEvent[] = []
    handleJobMessage(fakePort(third), {
      kind: 'translate',
      requestId: 'page-3',
      segments: ['Beta line', 'Delta line'],
      sourceLang: 'en',
      targetLang: 'zh-CN',
      engineId: 'mt:google-free',
      engineIds: ['mt:google-free'],
      silent: true,
      cacheSegments: true,
    })
    expect((await waitForTerminal(third)).kind).toBe('done')
    expect(engineResults(third)[0]).toMatchObject({
      ok: true,
      cached: true,
      segments: ['中:Beta line', '中:Delta line'],
    })
    expect(requests).toHaveLength(2)
  })
})
describe('网页翻译的内联标记', () => {
  function translatedBatch(segments: string[]): Response {
    return new Response(JSON.stringify(segments.map((text) => [text, 'en'])), { status: 200 })
  }

  function requestedSegments(url: string): string[] {
    return new URL(url).searchParams.getAll('q')
  }

  function pageRequest(requestId: string, segments: string[], extra: Record<string, unknown> = {}) {
    const events: JobEvent[] = []
    handleJobMessage(fakePort(events), {
      kind: 'translate',
      requestId,
      segments,
      sourceLang: 'en',
      targetLang: 'zh-CN',
      engineId: 'mt:google-free',
      engineIds: ['mt:google-free'],
      silent: true,
      cacheSegments: true,
      ...extra,
    })
    return events
  }

  it('沿 MT 引擎发送占位符，回包再还原成标记并缓存', async () => {
    await saveMultiEngineSettings()
    const requests: string[][] = []
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      if (!url.includes('clients5.google.com')) throw new Error(`意外的请求 ${url}`)
      const segments = requestedSegments(url)
      requests.push(segments)
      return translatedBatch(segments.map(() => '请阅读【0】文档【/0】。'))
    })

    const first = pageRequest('inline-1', ['Read <y0>docs</y0> now.'])
    expect((await waitForTerminal(first)).kind).toBe('done')
    expect(engineResults(first)[0]).toMatchObject({
      ok: true,
      cached: false,
      segments: ['请阅读<y0>文档</y0>。'],
    })
    expect(requests).toEqual([['Read 【0】docs【/0】 now.']])

    const second = pageRequest('inline-2', ['Read <y0>docs</y0> now.'])
    expect((await waitForTerminal(second)).kind).toBe('done')
    expect(engineResults(second)[0]).toMatchObject({
      ok: true,
      cached: true,
      segments: ['请阅读<y0>文档</y0>。'],
    })
    expect(requests).toHaveLength(1)
  })

  it('批量结果破坏标记时把每段单独重发一次', async () => {
    await saveMultiEngineSettings()
    const requests: string[][] = []
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      if (!url.includes('clients5.google.com')) throw new Error(`意外的请求 ${url}`)
      const segments = requestedSegments(url)
      requests.push(segments)
      if (segments.length > 1) return translatedBatch(segments.map(() => '被吃掉的译文'))
      return translatedBatch(segments.map((text) => `译:${text}`))
    })

    const events = pageRequest('inline-repair', [
      'Read <y0>docs</y0> now.',
      'Install <y0>this</y0>.',
    ])
    expect((await waitForTerminal(events)).kind).toBe('done')
    const result = engineResults(events)[0]
    expect(result).toMatchObject({ ok: true, cached: false })
    if (!result || !result.ok) throw new Error('缺少结果')
    expect(result.segments[0]).toContain('<y0>docs</y0>')
    expect(result.segments[1]).toContain('<y0>this</y0>')
    expect(requests.map((segments) => segments.length)).toEqual([2, 1, 1])
  })

  it('重发也失败时降级成纯文本，并且不把坏结果写进缓存', async () => {
    await saveMultiEngineSettings()
    let calls = 0
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      if (!url.includes('clients5.google.com')) throw new Error(`意外的请求 ${url}`)
      calls += 1
      const segments = requestedSegments(url)
      return translatedBatch(segments.map(() => '坏掉的译文'))
    })

    const first = pageRequest('inline-degrade', ['Read <y0>docs</y0> now.'])
    expect((await waitForTerminal(first)).kind).toBe('done')
    expect(engineResults(first)[0]).toMatchObject({
      ok: true,
      cached: false,
      segments: ['坏掉的译文'],
    })
    expect(calls).toBe(2)

    const second = pageRequest('inline-degrade-2', ['Read <y0>docs</y0> now.'])
    expect((await waitForTerminal(second)).kind).toBe('done')
    expect(engineResults(second)[0]).toMatchObject({ ok: true, cached: false })
    expect(calls).toBe(4)
  })

  it('读到旧的损坏段缓存时丢弃并重新翻译', async () => {
    await saveMultiEngineSettings()
    const segment = 'Read <y0>docs</y0> now.'
    await setCachedSegment(
      makeSegmentCacheKey({
        engineId: 'mt:google-free',
        sourceLang: 'en',
        targetLang: 'zh-CN',
        segment,
        revision: '2',
      }),
      '损坏的旧译文',
      '谷歌翻译（免费通道）',
    )
    const requests: string[][] = []
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      if (!url.includes('clients5.google.com')) throw new Error(`意外的请求 ${url}`)
      const segments = requestedSegments(url)
      requests.push(segments)
      return translatedBatch(['请阅读【0】文档【/0】。'])
    })

    const first = pageRequest('inline-stale', [segment])
    expect((await waitForTerminal(first)).kind).toBe('done')
    expect(engineResults(first)[0]).toMatchObject({
      ok: true,
      cached: false,
      segments: ['请阅读<y0>文档</y0>。'],
    })
    expect(requests).toHaveLength(1)

    const second = pageRequest('inline-stale-2', [segment])
    expect((await waitForTerminal(second)).kind).toBe('done')
    expect(engineResults(second)[0]).toMatchObject({
      ok: true,
      cached: true,
      segments: ['请阅读<y0>文档</y0>。'],
    })
    expect(requests).toHaveLength(1)
  })
})

describe('后台请求校验', () => {
  it('未知 kind 不创建任务、也不启动保活定时器', () => {
    const interval = vi.spyOn(globalThis, 'setInterval')
    const events: JobEvent[] = []
    handleJobMessage(fakePort(events), { kind: 'bogus', requestId: 'bad-1' })
    expect(interval).not.toHaveBeenCalled()
    expect(events).toHaveLength(0)
    interval.mockRestore()
  })

  it('requestId 为空的请求直接丢弃', () => {
    const events: JobEvent[] = []
    handleJobMessage(fakePort(events), {
      kind: 'translate',
      requestId: '',
      segments: ['hi'],
      sourceLang: 'en',
      targetLang: 'zh-CN',
    })
    expect(events).toHaveLength(0)
  })
})

describe('AI 网页翻译的逐段语境', () => {
  const calls: string[] = []
  const first = '父评论：Does the river have a bank?'
  const second = '父评论：Where can I withdraw cash?'

  beforeEach(async () => {
    calls.length = 0
    await saveSettings({
      ...DEFAULT_SETTINGS,
      aiProviders: [{
        id: 'mock', label: 'Mock', presetId: 'custom', baseUrl: 'https://mock.local/v1',
        apiKey: 'test', model: 'mock', temperature: 0.2, reasoningEffort: '',
      }],
    })
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { messages: { content: string }[] }
      const user = body.messages[1].content
      calls.push(user)
      const input = user.split('【输入】\n')[1]
      let content: string
      if (input) {
        const data = JSON.parse(input) as { contexts: string[] }
        content = JSON.stringify({ translations: data.contexts.map((item) => item === first ? '河岸' : '银行') })
      } else {
        content = user.includes(second) ? '<y0>银行</y0>' : '河岸'
      }
      return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 })
    })
  })

  async function translate(segments: string[], segmentContexts: string[]) {
    const events: JobEvent[] = []
    handleJobMessage(fakePort(events), {
      kind: 'translate', requestId: 'ctx-page', engineId: 'ai:mock', segments, segmentContexts,
      sourceLang: 'en', targetLang: 'zh-CN', silent: true, cacheSegments: true,
    })
    const terminal = await waitForTerminal(events)
    if (terminal.kind !== 'done') throw new Error(JSON.stringify(terminal))
    return terminal.result
  }

  it('同一句在两个讨论下分别缓存，整批命中、调序和部分命中都保留对应关系', async () => {
    const segments = ['bank', 'bank']
    expect((await translate(segments, [first, second])).segments).toEqual(['河岸', '银行'])
    expect((await translate(segments, [first, second])).cached).toBe(true)
    expect(await translate(segments, [second, first])).toMatchObject({ cached: true, segments: ['银行', '河岸'] })
    expect(calls).toHaveLength(1)
    expect(await translate(['bank', 'another bank'], [second, first])).toMatchObject({
      cached: false, segments: ['银行', '河岸'],
    })
    expect(calls[1]).toContain('【页面上下文，仅用于理解】\n' + first)
    expect(calls[1]).not.toContain(second)
    expect(calls[1]).toContain('【原文】\nanother bank')
  })

  it('命中部分缓存后，修复内联标记只带坏段的语境', async () => {
    await translate(['bank', 'bank'], [first, second])
    const result = await translate(['bank', '<y0>bank</y0>', 'river'], [first, second, first])
    expect(result.segments).toEqual(['河岸', '<y0>银行</y0>', '河岸'])
    expect(calls).toHaveLength(3)
    expect(calls[2]).toContain(second)
    expect(calls[2]).not.toContain(first)
  })

  it('引擎二次分批时给各批传对应的上下文切片', async () => {
    const segments = ['a'.repeat(1200), 'b'.repeat(1200), 'c']
    expect((await translate(segments, [first, second, second])).segments).toEqual(['河岸', '银行', '银行'])
    expect(calls).toHaveLength(2)
    expect(calls[0]).not.toContain(second)
    expect(calls[1]).not.toContain(first)
  })
})
