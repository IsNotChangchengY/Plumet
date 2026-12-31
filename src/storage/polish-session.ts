import { isPolishEggId } from '../core/polish-eggs'
import { readSession, writeSession } from './local'

export const MAX_POLISH_CHIPS = 50

export type PolishSessionState = {
  polishChips: string[]
  polishDirection: string
  polishEggUnlocked: boolean
}

const POLISH_SESSION_KEY = 'polish.session.v1'

let pending: Promise<void> = Promise.resolve()

export function defaultPolishSession(): PolishSessionState {
  return { polishChips: [], polishDirection: '', polishEggUnlocked: false }
}

function normalizePolishChips(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const chips: string[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    const id = typeof item === 'string' ? item.trim() : ''
    if (!id || seen.has(id)) continue
    seen.add(id)
    chips.push(id)
    if (chips.length >= MAX_POLISH_CHIPS) break
  }
  return chips
}

export function normalizePolishSession(raw: unknown): PolishSessionState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaultPolishSession()
  const stored = raw as Record<string, unknown>
  const polishChips = normalizePolishChips(stored.polishChips)
  return {
    polishChips,
    polishDirection: typeof stored.polishDirection === 'string' ? stored.polishDirection : '',
    polishEggUnlocked: stored.polishEggUnlocked === true || polishChips.some(isPolishEggId),
  }
}

export async function loadPolishSession(): Promise<PolishSessionState> {
  return normalizePolishSession(await readSession<unknown>(POLISH_SESSION_KEY, null))
}

export function patchPolishSession(patch: Partial<PolishSessionState>): Promise<PolishSessionState> {
  const run = pending.then(async () => {
    const current = await loadPolishSession()
    const next = normalizePolishSession({ ...current, ...patch })
    await writeSession(POLISH_SESSION_KEY, next)
    return next
  })
  pending = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}