import { pageOriginal } from './page/render'

const MAX_ANCESTORS = 20
const MAX_WRAPPERS = 6
const MAX_SIBLINGS = 8
const MAX_NODES = 240
const MAX_DEPTH = 18
const MAX_TEXT = 6000

const SKIP = [
  'nav', 'header', 'footer', 'menu', 'button', 'time', 'form', 'input', 'textarea', 'select',
  'script', 'style', 'noscript', 'template', 'svg', 'canvas', 'iframe', 'pre', 'code',
  'details:not([open])', '[hidden]', '[aria-hidden="true"]', '[inert]', '[data-yuyi]', '[data-yuyi-ui]', '[contenteditable]:not([contenteditable="false"])',
  '[translate="no"]', '.notranslate', '[role="button"]', '[role="toolbar"]', '[role="menu"]',
  '[role="menuitem"]', '[role="tab"]', '[role="tablist"]', '[role="search"]', '[role="navigation"]', '[role="textbox"]', '[role="banner"]',
].join(',')
const SIDEBAR = 'aside,[role="complementary"],.sidebar,#sidebar'
const META = /\b(author|user ?name|user info|avatar|timestamp|metadata|meta|actions?|toolbar|controls?|editor|ad|ads|advertisement|sponsored|footer|header|menu|navbar|navigation)\b/
const BODY = /\b(body|content|text)\b/
const GROUP = /\b(comments|messages|discussion|conversation|timeline|chat log|feed|(comment|message|chat|thread) (list|stream))\b/
const ITEM = /\b(comment|message|reply|post|chat item|chat row)\b/
const ITEM_SUFFIX = /\b(comment|message|reply|post|chat|thread)( (item|row|card|entry|renderer|thread|[0-9]+))?$/

type Kind = 'item' | 'thread' | 'replies' | 'group' | 'row' | 'wrapper'

export type Conversation = {
  text: string
  parent: string
  replies: string[]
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

function isComponentClass(element: Element, name: string): boolean {
  if (!name.includes('-')) return false
  let parent = parentAcrossShadow(element)
  for (let i = 0; parent && i < MAX_ANCESTORS; i += 1) {
    if (parent.localName === name) return true
    parent = parentAcrossShadow(parent)
  }
  return false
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
    if (!kind) continue
    if (kind === 'item' && value === element.id && element.matches('span,a,b,i,em,strong,small,mark')) continue
    if (element.classList.contains(value) && isComponentClass(element, value)) continue
    return kind
  }
  if (article) return 'row'
  return element.matches('li,[role="listitem"]') ? 'row' : 'wrapper'
}

function skip(element: Element, allowSidebar = false): boolean {
  if (!allowSidebar && element.matches(SIDEBAR)) return true
  if (element.matches(SKIP) || META.test(signature(element))) return true
  const style = window.getComputedStyle(element)
  return style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' ||
    style.getPropertyValue('content-visibility') === 'hidden' || style.opacity === '0'
}

function* contentNodes(element: Element): Generator<Node> {
  if (element instanceof HTMLSlotElement) {
    const assigned = element.assignedNodes()
    if (assigned.length) {
      yield* assigned
      return
    }
  }
  const container = element.shadowRoot ?? pageOriginal(element) ?? element
  for (let child = container.firstChild; child; child = child.nextSibling) yield child
}

function readMessage(root: Element, omit?: Element): string {
  let remaining = MAX_NODES
  let plain = ''
  let body = ''
  const isThread = kindOf(root) === 'thread'
  let firstItem: Element | null = null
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
        if (firstItem && !firstItem.contains(node)) return
        if ((firstItem || !isThread) && plain.trim()) return
        firstItem = node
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
    for (const child of contentNodes(node)) {
      if (remaining <= 0 || plain.length >= MAX_TEXT) break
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
    for (const child of contentNodes(element)) {
      if (remaining <= 0) break
      if (!(child instanceof Element)) continue
      const peer = find(child, depth + 1)
      if (peer) return peer
    }
    return null
  }
  return find(wrapper, 0)
}

function visibleReplies(root: Element, item: Element, exclude: Set<string>, limit: number): string[] {
  const results: string[] = []
  let remaining = MAX_NODES
  function visit(node: Element, depth: number, inReplies: boolean): void {
    remaining -= 1
    if (depth > MAX_WRAPPERS || skip(node)) return
    const kind = kindOf(node)
    if (node !== root && node !== item) {
      if (kind === 'group') return
      if (kind === 'item' || kind === 'row' || kind === 'thread') {
        if (!inReplies) return
        const text = readMessage(node)
        if (text && !exclude.has(text)) {
          exclude.add(text)
          results.push(text)
        }
        return
      }
    }
    for (const child of contentNodes(node)) {
      if (remaining <= 0 || results.length === limit) break
      if (child instanceof Element) visit(child, depth + 1, inReplies || kind === 'replies')
    }
  }
  visit(root, 0, false)
  return results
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
  if (index < 0) return null
  const group = kinds.findIndex((kind, i) => i > index && (kind === 'group' || kind === 'replies'))
  if (path.some((entry, i) => skip(entry, group >= 0 && i > group))) return null
  const item = path[index]
  const text = readMessage(item)
  const layers = [item]
  let thread = kinds[index] === 'thread' ? item : null
  let parent = ''
  let boundary: Element | undefined
  for (let i = index + 1; i < path.length; i += 1) {
    const outer = path[i]
    const kind = kinds[i]
    if (outer.matches(SIDEBAR)) break
    if (kind === 'group' || kind === 'replies' || outer.matches('ol,ul,[role="list"]')) {
      boundary = outer
      continue
    }
    if (kind === 'item' || (boundary && isMessage(kind, i))) {
      parent = readMessage(outer, boundary ?? item)
      if (parent || boundary) break
    }
    if (!boundary && kind === 'thread' && !thread) thread = outer
    if (!boundary && layers.length <= MAX_WRAPPERS) layers.push(outer)
  }
  const exclude = new Set([text, parent])
  const replies = parent ? [] : visibleReplies(thread ?? item, item, exclude, limit)
  const previous = neighbors(layers, 'previous', exclude, limit)
  const next = neighbors(layers, 'next', exclude, limit)
  const head = previous.length ? null : item.querySelector(':scope > .message-head,:scope > .chat-head')
  const speaker = head ? readMessage(head) : ''
  return { text, parent, replies, previous, next, speaker }
}
