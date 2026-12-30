import type { ErrorCode } from './errors'
import type { DictionaryEntry } from './dictionary/types'
import type { IssueCategory, IssueSeverity } from './check'
import { isPolishEggId } from './polish-eggs'
import type { PolishEggId } from './polish-eggs'
import type { AiProviderConfig, MtServiceConfig, MtServiceId, PageMode } from '../storage/settings'
import type { CardDetails, CardGrade, Deletion, ImportResult, LearningCard, NewCardInput } from '../storage/learning'

export const YUYI_PORT = 'yuyi'

export type TranslateJobRequest = {
  kind: 'translate'
  requestId: string
  segments: string[]
  sourceLang: string
  targetLang: string
  context?: string
  segmentContexts?: string[]
  engineId?: string
  engineIds?: string[]
  silent?: boolean
  cacheSegments?: boolean
}

export type DictJobRequest = {
  kind: 'dict'
  requestId: string
  word: string
  sourceLang: string
  targetLang: string
  context?: string
  engineIds?: string[]
  silent?: boolean
}

export type CheckJobRequest = {
  kind: 'check'
  requestId: string
  text: string
  engineId?: string
}

export type PolishJobRequest = {
  kind: 'polish'
  requestId: string
  text: string
  instruction: string
  egg?: PolishEggId
  engineId?: string
}

export type CancelJobRequest = {
  kind: 'cancel'
  requestId: string
}

export type TestJobRequest =
  | { kind: 'test'; requestId: string; target: 'ai'; config: AiProviderConfig }
  | { kind: 'test'; requestId: string; target: 'mt'; serviceId: MtServiceId; config: MtServiceConfig }

export type JobRequest =
  | TranslateJobRequest
  | DictJobRequest
  | CheckJobRequest
  | PolishJobRequest
  | CancelJobRequest
  | TestJobRequest

export type JobResult = {
  segments: string[]
  engineLabel: string
  cached: boolean
  elapsedMs: number
  detectedLang?: string
  notice?: string
}

export type EngineRunResult =
  | {
      engineId: string
      engineLabel: string
      ok: true
      segments: string[]
      cached: boolean
      elapsedMs: number
      detectedLang?: string
      notice?: string
    }
  | { engineId: string; engineLabel: string; ok: false; code: ErrorCode; message: string }

export type DictJobResult = {
  entry: DictionaryEntry
  engineLabel: string
  elapsedMs: number
  cached: boolean
}

export type CheckIssuePayload = {
  id: string
  quote: string
  replacement: string
  category: IssueCategory
  severity: IssueSeverity
  explanation: string
  start: number
  end: number
}

export type CheckJobResult = {
  issues: CheckIssuePayload[]
  corrected: string
  engineLabel: string
  elapsedMs: number
  chunks: number
  dropped: number
}

export type PolishJobResult = {
  polished: string
  engineLabel: string
  elapsedMs: number
}

export type JobEvent =
  | { kind: 'delta'; requestId: string; text: string; engineId?: string }
  | { kind: 'engineDone'; requestId: string; result: EngineRunResult }
  | { kind: 'progress'; requestId: string; done: number; total: number; label?: string }
  | { kind: 'done'; requestId: string; result: JobResult }
  | { kind: 'dictDone'; requestId: string; result: DictJobResult }
  | { kind: 'checkDone'; requestId: string; result: CheckJobResult }
  | { kind: 'polishDone'; requestId: string; result: PolishJobResult }
  | { kind: 'testDone'; requestId: string; latencyMs: number; sample: string }
  | { kind: 'error'; requestId: string; code: ErrorCode; message: string }

const EVENT_KINDS = new Set([
  'delta',
  'engineDone',
  'progress',
  'done',
  'dictDone',
  'checkDone',
  'polishDone',
  'testDone',
  'error',
])

