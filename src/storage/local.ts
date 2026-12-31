import { ext } from '../core/webext'

const memory = new Map<string, unknown>()

const sessionMemory = new Map<string, unknown>()

function storage() {
  return ext()?.storage?.local ?? null
}

function sessionStorage() {
  return ext()?.storage?.session ?? null
}

export async function readLocal<T>(key: string, fallback: T): Promise<T> {
  const area = storage()
  if (!area) {
    return (memory.has(key) ? (memory.get(key) as T) : fallback) ?? fallback
  }
  const bag = await area.get(key)
  const value = bag[key]
  if (value === undefined || value === null) return fallback
  return value as T
}

export async function writeLocal(key: string, value: unknown): Promise<void> {
  const area = storage()
  if (!area) {
    memory.set(key, value)
    return
  }
  await area.set({ [key]: value })
}

export async function removeLocal(key: string): Promise<void> {
  const area = storage()
  if (!area) {
    memory.delete(key)
    return
  }
  await area.remove(key)
}

export async function clearLocal(): Promise<void> {
  const area = storage()
  if (!area) {
    memory.clear()
    return
  }
  await area.clear()
}

export async function readSession<T>(key: string, fallback: T): Promise<T> {
  const area = sessionStorage()
  if (!area) {
    return (sessionMemory.has(key) ? (sessionMemory.get(key) as T) : fallback) ?? fallback
  }
  const bag = await area.get(key)
  const value = bag[key]
  if (value === undefined || value === null) return fallback
  return value as T
}

export async function writeSession(key: string, value: unknown): Promise<void> {
  const area = sessionStorage()
  if (!area) {
    sessionMemory.set(key, value)
    return
  }
  await area.set({ [key]: value })
}

export async function clearSession(): Promise<void> {
  const area = sessionStorage()
  if (!area) {
    sessionMemory.clear()
    return
  }
  await area.clear()
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}
