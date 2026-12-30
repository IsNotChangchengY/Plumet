import { newId, readLocal, writeLocal } from './local'
import { LANGUAGES, SMART_TARGET_LANG, TARGET_LANGUAGES } from '../core/lang'
import type { ShortcutSettings } from '../core/shortcuts'
import { defaultShortcuts, normalizeShortcuts } from '../core/shortcuts'
import { isPolishEggId } from '../core/polish-eggs'

export type ReasoningEffort = '' | 'low' | 'medium' | 'high'

export type AiProviderConfig = {
  id: string
  label: string
  presetId: string
  baseUrl: string
  apiKey: string
  model: string
  temperature: number
  reasoningEffort: ReasoningEffort
}

export type MtServiceId = 'google-free' | 'mymemory' | 'baidu' | 'microsoft'

export type MtServiceConfig = {
  enabled: boolean
  appId: string
  secret: string
  key: string
  region: string
  endpoint: string
}

export type GlossaryEntry = {
  source: string
  target: string
}

export type DictionaryServiceId = 'youdao' | 'freedict'

export type DictionarySections = {
  phonetic: boolean
  translation: boolean
  definition: boolean
  forms: boolean
  examples: boolean
  phrases: boolean
}

export type DictionarySettings = {
  enabled: boolean
  service: DictionaryServiceId
  sections: DictionarySections
}

export type ThemeMode = 'auto' | 'light' | 'dark'
export type SelectionTrigger = 'icon' | 'shortcut' | 'off'
export type PageMode = 'bilingual' | 'replace'
export type ContextScope = 'segment' | 'section' | 'page'

export type Settings = {
  version: 2
  sourceLang: string
  targetLang: string
  translateEngines: string[]
  checkEngine: string
  polishEngine: string
  pageEngine: string
  services: Record<MtServiceId, MtServiceConfig>
  dictionary: DictionarySettings
  aiProviders: AiProviderConfig[]
  theme: ThemeMode
  popupWidth: number
  popupHeight: number
  selectionTrigger: SelectionTrigger
  selectionContextChars: number
  selectionContextScope: ContextScope
  pageMode: PageMode
  historyEnabled: boolean
  historyLimit: number
  glossary: GlossaryEntry[]
  polishChips: string[]
  polishDirection: string
  polishEggUnlocked: boolean
  shortcuts: ShortcutSettings
}

export const SETTINGS_KEY = 'settings.v1'

export const SETTINGS_FILE_VERSION = 1

export const ENCRYPTED_SETTINGS_FILE_VERSION = 2

export const SETTINGS_KDF_ITERATIONS = 600000

export const SETTINGS_MIN_PASSWORD_CHARS = 8

export const SETTINGS_FILE_MAX_BYTES = 2 * 1024 * 1024

export const SETTINGS_MAX_CIPHERTEXT_CHARS = 4 * 1024 * 1024

export const POPUP_WIDTH_MIN = 320
export const POPUP_WIDTH_MAX = 800
export const POPUP_HEIGHT_MIN = 400
export const POPUP_HEIGHT_MAX = 600

export const MAX_AI_PROVIDERS = 50
export const MAX_GLOSSARY_ENTRIES = 500
export const MAX_POLISH_CHIPS = 50
export const MAX_TRANSLATE_ENGINES = 50

