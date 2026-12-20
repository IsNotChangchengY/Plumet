import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { CardGrade, LearningBook, LearningCard } from '../storage/learning'
import {
  LEARNING_KEY,
  REVIEW_LIMIT,
  bookStats,
  dueCards,
  exportBook,
  loadBook,
  normalizeBook,
  requestLearning,
} from '../storage/learning'
import { ext } from '../core/webext'
import { loadSettings } from '../storage/settings'
import { applyTheme } from '../ui/apply-theme'
import { SectionTitle } from '../app/SectionTitle'
import { CardManager } from './CardManager'
import { filterCards, type CardFilter } from './filters'
import { ReviewSession } from './ReviewSession'
import './learning.css'

export default function App() {
  const [book, setBook] = useState<LearningBook | null>(null)
  const [now, setNow] = useState(Date.now)
  const revision = useRef(0)
  const [session, setSession] = useState<LearningCard[] | null>(null)
  const [notice, setNotice] = useState('')
  const [managerKey, setManagerKey] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    const read = ++revision.current
    try {
      const next = await loadBook()
      if (read !== revision.current) return await loadBook()
      setBook(next)
      setNow(Date.now())
      return next
    } catch {
      if (read === revision.current) setNotice('读取生词本失败，请重试')
      return null
    }
  }, [])

  useEffect(() => {
    void loadSettings().then((settings) => applyTheme(settings.theme)).catch(() => undefined)
    const changed = ext()?.storage?.onChanged
    const sync = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'local' || !changes[LEARNING_KEY]) return
      revision.current += 1
      setBook(normalizeBook(changes[LEARNING_KEY].newValue))
      setNow(Date.now())
    }
    const restore = () => {
      if (!document.hidden) void refresh()
    }
    changed?.addListener(sync)
    window.addEventListener('focus', restore)
    document.addEventListener('visibilitychange', restore)
    void refresh()
    return () => {
      revision.current += 1
      changed?.removeListener(sync)
      window.removeEventListener('focus', restore)
      document.removeEventListener('visibilitychange', restore)
    }
  }, [refresh])

  useEffect(() => {
    if (!book || session) return
    const midnight = new Date(now).setHours(24, 0, 0, 0)
    let next = midnight
    for (const { dueAt, mastered } of book.cards) {
      if (!mastered && dueAt > now) next = Math.min(next, dueAt, now + 60000)
    }
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(1, next - Date.now()))
    return () => window.clearTimeout(timer)
  }, [book, now, session])

  const stats = useMemo(() => (book ? bookStats(book, now) : null), [book, now])

  const startReview = async (filter?: CardFilter) => {
    const latest = await refresh()
    if (!latest) return
    const at = Date.now()
    const cards = dueCards(filter ? filterCards(latest.cards, filter, at) : latest.cards, at)
    if (cards.length === 0) {
      setNotice('没有到期的卡片')
      return
    }
    setNotice('')
    setSession(cards)
  }

  const handleGrade = async (card: LearningCard, grade: CardGrade) => {
    const { id, dueAt, text, translation } = card
    const result = await requestLearning({ action: 'grade', id, dueAt, grade, expected: { text, translation } })
    if (!result.graded) setNotice('这张卡片已更新或已删除，本轮已跳过')
    return result.graded
  }

  const handleExport = async (ids?: Set<string>) => {
    const latest = await refresh()
    if (!latest) return
    const cards = ids ? latest.cards.filter((card) => ids.has(card.id)) : latest.cards
    if (!cards.length) {
      setNotice('没有可导出的卡片')
      return
    }
    const blob = new Blob([exportBook({ ...latest, cards })], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `yuyi-cards-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setNotice(`已导出 ${cards.length} 张卡片，包含来源、笔记和复习进度`)
  }

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text()) as unknown
      const result = await requestLearning({ action: 'import', data: parsed })
      if (await refresh()) setNotice(`导入完成：新增 ${result.added} 张，跳过 ${result.skipped} 张`)
    } catch (error) {
      setNotice(`导入失败：${error instanceof Error ? error.message : '文件格式不对'}`)
    }
  }

  const handleClear = async () => {
    if (!window.confirm('清空生词本？卡片与复习记录会一起删除，且不能撤销。')) return
    try {
      await requestLearning({ action: 'clear' })
      setManagerKey((key) => key + 1)
      if (await refresh()) setNotice('生词本已清空')
    } catch {
      setNotice('清空失败，请重试')
    }
  }

  if (!book || !stats) {
    return (
      <div className="container">
        {notice || '正在加载生词本…'}
        {notice ? <button type="button" className="btn" onClick={() => void refresh()}>重试</button> : null}
      </div>
    )
  }

  return (
    <div className="container">
      <header className="opts-head">
        <div className="stack" style={{ gap: 4 }}>
          <h1 className="page-title">羽译 · 生词本</h1>
          <p className="page-subtitle">
            划词或翻译时点「收藏」，在这里整理卡片、记录笔记和复习。
          </p>
        </div>
      </header>

      {notice ? (
        <div className="banner info" role="status">
          <span>{notice}</span>
          <span className="spacer" />
          <button type="button" className="btn ghost small" onClick={() => setNotice('')}>
            知道了
          </button>
        </div>
      ) : null}

      {session ? (
        <section className="card section">
          <SectionTitle icon="zap">复习</SectionTitle>
          <ReviewSession
            cards={session}
            onGrade={handleGrade}
            onExit={() => {
              setSession(null)
              void refresh()
            }}
          />
        </section>
      ) : (
        <>
          <section className="card section">
            <SectionTitle icon="zap">学习概况</SectionTitle>
            <div className="learn-stats">
              <div className="learn-stat">
                <span className="learn-stat-value">{stats.addedToday}</span>
                <span className="learn-stat-label">今日新增</span>
              </div>
              <div className="learn-stat">
                <span className="learn-stat-value">{stats.due}</span>
                <span className="learn-stat-label">待复习</span>
              </div>
              <div className="learn-stat">
                <span className="learn-stat-value">{stats.streak}</span>
                <span className="learn-stat-label">连续天数</span>
              </div>
              <div className="learn-stat">
                <span className="learn-stat-value">{Math.round(stats.correctRate * 100)}%</span>
                <span className="learn-stat-label">自评记住率（累计 {stats.reviews} 次）</span>
              </div>
            </div>
          </section>

          <div className="row wrap learn-toolbar">
            <button type="button" className="btn primary" onClick={() => void startReview()} disabled={stats.due === 0}>
              开始复习
              {stats.due > 0 ? `（${Math.min(stats.due, REVIEW_LIMIT)} 张）` : ''}
            </button>
            <span className="spacer" />
            <button type="button" className="btn" onClick={() => void handleExport()} disabled={stats.total === 0}>
              导出 JSON
            </button>
            <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
              导入 JSON
            </button>
            <button type="button" className="btn danger" onClick={() => void handleClear()} disabled={stats.total === 0}>
              清空
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => void handleImport(event)}
            />
          </div>
        </>
      )}
      <CardManager
        key={managerKey}
        cards={book.cards}
        now={now}
        hidden={Boolean(session)}
        onRefresh={() => void refresh()}
        onReview={(filter) => void startReview(filter)}
        onExport={(ids) => void handleExport(ids)}
      />
    </div>
  )
}
