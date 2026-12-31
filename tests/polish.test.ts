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
    ['晚安。', '晚安。值此休整之际，谨致以诚挚问候：愿今夜睡眠质量总体稳定、身心状态得到充分恢复；就寝安排可结合实际情况稳妥把握，助眠事项亦可按需进一步了解。'],
    ['你想说啥？', '为更准确地回应您的关切，烦请进一步明确具体所指，并补充必要的背景信息，以便据此作出更具针对性的说明。'],
    ['好的。', '当然可以。不过，为确保后续衔接更为稳妥，相关事项的适用范围、前提条件与执行边界仍宜先行厘清。'],
    ['我承认你是对的。', '您所指出的问题确有其依据，我对此予以认可；不过，这并不代表我此前的判断与表述全然失当，相关结论仍宜结合具体语境加以审视。'],
    ['我知道了。', '已收悉。不过，为确保理解准确、衔接稳妥，我谨就相关事项先作必要复述。'],
    ['你说得有道理。', '您所述内容具有一定合理性；不过，相关问题可能涉及更为复杂的条件与因素，仍有待结合实际情况作进一步评估。'],
    ['你别骗我。', '我尊重您的说法，也理解相关表述的分量；不过，就目前所掌握的依据而言，尚不足以支持作出确定判断，仍宜保持审慎。'],
    ['我不会忘记的。', '我理解这件事的重要性，相关事项我会予以记取；不过，记忆的持久性与后续调取仍受实际条件限制，尚无法作出无条件保证。'],
    ['你继续说。', '您可继续按自身适宜的表达节奏展开，相关意见我谨认真听取。'],
    ['我不想回答。', '抱歉，此节我不便作出回应；不过，相关话题或许仍有其他更为适宜的问题可供探讨。'],
    ['你说得太过分了。', '我理解您当下的情绪表达；不过，您刚才的措辞确实有失妥当，即便意见存在分歧，仍建议在理性、克制与相互尊重的基础上继续沟通。'],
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
      '原文：我好困。\n改写：我目前处于较为明显的困倦状态，专注度与精力可能有所下降',
      '原文：我好困。\n改写：我极其困！我的身体已经发出了极其明确的休息信号，我现在就要去睡，今晚一定要让自己睡得极其香甜！',
      '原文：我好困。\n改写：行，我认：我是真困了。眼皮在往下沉，脑子也慢了半拍。手头的事先放下，去睡。',
    ]
    const requests = [
      '原文：帮我做饭。\n改写：关于用餐安排，想在此提出一个不情之请：能否为我做顿饭',
      '原文：帮我做饭。\n改写：帮我做顿饭吧！我的胃正在发出极其强烈的开饭信号',
      '原文：帮我做饭。\n改写：行，这顿就拜托了。先看手头有什么',
    ]
    const rewrittenRequests = [
      '关于用餐安排，想在此提出一个不情之请：能否为我做顿饭？当然，我充分理解时间、精力与现有条件都可能构成实际约束',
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
      '元旦临近，相关准备工作目前仍处于初步推进阶段。总体来看，现阶段宜保持审慎节奏，具体进度与后续事项尚需结合届时实际情况开展动态评估与校准，分阶段稳妥推进，并可保留必要的调整余地，避免过早形成刚性预期。',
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

  it('防御龙把礼貌叠甲升格为高浓度官方辞令，仍只写原说话人且不凭空加“您”', () => {
    const prompt = POLISH_EGG_CHIPS[0].prompt
    expect(prompt).toContain('GPT 式说话 · 礼貌、严谨、先叠甲，满级官方辞令')
    expect(prompt).toContain('原说话人是唯一表达者')
    expect(prompt).toContain('语气极周正、措辞极隆重、关怀极周全，但承诺极克制')
    expect(prompt).toContain('旧版轻量浓度，不够味')
    expect(prompt).toContain('基于实时实际情况进行动态评估与校准')
    expect(prompt).toContain('采用分阶段、可迭代、可回滚的推进方式')
    expect(prompt).toContain('保持稳健节奏与风险可控，避免一次性过度承诺')
    expect(prompt).toContain('把祝福和判断写成体面的指标与态势')
    expect(prompt).toContain('把退路写成风险管理')
    expect(prompt).toContain('约三到五句、九十字到一百八十字')
    expect(prompt).toContain('不论长短，这一声线都优先于通用长度默认，不能退回日常口语的客气话')
    expect(prompt).toContain('短也要短得郑重，长要长得有礼有节')
    expect(prompt).toContain('不主动加标题、编号、粗体、列表、发文字号或落款')
    expect(prompt).toContain('原文有“你”时可以在不改变指称的前提下提升为正式的“您”')
    expect(prompt).toContain('不要为了套口癖补出“我／我们／你”')
    expect(prompt).toContain('绝不能补“你／您／你们”')
    expect(prompt).toContain('也不能把原文的祝福或陈述改写成“收到您的祝福，感谢”“向您致以”之类回礼、答复或客服回执')
    expect(prompt).toContain('不要自称“本龙”“龙娘”')
    expect(prompt).toContain('【高浓度目标示例 · 只学正式辞令、密度与防御节奏，人称已按原文锁定】')
    expect(prompt).toContain('原文：新年快乐。\n改写：值此新年之际，谨致以诚挚问候：愿新的一年各项事务总体顺遂、关键目标稳步达成、系统运行保持稳定。')
    expect(prompt).toContain('关于具体规划与执行节奏，建议基于实时实际情况进行动态评估与校准，采用分阶段、可迭代、可回滚的推进方式，保持稳健节奏与风险可控，避免一次性过度承诺。新年快乐，万事顺遂！')
    expect(prompt).not.toContain('原文：新年快乐。\n改写：新年快乐！愿新的一年一切顺遂')
    expect(prompt).not.toContain('原文：新年快乐。\n改写：收到')
    expect(prompt).not.toContain('原文：帮我做饭。\n改写：当然可以')
    expect(prompt).not.toContain('本龙非常乐意协助你处理')
    expect(prompt).not.toContain('热络起手')
    expect(prompt).not.toContain('GPT 式高密度辨析')
  })

  it('防御龙三套同人称迁移示例达到高浓度辞令，且人称不漂移', () => {
    const prompt = POLISH_EGG_CHIPS[0].prompt
    const transferStart = prompt.indexOf('【高浓度目标示例')
    expect(transferStart).toBeGreaterThan(0)
    const transfer = prompt.slice(transferStart)
    expect(transfer).toContain('原文：新年快乐。\n改写：值此新年之际，谨致以诚挚问候')
    expect(transfer).toContain('建议基于实时实际情况进行动态评估与校准')
    expect(transfer).toContain('原文：帮我做饭。\n改写：关于用餐安排，想在此提出一个不情之请：能否为我做顿饭？')
    expect(transfer).toContain('若当前条件尚不充分，亦可采用更省事的替代方案')
    expect(transfer).toContain('原文：我好困。\n改写：我目前处于较为明显的困倦状态')
    expect(transfer).toContain('再决定是否休息，避免仅凭一时感受勉强透支')
    expect(transfer).toContain('原文：准备到元旦了。\n改写：元旦临近，相关准备工作目前仍处于初步推进阶段')
    expect(transfer).toContain('避免过早形成刚性预期')
    expect(transfer).not.toMatch(/[你您妳咱]|我们|大家/)
    expect(transfer).not.toContain('收到您的祝福')
    expect(transfer).not.toContain('当然可以，我来帮你做')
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
