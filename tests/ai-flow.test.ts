// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AiProviderConfig } from '../src/storage/settings'
import { runCheckChunk } from '../src/core/providers/ai/check'
import { runPolish } from '../src/core/providers/ai/polish'
import { buildPolishInstruction } from '../src/core/polish'
import { applyIssues, locateIssues } from '../src/core/check'
import { diffMarks, resultText } from '../src/core/marks'

const config: AiProviderConfig = {
  id: 'test',
  label: 'Mock',
  presetId: 'custom',
  baseUrl: 'https://mock.local/v1',
  apiKey: 'sk-test',
  model: 'mock-model',
  temperature: 0.2,
  reasoningEffort: '',
}

function jsonResponse(content: string): Response {
  return new Response(
    JSON.stringify({ choices: [{ message: { content } }] }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  )
}

function sseResponse(pieces: string[]): Response {
  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const piece of pieces) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: piece } }] })}\n\n`),
        )
      }
      controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      controller.close()
    },
  })
  return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AI 检查链路（mock 服务）', () => {
  it('请求体包含原文，问题能定位并生成终稿', async () => {
    const calls: string[] = []
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      calls.push(String(init.body))
      return jsonResponse(
        '```json\n{"issues":[{"quote":"teh","replacement":"the","category":"spelling","severity":"error","explanation":"拼写错误"}]}\n```',
      )
    })

    const text = 'I have teh book.'
    const raw = await runCheckChunk(config, text)
    expect(raw).toHaveLength(1)
    expect(calls[0]).toContain('I have teh book.')

    const { located, dropped } = locateIssues(raw, text, 0, 'c0')
    expect(dropped).toBe(0)
    expect(applyIssues(text, located)).toBe('I have the book.')
  })

  it('第一次返回非 JSON 时会自动修复重试', async () => {
    let attempt = 0
    vi.stubGlobal('fetch', async () => {
      attempt += 1
      if (attempt === 1) return jsonResponse('抱歉，我无法检查这段文本。')
      return jsonResponse('{"issues":[]}')
    })

    const raw = await runCheckChunk(config, 'hello world')
    expect(attempt).toBe(2)
    expect(raw).toEqual([])
  })
})

describe('AI 请求体（思考强度）', () => {
  it('只有选了档位才下发 reasoning_effort', async () => {
    const bodies: Array<Record<string, unknown>> = []
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)) as Record<string, unknown>)
      return jsonResponse('{"issues":[]}')
    })

    await runCheckChunk(config, 'hello world')
    await runCheckChunk({ ...config, reasoningEffort: 'high' }, 'hello world')

    expect(bodies[0]?.reasoning_effort).toBeUndefined()
    expect(bodies[1]?.reasoning_effort).toBe('high')
  })
})

describe('AI 润色链路（mock 服务）', () => {
  it('流式增量拼接出润色稿，diff 能还原结果', async () => {
    vi.stubGlobal('fetch', async () => {
      return sseResponse(['这个设计', '真的', '很不错。'])
    })

    const deltas: string[] = []
    const polished = await runPolish(
      config,
      { text: '这个设计很好。', instruction: '更自然一点' },
      (delta) => deltas.push(delta),
    )

    expect(polished).toBe('这个设计真的很不错。')
    expect(deltas.join('')).toBe(polished)

    const marks = diffMarks('这个设计很好。', polished)
    expect(resultText(marks)).toBe(polished)
    expect(marks.some((mark) => mark.kind === 'ins')).toBe(true)
  })

  it('彩蛋润色把口癖提示词作为 system 发送，原文不混入方向', async () => {
    let body: { messages?: Array<{ role: string; content: string }> } = {}
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      body = JSON.parse(String(init.body)) as typeof body
      return sseResponse(['行。', '这条我认。'])
    })

    const instruction = buildPolishInstruction(['fish'], '')
    const polished = await runPolish(
      config,
      { text: '今天有点累。', instruction, egg: 'fish' },
      undefined,
    )

    expect(polished).toBe('行。这条我认。')
    expect(body.messages?.[0]?.role).toBe('system')
    expect(body.messages?.[0]?.content).toContain('DeepSeek 式说话 · 更稳、更重、有压')
    expect(body.messages?.[0]?.content).toContain('“八股鱼”“大肥鱼”“鱼八股”只是社区外号')
    expect(body.messages?.[0]?.content).toContain('只输出改写后的成稿')
    expect(body.messages?.[0]?.content).toContain('原文：好的。\n改写：这话我记下了。')
    expect(body.messages?.[1]).toEqual({ role: 'user', content: '【原文】\n今天有点累。' })
  })

  it('彩蛋把零主语句改出人称时不向界面推送，自动要求重写并只展示合格成稿', async () => {
    const bodies: Array<{ messages?: Array<{ role: string; content: string }> }> = []
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)) as (typeof bodies)[number])
      if (bodies.length === 1) return sseResponse(['准备到元旦了！', '不过目前也只是在做初步准备。', '如果你愿意，我们可以先聊聊。'])
      return sseResponse(['准备到元旦了。', '不过目前也只是在做初步准备，具体安排届时再看。'])
    })
    const deltas: string[] = []
    const instruction = buildPolishInstruction(['dragon'], '')
    const polished = await runPolish(
      config,
      { text: '准备到元旦了。', instruction, egg: 'dragon' },
      (delta) => deltas.push(delta),
    )

    expect(bodies).toHaveLength(2)
    expect(polished).toBe('准备到元旦了。不过目前也只是在做初步准备，具体安排届时再看。')
    expect(deltas.join('')).toBe(polished)
    expect(deltas.join('')).not.toMatch(/[你咱]|我们/)
    const repair = bodies[1]?.messages?.[1]?.content ?? ''
    expect(repair).toContain('上一次尝试把彩蛋润色写偏了')
    expect(repair).not.toContain('如果你愿意，我们可以先聊聊')
    expect(repair).toContain('新增了第一人称复数')
    expect(repair).toContain('原文没有“你／您”这样的第二人称')
    expect(repair).toContain('【原文】\n准备到元旦了。')
  })

  it('彩蛋自动重写后仍新增人称则报错，不把错稿当成结果', async () => {
    vi.stubGlobal('fetch', async () => sseResponse(['你好困！你的身体已经在催你睡觉了。']))
    const deltas: string[] = []
    const instruction = buildPolishInstruction(['cat'], '')
    await expect(
      runPolish(config, { text: '我好困。', instruction, egg: 'cat' }, (delta) => deltas.push(delta)),
    ).rejects.toThrow('彩蛋润色改写了人称')
    expect(deltas).toEqual([])
  })
})
