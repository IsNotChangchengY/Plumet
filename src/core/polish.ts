import { POLISH_EGG_CHIPS, polishEggChip } from './polish-eggs'
import type { PolishEggChip } from './polish-eggs'

export type PolishChip = {
  id: string
  label: string
  prompt: string
}

export const POLISH_CHIPS: PolishChip[] = [
  { id: 'natural', label: '更自然', prompt: '让表达更自然流畅，像母语者写的' },
  { id: 'formal', label: '更正式', prompt: '改成正式书面语' },
  { id: 'casual', label: '更口语', prompt: '改成自然的口语表达' },
  { id: 'poetic', label: '更诗意', prompt: '让语言更有诗意、更有画面感' },
  { id: 'concise', label: '更简洁', prompt: '精简冗余，让句子更短更有力' },
  { id: 'academic', label: '更学术', prompt: '改成学术写作风格，术语准确' },
  { id: 'keep-terms', label: '保留术语', prompt: '专业术语与专有名词保持原样' },
  { id: 'keep-length', label: '长度相近', prompt: '尽量保持与原文字数接近' },
]

export function chipLabel(id: string): string {
  return POLISH_CHIPS.find((chip) => chip.id === id)?.label ?? polishEggChip(id)?.label ?? id
}

export function selectedPolishEgg(chipIds: string[]): PolishEggChip | undefined {
  return POLISH_EGG_CHIPS.find((chip) => chipIds.includes(chip.id))
}

export function nextPolishChipIds(chipIds: string[], id: string): string[] {
  if (chipIds.includes(id)) return chipIds.filter((item) => item !== id)
  if (polishEggChip(id)) return [id]
  return [...chipIds.filter((item) => !polishEggChip(item)), id]
}

export function buildPolishInstruction(chipIds: string[], custom: string): string {
  const egg = selectedPolishEgg(chipIds)
  if (egg) {
    const parts = [egg.prompt]
    if (custom.trim()) parts.push(`【额外要求】\n在保持上述口癖的前提下：${custom.trim()}`)
    return parts.join('\n\n')
  }
  const prompts = chipIds
    .map((id) => POLISH_CHIPS.find((chip) => chip.id === id)?.prompt)
    .filter((prompt): prompt is string => Boolean(prompt))
  const parts: string[] = []
  if (prompts.length > 0) parts.push(`风格要求：${prompts.join('；')}。`)
  if (custom.trim()) parts.push(`额外要求：${custom.trim()}`)
  return parts.join('\n')
}
