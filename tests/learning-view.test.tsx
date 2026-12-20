import { afterEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { CardList } from '../src/learning/CardList'
import { ReviewSession } from '../src/learning/ReviewSession'
import { LEARNING_KEY, cardDetails, clearCards, editCard, loadBook, saveCard, type LearningCard } from '../src/storage/learning'
import { clearLocal, writeLocal } from '../src/storage/local'
import App from '../src/learning/App'

const globalWithAct = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
globalWithAct.IS_REACT_ACT_ENVIRONMENT = true

const card: LearningCard = {
  id: 'c1',
  text: 'serendipity',
  translation: '意外的幸运',
  dictionary: null,
  sourceUrl: 'https://example.com/post',
  sourceTitle: 'Example',
  sourceLang: 'en',
  targetLang: 'zh-CN',
  tags: [],
  createdAt: Date.now(),
  ease: 2.5,
  interval: 0,
  dueAt: Date.now(),
  reps: 0,
  lapses: 0,
  reviewedAt: null,
}

const wordCard: LearningCard = {
  ...card,
  id: 'c2',
  dictionary: {
    word: 'serendipity',
    direction: 'en-zh',
    phonetics: [
      { label: '英', text: '/ˌserənˈdɪpəti/', audio: 'https://dict.youdao.com/dictvoice?audio=serendipity&type=1' },
    ],
    translations: [{ pos: 'n.', text: '意外的幸运' }],
    definitions: [
      { pos: 'n.', text: 'the occurrence of events by chance', example: 'a moment of serendipity' },
    ],
    forms: [{ name: '复数', value: 'serendipities' }],
    examples: [{ source: 'It was pure serendipity.', target: '纯属意外之喜。' }],
    phrases: [{ phrase: 'serendipity effect', meaning: '意外发现效应' }],
  },
}

let container: HTMLDivElement | null = null
let root: Root | null = null

function renderCards(cards: LearningCard[]): void {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  act(() => {
    root?.render(<CardList cards={cards} onRemove={() => undefined} />)
  })
}

function expandFirst(): void {
  const toggle = container?.querySelector<HTMLButtonElement>('.learn-card-toggle')
  if (!toggle) throw new Error('missing learn-card-toggle')
  act(() => {
    toggle.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
}

afterEach(() => {
  if (root) act(() => root?.unmount())
  root = null
  container?.remove()
  container = null
  vi.useRealTimers()
  vi.unstubAllGlobals()
  void clearLocal()
})

describe('CardList 渲染', () => {
  it('空列表给出收藏入口提示', () => {
    const html = renderToStaticMarkup(<CardList cards={[]} onRemove={() => undefined} />)
    expect(html).toContain('还没有收藏')
    expect(html).toContain('气泡底栏')
  })

  it('卡片默认收起，只显示原文与到期状态', () => {
    const html = renderToStaticMarkup(<CardList cards={[card]} onRemove={() => undefined} />)
    expect(html).toContain('serendipity')
    expect(html).toContain('待复习')
    expect(html).toContain('删除')
    expect(html).toContain('aria-expanded="false"')
    expect(html).not.toContain('意外的幸运')
    expect(html).not.toContain('example.com')
  })

  it('点开后显示译文、来源与复习信息', () => {
    renderCards([card])
    expect(container?.textContent).not.toContain('意外的幸运')
    expandFirst()
    expect(container?.textContent).toContain('意外的幸运')
    expect(container?.textContent).toContain('Example')
    expect(container?.querySelector('.learn-source')?.getAttribute('href')).toBe('https://example.com/post')
    expect(container?.querySelector('.learn-card-toggle')?.getAttribute('aria-expanded')).toBe('true')
  })

  it('有词典快照时点开显示音标、释义、词形与例句', () => {
    renderCards([wordCard])
    expandFirst()
    const html = container?.innerHTML ?? ''
    expect(html).toContain('learn-dict')
    expect(html).toContain('/ˌserənˈdɪpəti/')
    expect(html).toContain('意外的幸运')
    expect(html).toContain('词形变化')
    expect(html).toContain('serendipities')
    expect(html).toContain('例句')
    expect(html).toContain('纯属意外之喜。')
    expect(html).not.toContain('learn-card-trans')
  })

  it('旧卡没有词典快照时仍是纯文本译文', () => {
    renderCards([card])
    expandFirst()
    const html = container?.innerHTML ?? ''
    expect(html).toContain('learn-card-trans')
    expect(html).toContain('意外的幸运')
  })
})

describe('ReviewSession 渲染', () => {
  it('未揭示时只给原文，不出现评分档位', () => {
    const html = renderToStaticMarkup(
      <ReviewSession cards={[card]} onGrade={async () => true} onExit={() => undefined} />,
    )
    expect(html).toContain('serendipity')
    expect(html).toContain('第 1/1 张')
    expect(html).toContain('显示答案')
    expect(html).not.toContain('忘记了')
    expect(html).not.toContain('意外的幸运')
  })

  it('没有卡片时直接是完成态', () => {
    const html = renderToStaticMarkup(
      <ReviewSession cards={[]} onGrade={async () => true} onExit={() => undefined} />,
    )
    expect(html).toContain('这一轮复习完成')
    expect(html).toContain('返回列表')
  })
})

async function renderApp() {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  await act(async () => root?.render(<App />))
}

async function clickButton(selector: string) {
  const button = container?.querySelector<HTMLElement>(selector)
  if (!button) throw new Error(selector)
  await act(async () => button.click())
}

async function selectFilter(name: string, value: string) {
  const select = container?.querySelector<HTMLSelectElement>(`select[aria-label="${name}"]`)
  if (!select) throw new Error(name)
  await act(async () => {
    select.value = value
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

describe('生词本管理界面', () => {
  it('跨页全选仅覆盖筛选结果，换条件清空选择，批量掌握只暂停匹配的卡片', async () => {
    const cards = Array.from({ length: 51 }, (_, i) => ({ ...card, id: String(i), text: `word ${i}`, tags: ['阅读'] }))
    await writeLocal(LEARNING_KEY, { cards: [...cards, card] })
    await renderApp()
    await clickButton('.learn-manager [aria-pressed]')
    await clickButton('.learn-batch input[type=checkbox]')
    expect(container?.textContent).toContain('已选 52 张')
    await selectFilter('按标签筛选', '阅读')
    expect(container?.textContent).toContain('已选 0 张')
    expect(container?.querySelectorAll('.learn-card')).toHaveLength(50)
    await clickButton('.learn-batch input[type=checkbox]')
    await clickButton('.learn-pages button:last-child')
    expect(container?.querySelectorAll('.learn-card.checked')).toHaveLength(1)
    expect(container?.textContent).toContain('已选 51 张')
    await clickButton('.learn-batch button')
    const book = await loadBook()
    expect(book.cards.filter((item) => !item.mastered).map((item) => item.id)).toEqual([card.id])
    expect(container?.querySelectorAll('.learn-stat-value')[1]?.textContent).toBe('1')
  })

  it('编辑后的答案和笔记与词典共存，筛选复习中翻面才可见，返回时保留筛选', async () => {
    const edited = { ...wordCard, tags: ['阅读'], translation: '自定义答案', note: '个人提示' }
    await writeLocal(LEARNING_KEY, { cards: [edited, { ...card, text: 'other' }] })
    await renderApp()
    await selectFilter('按标签筛选', '阅读')
    expandFirst()
    expect(container?.querySelector('.learn-card-trans')?.textContent).toContain('自定义答案')
    expect(container?.querySelector('.learn-dict')?.textContent).toContain('意外的幸运')
    await clickButton('.learn-review-filter')
    expect(container?.textContent).toContain('第 1/1 张')
    expect(container?.textContent).not.toContain('个人提示')
    await clickButton('.review-stage .primary')
    expect(container?.querySelector('.review-answer')?.textContent).toContain('个人提示')
    await clickButton('.review-stage .ghost')
    expect(container?.querySelectorAll('.learn-card')).toHaveLength(1)
    expect(container?.querySelector('.learn-note')?.textContent).toContain('个人提示')
  })

  it('删除最后一张卡后可撤销，明确清空时同时关闭之前的撤销入口', async () => {
    vi.stubGlobal('confirm', () => true)
    await writeLocal(LEARNING_KEY, { cards: [card] })
    await renderApp()
    await clickButton('.learn-card-actions button:last-child')
    expect(container?.textContent).toContain('还没有收藏')
    await clickButton('.learn-feedback button')
    expect((await loadBook()).cards[0].id).toBe(card.id)
    await saveCard({ text: 'other', translation: '其他' })
    await clickButton('.learn-card-actions button:last-child')
    expect(container?.textContent).toContain('撤销删除')
    await clickButton('.learn-toolbar .danger')
    expect(container?.textContent).not.toContain('撤销删除')
    expect((await loadBook()).cards).toHaveLength(0)
  })

  it('另一页明确清空后，回到本页不会保留旧的撤销入口', async () => {
    await writeLocal(LEARNING_KEY, { cards: [card, { ...wordCard, text: 'other' }] })
    await renderApp()
    await clickButton('.learn-card-actions button:last-child')
    expect(container?.textContent).toContain('撤销删除')
    await clearCards()
    await saveCard({ text: 'spring', translation: '春天' })
    await act(async () => { window.dispatchEvent(new Event('focus')) })
    expect(container?.textContent).toContain('spring')
    expect(container?.textContent).not.toContain('撤销删除')
  })

  it('另一页删除已选卡后，旧编号重现也不会继承勾选，剩余选择保持', async () => {
    const other = { ...wordCard, text: 'other' }
    await writeLocal(LEARNING_KEY, { cards: [card, other] })
    await renderApp()
    await clickButton('.learn-manager [aria-pressed]')
    await clickButton('.learn-batch input[type=checkbox]')
    const sync = async (cards: LearningCard[]) => {
      await writeLocal(LEARNING_KEY, { cards })
      await act(async () => { window.dispatchEvent(new Event('focus')) })
    }
    await sync([other])
    expect(container?.textContent).toContain('已选 1 张')
    await sync([{ ...card, text: 'replacement' }, other])
    expect(container?.textContent).toContain('已选 1 张')
    expect(container?.querySelector('.learn-card.checked .learn-card-text')?.textContent).toBe('other')
  })

  it('未补答案的旧卡能编辑，不显示到期倒计时，也不启用复习', async () => {
    await writeLocal(LEARNING_KEY, { cards: [{ ...card, translation: '' }] })
    await renderApp()
    expect(container?.querySelector('.learn-card .tag')?.textContent).toBe('待补答案')
    expect(container?.querySelector('.learn-card-actions')?.textContent).toContain('编辑')
    expect(container?.querySelector<HTMLButtonElement>('.learn-toolbar .primary')?.disabled).toBe(true)
    await selectFilter('学习状态', 'due')
    expect(container?.querySelector('.learn-card')).toBeNull()
  })

  it('其他页面在复习时改写答案，旧答案的评分不写入新卡片', async () => {
    await writeLocal(LEARNING_KEY, { cards: [card] })
    await renderApp()
    await clickButton('.learn-toolbar .primary')
    await clickButton('.review-stage .primary')
    const original = cardDetails(card)
    await editCard(card.id, original, { ...original, translation: '新答案' })
    await clickButton('.review-grade.primary')
    expect(container?.textContent).toContain('跳过 1 张')
    expect((await loadBook()).days).toEqual({})
  })
})

describe('生词本跨页与到期状态', () => {
  it('忘记后显示分钟，到期时列表、统计和按钮同时更新，累计复习次数不归零', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 17, 23, 55))
    await saveCard({ text: 'spring', translation: '春天' })
    await renderApp()
    await clickButton('.learn-toolbar .primary')
    await clickButton('.review-stage .primary')
    await clickButton('.review-grade')
    await clickButton('.review-done .primary')
    expandFirst()
    const start = container?.querySelector<HTMLButtonElement>('.learn-toolbar .primary')
    expect(start?.disabled).toBe(true)
    expect(container?.textContent).toContain('10 分钟后')
    expect(container?.textContent).toContain('已复习 1 次')
    for (let minute = 0; minute < 5; minute++) {
      await act(async () => { vi.advanceTimersByTime(60000) })
    }
    expect(container?.querySelector('.learn-stat-value')?.textContent).toBe('0')
    expect(container?.textContent).toContain('5 分钟后')
    for (let minute = 0; minute < 5; minute++) {
      await act(async () => { vi.advanceTimersByTime(60000) })
    }
    expect(start?.disabled).toBe(false)
    expect(container?.querySelector('.learn-card .tag')?.textContent).toBe('待复习')
    expect(container?.querySelectorAll('.learn-stat-value')[1]?.textContent).toBe('1')
  })

  it('监听本地变更，复习过程中新增卡片不改变本轮队列', async () => {
    const addListener = vi.fn()
    const removeListener = vi.fn()
    vi.stubGlobal('browser', {
      runtime: { id: 'test' },
      storage: { onChanged: { addListener, removeListener } },
    })
    await renderApp()
    const notify = async () => {
      const latest = await loadBook()
      await act(async () => addListener.mock.calls[0][0]({ [LEARNING_KEY]: { newValue: latest } }, 'local'))
    }
    await saveCard({ text: 'first', translation: '第一' })
    await notify()
    expect(container?.textContent).toContain('first')
    await clickButton('.learn-toolbar .primary')
    await saveCard({ text: 'second', translation: '第二' })
    await notify()
    expect(container?.textContent).toContain('第 1/1 张')
    expect(container?.textContent).not.toContain('second')
    await clickButton('.review-stage .btn.ghost')
    expect(container?.textContent).toContain('second')
    act(() => root?.unmount())
    root = null
    expect(removeListener).toHaveBeenCalledWith(addListener.mock.calls[0][0])
  })

  it('保存失败时保持答案并允许重试，已删除的卡片跳过且不计入成绩', async () => {
    const sendMessage = vi.fn().mockRejectedValueOnce(new Error('write failed')).mockResolvedValueOnce({
      action: 'grade', graded: false,
    })
    vi.stubGlobal('browser', { runtime: { id: 'test', sendMessage }, storage: {} })
    await writeLocal(LEARNING_KEY, { cards: [card] })
    await renderApp()
    await clickButton('.learn-toolbar .primary')
    await clickButton('.review-stage .primary')
    await clickButton('.review-grade.primary')
    expect(container?.querySelector('[role=alert]')?.textContent).toContain('重试')
    expect(container?.textContent).toContain('意外的幸运')
    await clickButton('.review-grade.primary')
    expect(sendMessage).toHaveBeenCalledWith({
      type: 'yuyi:learning',
      command: {
        action: 'grade', id: card.id, dueAt: card.dueAt, grade: 'good',
        expected: { text: card.text, translation: card.translation },
      },
    })
    expect(container?.textContent).toContain('跳过 1 张')
    expect(container?.textContent).toContain('已复习 0 张')
  })
})
