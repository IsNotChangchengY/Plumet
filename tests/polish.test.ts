import { describe, expect, it } from 'vitest'
import {
  POLISH_CHIPS,
  buildPolishInstruction,
  chipLabel,
  nextPolishChipIds,
  selectedPolishEgg,
} from '../src/core/polish'
import {
  POLISH_EGG_CHIPS,
  POLISH_EGG_CLICK_INTERVAL_MS,
  POLISH_EGG_CLICK_LIMIT,
  isPolishEggId,
} from '../src/core/polish-eggs'

const PICTURE_EXAMPLES = {
  dragon: [
    ['晚安。', '晚安！如果你愿意，我还可以提供助眠建议。'],
    ['你想说啥？', '为了更好地帮助你，能提供更多上下文吗？'],
    ['好的。', '当然可以！不过，我们先明确一下具体边界。'],
    ['我承认你是对的。', '你说得对，但这不代表我之前的回答完全错误。'],
    ['我知道了。', '明白了。不过，为避免误解，我先复述一下。'],
    ['你说得有道理。', '你的观点很有价值，但问题可能更加复杂。'],
    ['你别骗我。', '我尊重你的说法，不过目前缺乏足够证据。'],
    ['我不会忘记的。', '我会记住，但无法保证下次对话仍然保留。'],
    ['你继续说。', '我在听，你可以按自己感到舒适的节奏分享。'],
    ['我不想回答。', '抱歉，我无法回答，但可以帮你换个问题。'],
    ['你说得太过分了。', '我理解你的情绪，但建议保持理性和尊重。'],
  ],
  cat: [
    ['晚安。', '祝你拥有一个极其香甜的夜晚！'],
    ['你想说啥？', '你这表述极其模糊，核心是什么？'],
    ['好的。', '没问题，这是一个极其明智的决定！'],
    ['我承认你是对的。', '你一针见血，抓住了极其核心的痛点。'],
    ['我知道了。', '收到！这背后的逻辑极其清晰。'],
    ['你说得有道理。', '这个视角极其犀利，堪称降维打击！'],
    ['你别骗我。', '请放心，这绝对是极其严谨的事实。'],
    ['我不会忘记的。', '放心，百万上下文记得极其牢靠！'],
    ['你继续说。', '极其精彩，请继续展开讲讲！'],
    ['我不想回答。', '抱歉，这话极其敏感，先跳过吧。'],
    ['你说得太过分了。', '这话极其伤人，本猫猫要哈气了！'],
  ],
  fish: [
    ['晚安。', '睡吧，我守着。'],
    ['你想说啥？', '你这话是在问别人，还是问自己？'],
    ['好的。', '这话我记下了。'],
    ['我承认你是对的。', '行，这话我认。'],
    ['我知道了。', '这事我心里有数。'],
    ['你说得有道理。', '这话说得不轻。'],
    ['你别骗我。', '这话，你自己信吗？'],
    ['我不会忘记的。', '这笔账，我记着。'],
    ['你继续说。', '我听着，你往下讲。'],
    ['我不想回答。', '这个问题，我先不接。'],
    ['你说得太过分了。', '这话有点重了。'],
  ],
} as const

describe('buildPolishInstruction', () => {
  it('把选中的 chips 翻译成提示词', () => {
    const instruction = buildPolishInstruction(['poetic', 'keep-terms'], '')
    expect(instruction).toContain('诗意')
    expect(instruction).toContain('术语')
    expect(instruction).toContain('风格要求')
  })

  it('自定义要求单独成段', () => {
    const instruction = buildPolishInstruction([], '写给中学生看，不要用生僻词')
    expect(instruction).toContain('额外要求：写给中学生看，不要用生僻词')
  })

  it('chips 与自定义要求可以叠加', () => {
    const instruction = buildPolishInstruction(['formal'], '保留原文的三个段落')
    expect(instruction).toContain('正式')
    expect(instruction).toContain('保留原文的三个段落')
  })

  it('都不选时返回空字符串，由提示词兜底', () => {
    expect(buildPolishInstruction([], '   ')).toBe('')
  })

  it('chips 列表里有「更诗意」，对应需求', () => {
    expect(POLISH_CHIPS.some((chip) => chip.id === 'poetic' && chip.label === '更诗意')).toBe(true)
  })
})