const SETTINGS_KDF_NAME = 'PBKDF2-SHA-256'
const SETTINGS_SALT_BYTES = 16
const SETTINGS_IV_BYTES = 12
const SETTINGS_MIN_KDF_ITERATIONS = 100000
const SETTINGS_MAX_KDF_ITERATIONS = 1000000
const SETTINGS_MIN_CIPHERTEXT_CHARS = 24
const SETTINGS_MIN_TEMPERATURE = 0
const SETTINGS_MAX_TEMPERATURE = 2
const SETTINGS_MIN_CONTEXT_CHARS = 0
const SETTINGS_MAX_CONTEXT_CHARS = 2000
const SETTINGS_MIN_HISTORY_LIMIT = 20
const SETTINGS_MAX_HISTORY_LIMIT = 1000
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/
const SOURCE_LANG_CODES = new Set(LANGUAGES.map((item) => item.code))
const TARGET_LANG_CODES = new Set(TARGET_LANGUAGES.map((item) => item.code))
const SETTINGS_SHAPE_KEYS = [
  'version',
  'sourceLang',
  'targetLang',
  'translateEngines',
  'checkEngine',
  'polishEngine',
  'pageEngine',
  'services',
  'dictionary',
  'aiProviders',
  'theme',
  'popupWidth',
  'popupHeight',
  'selectionTrigger',
  'selectionContextChars',
  'selectionContextScope',
  'pageMode',
  'historyEnabled',
  'historyLimit',
  'glossary',
  'polishChips',
  'polishDirection',
  'polishEggUnlocked',
  'shortcuts',
  'mtEnabled',
  'translateEngine',
]
const URL_CREDENTIAL_PARAMS = new Set([
  'api-key',
  'apikey',
  'api_key',
  'access_token',
  'accesstoken',
  'token',
  'sig',
  'signature',
  'secret',
  'password',
  'auth',
  'authorization',
  'key',
])

export const DEFAULT_TRANSLATE_ENGINE = 'mt:google-free'

export const MT_SERVICE_IDS: MtServiceId[] = ['google-free', 'mymemory', 'baidu', 'microsoft']

export function defaultServices(): Record<MtServiceId, MtServiceConfig> {
  const empty = (): MtServiceConfig => ({
    enabled: true,
    appId: '',
    secret: '',
    key: '',
    region: '',
    endpoint: '',
  })
  return {
    'google-free': empty(),
    mymemory: empty(),
    baidu: empty(),
    microsoft: empty(),
  }
}

export function defaultDictionary(): DictionarySettings {
  return {
    enabled: true,
    service: 'youdao',
    sections: {
      phonetic: true,
      translation: true,
      definition: true,
      forms: true,
      examples: false,
      phrases: false,
    },
  }
}

export const DEFAULT_SETTINGS: Settings = {
  version: 2,
  sourceLang: 'auto',
  targetLang: SMART_TARGET_LANG,
  translateEngines: [DEFAULT_TRANSLATE_ENGINE],
  checkEngine: '',
  polishEngine: '',
  pageEngine: 'mt:google-free',
  services: defaultServices(),
  dictionary: defaultDictionary(),
  aiProviders: [],
  theme: 'auto',
  popupWidth: 340,
  popupHeight: 600,
  selectionTrigger: 'icon',
  selectionContextChars: 600,
  selectionContextScope: 'section',
  pageMode: 'bilingual',
  historyEnabled: true,
  historyLimit: 200,
  glossary: [],
  polishChips: [],
  polishDirection: '',
  polishEggUnlocked: false,
  shortcuts: defaultShortcuts(),
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function asReasoningEffort(value: unknown): ReasoningEffort {
  return value === 'low' || value === 'medium' || value === 'high' ? value : ''
}

function asContextScope(value: unknown): ContextScope {
  return value === 'segment' || value === 'page' ? value : 'section'
}

function asTheme(value: unknown): ThemeMode {
  return value === 'auto' || value === 'light' || value === 'dark' ? value : 'auto'
}

function asSelectionTrigger(value: unknown): SelectionTrigger {
  return value === 'icon' || value === 'shortcut' || value === 'off' ? value : 'icon'
}

function asPageMode(value: unknown): PageMode {
  return value === 'bilingual' || value === 'replace' ? value : 'bilingual'
}

function asSourceLang(value: unknown): string {
  const code = asString(value)
  return SOURCE_LANG_CODES.has(code) ? code : 'auto'
}

function asTargetLang(value: unknown): string {
  const code = asString(value)
  return TARGET_LANG_CODES.has(code) ? code : SMART_TARGET_LANG
}

function asClampedInteger(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value)))
}

function asTemperature(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0.3
  return Math.min(SETTINGS_MAX_TEMPERATURE, Math.max(SETTINGS_MIN_TEMPERATURE, value))
}

