import { beforeEach, describe, expect, it } from 'vitest'
import { isLearningReply, isLearningRequest } from '../src/core/messaging'
import { filterCards, initialFilter, type CardFilter } from '../src/learning/filters'
import {
  bookStats,
  cardDetails,
  changeCards,
  clearCards,
  dueCards,
  editCard,
  exportBook,
  gradeCard,
  importCards,
  loadBook,
  normalizeBook,
  requestLearning,
  saveCard,
} from '../src/storage/learning'
import { clearLocal } from '../src/storage/local'

const now = 1800000000000
const dictionary = {
  word: 'bank', direction: 'en-zh',
  translations: [{ text: '银行' }, { text: '河岸' }],
  definitions: [{ text: 'a financial institution' }],
}
const sample = [
  { id: 'a', text: 'bank', translation: '金融机构', dictionary, tags: ['金融', '阅读'], note: 'ATM', createdAt: now - 5 },
  { id: 'b', text: 'market', translation: '市场', tags: ['金融'], createdAt: now - 20, lapses: 3, reviewedAt: now - 10, dueAt: now + 5 },
  { id: 'c', text: '猫', translation: 'cat', targetLang: 'en', mastered: true, createdAt: now - 30, reviewedAt: now - 1 },
]
const cards = normalizeBook({ cards: sample }).cards

function find(options: Partial<CardFilter>) {
  return filterCards(cards, { ...initialFilter, ...options }, now).map((card) => card.id)
}

