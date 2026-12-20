import { useState } from 'react'
import { isDue, type LearningCard } from '../storage/learning'
import { entryText } from '../core/dictionary/format'
import { langLabel } from '../core/lang'
import { CardDictionary } from './CardDictionary'

type Props = {
  cards: LearningCard[]
  now?: number
  hidden?: boolean
  selected?: Set<string> | null
  busy?: boolean
  onToggle?: (id: string) => void
  onEdit?: (card: LearningCard) => void
  onRemove: (id: string) => void
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function formatDate(at: number): string {
  return new Date(at).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
}

function formatDue(remaining: number): string {
  const minutes = Math.ceil(remaining / 60000)
  if (minutes < 60) return `${minutes} 分钟后`
  const hours = Math.ceil(minutes / 60)
  if (hours < 24) return `${hours} 小时后`
  return `${Math.ceil(hours / 24)} 天后`
}

function hasSeparateAnswer({ dictionary, translation }: LearningCard): boolean {
  if (!dictionary) return Boolean(translation)
  const meanings = dictionary.translations.length ? dictionary.translations : dictionary.definitions
  return translation !== entryText(dictionary) && translation !== meanings.map((item) => item.text).join('\n')
}

export function CardList({ cards, now = Date.now(), hidden, selected, busy, onToggle, onEdit, onRemove }: Props) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  if (hidden) return null
  if (cards.length === 0) {
    return (
      <div className="empty">
        <div className="stack" style={{ alignItems: 'center', gap: 6 }}>
          <span className="re-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
            </svg>
          </span>
          <span className="re-title">还没有收藏</span>
          <span className="re-hint">划词后点气泡底栏「收藏」，或在弹窗结果卡点「收藏」。</span>
        </div>
      </div>
    )
  }

  return (
    <div className="learn-list">
      {cards.map((card) => {
        const due = isDue(card, now)
        const open = expanded[card.id] === true
        return (
          <article key={card.id} className={`learn-card${open ? ' open' : ''}${selected?.has(card.id) ? ' checked' : ''}`}>
            <div className="learn-card-head">
              {selected && (
                <input type="checkbox" aria-label={`选择 ${card.text}`} checked={selected.has(card.id)}
                  disabled={busy} onChange={() => onToggle?.(card.id)} />
              )}
              <button
                type="button"
                className="learn-card-toggle"
                aria-expanded={open}
                onClick={() => setExpanded((prev) => ({ ...prev, [card.id]: !open }))}
              >
                <span className="learn-caret" aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </span>
                <span className="learn-card-text">{card.text}</span>
                {!card.translation ? <span className="tag">待补答案</span> : card.mastered ? <span className="tag ok">已掌握</span> : due ? (
                  <span className="tag brand">待复习</span>
                ) : <span className="tag">{formatDue(card.dueAt - now)}</span>}
                {card.tags.slice(0, open ? undefined : 2).map((tag) => (
                  <span key={tag} className="tag learn-tag" title={tag}>{tag}</span>
                ))}
                {!open && card.tags.length > 2 ? <span className="hint">+{card.tags.length - 2}</span> : null}
                {card.note && !open ? <span className="learn-note-flag">笔记</span> : null}
              </button>
              {!selected && (
                <div className="row learn-card-actions">
                  {onEdit && <button type="button" className="btn ghost small" disabled={busy} onClick={() => onEdit(card)}>编辑</button>}
                  <button type="button" className="btn ghost small" disabled={busy} onClick={() => onRemove(card.id)}>
                    删除
                  </button>
                </div>
              )}
            </div>
            {open ? (
              <>
                {hasSeparateAnswer(card) ? (
                  <div className="learn-card-trans">
                    {card.dictionary && <span className="learn-dict-label">复习答案</span>}
                    {card.translation}
                  </div>
                ) : null}
                {card.note && <div className="learn-note"><strong>个人笔记</strong>{card.note}</div>}
                {card.dictionary && (
                  <>
                    {card.dictionary.word && card.dictionary.word !== card.text && (
                      <span className="learn-dict-label">原词典条目 · {card.dictionary.word}</span>
                    )}
                    <CardDictionary entry={card.dictionary} />
                  </>
                )}
                <div className="learn-meta">
                  {card.sourceUrl ? (
                    <a className="learn-source" href={card.sourceUrl} target="_blank" rel="noreferrer">
                      {card.sourceTitle || hostOf(card.sourceUrl) || '来源'}
                    </a>
                  ) : (
                    <span>手动收藏</span>
                  )}
                  {card.createdAt > 0 ? <span>{formatDate(card.createdAt)}</span> : null}
                  <span>
                    {langLabel(card.sourceLang)} → {langLabel(card.targetLang)}
                  </span>
                  <span>
                    {card.reviewCount === undefined ? `连续记住 ${card.reps} 次` : `已复习 ${card.reviewCount} 次`}
                  </span>
                  {card.lapses > 0 ? <span>忘记 {card.lapses} 次</span> : null}
                </div>
              </>
            ) : null}
          </article>
        )
      })}
    </div>
  )
}
