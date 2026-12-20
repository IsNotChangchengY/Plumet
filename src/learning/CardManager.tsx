import { useEffect, useMemo, useRef, useState } from 'react'
import { SectionTitle } from '../app/SectionTitle'
import { langLabel } from '../core/lang'
import type { CardBatchChange } from '../core/messaging'
import { isDue, requestLearning, type Deletion, type LearningCard } from '../storage/learning'
import { CardEditor } from './CardEditor'
import { CardList } from './CardList'
import { filterCards, initialFilter, sorts, statuses, type CardFilter } from './filters'

type Props = {
  cards: LearningCard[]
  now: number
  hidden: boolean
  onRefresh: () => void
  onReview: (filter: CardFilter) => void
  onExport: (ids: Set<string>) => void
}

const PAGE_SIZE = 50

type Feedback = { message: string; deletion?: Deletion; error?: boolean }

export function CardManager({ cards, now, hidden, onRefresh, onReview, onExport }: Props) {
  const [filter, setFilter] = useState(initialFilter)
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<LearningCard | null>(null)
  const [selection, setSelection] = useState<Set<string> | null>(null)
  const [tag, setTag] = useState('')
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const deletion = feedback?.deletion
  const list = useRef<HTMLElement>(null)
  const languages = useMemo(() => [...new Set(cards.map((card) => card.targetLang))].sort(), [cards])
  const tags = useMemo(() => [...new Set(cards.flatMap((card) => card.tags))].sort(), [cards])
  const matches = useMemo(() => filterCards(cards, filter, now), [cards, filter, now])
  const filtered = Boolean(filter.search.trim() || filter.tag || filter.language || filter.status !== 'all')
  const selected = useMemo(
    () => new Set(selection ? matches.filter((card) => selection.has(card.id)).map((card) => card.id) : []),
    [matches, selection],
  )
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const visible = matches.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)
  const allSelected = matches.length > 0 && selected.size === matches.length
  const disabled = busy || !selected.size

  useEffect(() => {
    if (!feedback || feedback.deletion || feedback.error) return
    const timer = window.setTimeout(() => setFeedback(null), 3500)
    return () => window.clearTimeout(timer)
  }, [feedback])

  useEffect(() => {
    if (selection && selected.size < selection.size) setSelection(selected)
  }, [selection, selected])

  useEffect(() => {
    if (!cards.length) {
      setSelection(null)
      setFilter(initialFilter)
      setPage(0)
    }
  }, [cards])

  const update = (patch: Partial<CardFilter>) => {
    setFilter({ ...filter, ...patch })
    setPage(0)
    if (selection) setSelection(new Set())
  }

  const toggle = (id: string) => {
    const next = new Set(selected)
    if (!next.delete(id)) next.add(id)
    setSelection(next)
  }

  const changePage = (index: number) => {
    setPage(index)
    list.current?.scrollIntoView({ block: 'start' })
  }

  const apply = async (change: CardBatchChange, ids = [...selected]) => {
    if (busy || !ids.length) return
    if (change.kind === 'delete' && selection && !window.confirm(`确定删除选中的 ${ids.length} 张卡片？`)) return
    setBusy(true)
    try {
      const result = await requestLearning({ action: 'batch', ids, change })
      if (result.removed.length) {
        setFeedback({ message: `已删除 ${result.count} 张卡片`, deletion: result })
      } else {
        setFeedback({ message: result.count ? `已更新 ${result.count} 张卡片` : '没有需要修改的卡片' })
      }
      setSelection(null)
      setTag('')
      onRefresh()
    } catch (error) {
      setFeedback({ error: true, message: error instanceof Error ? error.message : '操作失败，请重试' })
    } finally {
      setBusy(false)
    }
  }

  const undo = async (deletion: Deletion) => {
    setBusy(true)
    try {
      const { added, skipped } = await requestLearning({ action: 'restore', deletion })
      setFeedback({ message: `已恢复 ${added} 张卡片${skipped ? `，跳过 ${skipped} 张` : ''}` })
      onRefresh()
    } catch (error) {
      setFeedback({ error: true, message: error instanceof Error ? error.message : '恢复失败，请重试', deletion })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section ref={list} className="card section learn-manager" hidden={hidden}>
      <div className="row wrap">
        <SectionTitle icon="book">卡片（{filtered ? `${matches.length} / ` : ''}{cards.length}）</SectionTitle>
        <span className="spacer" />
        {filtered && <button type="button" className="btn ghost small" onClick={() => update(initialFilter)}>重置筛选</button>}
        {cards.length > 0 && (
          <button type="button" className="btn small" disabled={busy} aria-pressed={!!selection}
            onClick={() => { setSelection(selection ? null : new Set()); setTag('') }}>
            {selection ? '退出批量' : '批量管理'}
          </button>
        )}
      </div>
      {cards.length > 0 && (
        <>
          <div className="learn-filters">
            <label className="learn-search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
              </svg>
              <input className="input" type="search" aria-label="搜索卡片" placeholder="搜索原文、释义、笔记或标签"
                value={filter.search} onChange={(event) => update({ search: event.target.value })} />
            </label>
            <select className="select" aria-label="学习状态" value={filter.status}
              onChange={(event) => update({ status: event.target.value as CardFilter['status'] })}>
              {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <select className="select" aria-label="目标语言" value={filter.language}
              onChange={(event) => update({ language: event.target.value })}>
              <option value="">全部语言</option>
              {languages.map((lang) => <option key={lang} value={lang}>{langLabel(lang)}</option>)}
              {filter.language && !languages.includes(filter.language) && <option value={filter.language}>{langLabel(filter.language)}</option>}
            </select>
            <select className="select" aria-label="按标签筛选" value={filter.tag}
              onChange={(event) => update({ tag: event.target.value })}>
              <option value="">全部标签</option>
              {tags.map((item) => <option key={item}>{item}</option>)}
              {filter.tag && !tags.includes(filter.tag) && <option>{filter.tag}</option>}
            </select>
            <select className="select" aria-label="排序方式" value={filter.sort}
              onChange={(event) => update({ sort: event.target.value as CardFilter['sort'] })}>
              {Object.entries(sorts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </div>
          {selection ? (
            <div className="learn-batch stack">
              <div className="row wrap">
                <label className="row learn-check">
                  <input type="checkbox" checked={allSelected} disabled={!matches.length || busy}
                    ref={(node) => { if (node) node.indeterminate = selected.size > 0 && !allSelected }}
                    onChange={() => setSelection(new Set(allSelected ? [] : matches.map((card) => card.id)))} />
                  全选匹配的 {matches.length} 张
                </label>
                <strong>已选 {selected.size} 张</strong>
                <span className="spacer" />
                <button type="button" className="btn small" disabled={disabled} onClick={() => void apply({ kind: 'mastered', value: true })}>标记已掌握</button>
                <button type="button" className="btn small" disabled={disabled} onClick={() => void apply({ kind: 'mastered', value: false })}>恢复复习</button>
                <button type="button" className="btn small" disabled={disabled} onClick={() => onExport(selected)}>导出选中</button>
                <button type="button" className="btn small danger" disabled={disabled} onClick={() => void apply({ kind: 'delete' })}>删除选中</button>
              </div>
              <div className="row wrap">
                <input className="input" list="learn-tags" aria-label="批量标签" placeholder="输入或选择一个标签"
                  value={tag} onChange={(event) => setTag(event.target.value)} />
                <datalist id="learn-tags">{tags.map((item) => <option key={item} value={item} />)}</datalist>
                <button type="button" className="btn small" disabled={disabled || !tag.trim()} onClick={() => void apply({ kind: 'addTag', tag })}>添加标签</button>
                <button type="button" className="btn small" disabled={disabled || !tag.trim()} onClick={() => void apply({ kind: 'removeTag', tag })}>移除标签</button>
              </div>
            </div>
          ) : filtered && matches.some((card) => isDue(card, now)) ? (
            <button type="button" className="btn small learn-review-filter" onClick={() => onReview(filter)}>复习筛选结果中的到期卡</button>
          ) : null}
        </>
      )}
      {cards.length > 0 && !matches.length ? (
        <div className="empty"><div className="stack learn-no-match">
          <strong>没有匹配的卡片</strong>
          <button type="button" className="btn small" onClick={() => update(initialFilter)}>查看全部卡片</button>
        </div></div>
      ) : (
        <CardList cards={visible} now={now} hidden={hidden} selected={selection ? selected : null} busy={busy} onToggle={toggle}
          onRemove={(id) => void apply({ kind: 'delete' }, [id])} onEdit={setEditing} />
      )}
      {pages > 1 && (
        <div className="row learn-pages">
          <button type="button" className="btn small" disabled={!current} onClick={() => changePage(current - 1)}>上一页</button>
          <span className="hint">第 {current + 1} / {pages} 页</span>
          <button type="button" className="btn small" disabled={current + 1 >= pages} onClick={() => changePage(current + 1)}>下一页</button>
        </div>
      )}
      {editing && (
        <CardEditor card={editing} onClose={() => setEditing(null)} onSaved={() => {
          setEditing(null)
          setFeedback({ message: '卡片已保存' })
          onRefresh()
        }} />
      )}
      {feedback && (
        <div role={feedback.error ? 'alert' : 'status'} className={`banner learn-feedback ${feedback.error ? 'error' : 'info'}`}>
          <span>{feedback.message}</span>
          {deletion && <button type="button" className="btn small" disabled={busy} onClick={() => void undo(deletion)}>撤销删除</button>}
          <button type="button" className="btn ghost small" aria-label="关闭提示" onClick={() => setFeedback(null)}>×</button>
        </div>
      )}
    </section>
  )
}
