import type { DictionaryEntry } from '../core/dictionary/types'
import { entryLanguages, entryText } from '../core/dictionary/format'
import { normalizeEntrySnapshot } from '../core/dictionary/snapshot'
import { parseDictionaryQuery } from '../core/dictionary/word'
import type { LearningCommand, LearningRequest, LearningResult } from '../core/messaging'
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
  cards: LearningCard[]
  days: Record<string, number>
  correct: number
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
    tags: Array.isArray(card.tags) ? card.tags.filter((tag): tag is string => typeof tag === 'string') : [],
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

export function removeCard(id: string): Promise<void> {
  return enqueue(async () => {
    const book = await loadBook()
    book.cards = book.cards.filter((card) => card.id !== id)
    await writeLocal(LEARNING_KEY, book)
  })
}

export function clearCards(): Promise<void> {
  return enqueue(() => writeLocal(LEARNING_KEY, emptyBook()))
}

export function gradeCard(
  id: string,
  grade: CardGrade,
  now = Date.now(),
  expectedDueAt?: number,
): Promise<LearningCard | null> {
  return enqueue(async () => {
    const book = await loadBook()
    const index = book.cards.findIndex((item) => item.id === id)
    const card = book.cards[index]
    if (!card || card.dueAt > now || (expectedDueAt !== undefined && card.dueAt !== expectedDueAt)) return null
    const next = schedule(card, grade, now)
    book.cards[index] = next
    const key = dayKey(now)
    book.days[key] = (book.days[key] ?? 0) + 1
    if (grade !== 'again') book.correct += 1
    await writeLocal(LEARNING_KEY, book)
    return next
  })
}

export function dueCards(cards: LearningCard[], now = Date.now(), limit = REVIEW_LIMIT): LearningCard[] {
  return cards
    .filter((card) => card.dueAt <= now)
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
    due: book.cards.filter((card) => card.dueAt <= now).length,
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
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { cards?: unknown }).cards)
      ? ((raw as { cards: unknown[] }).cards)
      : null
  if (!list) throw new Error('文件里没有 cards 数组')
  return enqueue(async () => {
    const book = await loadBook()
    const seen = new Set(book.cards.map(cardKey))
    const ids = new Set(book.cards.map((card) => card.id))
    const added: LearningCard[] = []
    for (const item of list) {
      const card = normalizeCard(item)
      if (!card?.translation) continue
      const key = cardKey(card)
      if (seen.has(key)) continue
      seen.add(key)
      while (ids.has(card.id)) card.id = newId()
      ids.add(card.id)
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
      return { action, graded: Boolean(await gradeCard(command.id, command.grade, Date.now(), command.dueAt)) }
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

export async function requestLearning<T extends LearningCommand>(
  command: T,
): Promise<Extract<LearningResult, { action: T['action'] }>> {
  const api = ext()
  const request: LearningRequest = { type: 'yuyi:learning', command }
  const reply: unknown = api ? await api.runtime.sendMessage(request) : await executeLearning(command)
  if (!isLearningReply(reply)) throw new Error('生词本没有响应，请重试')
  if (reply.action === 'error') throw new Error(reply.message)
  if (reply.action !== command.action) throw new Error('生词本响应异常，请重试')
  return reply as Extract<LearningResult, { action: T['action'] }>
}
