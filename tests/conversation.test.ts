import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderTranslation, restorePage, switchPageMode } from '../src/content/page/render'
import { buildStructuredContext, neighborContext, pageConversationContext } from '../src/content/structure'
import { restorePageTranslation, startPageTranslation } from '../src/content/page/translate'
import * as client from '../src/content/translate-client'
import { DEFAULT_SETTINGS, saveSettings } from '../src/storage/settings'
import { clearLocal } from '../src/storage/local'
import { readSelection } from '../src/content/selection-hit'

function mount(html: string): Element {
  document.body.innerHTML = html
  const block = document.getElementById('selected')
  if (!block) throw new Error('缺少选区')
  return block
}

function context(block: Element, scope: 'segment' | 'section' | 'page' = 'section', contextChars = 600): string {
  return buildStructuredContext({
    block,
    selection: 'I am down.',
    title: 'Weekly meetup',
    host: 'example.org',
    contextChars,
    scope,
  })
}

beforeEach(() => {
  document.body.innerHTML = ''
})

describe('评论与对话', () => {
  it('嵌套回复优先带父评论，同层短句按顺序排列，不越过讨论边界', () => {
    const block = mount(`
      <section class="comments">
        <div class="comment">An unrelated older discussion.</div>
        <div class="comment">
          <div class="comment-body">Are you joining us for lunch?</div>
          <ol class="replies">
            <li class="reply">When?</li>
            <li class="reply">Noon.</li>
            <li class="reply"><p id="selected">I am down.</p></li>
            <li class="reply">Same!</li>
          </ol>
        </div>
        <div class="comment">Another completely separate thread.</div>
      </section>`)
    const result = context(block)
    expect(result).toContain('父评论：Are you joining us for lunch?')
    expect(result).toContain('上文：\nWhen?\nNoon.')
    expect(result).toContain('下文：Same!')
    expect(result).not.toMatch(/unrelated|separate|列表：/)
  })

  it('自定义组件的主评论和回复容器分开时也能定位主评论', () => {
    const block = mount(`
      <media-comment-thread><media-comment>Other thread before.</media-comment></media-comment-thread>
      <media-comment-thread>
        <div><media-comment><span class="comment-author">Somebody</span><span id="content-text">Want to play?</span></media-comment></div>
        <media-comment-replies>
          <div><div><media-comment><span id="selected">I am down.</span></media-comment></div></div>
        </media-comment-replies>
      </media-comment-thread>
      <media-comment-thread><media-comment>Other thread after.</media-comment></media-comment-thread>`)
    expect(context(block)).toContain('父评论：Want to play?')
    expect(context(block)).not.toMatch(/Other thread|Somebody|^上文：|^下文：/m)
  })

  it('跨多层包装的动态信息流只取文章正文，不把相邻帖子标成父评论', () => {
    const card = (text: string) => `
      <div><div><div><article role="article">
        <div><a>Profile holder</a><time>Yesterday</time></div>
        <div lang="en" dir="auto"><span>${text}</span></div>
        <div role="group"><div role="button">Like</div><button>Reply</button></div>
      </article></div></div></div>`
    const block = mount(`
      <section role="feed">
        ${card('Chess?')}${card('Yes!')}
        ${card('<span id="selected">I am down.</span>')}
        <div class="ad-slot"><article role="article"><p lang="en">Sponsored post</p></article></div>
        ${card('Great!')}${card('At six?')}
      </section>`)
    expect(neighborContext(block, 'previous')).toBe('Chess?\nYes!')
    expect(neighborContext(block, 'next')).toBe('Great!\nAt six?')
    expect(context(block)).not.toMatch(/父评论|Profile|Yesterday|Like|Reply|Sponsored/)
  })

  it('无语义类名的独立动态卡片从时间与语言标记辨认正文', () => {
    const block = mount(`
      <div><article><time>11 am</time><div lang="en">Go?</div></article></div>
      <div><article><time>12 pm</time><div lang="en" id="selected">I am down.</div></article></div>`)
    expect(neighborContext(block, 'previous')).toBe('Go?')
  })

  it('过滤隐藏内容、输入区、工具栏、译文、嵌套回复和重复文本', () => {
    const block = mount(`
      <style>.secret { display: none }</style>
      <div class="comment-item">Ready?</div>
      <div class="comment-item">
        <header>Profile</header>
        <div class="comment-body">
          Ready?<span class="secret">secret</span><span aria-hidden="true">aria</span>
          <span hidden>hidden</span><span data-yuyi="trans">translation</span>
          <span contenteditable>draft</span><span role="toolbar">toolbar</span>
          <span role="button">actions</span><time>timestamp</time><script>script</script>
        </div>
        <div class="replies"><div class="reply">Nested reply</div></div>
      </div>
      <div class="comment-item" id="selected">I am down.</div>
      <div class="comment-item" aria-hidden="true">hidden sibling</div>
      <div class="comment-item"><button>Reply</button></div>
      <div class="comment-item">Nice<br>one!</div>`)
    expect(neighborContext(block, 'previous')).toBe('Ready?')
    expect(neighborContext(block, 'next')).toBe('Nice one!')
  })

  it('同一个开放 ShadowRoot 里有多条消息时从实际选区找对话', () => {
    const root = document.createElement('div')
    document.body.append(root)
    const shadow = root.attachShadow({ mode: 'open' })
    shadow.innerHTML = '<div role="log"><div role="listitem">Tonight?</div><div role="listitem"><p>I am down.</p></div><div role="listitem">Good!</div></div>'
    const range = document.createRange()
    range.selectNodeContents(shadow.querySelector('p')!)
    const selection = window.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    const result = readSelection({ contextChars: 600 })
    selection.removeAllRanges()
    expect(result?.context).toContain('上文：Tonight?')
    expect(result?.context).toContain('下文：Good!')
    expect(result?.context).toContain('段落上下文：I am down.')
  })

  it('长评论仍为父评论留出空间，段落范围、关闭上下文和超长选区不扩展', () => {
    const block = mount(`
      <div role="comment">Should we go out?
        <div role="comment"><p id="selected">${'x'.repeat(2000)} I am down. ${'y'.repeat(2000)}</p></div>
      </div>`)
    const expanded = context(block, 'page', 2000)
    expect(expanded).toContain('父评论：Should we go out?')
    expect(expanded).toContain('I am down.')
    expect(expanded.length).toBeLessThanOrEqual(2000)
    expect(context(block, 'segment')).not.toContain('Should we go out?')
    expect(context(block, 'section', 0)).toBe('页面标题：Weekly meetup\n网站：example.org')
    expect(buildStructuredContext({
      block, scope: 'page', title: '', host: '', selection: 'x'.repeat(2001), contextChars: 600,
    })).toBe('')
  })

  it('普通文章与列表继续使用原有段落规则', () => {
    const block = mount(`
      <article class="post" id="post-124"><p>Short!</p><p id="selected">I am down.</p><p>This is a normal paragraph.</p></article>
      <article><p>Another article.</p></article>`)
    expect(neighborContext(block, 'previous')).toBe('')
    expect(neighborContext(block, 'next')).toBe('This is a normal paragraph.')
    expect(context(mount('<ul><li>Short!</li><li id="selected">I am down.</li></ul>'))).toContain('列表：')
  })
})