function isValidBase64(value: string): boolean {
  return value.length % 4 === 0 && BASE64_PATTERN.test(value)
}

function normalizeServices(stored: Record<string, unknown>, legacy: unknown): Record<MtServiceId, MtServiceConfig> {
  const defaults = defaultServices()
  const legacyEnabled = legacy && typeof legacy === 'object' ? (legacy as Record<string, unknown>) : null
  const result = {} as Record<MtServiceId, MtServiceConfig>
  for (const id of MT_SERVICE_IDS) {
    const entry = stored[id]
    const raw = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
    result[id] = {
      enabled: asBoolean(raw.enabled, asBoolean(legacyEnabled?.[id], defaults[id].enabled)),
      appId: asString(raw.appId),
      secret: asString(raw.secret),
      key: asString(raw.key),
      region: asString(raw.region),
      endpoint: asString(raw.endpoint),
    }
  }
  return result
}

function normalizeDictionary(raw: unknown): DictionarySettings {
  const defaults = defaultDictionary()
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const sectionsRaw =
    source.sections && typeof source.sections === 'object'
      ? (source.sections as Record<string, unknown>)
      : {}
  const service = asString(source.service)
  return {
    enabled: asBoolean(source.enabled, defaults.enabled),
    service: service === 'youdao' || service === 'freedict' ? service : defaults.service,
    sections: {
      phonetic: asBoolean(sectionsRaw.phonetic, defaults.sections.phonetic),
      translation: asBoolean(sectionsRaw.translation, defaults.sections.translation),
      definition: asBoolean(sectionsRaw.definition, defaults.sections.definition),
      forms: asBoolean(sectionsRaw.forms, defaults.sections.forms),
      examples: asBoolean(sectionsRaw.examples, defaults.sections.examples),
      phrases: asBoolean(sectionsRaw.phrases, defaults.sections.phrases),
    },
  }
}

function normalizeTranslateEngines(raw: unknown, legacy: unknown): string[] {
  const list = Array.isArray(raw) ? raw : []
  const seen = new Set<string>()
  const engines: string[] = []
  for (const item of list) {
    const id = asString(item).trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    engines.push(id)
    if (engines.length >= MAX_TRANSLATE_ENGINES) break
  }
  if (engines.length > 0) return engines
  const fallback = asString(legacy).trim()
  return [fallback || DEFAULT_TRANSLATE_ENGINE]
}

function normalizeAiProviders(raw: unknown): AiProviderConfig[] {
  if (!Array.isArray(raw)) return []
  const providers: AiProviderConfig[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const record = item as Record<string, unknown>
    const id = asString(record.id).trim() || newId()
    if (seen.has(id)) continue
    seen.add(id)
    providers.push({
      id,
      label: asString(record.label),
      presetId: asString(record.presetId) || 'custom',
      baseUrl: asString(record.baseUrl),
      apiKey: asString(record.apiKey),
      model: asString(record.model),
      temperature: asTemperature(record.temperature),
      reasoningEffort: asReasoningEffort(record.reasoningEffort),
    })
    if (providers.length >= MAX_AI_PROVIDERS) break
  }
  return providers
}

function normalizeGlossary(raw: unknown): GlossaryEntry[] {
  if (!Array.isArray(raw)) return []
  const entries: GlossaryEntry[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const record = item as Record<string, unknown>
    const source = asString(record.source).trim()
    const target = asString(record.target).trim()
    if (!source || !target) continue
    entries.push({ source, target })
    if (entries.length >= MAX_GLOSSARY_ENTRIES) break
  }
  return entries
}

function normalizePolishChips(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const chips: string[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    const id = asString(item).trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    chips.push(id)
    if (chips.length >= MAX_POLISH_CHIPS) break
  }
  return chips
}

