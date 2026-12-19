import { pageOriginal } from './page/render'

const MAX_ANCESTORS = 20
const MAX_WRAPPERS = 6
const MAX_SIBLINGS = 8
const MAX_NODES = 240
const MAX_DEPTH = 18
const MAX_TEXT = 6000

const SKIP = [
  'nav', 'aside', 'header', 'footer', 'menu', 'button', 'time', 'form', 'input', 'textarea', 'select',
  'script', 'style', 'noscript', 'template', 'svg', 'canvas', 'iframe', 'pre', 'code',
  '[hidden]', '[aria-hidden="true"]', '[inert]', '[data-yuyi]', '[data-yuyi-ui]', '[contenteditable]',
  '[translate="no"]', '.notranslate', '[role="button"]', '[role="toolbar"]', '[role="menu"]',
  '[role="menuitem"]', '[role="tab"]', '[role="tablist"]', '[role="search"]', '[role="navigation"]', '[role="complementary"]', '[role="textbox"]', '[role="banner"]',
].join(',')
const META = /\b(author|user ?name|user info|avatar|timestamp|metadata|meta|actions?|toolbar|controls?|editor|ad|ads|advertisement|sponsored|sidebar|footer|header|menu|navbar|navigation)\b/
const BODY = /\b(body|content|text)\b/
const GROUP = /\b(comments|messages|discussion|conversation|timeline|chat log|feed|(comment|message|chat|thread) (list|stream))\b/
const ITEM = /\b(comment|message|reply|post|chat item|chat row)\b/
const ITEM_SUFFIX = /\b(comment|message|reply|post|chat|thread)( (item|row|card|entry|renderer|thread|[0-9]+))?$/

type Kind = 'item' | 'thread' | 'replies' | 'group' | 'row' | 'wrapper'

export type Conversation = {
  text: string
  parent: string
  previous: string[]
  next: string[]
  speaker: string
}

export function parentAcrossShadow(element: Element): Element | null {
  if (element.parentElement) return element.parentElement
  const root = element.getRootNode()
  return root instanceof ShadowRoot ? root.host : null
}

function words(value: string): string {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function signature(element: Element): string {
  return words([element.localName, element.id, element.getAttribute('class'),
    element.getAttribute('itemprop'), element.getAttribute('data-testid')].join(' '))
}

function marker(name: string, custom = false): Kind | null {
  if (/\b(replies|reply list)\b/.test(name)) return 'replies'
  if (BODY.test(name) || META.test(name) || /\b(head|user|button|count|input)\b/.test(name)) return null
  if (GROUP.test(name)) return 'group'
  if (!custom && !ITEM_SUFFIX.test(name)) return null
  if (/\bthread\b/.test(name)) return 'thread'
  return ITEM.test(name) ? 'item' : null
}

function kindOf(element: Element): Kind {
  if (element.matches('[role="log"],[role="feed"]')) return 'group'
  if (element.matches('[role="comment"],[itemprop="comment"],[itemtype$="/Comment"],[data-comment-id],[data-message-id]')) return 'item'
  const article = element.matches('article,[role="article"]')
  if (article && (element.getAttribute('role') === 'article' || element.querySelector('time')) &&
      element.querySelector('[lang],[dir="auto"]')) return 'item'
  if (element.localName.includes('-')) {
    const kind = marker(words(element.localName), true)
    if (kind) return kind
  }
  for (const value of [element.id, element.getAttribute('data-testid'), ...element.classList]) {
    if (!value || (article && /^post(?:[-_]?[0-9]+)?$/i.test(value))) continue
    const kind = marker(words(value))
    if (kind) return kind
  }
  if (article) return 'row'
  return element.matches('li,[role="listitem"]') ? 'row' : 'wrapper'
}

function skip(element: Element): boolean {
  if (element.matches(SKIP) || META.test(signature(element))) return true
  const style = window.getComputedStyle(element)
  return style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' ||
    style.getPropertyValue('content-visibility') === 'hidden' || style.opacity === '0'
}

function readMessage(root: Element, omit?: Element): string {
  let remaining = MAX_NODES
  let plain = ''
  let body = ''
  const isThread = kindOf(root) === 'thread'
  let hasChild = false
  function visit(node: Node, depth: number, inBody: boolean): void {
    remaining -= 1
    if (depth > MAX_DEPTH || remaining < 0 || node === omit) return
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.nodeValue ?? '').slice(0, MAX_TEXT)
      plain += text
      if (inBody) body += text
      return
    }
    if (!(node instanceof Element) || skip(node)) return
    const name = signature(node)
    if (node !== root) {
      const kind = kindOf(node)
      if (kind === 'group' || kind === 'replies' || kind === 'thread') return
      if (kind === 'item' || kind === 'row') {
        if (hasChild || (!isThread && plain.trim())) return
        hasChild = true
      }
      if (/\b(message|chat) head\b/.test(name)) return
    }
    const content = inBody || BODY.test(name) || node.matches('div[lang],p[lang],article[lang]')
    if (!content && node.matches('a,[role="link"]')) return
    const space = node.matches('br,p,div,li')
    if (space) {
      plain += ' '
      if (content) body += ' '
    }
    const container = node.shadowRoot ?? pageOriginal(node) ?? node
    for (let child = container.firstChild; child && remaining > 0 && plain.length < MAX_TEXT; child = child.nextSibling) {
      visit(child, depth + 1, content)
    }
  }
  visit(root, 0, false)
  return (body.trim() || plain).replace(/\s+/g, ' ').trim()
}

