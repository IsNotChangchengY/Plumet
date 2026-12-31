import { beforeEach, describe, expect, it } from 'vitest'
import { clearSession } from '../src/storage/local'
import {
  MAX_POLISH_CHIPS,
  defaultPolishSession,
  loadPolishSession,
  normalizePolishSession,
  patchPolishSession,
} from '../src/storage/polish-session'

beforeEach(async () => {
  await clearSession()
})

describe('浏览器会话内的润色方向', () => {
  it('默认没有选中方向、没有自定义要求，也不显示彩蛋', async () => {
    expect(await loadPolishSession()).toEqual(defaultPolishSession())
  })

  it('同一浏览器会话内重开弹窗仍保留选择和解锁状态', async () => {
    await patchPolishSession({ polishEggUnlocked: true })
    await patchPolishSession({ polishChips: ['cat'], polishDirection: '更活泼一点' })

    expect(await loadPolishSession()).toEqual({
      polishChips: ['cat'],
      polishDirection: '更活泼一点',
      polishEggUnlocked: true,
    })
  })

  it('浏览器退出导致会话存储清空后，方向回到默认且彩蛋重新隐藏', async () => {
    await patchPolishSession({ polishChips: ['natural', 'formal'], polishDirection: '更正式' })
    await patchPolishSession({ polishEggUnlocked: true })
    expect((await loadPolishSession()).polishChips).toEqual(['natural', 'formal'])

    await clearSession()

    expect(await loadPolishSession()).toEqual(defaultPolishSession())
  })

  it('连续点击解锁与选择在同一轮快速保存中不会互相覆盖', async () => {
    const first = patchPolishSession({ polishEggUnlocked: true })
    const second = patchPolishSession({ polishChips: ['natural'], polishDirection: '更自然' })
    await Promise.all([first, second])

    expect(await loadPolishSession()).toEqual({
      polishChips: ['natural'],
      polishDirection: '更自然',
      polishEggUnlocked: true,
    })
  })

  it('只接受合法字段，并去掉空方向和重复胶囊', () => {
    expect(normalizePolishSession(null)).toEqual(defaultPolishSession())
    expect(normalizePolishSession({ polishEggUnlocked: 'yes', polishDirection: 7 })).toEqual(defaultPolishSession())
    expect(
      normalizePolishSession({ polishChips: [' natural ', 'natural', '', 42, null], polishDirection: ' 更简洁 ' }),
    ).toEqual({
      polishChips: ['natural'],
      polishDirection: ' 更简洁 ',
      polishEggUnlocked: false,
    })
  })

  it('已选彩蛋会视为已解锁，彩蛋与普通方向互斥由选择逻辑保证', () => {
    expect(normalizePolishSession({ polishChips: ['formal', 'cat'] }).polishEggUnlocked).toBe(true)
    expect(normalizePolishSession({ polishChips: ['natural', 'poetic'] }).polishEggUnlocked).toBe(false)
  })

  it('胶囊数量限制与旧版一致', () => {
    const many = Array.from({ length: MAX_POLISH_CHIPS + 5 }, (_, index) => `chip-${index}`)
    expect(normalizePolishSession({ polishChips: many }).polishChips).toHaveLength(MAX_POLISH_CHIPS)
  })
})