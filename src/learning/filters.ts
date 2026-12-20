import { isDue, type LearningCard } from '../storage/learning'

export const statuses = {
  all: '全部状态',
  due: '待复习',
  new: '未复习',
  missed: '曾忘记',
  mastered: '已掌握',
}

export const sorts = {
  newest: '最近收藏',
  oldest: '最早收藏',
  due: '最早到期',
  reviewed: '最近复习',
  lapses: '遗忘最多',
}

export type CardFilter = {
  search: string
  status: keyof typeof statuses
  language: string
  tag: string
  sort: keyof typeof sorts
}

export const initialFilter: CardFilter = {
  search: '',
  status: 'all',
  language: '',
  tag: '',
  sort: 'newest',
}

function matchesSearch(card: LearningCard, term: string): boolean {
  const includes = (value: string) => value.toLowerCase().includes(term)
  const entry = card.dictionary
  return includes(card.text) || includes(card.translation) || includes(card.note ?? '') || card.tags.some(includes) ||
    Boolean(entry && (
      includes(entry.word) || entry.translations.some((item) => includes(item.text)) ||
      entry.definitions.some((item) => includes(item.text))
    ))
}

export function filterCards(cards: LearningCard[], filter: CardFilter, now: number): LearningCard[] {
  const term = filter.search.trim().toLowerCase()
  const results = cards.filter((card) => {
    if (filter.language && card.targetLang !== filter.language) return false
    if (filter.tag && !card.tags.includes(filter.tag)) return false
    if (filter.status === 'due' && !isDue(card, now)) return false
    if (filter.status === 'new' && (card.reviewedAt !== null || card.mastered || card.reps || card.lapses)) return false
    if (filter.status === 'missed' && !card.lapses) return false
    if (filter.status === 'mastered' && !card.mastered) return false
    return !term || matchesSearch(card, term)
  })
  return results.sort((a, b) => {
    switch (filter.sort) {
      case 'oldest': return a.createdAt - b.createdAt
      case 'due': return Number(!!a.mastered) - Number(!!b.mastered) || a.dueAt - b.dueAt
      case 'reviewed': return (b.reviewedAt ?? 0) - (a.reviewedAt ?? 0)
      case 'lapses': return b.lapses - a.lapses
      case 'newest': return b.createdAt - a.createdAt
    }
  })
}
