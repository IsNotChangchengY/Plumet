import { AppError } from '../../errors'
import type { AiProviderConfig } from '../../../storage/settings'
import { chatStream } from './client'
import { buildPolishMessages, buildPolishRepairMessages } from './prompts'
import type { PolishEggId } from '../../polish-eggs'

const PERSON_ADDITIONS = [
  {
    pattern: /我们|咱们|咱俩/,
    reason: (hit: string) => `原文没有把说话人和别人写成共同主体，成稿却出现“${hit}”，新增了第一人称复数。`,
  },
  {
    pattern: /你|您|妳/,
    reason: (hit: string) => `原文没有“你／您”这样的第二人称，成稿却出现“${hit}”，把原说话人写成了在对别人说话或回应。`,
  },
  {
    pattern: /大家/,
    reason: (hit: string) => `原文没有“大家”，成稿却出现“${hit}”，凭空把其他人拉进了原话。`,
  },
]

export function eggPersonDrift(source: string, result: string): string | null {
  const problems: string[] = []
  for (const rule of PERSON_ADDITIONS) {
    if (rule.pattern.test(source)) continue
    const hit = result.match(rule.pattern)?.[0]
    if (hit) problems.push(rule.reason(hit))
  }
  return problems.length > 0 ? problems.join('') : null
}

export async function runPolish(
  config: AiProviderConfig,
  input: { text: string; instruction: string; egg?: PolishEggId },
  onDelta: ((delta: string) => void) | undefined,
  signal?: AbortSignal,
): Promise<string> {
  if (!input.egg) {
    const raw = await chatStream(config, buildPolishMessages(input), onDelta, signal)
    const polished = raw.trim()
    if (!polished) throw new AppError('parse', 'AI 没有返回润色结果')
    return polished
  }
  const raw = await chatStream(config, buildPolishMessages(input), undefined, signal)
  const polished = raw.trim()
  if (!polished) throw new AppError('parse', 'AI 没有返回润色结果')
  const drift = eggPersonDrift(input.text, polished)
  if (!drift) {
    onDelta?.(polished)
    return polished
  }
  const repairedRaw = await chatStream(
    config,
    buildPolishRepairMessages({ ...input, problem: drift }),
    undefined,
    signal,
  )
  const repaired = repairedRaw.trim()
  if (!repaired) throw new AppError('parse', 'AI 没有返回润色结果')
  const remaining = eggPersonDrift(input.text, repaired)
  if (remaining) throw new AppError('parse', `彩蛋润色改写了人称：${remaining}请重试或换一个模型。`)
  onDelta?.(repaired)
  return repaired
}