describe('动态对话的上下文', () => {
  it('多层自定义组件共享样式类，主评论只取正文并排除其回复', () => {
    const thread = (text: string) => `
      <media-comment-thread>
        <media-comment-view-model id="comment" class="scope media-comment-thread">
          <div class="scope media-comment-view-model">
            <div class="comment-author"><a>Profile holder</a></div>
            <div id="content-text" class="scope media-comment-view-model">
              <rich-string>${text}</rich-string>
            </div>
          </div>
        </media-comment-view-model>
        <div id="replies"><media-comment-replies><media-comment-view-model>Unrelated response</media-comment-view-model></media-comment-replies></div>
      </media-comment-thread>`
    const block = mount(thread('Join us?') + thread('<span id="selected">I am down.</span>') + thread('Great!'))
    expect(neighborContext(block, 'previous')).toBe('Join us?')
    expect(neighborContext(block, 'next')).toBe('Great!')
  })

  it('同一条动态有内外两层帖子标识时，跳过空外壳找到相邻发言', () => {
    const block = mount(`
      <section role="feed">
        <div><article role="article"><div lang="en">Coffee?</div></article></div>
        <div><article role="article"><div lang="en" class="post" id="selected">I am down.</div></article></div>
      </section>`)
    expect(context(block)).toContain('上文：Coffee?')
    expect(context(block)).not.toContain('父评论：')
  })

  it('文章里的评论列表不会把整篇文章当作父评论', () => {
    const block = mount(`
      <article><p>Independent article about food.</p>
        <ol class="comments"><li>Lunch?</li><li id="selected">I am down.</li></ol>
      </article>`)
    expect(context(block)).toContain('上文：Lunch?')
    expect(context(block)).not.toContain('父评论：')
  })

  it('补译新回复时只引用原文，兼容双语和覆盖显示', () => {
    const parent = mount('<div class="comment"><p id="selected">How about dinner?</p><div class="replies"></div></div>')
    const replies = document.querySelector('.replies')!
    const reply = document.createElement('div')
    reply.className = 'reply'
    reply.textContent = 'I am down.'
    const unit = { id: 'dialog', element: parent as HTMLElement, text: 'How about dinner?' }
    try {
      renderTranslation(unit, '晚饭怎么样？', 'bilingual', 'zh-CN')
      replies.append(reply)
      for (const mode of ['bilingual', 'replace'] as const) {
        switchPageMode(mode)
        expect(pageConversationContext(reply, reply.textContent, 'Food')).toBe('页面标题：Food\n父评论：How about dinner?')
      }
    } finally {
      restorePage()
    }
  })

  it('整页逐段语境有单独的长度上限，菜单与普通正文不附带评论', () => {
    const block = mount(`
      <section class="comments">
        <div class="comment">${'start '.repeat(100)}</div>
        <div class="comment"><div class="comment-author">User A</div><p id="selected">I am down.</p></div>
        <div class="comment">${'finish '.repeat(100)}</div>
      </section>
      <p>Ordinary paragraph.</p>`)
    const detail = pageConversationContext(block, 'I am down.', 'Title '.repeat(80))
    expect(detail).toContain('上文：')
    expect(detail).toContain('下文：')
    expect(detail.length).toBeLessThanOrEqual(240)
    expect(pageConversationContext(document.querySelector('.comment-author')!, 'User A', 'Title')).toBe('')
    expect(pageConversationContext(document.body.lastElementChild!, 'Ordinary paragraph.', 'Title')).toBe('')
  })
})

