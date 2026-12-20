import type { DictionaryEntry } from '../core/dictionary/types'
import { entryLanguages, entryText } from '../core/dictionary/format'
import { normalizeEntrySnapshot } from '../core/dictionary/snapshot'
import { parseDictionaryQuery } from '../core/dictionary/word'
import type { CardBatchChange, LearningCommand, LearningRequest, LearningResult } from '../core/messaging'
import { isLearningReply } from '../core/messaging'
import { ext } from '../core/webext'
import { newId, readLocal, writeLocal } from './local'

export type CardGrade = 'again' | 'hard' | 'good' | 'easy'

export type LearningCard = {
  id: string
  text: string
  translation: string
  dictionary: DictionaryEntry | null
  sourceUrl: string
  sourceTitle: string
  sourceLang: string
  targetLang: string
  tags: string[]
  note?: string
  mastered?: boolean
  createdAt: number
  ease: number
  interval: number
  dueAt: number
  reps: number
  reviewCount?: number
  lapses: number
  reviewedAt: number | null
}

export type LearningBook = {
  version: 1
  clearId?: string
  cards: LearningCard[]
  days: Record<string, number>
  correct: number
}

export type CardDetails = {
  text: string
  translation: string
  tags: string[]
  note: string
  mastered: boolean
}

export function cardDetails(card: LearningCard): CardDetails {
  const { text, translation, tags, note = '', mastered = false } = card
  return { text, translation, tags, note, mastered }
}

export function normalizeTags(tags: string[]): string[] {
  return [...new Set(tags.flatMap((tag) => tag.split(/[,，、\n]/)).map((tag) => tag.trim()).filter(Boolean))]
}

export type NewCardInput = {
  text: string
  translation: string
  dictionary?: DictionaryEntry
  sourceUrl?: string
  sourceTitle?: string
  sourceLang?: string
  targetLang?: string
  tags?: string[]
}

export type SaveCardResult = {
  card: LearningCard
  created: boolean
}

export type ImportResult = {
  added: number
  skipped: number
}

export type Deletion = {
  removed: LearningCard[]
  clearId: string
  retainedIds: string[]
}

export type LearningStats = {
  total: number
  due: number
  addedToday: number
  reviewedToday: number
  reviews: number
  correctRate: number
  streak: number
}

export const LEARNING_KEY = 'learning.v1'
export const REVIEW_LIMIT = 20
export const DEFAULT_EASE = 2.5
export const MIN_EASE = 1.3
export const MAX_EASE = 2.8

const DAY_MS = 86400000
const RELEARN_MS = 10 * 60 * 1000

export const GRADES: { id: CardGrade; label: string; hint: string }[] = [
  { id: 'again', label: '忘记了', hint: '10 分钟后再看' },
  { id: 'hard', label: '有点难', hint: '间隔稍微拉长' },
  { id: 'good', label: '记得', hint: '按间隔往后推' },
  { id: 'easy', label: '很简单', hint: '间隔拉长一些' },
]

function emptyBook(): LearningBook {
  return { version: 1, cards: [], days: {}, correct: 0 }
}

function num(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function timestamp(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(new Date(value).getTime()) ? value : fallback
}

function normalizeCard(raw: unknown, fallbackId?: string): LearningCard | null {
  if (!raw || typeof raw !== 'object') return null
  const card = raw as Partial<LearningCard>
  const body = text(card.text).trim()
  if (!body) return null
  const createdAt = timestamp(card.createdAt, fallbackId ? 0 : Date.now())
  const dictionary = normalizeEntrySnapshot(card.dictionary)
  const languages = dictionary ? entryLanguages(dictionary) : {
    sourceLang: text(card.sourceLang) || 'auto',
    targetLang: text(card.targetLang) || 'zh-CN',
  }
  const reps = Math.floor(num(card.reps, 0, 0, 100000))
  const lapses = Math.floor(num(card.lapses, 0, 0, 100000))
  const reviewCount =
    typeof card.reviewCount === 'number' && Number.isSafeInteger(card.reviewCount) && card.reviewCount >= reps + lapses
      ? card.reviewCount
      : lapses === 0 ? reps : undefined
  return {
    id: text(card.id).trim() || fallbackId || newId(),
    text: body,
    translation: text(card.translation).trim() || (dictionary ? entryText(dictionary) : ''),
    dictionary,
    sourceUrl: text(card.sourceUrl),
    sourceTitle: text(card.sourceTitle),
    ...languages,
    tags: Array.isArray(card.tags) ? normalizeTags(card.tags.filter((tag): tag is string => typeof tag === 'string')) : [],
    note: text(card.note).trim(),
    mastered: card.mastered === true,
    createdAt,
    ease: num(card.ease, DEFAULT_EASE, MIN_EASE, MAX_EASE),
    interval: num(card.interval, 0, 0, 3650),
    dueAt: timestamp(card.dueAt, createdAt),
    reps,
    lapses,
    reviewCount,
    reviewedAt: typeof card.reviewedAt === 'number' ? timestamp(card.reviewedAt, createdAt) : null,
  }
}

export function normalizeBook(raw: unknown): LearningBook {
  if (!raw || typeof raw !== 'object') return emptyBook()
  const stored = raw as Partial<LearningBook>
  const cards: LearningCard[] = []
  const ids = new Set<string>()
  if (Array.isArray(stored.cards)) {
    for (const [index, item] of stored.cards.entries()) {
      const card = normalizeCard(item, `legacy-${index}`)
      if (!card) continue
      while (ids.has(card.id)) card.id = `${card.id}-${index}`
      ids.add(card.id)
      cards.push(card)
    }
  }
  const days: Record<string, number> = {}
  if (stored.days && typeof stored.days === 'object') {
    for (const [key, value] of Object.entries(stored.days)) {
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        days[key] = Math.floor(value)
      }
    }
  }
  return {
    version: 1,
    clearId: text(stored.clearId),
    cards,
    days,
    correct: typeof stored.correct === 'number' && stored.correct > 0 ? Math.floor(stored.correct) : 0,
  }
}