describe('卡片查询', () => {
  it('搜索不区分大小写，覆盖原文、答案、快照、笔记与标签', () => {
    for (const search of [' Bank ', '金融机构', '河岸', 'INSTITUTION', 'atm', '阅读']) {
      expect(find({ search })).toEqual(['a'])
    }
    expect(find({ search: '金融' })).toEqual(['a', 'b'])
    expect(find({ search: 'other' })).toEqual([])
  })

  it('学习状态可以与语言、标签及关键词一起筛选', () => {
    expect(find({ status: 'due' })).toEqual(['a'])
    expect(find({ status: 'new' })).toEqual(['a'])
    expect(find({ status: 'mastered' })).toEqual(['c'])
    expect(find({ language: 'en' })).toEqual(['c'])
    expect(find({ status: 'missed', language: 'zh-CN', tag: '金融', search: '场' })).toEqual(['b'])
    expect(find({ status: 'missed', tag: '阅读' })).toEqual([])
  })

  it('按收藏、到期、最近复习和遗忘次数排序不会改变存储顺序', () => {
    expect(find({ sort: 'oldest' })).toEqual(['c', 'b', 'a'])
    expect(find({ sort: 'due' })).toEqual(['a', 'b', 'c'])
    expect(find({ sort: 'reviewed' })).toEqual(['c', 'b', 'a'])
    expect(find({ sort: 'lapses' })).toEqual(['b', 'a', 'c'])
    expect(cards.map((card) => card.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('生词本管理', () => {
  beforeEach(async () => {
    await clearLocal()
    await importCards(sample)
  })

  it('修改答案、标签和笔记时保留词典、来源、排期和其他页面刚写入的进度', async () => {
    const original = cardDetails(cards[0])
    await gradeCard('a', 'good', now)
    const saved = (await loadBook()).cards[0]
    await requestLearning({
      action: 'edit', id: 'a', original,
      changes: { ...original, translation: ' 银行机构 ', note: '例句一\n例句二', tags: [' 阅读 ，金融,阅读', ''] },
    })
    expect((await loadBook()).cards[0]).toEqual({
      ...saved, translation: '银行机构', note: '例句一\n例句二', tags: ['阅读', '金融'],
    })
    const json = exportBook(await loadBook())
    await clearCards()
    await importCards(JSON.parse(json))
    const book = await loadBook()
    expect(book.cards[0]).toMatchObject({ translation: '银行机构', note: '例句一\n例句二', reps: 1, tags: ['阅读', '金融'] })
    expect(book.cards[2].mastered).toBe(true)
  })

  it('拒绝空白、重名和过期的修改，不覆盖其他标签页的数据', async () => {
    const original = cardDetails(cards[0])
    await expect(editCard('a', original, { ...original, text: 'market.' })).rejects.toThrow('已有卡片')
    await expect(editCard('a', original, { ...original, translation: ' ' })).rejects.toThrow('不能为空')
    await changeCards(['a'], { kind: 'addTag', tag: '最新' })
    await expect(editCard('a', original, { ...original, note: '覆盖' })).rejects.toThrow('其他页面')
    expect((await loadBook()).cards[0].tags).toContain('最新')
    await changeCards(['a'], { kind: 'delete' })
    await expect(editCard('a', original, original)).rejects.toThrow('已被删除')
  })

  it('批量修改标签只操作选中卡片，去重并保留其他标签', async () => {
    const ids = ['a', 'b', 'b', 'gone']
    expect((await changeCards(ids, { kind: 'addTag', tag: ' 阅读 ' })).count).toBe(1)
    expect((await changeCards(ids, { kind: 'removeTag', tag: '金融' })).count).toBe(2)
    expect((await loadBook()).cards.map((card) => card.tags)).toEqual([['阅读'], ['阅读'], []])
    await expect(changeCards(ids, { kind: 'addTag', tag: 'a,b' })).rejects.toThrow('一个标签')
  })

  it('标记掌握后暂停计划和旧队列评分，恢复复习保留原排期', async () => {
    await changeCards(['a', 'b'], { kind: 'mastered', value: true })
    const book = await loadBook()
    expect(bookStats(book, now).due).toBe(0)
    expect(dueCards(book.cards, now + 50)).toEqual([])
    expect(await gradeCard('a', 'good', now, cards[0].dueAt)).toBeNull()
    await changeCards(['a'], { kind: 'mastered', value: false })
    const next = await loadBook()
    expect(dueCards(next.cards, now)).toEqual([cards[0]])
    expect(bookStats(next, now).reviews).toBe(0)
  })

  it('批量删除返回实际删除的记录，撤销时保留期间新收藏的卡片', async () => {
    const result = await requestLearning({ action: 'batch', ids: ['a', 'b', 'missing'], change: { kind: 'delete' } })
    expect(result.count).toBe(2)
    expect((await loadBook()).cards.map((card) => card.id)).toEqual(['c'])
    await saveCard({ text: 'market', translation: '新译文' })
    expect(await importCards(result.removed)).toEqual({ added: 1, skipped: 1 })
    const book = await loadBook()
    expect(book.cards[0]).toEqual(cards[0])
    expect(book.cards[1].translation).toBe('新译文')
  })

  it('后台拒绝无效动作和缺少必要字段的请求及返回', () => {
    const valid = (command: unknown) => isLearningRequest({ type: 'yuyi:learning', command })
    const original = cardDetails(cards[0])
    expect(valid({ action: 'edit', id: 'a', original, changes: original })).toBe(true)
    expect(valid({ action: 'edit', id: 'a', original, changes: { ...original, tags: [false] } })).toBe(false)
    expect(valid({ action: 'batch', ids: ['a'], change: { kind: 'mastered', value: true } })).toBe(true)
    expect(valid({ action: 'batch', ids: [], change: { kind: 'delete' } })).toBe(false)
    expect(valid({ action: 'batch', ids: ['a'], change: { kind: 'addTag' } })).toBe(false)
    expect(valid({ action: 'batch', ids: ['a'], change: { kind: 'unknown' } })).toBe(false)
    expect(isLearningReply({ action: 'batch', count: 2, removed: [null] })).toBe(false)
    expect(isLearningReply({ action: 'batch', count: 2, removed: [] })).toBe(true)
  })
})