describe('网页翻译请求', () => {
  it.each([
    ['ai:test', 'section', 600, true],
    ['ai:test', 'segment', 600, false],
    ['ai:test', 'page', 0, false],
    ['mt:google-free', 'section', 600, false],
  ] as const)('%s / %s / %i 时按设置传递逐段语境', async (pageEngine, selectionContextScope, selectionContextChars, enabled) => {
    mount(`
      <p>Ordinary paragraph.</p>
      <div class="comment"><p>Want to go?</p>
        <div class="replies"><div class="reply"><p id="selected">I am down.</p></div></div>
      </div>`)
    await saveSettings({ ...DEFAULT_SETTINGS, pageEngine, selectionContextScope, selectionContextChars })
    const request = vi.spyOn(client, 'requestTextTranslation').mockImplementation((input, handlers) => {
      queueMicrotask(() => handlers.onDone?.({
        segments: input.segments, engineLabel: 'Mock', cached: false, elapsedMs: 1,
      }))
      return () => undefined
    })
    try {
      await startPageTranslation()
      const input = request.mock.calls[0][0]
      expect(input.segments).toEqual(['Ordinary paragraph.', 'Want to go?', 'I am down.'])
      if (enabled) {
        expect(input.segmentContexts?.[0]).toBe('')
        expect(input.segmentContexts?.[2]).toContain('父评论：Want to go?')
      } else {
        expect(input.segmentContexts).toBeUndefined()
      }
    } finally {
      request.mockRestore()
      await restorePageTranslation()
      await clearLocal()
    }
  })
})

