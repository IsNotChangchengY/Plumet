import { isUpdateCheckRequest, type UpdateCheckResponse } from '../core/messaging'
import { UPDATE_CACHE_KEY, UPDATE_CHECK_INTERVAL_MS, UPDATE_CHECK_URL } from '../core/updates'
import { ext } from '../core/webext'
import { readLocal, writeLocal } from '../storage/local'

type UpdateCache = {
  checkedAt: number
  latestVersion: string
  releaseUrl: string
}

const FETCH_TIMEOUT_MS = 10_000
const VERSION_PATTERN = /^\d+(\.\d+){0,3}$/

let inflight: Promise<UpdateCheckResponse> | null = null

function emptyResult(): UpdateCheckResponse {
  return { latestVersion: null, releaseUrl: null }
}

function releaseUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.hostname !== 'github.com') return null
    return url.toString()
  } catch {
    return null
  }
}

function parseCache(value: unknown): UpdateCache | null {
  if (!value || typeof value !== 'object') return null
  const record = value as { checkedAt?: unknown; latestVersion?: unknown; releaseUrl?: unknown }
  const version = typeof record.latestVersion === 'string' ? record.latestVersion : ''
  const url = releaseUrl(record.releaseUrl)
  if (typeof record.checkedAt !== 'number' || !VERSION_PATTERN.test(version) || !url) return null
  return { checkedAt: record.checkedAt, latestVersion: version, releaseUrl: url }
}

function parseRelease(value: unknown): UpdateCache | null {
  if (!value || typeof value !== 'object') return null
  const record = value as { tag_name?: unknown; html_url?: unknown }
  const tag = typeof record.tag_name === 'string' ? record.tag_name.trim().replace(/^v/i, '') : ''
  const url = releaseUrl(record.html_url)
  if (!VERSION_PATTERN.test(tag) || !url) return null
  return { checkedAt: Date.now(), latestVersion: tag, releaseUrl: url }
}

async function fetchLatest(): Promise<UpdateCache | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const response = await fetch(UPDATE_CHECK_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller.signal,
    })
    if (!response.ok) return null
    return parseRelease((await response.json()) as unknown)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function readCache(): Promise<UpdateCache | null> {
  try {
    return parseCache(await readLocal<unknown>(UPDATE_CACHE_KEY, null))
  } catch {
    return null
  }
}

function resultOf(cache: UpdateCache): UpdateCheckResponse {
  return { latestVersion: cache.latestVersion, releaseUrl: cache.releaseUrl }
}

async function check(): Promise<UpdateCheckResponse> {
  const cache = await readCache()
  if (cache && Date.now() - cache.checkedAt < UPDATE_CHECK_INTERVAL_MS) return resultOf(cache)
  const latest = await fetchLatest()
  if (!latest) return cache ? resultOf(cache) : emptyResult()
  await writeLocal(UPDATE_CACHE_KEY, latest).catch(() => undefined)
  return resultOf(latest)
}

function checkOnce(): Promise<UpdateCheckResponse> {
  if (!inflight) {
    inflight = check().finally(() => {
      inflight = null
    })
  }
  return inflight
}

export function setupUpdateRouter(): void {
  const api = ext()
  if (!api) return
  api.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    if (!isUpdateCheckRequest(message)) return false
    void checkOnce()
      .then(sendResponse)
      .catch(() => sendResponse(emptyResult()))
      .catch(() => undefined)
    return true
  })
}