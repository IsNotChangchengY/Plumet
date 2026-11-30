import { ext } from '../core/webext'

function optionsUrl(hash?: string): string {
  const suffix = hash ? `#${hash}` : ''
  const api = ext()
  if (api) return api.runtime.getURL(`options/index.html${suffix}`)
  return `/options/index.html${suffix}`
}

export function openOptions(hash?: string): void {
  const api = ext()
  if (api) {
    void api.tabs.create({ url: optionsUrl(hash) })
    return
  }
  window.open(optionsUrl(hash), '_blank')
}

export function openLearning(): void {
  const api = ext()
  if (api) {
    void api.tabs.create({ url: api.runtime.getURL('learning/index.html') })
    return
  }
  window.open('/learning/index.html', '_blank')
}