describe('组件化评论区的划词与逐段请求', () => {
  function message(text: string, selected = false): string {
    return `
      <stream-comment-renderer class="stream-comment-thread-renderer">
        <div class="stream-comment-renderer" id="body">
          <div class="stream-comment-renderer" id="main">
            <div class="stream-comment-renderer" id="header"><a>@name</a><time>yesterday</time></div>
            <div class="stream-comment-renderer" id="comment-content">
              <rich-expander class="stream-comment-renderer">
                <rich-string class="stream-comment-renderer" id="content-text" slot="content">
                  <span dir="auto"${selected ? ' id="selected"' : ''}>${text}</span>
                </rich-string>
              </rich-expander>
            </div>
            <div class="stream-comment-renderer" id="actions"><button>Like</button></div>
          </div>
        </div>
      </stream-comment-renderer>`
  }

  function thread(text: string, replies = '', selected = false): string {
    return `
      <stream-comment-thread-renderer>
        ${message(text, selected)}
        <div class="stream-comment-thread-renderer" id="replies">
          <stream-comment-replies-renderer>
            <div class="stream-comment-replies-renderer">${replies}</div>
          </stream-comment-replies-renderer>
        </div>
      </stream-comment-thread-renderer>`
  }

  function selectText(block: Element): string {
    const range = document.createRange()
    range.selectNodeContents(block.firstChild!)
    const selection = window.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    try {
      return readSelection({ contextChars: 600, scope: 'section' })?.context ?? ''
    } finally {
      selection.removeAllRanges()
    }
  }

  it('子节点共享宿主的样式类时，顶层评论仍然能取到前后两条正文', () => {
    const block = mount(`<stream-comments>
      ${thread('Previous discussion.', message('Unrelated nested reply.'))}
      ${thread('I am down.', '', true)}
      ${thread('Great idea!')}
    </stream-comments>`)
    const selection = selectText(block)
    const page = pageConversationContext(block, 'I am down.', '')
    for (const value of [selection, page]) {
      expect(value).toContain('上文：Previous discussion.')
      expect(value).toContain('下文：Great idea!')
      expect(value).not.toMatch(/nested|@name|yesterday|Like|父评论：/)
    }
  })

  it('展开的回复从正文内部定位到父评论和同层回复，隔离相邻讨论', () => {
    const replies = message('At noon?') + message('I am down.', true) + message('See you!')
    const block = mount(`<stream-comments>
      ${thread('Another topic.')}
      ${thread('Lunch by the river?', replies)}
      ${thread('Unrelated discussion.')}
    </stream-comments>`)
    for (const value of [selectText(block), pageConversationContext(block, 'I am down.', '')]) {
      expect(value).toContain('父评论：Lunch by the river?')
      expect(value).toContain('上文：At noon?')
      expect(value).toContain('下文：See you!')
      expect(value).not.toMatch(/Another|Unrelated|@name|yesterday|Like/)
    }
  })

  it('插槽只读分配给正文的可见原文，跳过未分配文字和备用文字', () => {
    const block = mount(`
      <section class="comments">
        <post-message><span slot="content">Lunch?<button>Vote</button></span><span>Private draft</span></post-message>
        <post-message><span slot="content" id="selected">I am down.</span></post-message>
      </section>`)
    for (const host of document.querySelectorAll('post-message')) {
      host.attachShadow({ mode: 'open' }).innerHTML = '<div class="message-body"><slot name="content">Fallback</slot></div>'
    }
    expect(neighborContext(block, 'previous')).toBe('Lunch?')
    expect(selectText(block)).toContain('段落上下文：I am down.')
  })

  it('外层侧栏中的独立讨论区不丢邻居，也不跨到外面的控件', () => {
    const block = mount(`
      <aside role="complementary">
        <button>Outside button</button>
        <div class="comments"><div role="comment">Lunch?</div>
          <div role="comment"><p contenteditable="false" id="selected">I am down.</p></div>
          <div role="comment" hidden>Hidden message</div>
        </div>
        <div role="comment">Outside discussion</div>
      </aside>`)
    const result = selectText(block)
    expect(result).toContain('上文：Lunch?')
    expect(result).not.toMatch(/Outside|Hidden/)
  })
})

describe('讨论边界', () => {
  it('行内文字标识不截断选区到评论卡片的路径', () => {
    const block = mount(`
      <news-comment-thread>
        <news-comment-view-model><span slot="content"><span id="root-comment">Where to meet?</span></span></news-comment-view-model>
        <div class="replies">
          <news-comment-view-model>At the park?</news-comment-view-model>
          <news-comment-view-model><div class="comment-body"><span id="reply-comment"><b id="selected">I am down.</b></span></div></news-comment-view-model>
        </div>
      </news-comment-thread>`)
    expect(context(block)).toContain('父评论：Where to meet?')
    expect(context(block)).toContain('上文：At the park?')
  })

  it('主评论的外壳和实际组件都带有评论标记时仍能读到父评论', () => {
    const block = mount(`
      <stream-comment-thread>
        <div id="comment"><stream-comment-view-model><div class="comment-body">Meet at six?</div></stream-comment-view-model></div>
        <div class="replies">
          <stream-comment-view-model><p id="selected">I am down.</p></stream-comment-view-model>
        </div>
      </stream-comment-thread>`)
    expect(context(block)).toContain('父评论：Meet at six?')
  })

  it('单个讨论的主评论只取自己已展开的直接回复', () => {
    const block = mount(`
      <section class="comment-thread">
        <div class="comment"><p id="selected">I am down.</p></div>
        <div class="replies">
          <button>Show more</button>
          <details><div class="reply">Collapsed</div></details>
          <div class="reply" hidden>Closed</div>
          <div><div class="reply">Dinner?<div class="replies"><div class="reply">Nested</div></div></div></div>
          <div class="reply">See you.</div>
          <div class="reply">Later.</div>
        </div>
      </section>`)
    const result = context(block)
    expect(result).toContain('回复：\nDinner?\nSee you.')
    expect(result).not.toMatch(/Closed|Collapsed|Show more|Nested|Later/)
    expect(context(block, 'segment')).not.toContain('Dinner?')
    expect(pageConversationContext(block, 'I am down.', '')).toBe('回复：Dinner?')
  })

  it('跨语言的同层发言有独立的评论身份，保留原文并排除插件译文', () => {
    const block = mount(`
      <div class="comment">这场比赛最后那一球到底有没有出界？回放里看起来压线了。<span data-yuyi="trans">Did it go out?</span></div>
      <div class="comment" id="selected">It was just inside the line!</div>`)
    const value = neighborContext(block, 'previous', 'It was just inside the line!')
    expect(value).toContain('这场比赛')
    expect(value).not.toContain('Did it go out?')
  })
})