export function dayKey(at: number): string {
  const date = new Date(at)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function schedule(card: LearningCard, grade: CardGrade, now: number): LearningCard {
  let ease = card.ease
  let interval = card.interval
  let reps = card.reps
  let lapses = card.lapses

  if (grade === 'again') {
    lapses += 1
    reps = 0
    interval = 0
    ease = Math.max(MIN_EASE, ease - 0.2)
  } else if (grade === 'hard') {
    ease = Math.max(MIN_EASE, ease - 0.15)
    interval = interval <= 0 ? 1 : Math.max(1, Math.round(interval * 1.2))
    reps += 1
  } else if (grade === 'good') {
    reps += 1
    interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.max(1, Math.round(interval * ease))
  } else {
    ease = Math.min(MAX_EASE, ease + 0.15)
    reps += 1
    interval = reps === 1 ? 2 : Math.max(2, Math.round(interval * ease * 1.3))
  }

  const dueAt = grade === 'again' ? now + RELEARN_MS : now + interval * DAY_MS
  const previous = card.reviewCount ?? (card.lapses === 0 ? card.reps : undefined)
  const reviewCount = previous === undefined ? undefined : previous + 1
  return { ...card, ease, interval, reps, lapses, reviewCount, dueAt, reviewedAt: now }
}

export async function loadBook(): Promise<LearningBook> {
  return normalizeBook(await readLocal<unknown>(LEARNING_KEY, emptyBook()))
}

let writes = Promise.resolve()

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = writes.then(operation)
  writes = result.then(() => undefined, () => undefined)
  return result
}

export async function listCards(): Promise<LearningCard[]> {
  const book = await loadBook()
  return book.cards
}

function cardKey(card: LearningCard): string {
  const query = parseDictionaryQuery(card.text)
  const body = query && (card.dictionary || query.direction === 'en-zh') ? query.word : card.text
  return `${card.targetLang}\u0000${body}`
}

export function saveCard(input: NewCardInput, now = Date.now()): Promise<SaveCardResult> {
  return enqueue(async () => {
    const card = normalizeCard({
      text: input.text,
      translation: input.translation,
      dictionary: input.dictionary,
      sourceLang: input.sourceLang,
      targetLang: input.targetLang,
      tags: input.tags,
      id: newId(),
      createdAt: now,
      dueAt: now,
      sourceUrl: input.sourceUrl?.trim(),
      sourceTitle: input.sourceTitle?.trim(),
    })
    if (!card) throw new Error('卡片原文为空')
    if (!card.translation) throw new Error('卡片缺少译文或释义')
    const book = await loadBook()
    const key = cardKey(card)
    const existing = book.cards.find((item) => cardKey(item) === key)
    if (existing) return { card: existing, created: false }
    book.cards.unshift(card)
    await writeLocal(LEARNING_KEY, book)
    return { card, created: true }
  })
}

