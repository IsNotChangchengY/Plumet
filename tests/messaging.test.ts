import { describe, expect, it } from 'vitest'
import { isLearningReply, isLearningRequest, isJobRequest, isUpdateCheckRequest, isUpdateCheckResponse } from '../src/core/messaging'

describe('isJobRequest', () => {
  it('接受字段完整的翻译请求', () => {
    expect(
      isJobRequest({
        kind: 'translate',
        requestId: 'req-1',
        segments: ['hello'],
        sourceLang: 'en',
        targetLang: 'zh-CN',
      }),
    ).toBe(true)
  })

  it('逐段语境必须与原文等长且每项均为字符串', () => {
    const request = { kind: 'translate', requestId: 'id', segments: ['one', 'two'], sourceLang: 'en', targetLang: 'zh-CN' }
    expect(isJobRequest({ ...request, segmentContexts: ['first', ''] })).toBe(true)
    expect(isJobRequest({ ...request, segmentContexts: ['first'] })).toBe(false)
    expect(isJobRequest({ ...request, segmentContexts: ['first', 2] })).toBe(false)
  })

  it('拒绝未知 kind 与非法 requestId', () => {
    expect(isJobRequest({ kind: 'bogus', requestId: 'req-1' })).toBe(false)
    expect(
      isJobRequest({ kind: 'translate', requestId: '', segments: ['hi'], sourceLang: 'en', targetLang: 'zh-CN' }),
    ).toBe(false)
    expect(
      isJobRequest({ kind: 'translate', requestId: 12, segments: ['hi'], sourceLang: 'en', targetLang: 'zh-CN' }),
    ).toBe(false)
  })

  it('拒绝缺少必填字段或段类型不对的请求', () => {
    expect(isJobRequest({ kind: 'translate', requestId: 'r', sourceLang: 'en', targetLang: 'zh-CN' })).toBe(false)
    expect(
      isJobRequest({ kind: 'translate', requestId: 'r', segments: [1], sourceLang: 'en', targetLang: 'zh-CN' }),
    ).toBe(false)
    expect(isJobRequest({ kind: 'dict', requestId: 'r', word: 'hi', sourceLang: 'en' })).toBe(false)
    expect(isJobRequest({ kind: 'check', requestId: 'r' })).toBe(false)
    expect(isJobRequest({ kind: 'polish', requestId: 'r', text: 'x' })).toBe(false)
  })

  it('润色请求只接受已知彩蛋标识或缺省', () => {
    const base = { kind: 'polish', requestId: 'r', text: 'x', instruction: 'y' }
    expect(isJobRequest(base)).toBe(true)
    expect(isJobRequest({ ...base, egg: 'dragon' })).toBe(true)
    expect(isJobRequest({ ...base, egg: 'cat' })).toBe(true)
    expect(isJobRequest({ ...base, egg: 'fish' })).toBe(true)
    expect(isJobRequest({ ...base, egg: 'unknown' })).toBe(false)
    expect(isJobRequest({ ...base, egg: null })).toBe(false)
    expect(isJobRequest({ ...base, egg: 1 })).toBe(false)
  })

  it('校验测试请求的目标与配置', () => {
    expect(isJobRequest({ kind: 'test', requestId: 'r', target: 'ai', config: {} })).toBe(true)
    expect(isJobRequest({ kind: 'test', requestId: 'r', target: 'mt', serviceId: 'baidu', config: {} })).toBe(true)
    expect(isJobRequest({ kind: 'test', requestId: 'r', target: 'mt', config: {} })).toBe(false)
    expect(isJobRequest({ kind: 'test', requestId: 'r', target: 'unknown', config: {} })).toBe(false)
    expect(isJobRequest({ kind: 'test', requestId: 'r', target: 'ai', config: null })).toBe(false)
  })

  it('取消请求只需要合法 requestId', () => {
    expect(isJobRequest({ kind: 'cancel', requestId: 'r' })).toBe(true)
    expect(isJobRequest({ kind: 'cancel' })).toBe(false)
    expect(isJobRequest(null)).toBe(false)
    expect(isJobRequest('translate')).toBe(false)
  })
})

describe('版本检查消息', () => {
  it('只认领版本检查请求', () => {
    expect(isUpdateCheckRequest({ type: 'yuyi:check-update' })).toBe(true)
    expect(isUpdateCheckRequest({ type: 'other' })).toBe(false)
    expect(isUpdateCheckRequest(null)).toBe(false)
    expect(isUpdateCheckRequest('yuyi:check-update')).toBe(false)
  })

  it('响应要么带完整版本与地址，要么都是 null', () => {
    expect(
      isUpdateCheckResponse({ latestVersion: '1.0.1', releaseUrl: 'https://github.com/IsNotChangchengy/Plumet/releases/tag/v1.0.1' }),
    ).toBe(true)
    expect(isUpdateCheckResponse({ latestVersion: null, releaseUrl: null })).toBe(true)
    expect(isUpdateCheckResponse({ latestVersion: '1.0.1', releaseUrl: null })).toBe(false)
    expect(isUpdateCheckResponse({ latestVersion: null })).toBe(false)
    expect(isUpdateCheckResponse({ latestVersion: 1, releaseUrl: 'https://github.com' })).toBe(false)
    expect(isUpdateCheckResponse(undefined)).toBe(false)
  })
})

describe('生词本写入协议', () => {
  it('只接收合法动作与带到期时间的评分', () => {
    const message = (command: unknown) => ({ type: 'yuyi:learning', command })
    const grade = { action: 'grade', grade: 'again', id: 'c', dueAt: 100 }
    expect(isLearningRequest(message(grade))).toBe(true)
    expect(isLearningRequest(message({ ...grade, grade: 'unknown' }))).toBe(false)
    expect(isLearningRequest(message({ ...grade, dueAt: undefined }))).toBe(false)
    expect(isLearningRequest(message({ action: 'save', input: { text: 'fly', translation: '飞' } }))).toBe(true)
    expect(isLearningRequest(message({ action: 'save', input: { text: 'fly' } }))).toBe(false)
    expect(isLearningRequest(message({ action: 'remove', id: '' }))).toBe(false)
    expect(isLearningRequest(message({ action: 'reset' }))).toBe(false)
    expect(isLearningRequest({ type: 'other', command: { action: 'clear' } })).toBe(false)
  })

  it('错误回包和成功回包都校验必需字段', () => {
    expect(isLearningReply({ action: 'save', created: false })).toBe(true)
    expect(isLearningReply({ action: 'grade', graded: false })).toBe(true)
    expect(isLearningReply({ action: 'grade' })).toBe(false)
    expect(isLearningReply({ action: 'error', message: '保存失败' })).toBe(true)
    expect(isLearningReply({ action: 'error' })).toBe(false)
    expect(isLearningReply({ action: 'import', added: 1, skipped: 0 })).toBe(true)
    expect(isLearningReply({ action: 'import', added: 1 })).toBe(false)
  })
})
