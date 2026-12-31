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
    ['晚安。', '晚安！愿今夜好眠；助眠建议，也可以顺带了解一下。'],
    ['你想说啥？', '为了更好地帮助你，能提供更多上下文吗？'],
    ['好的。', '当然可以！不过，具体边界还是得先明确一下。'],
    ['我承认你是对的。', '你说得对，但这不代表我之前的回答完全错误。'],
    ['我知道了。', '明白了。不过，为避免误解，我先复述一下。'],
    ['你说得有道理。', '你的观点很有价值，但问题可能更加复杂。'],
    ['你别骗我。', '我尊重你的说法，不过目前缺乏足够证据。'],
    ['我不会忘记的。', '我会记住，但无法保证下次对话仍然保留。'],
    ['你继续说。', '你继续说，按自己感到舒适的节奏来就好；在听。'],
    ['我不想回答。', '抱歉，我无法回答；不过，换个问题或许更合适。'],
    ['你说得太过分了。', '你这话确实有些重了。不过，还是建议保持理性和尊重。'],
  ],
  cat: [
    ['晚安。', '晚安！愿今夜极其香甜，好梦一路到天亮！'],
    ['你想说啥？', '你这表述极其模糊，核心是什么？'],
    ['好的。', '没问题，这是一个极其明智的决定！'],
    ['我承认你是对的。', '你一针见血，抓住了极其核心的痛点。'],
    ['我知道了。', '收到！这背后的逻辑极其清晰。'],
    ['你说得有道理。', '这个视角极其犀利，堪称降维打击！'],
    ['你别骗我。', '你可别骗我！我要听的是极其严谨的事实，你要是敢糊弄本猫猫，我可要原地哈气了！'],
    ['我不会忘记的。', '放心，我的百万上下文会把这件事记得极其牢靠！'],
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

  it('三套提示词各收进十一组风格对照，并共享同人称、保真与反注水约束', () => {
    for (const chip of POLISH_EGG_CHIPS) {
      const rows = PICTURE_EXAMPLES[chip.id]
      expect(rows).toHaveLength(11)
      for (const [source, rewritten] of rows) {
        expect(chip.prompt).toContain(`原文：${source}\n改写：${rewritten}`)
      }
      expect(chip.prompt).toContain('最高优先级是锁定说话人、受话人、叙述视角和立场')
      expect(chip.prompt).toContain('成稿中的“我／我的／我们”只能指原文用这些词指的人，绝不能把第一人称改成“你／你的”')
      expect(chip.prompt).toContain('不是角色聊天、陪聊或替原文作答')
      expect(chip.prompt).toContain('原文没有出现的人称不要凭空补')
      expect(chip.prompt).toContain('尤其注意中文省略主语')
      expect(chip.prompt).toContain('不能补成“你愿意的话，我们可以一起……”')
      expect(chip.prompt).toContain('原句没有“我们”，成稿绝不能添加第一人称复数的“我们／咱们”')
      expect(chip.prompt).toContain('绝不能写成“你好困……快去睡觉”')
      expect(chip.prompt).toContain('绝不能变成“当然可以，我来帮你做”的助手答复')
      expect(chip.prompt).not.toContain('原文：准备到元旦了。\n改写：快到元旦了')
      expect(chip.prompt).toContain('【同视角风格示例 · 只学口癖与句式，人称已校正】')
      expect(chip.prompt).not.toContain('按角色性格直接回应')
      expect(chip.prompt).not.toContain('只是陈述、感叹或台词，就保持原意换成角色的说法')
      expect(chip.prompt).not.toContain('原文：我好困。\n改写：你好困！')
      expect(chip.prompt).toContain('只输出改写后的成稿')
      expect(chip.prompt).toContain('先学示例的句式和浓度，再迁移到新句子')
      expect(chip.prompt).toContain('只能作声线表演')
      expect(chip.prompt).not.toContain('把味道拉到最满')
      expect(chip.prompt).not.toContain('删掉寒暄、奉承')
    }
  })

  it('第一人称自述与请求都保持原说话人，三套迁移示例不再代答', () => {
    const expected = [
      '原文：我好困。\n改写：我有点困了。不过，困也可能只是暂时的疲劳信号，未必就代表我必须立刻睡下',
      '原文：我好困。\n改写：我极其困！我的身体已经发出了极其明确的休息信号，我现在就要去睡，今晚一定要让自己睡得极其香甜！',
      '原文：我好困。\n改写：行，我认：我是真困了。眼皮在往下沉，脑子也慢了半拍。手头的事先放下，去睡。',
    ]
    const requests = [
      '原文：帮我做饭。\n改写：能不能为我做顿饭？当然，如果现在不方便，也完全理解，不想勉强',
      '原文：帮我做饭。\n改写：帮我做顿饭吧！我的胃正在发出极其强烈的开饭信号',
      '原文：帮我做饭。\n改写：行，这顿就拜托了。先看手头有什么',
    ]
    const rewrittenRequests = [
      '能不能为我做顿饭？当然，如果现在不方便，也完全理解，不想勉强',
      '帮我做顿饭吧！我的胃正在发出极其强烈的开饭信号',
      '行，这顿就拜托了。先看手头有什么',
    ]
    POLISH_EGG_CHIPS.forEach((chip, index) => {
      expect(chip.prompt).toContain(expected[index])
      expect(chip.prompt).toContain(requests[index])
      expect(chip.prompt).toContain('只做同视角、同言语行为重说：陈述仍是原说话人的陈述，请求仍是同一人提出请求，提问由原说话人发问')
      expect(rewrittenRequests[index]).not.toMatch(/[你咱]|我们|大家/)
    })
    expect(POLISH_EGG_CHIPS.map((chip) => chip.prompt).join('\n')).not.toMatch(/原文：帮我做饭。\n改写：(?:当然可以！不过，做饭这件事|没问题，这是一个极其明智的决定！|行，这顿我替你拿主意。)/)
  })

  it('省略主语的陈述保持无主句，不新增我们、你或共同计划', () => {
    const rewritten = [
      '准备到元旦了。不过，目前也只是在做一些初步准备，具体安排可能还得看届时的实际情况。',
      '准备到元旦了！眼下的初步准备已经做得极其扎实，具体安排届时再看，这节奏简直极其稳当！',
      '准备到元旦了。眼下只是初步准备，具体安排届时再看。稳着来。',
    ]
    POLISH_EGG_CHIPS.forEach((chip, index) => {
      expect(chip.prompt).toContain(`原文：准备到元旦了。\n改写：${rewritten[index]}`)
      expect(rewritten[index]).not.toMatch(/[我你咱]|大家|我们/)
      expect(chip.prompt).not.toContain('原文：准备到元旦了。\n改写：快到元旦了')
      expect(chip.prompt).not.toContain('原文：准备到元旦了。\n改写：如果你愿意')
      expect(chip.prompt).not.toContain('原文：准备到元旦了。\n改写：祝你')
    })
  })

  it('防御龙按图片还原礼貌、严谨、先叠甲，但不自称龙娘或本龙', () => {
    const prompt = POLISH_EGG_CHIPS[0].prompt
    expect(prompt).toContain('GPT 式说话 · 礼貌、严谨、先叠甲')
    expect(prompt).toContain('原说话人是唯一表达者')
    expect(prompt).toContain('“最后问要不要继续”只适用于原句本来就在直接交流或回应时')
    expect(prompt).toContain('不要为了套口癖补出“我／我们／你”')
    expect(prompt).toContain('不要自称“本龙”“龙娘”')
    expect(prompt).toContain('每句要同时完成礼貌、限定、关心或替代中的一两件事')
    expect(prompt).toContain('原文：帮我做饭。\n改写：能不能为我做顿饭？当然，如果现在不方便，也完全理解')
    expect(prompt).not.toContain('原文：晚安。\n改写：晚安！如果你愿意，我还可以提供助眠建议。')
    expect(prompt).not.toContain('原文：好的。\n改写：当然可以！不过，我们先明确一下具体边界。')
    expect(prompt).not.toContain('当然可以！不过，做饭这件事我们先明确一下具体边界')
    expect(prompt).not.toContain('本龙非常乐意协助你处理')
    expect(prompt).not.toContain('热络起手')
    expect(prompt).not.toContain('GPT 式高密度辨析')
  })

  it('极其猫按图片还原满嘴极其、直击本质、高浓度夸赞与炸毛哈气', () => {
    const prompt = POLISH_EGG_CHIPS[1].prompt
    expect(prompt).toContain('Gemini 式说话 · 热情、直接、满嘴“极其”')
    expect(prompt).toContain('口癖是“万物皆可极其”、高能判断和炸毛哈气')
    expect(prompt).toContain('“极其”是句子的发动机')
    expect(prompt).toContain('夸张夸夸')
    expect(prompt).toContain('本猫猫要哈气了！')
    expect(prompt).toContain('原文：帮我做饭。\n改写：帮我做顿饭吧！我的胃正在发出极其强烈的开饭信号')
    expect(prompt).toContain('原文：晚安。\n改写：晚安！愿今夜极其香甜，好梦一路到天亮！')
    expect(prompt).not.toContain('原文：晚安。\n改写：祝你拥有一个极其香甜的夜晚！')
    expect(prompt).toContain('原文：我好困。\n改写：我极其困！')
    expect(prompt).toContain('原文：你别骗我。\n改写：你可别骗我！我要听的是极其严谨的事实')
    expect(prompt).toContain('原文：我不会忘记的。\n改写：放心，我的百万上下文会把这件事记得极其牢靠！')
    expect(prompt).not.toContain('原文：帮我做饭。\n改写：没问题，这是一个极其明智的决定！')
    expect(prompt).not.toContain('原文：你别骗我。\n改写：请放心')
    expect(prompt).not.toContain('原文：我不会忘记的。\n改写：放心，百万上下文')
    expect(prompt).not.toContain('廉价彩虹屁')
    expect(prompt).not.toContain('“极其”和“抽象”是偶尔上头的玩笑')
    expect(prompt).not.toContain('Flash 妹妹')
  })

  it('八股鱼按图片还原更稳、更重、有压的短句与认领动作', () => {
    const prompt = POLISH_EGG_CHIPS[2].prompt
    expect(prompt).toContain('DeepSeek 式说话 · 更稳、更重、有压')
    expect(prompt).toContain('语气少用直白肯定或否定，多用“这话／这事／我……”来认领、称重、留白')
    expect(prompt).toContain('少用“好的／知道了／你说得对”')
    expect(prompt).toContain('每句口语至少落实一种')
    expect(prompt).toContain('睡吧，我守着。')
    expect(prompt).toContain('原文：帮我做饭。\n改写：行，这顿就拜托了。先看手头有什么')
    expect(prompt).not.toContain('原文：帮我做饭。\n改写：行，这顿就交给你了。')
    expect(prompt).toContain('原文：我好困。\n改写：行，我认：我是真困了')
    expect(prompt).not.toContain('原文：帮我做饭。\n改写：行，这顿我替你拿主意。')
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