export function editCard(id: string, original: CardDetails, changes: CardDetails): Promise<void> {
  return enqueue(async () => {
    const book = await loadBook()
    const index = book.cards.findIndex((card) => card.id === id)
    const current = book.cards[index]
    if (!current) throw new Error('这张卡片已被删除')
    const previous = cardDetails(current)
    if (
      previous.text !== original.text || previous.translation !== original.translation ||
      previous.note !== original.note || previous.mastered !== original.mastered ||
      previous.tags.length !== original.tags.length || previous.tags.some((tag, i) => tag !== original.tags[i])
    ) throw new Error('卡片已在其他页面修改，请先复制要保留的内容，再重新打开编辑')
    const updated: LearningCard = {
      ...current,
      text: changes.text.trim(),
      translation: changes.translation.trim(),
      note: changes.note.trim(),
      tags: normalizeTags(changes.tags),
      mastered: changes.mastered,
    }
    if (!updated.text || !updated.translation) throw new Error('原文和复习答案不能为空')
    const key = cardKey(updated)
    if (key !== cardKey(current) && book.cards.some((item) => cardKey(item) === key)) {
      throw new Error('这个原文和目标语言已有卡片，请换一个原文')
    }
    book.cards[index] = updated
    await writeLocal(LEARNING_KEY, book)
  })
}

export function changeCards(ids: string[], change: CardBatchChange) {
  return enqueue(async () => {
    const book = await loadBook()
    const selected = new Set(ids)
    const removed: LearningCard[] = []
    const tagging = change.kind === 'addTag' || change.kind === 'removeTag'
    const tag = tagging ? change.tag.trim() : ''
    if (tagging && (!tag || /[,，、\n]/.test(tag))) throw new Error('请填写一个标签')
    let count = 0
    for (const card of book.cards) {
      if (!selected.has(card.id)) continue
      switch (change.kind) {
        case 'delete':
          removed.push(card)
          break
        case 'mastered':
          if (card.mastered === change.value) continue
          card.mastered = change.value
          break
        case 'addTag':
          if (card.tags.includes(tag)) continue
          card.tags.push(tag)
          break
        case 'removeTag':
          if (!card.tags.includes(tag)) continue
          card.tags = card.tags.filter((item) => item !== tag)
          break
      }
      count += 1
    }
    const retainedIds: string[] = []
    if (removed.length) {
      const keys = new Set(removed.map(cardKey))
      book.cards = book.cards.filter((card) => !selected.has(card.id))
      for (const card of book.cards) {
        if (keys.has(cardKey(card))) retainedIds.push(card.id)
      }
    }
    if (count) await writeLocal(LEARNING_KEY, book)
    return { count, removed, clearId: book.clearId ?? '', retainedIds }
  })
}

export function restoreCards(deletion: Deletion): Promise<ImportResult> {
  return enqueue(async () => {
    const book = await loadBook()
    if (deletion.clearId !== (book.clearId ?? '')) throw new Error('生词本已清空，无法撤销之前的删除')
    const retained = new Set(deletion.retainedIds)
    const conflicts = new Set(book.cards.filter((card) => !retained.has(card.id)).map(cardKey))
    const ids = new Set(book.cards.map((card) => card.id))
    const restored: LearningCard[] = []
    for (const item of deletion.removed) {
      const card = normalizeCard(item)
      if (!card || ids.has(card.id) || conflicts.has(cardKey(card))) continue
      ids.add(card.id)
      restored.push(card)
    }
    if (restored.length) {
      book.cards = restored.concat(book.cards)
      await writeLocal(LEARNING_KEY, book)
    }
    return { added: restored.length, skipped: deletion.removed.length - restored.length }
  })
}

export async function removeCard(id: string): Promise<void> {
  await changeCards([id], { kind: 'delete' })
}

export function clearCards(): Promise<void> {
  return enqueue(() => writeLocal(LEARNING_KEY, { ...emptyBook(), clearId: newId() }))
}

export function gradeCard(
  id: string,
  grade: CardGrade,
  now = Date.now(),
  expectedDueAt?: number,
  expected?: Pick<LearningCard, 'text' | 'translation'>,
): Promise<LearningCard | null> {
  return enqueue(async () => {
    const book = await loadBook()
    const index = book.cards.findIndex((item) => item.id === id)
    const card = book.cards[index]
    if (!card || !isDue(card, now) || (expectedDueAt !== undefined && card.dueAt !== expectedDueAt)) return null
    if (expected && (card.text !== expected.text || card.translation !== expected.translation)) return null
    const next = schedule(card, grade, now)
    book.cards[index] = next
    const key = dayKey(now)
    book.days[key] = (book.days[key] ?? 0) + 1
    if (grade !== 'again') book.correct += 1
    await writeLocal(LEARNING_KEY, book)
    return next
  })
}

export function isDue(card: LearningCard, now: number): boolean {
  return Boolean(card.translation.trim()) && !card.mastered && card.dueAt <= now
}

