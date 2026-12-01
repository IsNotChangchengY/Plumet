// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { testAiService } from '../src/options/test'
import type { AiProviderConfig } from '../src/storage/settings'

type FakePort = {
  posted: Record<string, unknown>[]
  onMessage: Array<(event: unknown) => void>
  onDisconnect: Array<() => void>
  disconnects: number
}

let port: FakePort | null = null

const aiConfig = {
  id: 'stub',
  label: 'Stub',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: 'sk-test',
  model: 'gpt-4o-mini',
  temperature: 0,
} as unknown as AiProviderConfig

function installChrome(): void {
  port = null
  vi.stubGlobal('chrome', {
    runtime: {
      id: 'test-extension',
      connect: () => {
        const created: FakePort = { posted: [], onMessage: [], onDisconnect: [], disconnects: 0 }
        port = created
        return {
          onMessage: { addListener: (listener: (event: unknown) => void) => created.onMessage.push(listener) },
          onDisconnect: { addListener: (listener: () => void) => created.onDisconnect.push(listener) },
          postMessage: (payload: Record<string, unknown>) => created.posted.push(payload),
          disconnect: () => {
            created.disconnects += 1
          },
        }
      },
    },
  })
}

function currentPort(): FakePort {
  if (!port) throw new Error('端口没有创建')
  return port
}

beforeEach(() => {
  vi.useFakeTimers()
  installChrome()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('连接测试', () => {
  it('后台端口提前断开时 reject，而不是一直挂起', async () => {
    const pending = testAiService(aiConfig)
    const assertion = expect(pending).rejects.toThrow('与后台的连接中断了，请重试')
    const current = currentPort()
    current.onDisconnect[0]?.()
    await assertion
    expect(current.disconnects).toBe(1)
  })

  it('收到 testDone 时 resolve 并断开端口', async () => {
    const pending = testAiService(aiConfig)
    const assertion = expect(pending).resolves.toEqual({ latencyMs: 12, sample: 'hi' })
    const current = currentPort()
    const requestId = current.posted[0]?.requestId
    expect(typeof requestId).toBe('string')
    current.onMessage[0]?.({ kind: 'testDone', requestId, latencyMs: 12, sample: 'hi' })
    await assertion
    expect(current.disconnects).toBe(1)
  })

  it('60 秒没有结果时按超时 reject', async () => {
    const pending = testAiService(aiConfig)
    const assertion = expect(pending).rejects.toThrow('测试超时（60 秒）')
    vi.advanceTimersByTime(60_000)
    await assertion
    expect(currentPort().disconnects).toBe(1)
  })
})
