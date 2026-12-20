import { beforeEach, describe, expect, it } from 'vitest'
import { isLearningReply, isLearningRequest } from '../src/core/messaging'
import { filterCards, initialFilter, type CardFilter } from '../src/learning/filters'
import {
  LEARNING_KEY,
  type ExportPayload,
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
import { clearLocal, writeLocal } from '../src/storage/local'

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
    await writeLocal(LEARNING_KEY, { cards: sample })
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
    expect(await requestLearning({ action: 'restore', deletion: result })).toMatchObject({ added: 1, skipped: 1 })
    const book = await loadBook()
    expect(book.cards[0]).toEqual(cards[0])
    expect(book.cards[1].translation).toBe('新译文')
  })

  it('旧卡按新规则同名时，单张和批量撤销均保留原答案、笔记与排期', async () => {
    await writeLocal(LEARNING_KEY, { cards: [
      { id: 'a', text: 'bank.', translation: '河岸', note: '自然', dueAt: now, reps: 4 },
      { id: 'b', text: 'bank', translation: '银行', note: '金融', dueAt: now + 100, reps: 2 },
    ] })
    const original = await loadBook()
    for (const ids of [['a'], ['a', 'b']]) {
      const deletion = await changeCards(ids, { kind: 'delete' })
      const result = await requestLearning({ action: 'restore', deletion })
      expect(result).toMatchObject({ added: ids.length, skipped: 0 })
      expect(await loadBook()).toEqual(original)
    }
    expect((await saveCard({ text: '“bank”', translation: '新答案' })).created).toBe(false)
  })

  it('完整备份可还原旧库里的同名、重号和缺答案卡，反复导入不重复建卡', async () => {
    const backup: ExportPayload = JSON.parse(exportBook(normalizeBook({ cards: [
      { id: 'a', text: 'bank.', translation: '河岸', note: '自然', dueAt: now, reps: 4 },
      { id: 'b', text: 'bank', translation: '银行', note: '金融', dueAt: now + 100, reps: 2 },
      { id: 'c', text: 'empty', translation: '' },
    ] })))
    backup.cards[2].id = 'a'
    await clearCards()
    expect(await importCards(backup)).toEqual({ added: 3, skipped: 0 })
    expect(await importCards(backup)).toEqual({ added: 0, skipped: 3 })
    const restored = await loadBook()
    expect(new Set(restored.cards.map((item) => item.id)).size).toBe(3)
    for (const [index, card] of restored.cards.entries()) {
      expect(['a', 'b']).not.toContain(card.id)
      expect(card).toEqual({ ...backup.cards[index], id: card.id })
    }
    await clearCards()
    expect(await importCards(backup.cards)).toEqual({ added: 1, skipped: 2 })
  })

  it('另一页删除后导入同编号卡，旧批量请求不能修改或删除新卡', async () => {
    await changeCards(['a'], { kind: 'delete' })
    await importCards([{ id: 'a', text: 'river', translation: '河流' }])
    const before = await loadBook()
    expect(before.cards[0].id).not.toBe('a')
    expect((await changeCards(['a'], { kind: 'mastered', value: true })).count).toBe(0)
    expect((await changeCards(['a'], { kind: 'delete' })).count).toBe(0)
    expect(await loadBook()).toEqual(before)
  })

  it('清空后后台拒绝之前的撤销，即使已重新收藏并再次清空', async () => {
    const deleted = await changeCards(['a'], { kind: 'delete' })
    await clearCards()
    const { card } = await saveCard({ text: 'bird', translation: '鸟' })
    const next = await changeCards([card.id], { kind: 'delete' })
    await expect(requestLearning({ action: 'restore', deletion: deleted })).rejects.toThrow('已清空')
    expect((await requestLearning({ action: 'restore', deletion: next })).added).toBe(1)
    await clearCards()
    await expect(requestLearning({ action: 'restore', deletion: next })).rejects.toThrow('已清空')
    expect((await loadBook()).cards).toEqual([])
  })

  it('无答案旧卡不计入到期或成绩，撤销后仍可编辑，补全时沿用原排期', async () => {
    await writeLocal(LEARNING_KEY, { cards: [{ id: 'old', text: 'empty', translation: '  ', dueAt: now }] })
    const book = await loadBook()
    expect(bookStats(book, now).due).toBe(0)
    expect(dueCards(book.cards, now)).toEqual([])
    expect(await gradeCard('old', 'good', now)).toBeNull()
    const deletion = await changeCards(['old'], { kind: 'delete' })
    expect((await requestLearning({ action: 'restore', deletion })).added).toBe(1)
    expect(await loadBook()).toEqual(book)
    const original = cardDetails(book.cards[0])
    await editCard('old', original, { ...original, translation: '空的' })
    const updated = await loadBook()
    expect(dueCards(updated.cards, now - 1)).toEqual([])
    expect(dueCards(updated.cards, now)).toHaveLength(1)
    expect(await gradeCard('old', 'good', now)).toMatchObject({ reps: 1 })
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
    const deletion = { removed: [cards[0]], clearId: '', retainedIds: [] }
    expect(valid({ action: 'restore', deletion })).toBe(true)
    expect(valid({ action: 'restore', deletion: { ...deletion, clearId: null } })).toBe(false)
    expect(valid({ action: 'restore', deletion: { ...deletion, retainedIds: [0] } })).toBe(false)
    expect(isLearningReply({ action: 'batch', count: 1, ...deletion, removed: [null] })).toBe(false)
    expect(isLearningReply({ action: 'batch', count: 1, ...deletion })).toBe(true)
  })
})