export function dueCards(cards: LearningCard[], now = Date.now(), limit = REVIEW_LIMIT): LearningCard[] {
  return cards
    .filter((card) => isDue(card, now))
    .sort((a, b) => a.dueAt - b.dueAt)
    .slice(0, Math.max(0, limit))
}

function computeStreak(days: Record<string, number>, now: number): number {
  const cursor = new Date(now)
  let streak = 0
  if (!days[dayKey(now)]) cursor.setDate(cursor.getDate() - 1)
  while (days[dayKey(cursor.getTime())]) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function bookStats(book: LearningBook, now = Date.now()): LearningStats {
  const today = dayKey(now)
  const values = Object.values(book.days)
  const reviews = values.reduce((sum, value) => sum + value, 0)
  return {
    total: book.cards.length,
    due: book.cards.filter((card) => isDue(card, now)).length,
    addedToday: book.cards.filter((card) => dayKey(card.createdAt) === today).length,
    reviewedToday: book.days[today] ?? 0,
    reviews,
    correctRate: reviews > 0 ? Math.min(1, book.correct / reviews) : 0,
    streak: computeStreak(book.days, now),
  }
}

export type ExportPayload = {
  version: 1
  exportedAt: number
  cards: LearningCard[]
}

export function exportBook(book: LearningBook, now = Date.now()): string {
  const payload: ExportPayload = { version: 1, exportedAt: now, cards: book.cards }
  return JSON.stringify(payload, null, 2)
}

export async function importCards(raw: unknown): Promise<ImportResult> {
  const payload = raw && typeof raw === 'object' ? raw as Partial<ExportPayload> : null
  const list: unknown[] | null = Array.isArray(raw) ? raw : Array.isArray(payload?.cards) ? payload.cards : null
  if (!list) throw new Error('文件里没有 cards 数组')
  const backup = payload?.version === 1 && Number.isFinite(payload.exportedAt)
  return enqueue(async () => {
    const book = await loadBook()
    const seen = new Set(book.cards.map(cardKey))
    const snapshots = new Set<string>()
    const added: LearningCard[] = []
    for (const item of list) {
      const card = normalizeCard(item)
      if (!card) continue
      const key = cardKey(card)
      if (seen.has(key)) continue
      const source = item as Partial<LearningCard>
      if (backup && text(source.id).trim() && Number.isFinite(source.createdAt)) {
        const snapshot = JSON.stringify([card.id, card.targetLang, card.text])
        if (snapshots.has(snapshot)) continue
        snapshots.add(snapshot)
      } else {
        if (!card.translation) continue
        seen.add(key)
      }
      card.id = newId()
      added.push(card)
    }
    if (added.length) {
      book.cards = added.concat(book.cards)
      await writeLocal(LEARNING_KEY, book)
    }
    return { added: added.length, skipped: list.length - added.length }
  })
}

export async function executeLearning(command: LearningCommand): Promise<LearningResult> {
  const { action } = command
  switch (action) {
    case 'save':
      return { action, created: (await saveCard(command.input)).created }
    case 'grade':
      return { action, graded: Boolean(await gradeCard(command.id, command.grade, Date.now(), command.dueAt, command.expected)) }
    case 'edit':
      await editCard(command.id, command.original, command.changes)
      return { action }
    case 'batch':
      return { action, ...await changeCards(command.ids, command.change) }
    case 'restore':
      return { action, ...await restoreCards(command.deletion) }
    case 'remove':
      await removeCard(command.id)
      return { action }
    case 'clear':
      await clearCards()
      return { action }
    case 'import':
      return { action, ...await importCards(command.data) }
  }
}

export async function sendLearningRequest<T extends LearningCommand>(
  api: NonNullable<ReturnType<typeof ext>>,
  command: T,
): Promise<Extract<LearningResult, { action: T['action'] }>> {
  const request: LearningRequest = { type: 'yuyi:learning', command }
  const reply: unknown = await api.runtime.sendMessage(request)
  if (!isLearningReply(reply)) throw new Error('生词本没有响应，请重试')
  if (reply.action === 'error') throw new Error(reply.message)
  if (reply.action !== command.action) throw new Error('生词本响应异常，请重试')
  return reply as Extract<LearningResult, { action: T['action'] }>
}

export async function requestLearning<T extends LearningCommand>(
  command: T,
): Promise<Extract<LearningResult, { action: T['action'] }>> {
  const api = ext()
  if (api) return sendLearningRequest(api, command)
  return await executeLearning(command) as Extract<LearningResult, { action: T['action'] }>
}