export function normalizeSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ...DEFAULT_SETTINGS,
      translateEngines: [...DEFAULT_SETTINGS.translateEngines],
      services: defaultServices(),
      dictionary: defaultDictionary(),
      shortcuts: defaultShortcuts(),
    }
  }
  const stored = raw as Record<string, unknown>
  const servicesRaw =
    stored.services && typeof stored.services === 'object'
      ? (stored.services as Record<string, unknown>)
      : {}
  const polishChips = normalizePolishChips(stored.polishChips)
  const next: Settings & { mtEnabled?: unknown; translateEngine?: unknown } = {
    ...DEFAULT_SETTINGS,
    ...(stored as Partial<Settings>),
    version: 2,
    sourceLang: asSourceLang(stored.sourceLang),
    targetLang: asTargetLang(stored.targetLang),
    theme: asTheme(stored.theme),
    popupWidth: asClampedInteger(
      stored.popupWidth,
      POPUP_WIDTH_MIN,
      POPUP_WIDTH_MAX,
      DEFAULT_SETTINGS.popupWidth,
    ),
    popupHeight: asClampedInteger(
      stored.popupHeight,
      POPUP_HEIGHT_MIN,
      POPUP_HEIGHT_MAX,
      DEFAULT_SETTINGS.popupHeight,
    ),
    selectionTrigger: asSelectionTrigger(stored.selectionTrigger),
    selectionContextChars: asClampedInteger(
      stored.selectionContextChars,
      SETTINGS_MIN_CONTEXT_CHARS,
      SETTINGS_MAX_CONTEXT_CHARS,
      DEFAULT_SETTINGS.selectionContextChars,
    ),
    selectionContextScope: asContextScope(stored.selectionContextScope),
    pageMode: asPageMode(stored.pageMode),
    historyEnabled: asBoolean(stored.historyEnabled, DEFAULT_SETTINGS.historyEnabled),
    historyLimit: asClampedInteger(
      stored.historyLimit,
      SETTINGS_MIN_HISTORY_LIMIT,
      SETTINGS_MAX_HISTORY_LIMIT,
      DEFAULT_SETTINGS.historyLimit,
    ),
    pageEngine: asString(stored.pageEngine),
    translateEngines: normalizeTranslateEngines(stored.translateEngines, stored.translateEngine),
    services: normalizeServices(servicesRaw, stored.mtEnabled),
    dictionary: normalizeDictionary(stored.dictionary),
    aiProviders: normalizeAiProviders(stored.aiProviders),
    glossary: normalizeGlossary(stored.glossary),
    polishChips,
    polishDirection: asString(stored.polishDirection),
    polishEggUnlocked:
      asBoolean(stored.polishEggUnlocked, DEFAULT_SETTINGS.polishEggUnlocked) || polishChips.some(isPolishEggId),
    shortcuts: normalizeShortcuts(stored.shortcuts),
    checkEngine: asString(stored.checkEngine),
    polishEngine: asString(stored.polishEngine),
  }
  delete next.mtEnabled
  delete next.translateEngine
  return next
}

export function primaryTranslateEngine(settings: Settings): string {
  return settings.translateEngines[0] || DEFAULT_TRANSLATE_ENGINE
}

export async function loadSettings(): Promise<Settings> {
  return normalizeSettings(await readLocal<unknown>(SETTINGS_KEY, DEFAULT_SETTINGS))
}

export async function saveSettings(settings: Settings): Promise<void> {
  await writeLocal(SETTINGS_KEY, normalizeSettings(settings))
}

export async function patchSettings(patch: Partial<Settings>): Promise<Settings> {
  const current = await loadSettings()
  const next = normalizeSettings({ ...current, ...patch })
  await saveSettings(next)
  return next
}

export function patchMtService(
  settings: Settings,
  id: MtServiceId,
  patch: Partial<MtServiceConfig>,
): Record<MtServiceId, MtServiceConfig> {
  return { ...settings.services, [id]: { ...settings.services[id], ...patch } }
}

export type SettingsFile = {
  version: typeof SETTINGS_FILE_VERSION
  exportedAt: number
  settings: Settings
}

export type SettingsExportOptions = {
  includeSensitive?: boolean
  password?: string
}

export type ParsedSettingsFile = {
  settings: Settings
  exportedAt: number
}