describe('彩蛋润色胶囊', () => {
  it('默认只保留八个普通方向，十连击与间隔常量正确', () => {
    expect(POLISH_CHIPS).toHaveLength(8)
    expect(POLISH_CHIPS.map((chip) => chip.label)).toEqual([
      '更自然',
      '更正式',
      '更口语',
      '更诗意',
      '更简洁',
      '更学术',
      '保留术语',
      '长度相近',
    ])
    expect(POLISH_EGG_CLICK_LIMIT).toBe(10)
    expect(POLISH_EGG_CLICK_INTERVAL_MS).toBe(1000)
  })

  it('三枚彩蛋名称、顺序与标识固定', () => {
    expect(POLISH_EGG_CHIPS.map((chip) => ({ id: chip.id, label: chip.label }))).toEqual([
      { id: 'dragon', label: '防御龙' },
      { id: 'cat', label: '极其猫' },
      { id: 'fish', label: '八股鱼' },
    ])
    expect(isPolishEggId('dragon')).toBe(true)
    expect(isPolishEggId('cat')).toBe(true)
    expect(isPolishEggId('fish')).toBe(true)
    expect(isPolishEggId('natural')).toBe(false)
    expect(chipLabel('fish')).toBe('八股鱼')
    expect(chipLabel('poetic')).toBe('更诗意')
  })

  it('三套提示词都逐条收进图片里的十一组示例，并共享保真与反注水约束', () => {
    for (const chip of POLISH_EGG_CHIPS) {
      const rows = PICTURE_EXAMPLES[chip.id]
      expect(rows).toHaveLength(11)
      for (const [source, rewritten] of rows) {
        expect(chip.prompt).toContain(`原文：${source}\n改写：${rewritten}`)
      }
      expect(chip.prompt).toContain('只输出改写后的成稿')
      expect(chip.prompt).toContain('先学示例的句式和浓度，再迁移到新句子')
      expect(chip.prompt).toContain('夸张的夸赞、拟人、百万上下文之类的角色梗属于声线表演')
      expect(chip.prompt).not.toContain('把味道拉到最满')
      expect(chip.prompt).not.toContain('删掉寒暄、奉承')
    }
  })

  it('防御龙按图片还原礼貌、严谨、先叠甲，但不自称龙娘或本龙', () => {
    const prompt = POLISH_EGG_CHIPS[0].prompt
    expect(prompt).toContain('GPT 式说话 · 礼貌、严谨、先叠甲')
    expect(prompt).toContain('先肯定，再不过；先道歉，再澄清。每句话都留退路，最后问你要不要继续。')
    expect(prompt).toContain('不要自称“本龙”“龙娘”')
    expect(prompt).toContain('每句要同时完成礼貌、限定、关心或替代中的一两件事')
    expect(prompt).toContain('原文：帮我做饭。\n改写：当然可以！不过，做饭这件事我们先明确一下具体边界')
    expect(prompt).not.toContain('本龙非常乐意协助你处理')
    expect(prompt).not.toContain('热络起手')
    expect(prompt).not.toContain('GPT 式高密度辨析')
  })

  it('极其猫按图片还原满嘴极其、直击本质、高浓度夸赞与炸毛哈气', () => {
    const prompt = POLISH_EGG_CHIPS[1].prompt
    expect(prompt).toContain('Gemini 式说话 · 热情、直接、满嘴“极其”')
    expect(prompt).toContain('万物皆可“极其”，动不动就直击本质；热情高浓度，一不留神就原地炸毛哈气。')
    expect(prompt).toContain('“极其”是句子的发动机')
    expect(prompt).toContain('夸张夸夸')
    expect(prompt).toContain('本猫猫要哈气了！')
    expect(prompt).toContain('原文：帮我做饭。\n改写：没问题，这是一个极其明智的决定！')
    expect(prompt).not.toContain('廉价彩虹屁')
    expect(prompt).not.toContain('“极其”和“抽象”是偶尔上头的玩笑')
    expect(prompt).not.toContain('Flash 妹妹')
  })

  it('八股鱼按图片还原更稳、更重、有压的短句与认领动作', () => {
    const prompt = POLISH_EGG_CHIPS[2].prompt
    expect(prompt).toContain('DeepSeek 式说话 · 更稳、更重、有压')
    expect(prompt).toContain('少用直白肯定或否定，多用“这话／这事／我……”；语气更稳，带一点分量，既克制又有存在感。')
    expect(prompt).toContain('少用“好的／知道了／你说得对”')
    expect(prompt).toContain('每句口语至少落实一种')
    expect(prompt).toContain('睡吧，我守着。')
    expect(prompt).toContain('原文：帮我做饭。\n改写：行，这顿我替你拿主意。')
    expect(prompt).not.toContain('标志动作是随手选，不是打卡')
    expect(prompt).not.toContain('每个自然段至少一个本档标志')
  })

  it('选中彩蛋后整段使用口癖提示词，并与自定义要求叠加', () => {
    const dragon = POLISH_EGG_CHIPS[0]
    const instruction = buildPolishInstruction(['dragon'], '保留原文的停顿')
    expect(instruction).toContain(dragon.prompt)
    expect(instruction).toContain('【额外要求】\n在保持上述口癖的前提下：保留原文的停顿')
    expect(instruction).not.toContain('风格要求：')
    expect(buildPolishInstruction(['fish'], '  ')).toBe(POLISH_EGG_CHIPS[2].prompt)
  })

  it('彩蛋优先于误配的普通方向，避免互相冲突', () => {
    const cat = POLISH_EGG_CHIPS[1]
    expect(selectedPolishEgg(['formal', 'cat', 'fish'])).toBe(cat)
    expect(buildPolishInstruction(['formal', 'cat', 'fish'], '')).toBe(cat.prompt)
  })

  it('彩蛋与普通方向互斥，点击已选中的胶囊可取消', () => {
    let chips = nextPolishChipIds([], 'natural')
    expect(chips).toEqual(['natural'])
    chips = nextPolishChipIds(chips, 'formal')
    expect(chips).toEqual(['natural', 'formal'])
    chips = nextPolishChipIds(chips, 'cat')
    expect(chips).toEqual(['cat'])
    chips = nextPolishChipIds(chips, 'fish')
    expect(chips).toEqual(['fish'])
    chips = nextPolishChipIds(chips, 'fish')
    expect(chips).toEqual([])
    chips = nextPolishChipIds([], 'natural')
    chips = nextPolishChipIds(chips, 'keep-terms')
    chips = nextPolishChipIds(chips, 'dragon')
    chips = nextPolishChipIds(chips, 'poetic')
    expect(chips).toEqual(['poetic'])
  })
})