export function isJobEvent(value: unknown): value is JobEvent {
  if (!value || typeof value !== 'object') return false
  const kind = (value as { kind?: unknown }).kind
  return typeof kind === 'string' && EVENT_KINDS.has(kind)
}

const JOB_KINDS = new Set<string>(['translate', 'dict', 'check', 'polish', 'cancel', 'test'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value !== ''
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

export function isJobRequest(value: unknown): value is JobRequest {
  if (!isRecord(value)) return false
  const kind = value.kind
  if (typeof kind !== 'string' || !JOB_KINDS.has(kind)) return false
  if (!isNonEmptyString(value.requestId)) return false
  if (kind === 'translate') {
    return (
      isStringArray(value.segments) &&
      (value.segmentContexts === undefined ||
        (isStringArray(value.segmentContexts) && value.segmentContexts.length === value.segments.length)) &&
      typeof value.sourceLang === 'string' &&
      typeof value.targetLang === 'string'
    )
  }
  if (kind === 'dict') {
    return (
      typeof value.word === 'string' &&
      typeof value.sourceLang === 'string' &&
      typeof value.targetLang === 'string'
    )
  }
  if (kind === 'check') return typeof value.text === 'string'
  if (kind === 'polish') {
    return (
      typeof value.text === 'string' &&
      typeof value.instruction === 'string' &&
      (value.egg === undefined || isPolishEggId(value.egg))
    )
  }
  if (kind === 'test') {
    if (!isRecord(value.config)) return false
    if (value.target === 'ai') return true
    return value.target === 'mt' && typeof value.serviceId === 'string'
  }
  return kind === 'cancel'
}

export type CardBatchChange =
  | { kind: 'delete' }
  | { kind: 'mastered'; value: boolean }
  | { kind: 'addTag' | 'removeTag'; tag: string }

export type LearningCommand =
  | { action: 'save'; input: NewCardInput }
  | { action: 'edit'; id: string; original: CardDetails; changes: CardDetails }
  | { action: 'batch'; ids: string[]; change: CardBatchChange }
  | { action: 'restore'; deletion: Deletion }
  | { action: 'grade'; id: string; dueAt: number; grade: CardGrade; expected?: Pick<LearningCard, 'text' | 'translation'> }
  | { action: 'remove'; id: string }
  | { action: 'clear' }
  | { action: 'import'; data: unknown }

export type LearningRequest = { type: 'yuyi:learning'; command: LearningCommand }

export type LearningResult =
  | { action: 'save'; created: boolean }
  | { action: 'edit' }
  | ({ action: 'batch'; count: number } & Deletion)
  | ({ action: 'restore' } & ImportResult)
  | { action: 'grade'; graded: boolean }
  | { action: 'remove' }
  | { action: 'clear' }
  | ({ action: 'import' } & ImportResult)

export type LearningReply = LearningResult | { action: 'error'; message: string }

function isCardDetails(value: unknown): value is CardDetails {
  return isRecord(value) && typeof value.text === 'string' && typeof value.translation === 'string' &&
    typeof value.note === 'string' && typeof value.mastered === 'boolean' && isStringArray(value.tags)
}

function isBatchChange(value: unknown): value is CardBatchChange {
  if (!isRecord(value)) return false
  if (value.kind === 'delete') return true
  if (value.kind === 'mastered') return typeof value.value === 'boolean'
  return (value.kind === 'addTag' || value.kind === 'removeTag') && isNonEmptyString(value.tag)
}

function isDeletion(value: unknown): value is Deletion {
  return isRecord(value) && typeof value.clearId === 'string' && isStringArray(value.retainedIds) &&
    Array.isArray(value.removed) && value.removed.every((card) =>
      isRecord(card) && isNonEmptyString(card.id) && isNonEmptyString(card.text) && typeof card.translation === 'string')
}

export function isLearningRequest(value: unknown): value is LearningRequest {
  if (!isRecord(value) || value.type !== 'yuyi:learning' || !isRecord(value.command)) return false
  const command = value.command
  switch (command.action) {
    case 'edit':
      return isNonEmptyString(command.id) && isCardDetails(command.original) && isCardDetails(command.changes)
    case 'batch':
      return isStringArray(command.ids) && command.ids.length > 0 && command.ids.every(isNonEmptyString) &&
        isBatchChange(command.change)
    case 'restore':
      return isDeletion(command.deletion) && command.deletion.removed.length > 0
    case 'save': {
      const input = command.input
      return isRecord(input) && isNonEmptyString(input.text) && typeof input.translation === 'string' &&
        ['sourceUrl', 'sourceTitle', 'sourceLang', 'targetLang'].every((key) =>
          input[key] === undefined || typeof input[key] === 'string')
    }
    case 'grade':
      return isNonEmptyString(command.id) && Number.isFinite(command.dueAt) &&
        (command.expected === undefined || (isRecord(command.expected) &&
          typeof command.expected.text === 'string' && typeof command.expected.translation === 'string')) &&
        (command.grade === 'again' || command.grade === 'hard' || command.grade === 'good' || command.grade === 'easy')
    case 'remove':
      return isNonEmptyString(command.id)
    case 'clear':
      return true
    case 'import':
      return 'data' in command
    default:
      return false
  }
}

export function isLearningReply(value: unknown): value is LearningReply {
  if (!isRecord(value)) return false
  switch (value.action) {
    case 'save': return typeof value.created === 'boolean'
    case 'batch': return Number.isSafeInteger(value.count) && isDeletion(value)
    case 'edit': return true
    case 'grade': return typeof value.graded === 'boolean'
    case 'restore':
    case 'import': return Number.isSafeInteger(value.added) && Number.isSafeInteger(value.skipped)
    case 'remove':
    case 'clear': return true
    case 'error': return typeof value.message === 'string'
    default: return false
  }
}

export type UpdateCheckRequest = {
  type: 'yuyi:check-update'
}

export type UpdateCheckResponse = {
  latestVersion: string | null
  releaseUrl: string | null
}

export function isUpdateCheckRequest(value: unknown): value is UpdateCheckRequest {
  if (!value || typeof value !== 'object') return false
  return (value as { type?: unknown }).type === 'yuyi:check-update'
}

export function isUpdateCheckResponse(value: unknown): value is UpdateCheckResponse {
  if (!value || typeof value !== 'object') return false
  const record = value as { latestVersion?: unknown; releaseUrl?: unknown }
  const missing = record.latestVersion === null && record.releaseUrl === null
  const present = typeof record.latestVersion === 'string' && typeof record.releaseUrl === 'string'
  return missing || present
}

export type PageState = {
  state: 'idle' | 'running' | 'done' | 'error' | 'cancelled'
  done: number
  total: number
  failed: number
  engineLabel?: string
  message?: string
  mode: PageMode
}

export type PageCommandName = 'translate' | 'cancel' | 'restore' | 'mode' | 'status'

export type PageCommand = {
  type: 'yuyi:page-command'
  command: PageCommandName
  mode?: PageMode
}

export type PageCommandResult = {
  ok: boolean
  state?: PageState
  reason?: string
}

export type PageStateEvent = {
  type: 'yuyi:page-state'
  state: PageState
}

const PAGE_COMMANDS = new Set<string>(['translate', 'cancel', 'restore', 'mode', 'status'])

export function isPageCommand(value: unknown): value is PageCommand {
  if (!value || typeof value !== 'object') return false
  const message = value as { type?: unknown; command?: unknown }
  return message.type === 'yuyi:page-command' && typeof message.command === 'string' && PAGE_COMMANDS.has(message.command)
}

export function isPageStateEvent(value: unknown): value is PageStateEvent {
  if (!value || typeof value !== 'object') return false
  const message = value as { type?: unknown }
  return message.type === 'yuyi:page-state'
}