export type EncryptedSettingsFile = {
  version: typeof ENCRYPTED_SETTINGS_FILE_VERSION
  exportedAt: number
  encrypted: true
  kdf: typeof SETTINGS_KDF_NAME
  iterations: number
  salt: string
  iv: string
  data: string
}

export type OpenedSettingsFile =
  | { kind: 'plain'; file: ParsedSettingsFile }
  | { kind: 'encrypted'; file: EncryptedSettingsFile }

export function hasSensitiveSettings(settings: Settings): boolean {
  return (
    settings.aiProviders.some((provider) => provider.apiKey !== '') ||
    MT_SERVICE_IDS.some((id) => {
      const service = settings.services[id]
      return service.appId !== '' || service.secret !== '' || service.key !== ''
    })
  )
}

function urlHasEmbeddedCredentials(value: string): boolean {
  const text = value.trim()
  if (!text) return false
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return false
  }
  if (url.username !== '' || url.password !== '') return true
  for (const key of url.searchParams.keys()) {
    if (URL_CREDENTIAL_PARAMS.has(key.toLowerCase())) return true
  }
  return false
}

export function hasEmbeddedUrlCredentials(settings: Settings): boolean {
  if (settings.aiProviders.some((provider) => urlHasEmbeddedCredentials(provider.baseUrl))) return true
  return MT_SERVICE_IDS.some((id) => urlHasEmbeddedCredentials(settings.services[id].endpoint))
}

function withoutSensitiveSettings(settings: Settings): Settings {
  const services = {} as Record<MtServiceId, MtServiceConfig>
  for (const id of MT_SERVICE_IDS) {
    services[id] = { ...settings.services[id], appId: '', secret: '', key: '' }
  }
  return {
    ...settings,
    services,
    aiProviders: settings.aiProviders.map((provider) => ({ ...provider, apiKey: '' })),
  }
}

function buildSettingsFile(settings: Settings, includeSensitive: boolean, now: number): SettingsFile {
  const normalized = normalizeSettings(settings)
  return {
    version: SETTINGS_FILE_VERSION,
    exportedAt: now,
    settings: includeSensitive ? normalized : withoutSensitiveSettings(normalized),
  }
}

export async function exportSettingsFile(
  settings: Settings,
  options: SettingsExportOptions = {},
  now = Date.now(),
): Promise<string> {
  const includeSensitive = options.includeSensitive === true
  const payload = buildSettingsFile(settings, includeSensitive, now)
  if (!includeSensitive) {
    const text = JSON.stringify(payload, null, 2)
    assertSettingsFileSize(new TextEncoder().encode(text).byteLength)
    return text
  }
  const password = options.password ?? ''
  if (password.trim() === '') throw new Error('导出密钥需要先设置密码')
  if (password.trim().length < SETTINGS_MIN_PASSWORD_CHARS) {
    throw new Error(`密码至少 ${SETTINGS_MIN_PASSWORD_CHARS} 位`)
  }
  const text = JSON.stringify(await encryptSettingsFile(payload, password), null, 2)
  assertSettingsFileSize(new TextEncoder().encode(text).byteLength)
  return text
}

export function parseSettingsFile(raw: unknown): ParsedSettingsFile {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('文件内容不是羽译设置')
  }
  const payload = raw as Record<string, unknown>
  if (payload.version === undefined) {
    throw new Error('文件内容不是羽译设置')
  }
  if (payload.version !== SETTINGS_FILE_VERSION) {
    throw new Error(`设置文件版本 ${String(payload.version)} 不支持`)
  }
  const stored = payload.settings
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
    throw new Error('文件里没有 settings 对象')
  }
  if (!(SETTINGS_SHAPE_KEYS as string[]).some((key) => key in (stored as Record<string, unknown>))) {
    throw new Error('文件里没有有效的设置内容')
  }
  return {
    settings: normalizeSettings(stored),
    exportedAt: typeof payload.exportedAt === 'number' ? payload.exportedAt : 0,
  }
}