function peerIn(wrapper: Element, allowRow: boolean): Element | null {
  let remaining = 32
  function find(element: Element, depth: number): Element | null {
    remaining -= 1
    if (depth > MAX_WRAPPERS || skip(element)) return null
    const kind = kindOf(element)
    if (kind === 'item' || kind === 'thread' || (allowRow && kind === 'row')) return element
    if (kind !== 'wrapper') return null
    const container = element.shadowRoot ?? element
    for (let child = container.firstElementChild; child && remaining > 0; child = child.nextElementSibling) {
      const peer = find(child, depth + 1)
      if (peer) return peer
    }
    return null
  }
  return find(wrapper, 0)
}

function neighbors(
  layers: Element[],
  direction: 'previous' | 'next',
  exclude: Set<string>,
  limit: number,
): string[] {
  const step = (node: Element) => direction === 'previous' ? node.previousElementSibling : node.nextElementSibling
  const allowRow = kindOf(layers[0]) === 'row'
  for (const layer of layers) {
    const results: string[] = []
    let scans = 0
    for (let sibling = step(layer); sibling && scans < MAX_SIBLINGS && results.length < limit; sibling = step(sibling)) {
      scans += 1
      const peer = peerIn(sibling, allowRow)
      if (!peer) continue
      const text = readMessage(peer)
      if (!text || exclude.has(text)) continue
      exclude.add(text)
      results.push(text)
    }
    if (results.length) return direction === 'previous' ? results.reverse() : results
  }
  return []
}

export function conversationAt(block: Element | null, limit: 1 | 2 = 2): Conversation | null {
  const path: Element[] = []
  let node = block
  while (node && node !== document.body && path.length < MAX_ANCESTORS) {
    path.push(node)
    node = parentAcrossShadow(node)
  }
  const kinds = path.map(kindOf)
  const isMessage = (kind: Kind, i: number) => {
    if (kind !== 'row') return kind === 'item' || kind === 'thread'
    const container = kinds.slice(i + 1).find((outer) => outer !== 'wrapper' && outer !== 'row')
    return container === 'group' || container === 'replies'
  }
  const index = kinds.findIndex(isMessage)
  if (index < 0 || path.some(skip)) return null
  const item = path[index]
  const text = readMessage(item)
  const layers = [item]
  let parent = ''
  let boundary: Element | undefined
  for (let i = index + 1; i < path.length; i += 1) {
    const outer = path[i]
    const kind = kinds[i]
    if (kind === 'group' || kind === 'replies' || outer.matches('ol,ul,[role="list"]')) {
      boundary = outer
      continue
    }
    if (kind === 'item' || (boundary && isMessage(kind, i))) {
      parent = readMessage(outer, boundary ?? item)
      if (parent || boundary) break
    }
    if (!boundary && layers.length <= MAX_WRAPPERS) layers.push(outer)
  }
  const exclude = new Set([text, parent])
  const previous = neighbors(layers, 'previous', exclude, limit)
  const next = neighbors(layers, 'next', exclude, limit)
  const head = previous.length ? null : item.querySelector(':scope > .message-head,:scope > .chat-head')
  const speaker = head ? readMessage(head) : ''
  return { text, parent, previous, next, speaker }
}
