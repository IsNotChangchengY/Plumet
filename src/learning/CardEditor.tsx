import { useEffect, useRef, useState, type FormEvent } from 'react'
import { cardDetails, normalizeTags, requestLearning, type LearningCard } from '../storage/learning'

type Props = {
  card: LearningCard
  onClose: () => void
  onSaved: () => void
}

export function CardEditor({ card, onClose, onSaved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(() => cardDetails(card))
  const [tags, setTags] = useState(() => card.tags.join('，'))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [])

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    if (!draft.text.trim() || !draft.translation.trim()) {
      setError('请填写原文和复习答案')
      return
    }
    setBusy(true)
    setError('')
    try {
      await requestLearning({
        action: 'edit',
        id: card.id,
        original: cardDetails(card),
        changes: { ...draft, tags: normalizeTags([tags]) },
      })
      onSaved()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '保存失败，请重试')
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="dialog learn-editor"
      aria-labelledby="editor-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <form onSubmit={save}>
        <h2 className="dialog-title" id="editor-title">编辑卡片</h2>
        <p className="hint">修改内容会保留复习进度{card.dictionary ? '和原词典条目' : ''}。</p>
        <div className="field">
          <label className="field-label" htmlFor="learn-edit-text">原文</label>
          <textarea id="learn-edit-text" className="textarea" rows={2} required value={draft.text}
            onChange={(event) => setDraft({ ...draft, text: event.target.value })} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="learn-edit-answer">复习答案</label>
          <textarea id="learn-edit-answer" className="textarea" rows={3} required value={draft.translation}
            onChange={(event) => setDraft({ ...draft, translation: event.target.value })} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="learn-edit-note">个人笔记</label>
          <textarea id="learn-edit-note" className="textarea" rows={3} placeholder="写下用法、例句或记忆提示" value={draft.note}
            onChange={(event) => setDraft({ ...draft, note: event.target.value })} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="learn-edit-tags">标签</label>
          <input id="learn-edit-tags" className="input" placeholder="用逗号分隔，例如 阅读，工作" value={tags}
            onChange={(event) => setTags(event.target.value)} />
        </div>
        <label className="row learn-check">
          <input type="checkbox" checked={draft.mastered}
            onChange={(event) => setDraft({ ...draft, mastered: event.target.checked })} />
          已掌握，暂停复习
        </label>
        {error ? <div role="alert" className="banner error">{error}</div> : null}
        <div className="row learn-editor-actions">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>取消</button>
          <button type="submit" className="btn primary" disabled={busy}>{busy ? '保存中…' : '保存修改'}</button>
        </div>
      </form>
    </dialog>
  )
}