export function assertSettingsFileSize(bytes: number): void {
  if (bytes > SETTINGS_FILE_MAX_BYTES) {
    throw new Error(`设置文件不能超过 ${SETTINGS_FILE_MAX_BYTES / (1024 * 1024)} MB`)
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

async function deriveSettingsKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function encryptSettingsFile(payload: SettingsFile, password: string): Promise<EncryptedSettingsFile> {
  const salt: Uint8Array<ArrayBuffer> = crypto.getRandomValues(new Uint8Array(SETTINGS_SALT_BYTES))
  const iv: Uint8Array<ArrayBuffer> = crypto.getRandomValues(new Uint8Array(SETTINGS_IV_BYTES))
  const key = await deriveSettingsKey(password, salt, SETTINGS_KDF_ITERATIONS)
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(JSON.stringify(payload)),
  )
  return {
    version: ENCRYPTED_SETTINGS_FILE_VERSION,
    exportedAt: payload.exportedAt,
    encrypted: true,
    kdf: SETTINGS_KDF_NAME,
    iterations: SETTINGS_KDF_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(data)),
  }
}

function readEncryptedSettingsFile(payload: Record<string, unknown>): EncryptedSettingsFile {
  if (payload.version !== ENCRYPTED_SETTINGS_FILE_VERSION) {
    throw new Error(`设置文件版本 ${String(payload.version)} 不支持`)
  }
  if (payload.kdf !== SETTINGS_KDF_NAME) {
    throw new Error('不支持的加密方式')
  }
  const iterations = payload.iterations
  if (
    typeof iterations !== 'number' ||
    !Number.isInteger(iterations) ||
    iterations < SETTINGS_MIN_KDF_ITERATIONS ||
    iterations > SETTINGS_MAX_KDF_ITERATIONS
  ) {
    throw new Error('加密参数不合法')
  }
  const salt = asString(payload.salt)
  const iv = asString(payload.iv)
  const data = asString(payload.data)
  if (!salt || !iv || !data) {
    throw new Error('加密数据不完整')
  }
  if (!isValidBase64(salt) || !isValidBase64(iv) || !isValidBase64(data)) {
    throw new Error('加密参数不合法')
  }
  if (base64ToBytes(salt).length !== SETTINGS_SALT_BYTES || base64ToBytes(iv).length !== SETTINGS_IV_BYTES) {
    throw new Error('加密参数不合法')
  }
  if (data.length < SETTINGS_MIN_CIPHERTEXT_CHARS) {
    throw new Error('加密数据不完整')
  }
  if (data.length > SETTINGS_MAX_CIPHERTEXT_CHARS) {
    throw new Error('加密数据过大')
  }
  return {
    version: ENCRYPTED_SETTINGS_FILE_VERSION,
    exportedAt: typeof payload.exportedAt === 'number' ? payload.exportedAt : 0,
    encrypted: true,
    kdf: SETTINGS_KDF_NAME,
    iterations,
    salt,
    iv,
    data,
  }
}

export function openSettingsFile(raw: unknown): OpenedSettingsFile {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('文件内容不是羽译设置')
  }
  const payload = raw as Record<string, unknown>
  if (payload.encrypted === true) {
    return { kind: 'encrypted', file: readEncryptedSettingsFile(payload) }
  }
  if (payload.version === ENCRYPTED_SETTINGS_FILE_VERSION) {
    throw new Error('加密设置文件缺少 encrypted 标记')
  }
  return { kind: 'plain', file: parseSettingsFile(payload) }
}

export async function decryptSettingsFile(file: EncryptedSettingsFile, password: string): Promise<ParsedSettingsFile> {
  if (password.trim() === '') {
    throw new Error('请输入密码')
  }
  let decrypted: ArrayBuffer
  try {
    const key = await deriveSettingsKey(password, base64ToBytes(file.salt), file.iterations)
    decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(file.iv) },
      key,
      base64ToBytes(file.data),
    )
  } catch {
    throw new Error('密码错误或文件已损坏')
  }
  let payload: unknown
  try {
    payload = JSON.parse(new TextDecoder().decode(decrypted)) as unknown
  } catch {
    throw new Error('文件已损坏')
  }
  return parseSettingsFile(payload)
}
