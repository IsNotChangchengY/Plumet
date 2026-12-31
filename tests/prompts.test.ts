import { describe, expect, it } from 'vitest'
import { buildPolishInstruction } from '../src/core/polish'
import { buildBatchMessages, buildPolishMessages, buildSingleMessages } from '../src/core/providers/ai/prompts'

const langs = { sourceLang: 'auto', targetLang: 'zh-CN' }

describe('buildSingleMessages', () => {
  it('上下文块排在原文之前', () => {
    const messages = buildSingleMessages({ ...langs, text: 'Hello world', context: '页面标题：示例\n段落上下文：前面 后面' })
    expect(messages).toHaveLength(2)
    const user = messages[1].content
    expect(user).toContain('【页面上下文，仅用于理解】')
    expect(user).toContain('前面 后面')
    expect(user.indexOf('【页面上下文，仅用于理解】')).toBeLessThan(user.indexOf('【原文】'))
    expect(user).toContain('【原文】\nHello world')
  })

  it('没有上下文时不出现上下文块', () => {
    const user = buildSingleMessages({ ...langs, text: 'Hello world' })[1].content
    expect(user).not.toContain('【页面上下文')
  })

  it('空白上下文视为没有', () => {
    const user = buildSingleMessages({ ...langs, text: 'Hello world', context: '   ' })[1].content
    expect(user).not.toContain('【页面上下文')
  })

  it('系统提示要求用上下文消除歧义而不是只参考语气', () => {
    const system = buildSingleMessages({ ...langs, text: 'Hello world' })[0].content
    expect(system).toContain('消除歧义')
    expect(system).toContain('只翻译【原文】')
    expect(system).toContain('不要把上下文里的标题、域名与句子写进译文')
  })

  it('系统提示要求原样保留编号标记', () => {
    const system = buildSingleMessages({ ...langs, text: 'Hello <y0>world</y0>' })[0].content
    expect(system).toContain('形如 <y0>…</y0> 的编号标记必须原样保留')
    expect(system).toContain('不要翻译、删除或改写标记本身')
  })
})

describe('buildBatchMessages', () => {
  it('批量上下文同样只用于理解', () => {
    const messages = buildBatchMessages({ ...langs, segments: ['one', 'two'], context: '页面标题：示例' })
    const user = messages[1].content
    expect(user).toContain('【页面上下文，仅用于理解】')
    expect(user.indexOf('【页面上下文，仅用于理解】')).toBeLessThan(user.indexOf('【输入】'))
    expect(messages[0].content).toContain('不要写进任何一段译文')
  })

  it('批次里保留原有 JSON 输入格式', () => {
    const user = buildBatchMessages({ ...langs, segments: ['one', 'two'] })[1].content
    expect(user).toContain('{"texts":["one","two"]}')
  })

  it('批量系统提示同样要求保留编号标记', () => {
    const system = buildBatchMessages({ ...langs, segments: ['one'] })[0].content
    expect(system).toContain('编号标记必须原样保留')
  })
})

describe('buildPolishMessages', () => {
  it('普通润色保持通用润色师系统提示与方向块', () => {
    const messages = buildPolishMessages({ text: '这个设计很好。', instruction: '更自然一点' })
    expect(messages[0].content).toContain('你是一名写作润色师')
    expect(messages[1]).toEqual({ role: 'user', content: '【润色方向】\n更自然一点\n\n【原文】\n这个设计很好。' })
  })

  it('彩蛋润色把完整口癖提示词放进 system，把原文单独放进 user', () => {
    const instruction = buildPolishInstruction(['fish'], '保留原文的停顿')
    const messages = buildPolishMessages({ text: '今天有点累。', instruction, egg: 'fish' })
    expect(messages).toHaveLength(2)
    expect(messages[0].role).toBe('system')
    expect(messages[0].content).toContain('DeepSeek 式说话 · 更稳、更重、有压')
    expect(messages[0].content).toContain('最高优先级是锁定说话人、受话人、叙述视角和立场')
    expect(messages[0].content).toContain('原文没有出现的人称不要凭空补')
    expect(messages[0].content).toContain('原文：我好困。\n改写：行，我认：我是真困了')
    expect(messages[0].content).toContain('原文：准备到元旦了。\n改写：准备到元旦了。眼下只是初步准备')
    expect(messages[0].content).toContain('只输出改写后的成稿')
    expect(messages[0].content).toContain('先学示例的句式和浓度，再迁移到新句子')
    expect(messages[0].content).toContain('原文：好的。\n改写：这话我记下了。')
    expect(messages[0].content).toContain('在保持上述口癖的前提下：保留原文的停顿')
    expect(messages[0].content).not.toContain('你是一名写作润色师')
    expect(messages[1]).toEqual({ role: 'user', content: '【原文】\n今天有点累。' })
  })

  it('彩蛋标识存在但未传指令时回退到内置口癖提示词', () => {
    const messages = buildPolishMessages({ text: '原文', instruction: '   ', egg: 'dragon' })
    expect(messages[0].content).toContain('GPT 式说话 · 礼貌、严谨、先叠甲，满级官方辞令')
    expect(messages[0].content).toContain('不要自称“本龙”“龙娘”')
    expect(messages[0].content).toContain('原文：晚安。\n改写：晚安。值此休整之际，谨致以诚挚问候：愿今夜睡眠质量总体稳定、身心状态得到充分恢复')
    expect(messages[0].content).toContain('原文：新年快乐。\n改写：值此新年之际，谨致以诚挚问候：愿新的一年各项事务总体顺遂、关键目标稳步达成、系统运行保持稳定。')
    expect(messages[1].content).toBe('【原文】\n原文')
  })
})
