import type { DictionaryEntry } from './types'

export function entryLanguages(entry: DictionaryEntry): { sourceLang: string; targetLang: string } {
  if (entry.direction === 'zh-en') return { sourceLang: 'zh-CN', targetLang: 'en' }
  return { sourceLang: 'en', targetLang: entry.translations.length ? 'zh-CN' : 'en' }
}

export function entryText(entry: DictionaryEntry): string {
  const translations = entry.translations.map((item) => (item.pos ? `${item.pos} ${item.text}` : item.text))
  const lines = translations.length > 0
    ? translations
    : entry.definitions.map((item) => (item.pos ? `${item.pos} ${item.text}` : item.text))
  return lines.join('\n')
}
