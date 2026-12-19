import type { ErrorCode } from './errors'
import type { DictionaryEntry } from './dictionary/types'
import type { IssueCategory, IssueSeverity } from './check'
import type { AiProviderConfig, MtServiceConfig, MtServiceId, PageMode } from '../storage/settings'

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
    return typeof value.text === 'string' && typeof value.instruction === 'string'
  }
  if (kind === 'test') {
    if (!isRecord(value.config)) return false
    if (value.target === 'ai') return true
    return value.target === 'mt' && typeof value.serviceId === 'string'
  }
  return kind === 'cancel'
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
