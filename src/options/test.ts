import { isJobEvent, YUYI_PORT } from '../core/messaging'
import type { JobEvent } from '../core/messaging'
import { originPattern } from '../core/providers/ai/presets'
import { ext } from '../core/webext'
import type { AiProviderConfig, MtServiceConfig, MtServiceId } from '../storage/settings'

export type TestResult = { latencyMs: number; sample: string }

function newRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `test-${Date.now()}`
}

function runTest(build: (requestId: string) => Record<string, unknown>): Promise<TestResult> {
  const requestId = newRequestId()
  return new Promise((resolve, reject) => {
    const api = ext()
    if (!api) {
      reject(new Error('当前环境不支持连接测试'))
      return
    }
    const port = api.runtime.connect({ name: YUYI_PORT })
    let settled = false
    const settle = (action: () => void): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try {
        port.disconnect()
      } catch {
        undefined
      }
      action()
    }
    const timer = setTimeout(() => {
      settle(() => reject(new Error('测试超时（60 秒），请检查网络或服务地址')))
    }, 60_000)
    port.onMessage.addListener((event: unknown) => {
      if (!isJobEvent(event)) return
      const jobEvent = event as JobEvent
      if (jobEvent.requestId !== requestId) return
      if (jobEvent.kind === 'testDone') {
        settle(() => resolve({ latencyMs: jobEvent.latencyMs, sample: jobEvent.sample }))
        return
      }
      if (jobEvent.kind === 'error') {
        settle(() => reject(new Error(jobEvent.message)))
        return
      }
      settle(() => reject(new Error('收到了意外的测试结果')))
    })
    port.onDisconnect.addListener(() => {
      settle(() => reject(new Error('与后台的连接中断了，请重试')))
    })
    try {
      port.postMessage(build(requestId))
    } catch {
      settle(() => reject(new Error('无法连接到扩展后台，请重新加载扩展后再试')))
    }
  })
}

export function testAiService(config: AiProviderConfig): Promise<TestResult> {
  return runTest((requestId) => ({ kind: 'test', requestId, target: 'ai', config }))
}

export function testMtService(serviceId: MtServiceId, config: MtServiceConfig): Promise<TestResult> {
  return runTest((requestId) => ({ kind: 'test', requestId, target: 'mt', serviceId, config }))
}

export async function requestHostPermission(baseUrl: string): Promise<boolean> {
  const pattern = originPattern(baseUrl)
  if (!pattern) return false
  const api = ext()
  if (!api) return false
  try {
    return await api.permissions.request({ origins: [pattern] })
  } catch {
    return false
  }
}

export function openLink(url: string): void {
  if (!url) return
  const api = ext()
  if (api) {
    void api.tabs.create({ url })
    return
  }
  window.open(url, '_blank')
}
