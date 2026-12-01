// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type CacheModule = typeof import('../src/core/cache')

let cache: CacheModule

beforeEach(async () => {
  vi.resetModules()
  vi.useFakeTimers()
  vi.stubGlobal('chrome', {
    runtime: { id: 'stub-extension' },
    storage: {
      local: {
        get: () => Promise.reject(new Error('read boom')),
        set: () => Promise.reject(new Error('write boom')),
        remove: () => Promise.resolve(),
        clear: () => Promise.resolve(),
      },
    },
  })
  cache = await import('../src/core/cache')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('缓存存储故障不致命', () => {
  it('读存储失败时按空缓存处理', async () => {
    const key = cache.makeCacheKey({
      engineId: 'mt:google-free',
      sourceLang: 'en',
      targetLang: 'zh-CN',
      segments: ['hello'],
    })
    await expect(cache.getCached(key)).resolves.toBeNull()
  })

  it('写存储失败时内存缓存仍可命中', async () => {
    const key = cache.makeSegmentCacheKey({
      engineId: 'mt:google-free',
      sourceLang: 'en',
      targetLang: 'zh-CN',
      segment: 'hello',
    })
    await expect(cache.setCachedSegment(key, '你好', '谷歌翻译（免费通道）')).resolves.toBeUndefined()
    await expect(cache.getCachedSegment(key)).resolves.toMatchObject({ text: '你好' })
    await vi.advanceTimersByTimeAsync(1600)
  })
})
