export const UPDATE_CHECK_URL = 'https://api.github.com/repos/IsNotChangchengy/Plumet/releases/latest'

export const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000

export const UPDATE_CACHE_KEY = 'update.v1'

function versionParts(value: string): number[] | null {
  const core = value.trim().replace(/^v/i, '').split(/[-+]/)[0]
  if (!core) return null
  const parts = core.split('.')
  if (parts.length > 4) return null
  const numbers: number[] = []
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null
    numbers.push(Number(part))
  }
  return numbers
}

export function compareVersions(left: string, right: string): number {
  const a = versionParts(left)
  const b = versionParts(right)
  if (!a || !b) return 0
  const length = Math.max(a.length, b.length)
  for (let index = 0; index < length; index += 1) {
    const diff = (a[index] ?? 0) - (b[index] ?? 0)
    if (diff !== 0) return diff > 0 ? 1 : -1
  }
  return 0
}

export function isNewerVersion(candidate: string, current: string): boolean {
  return compareVersions(candidate, current) > 0
}