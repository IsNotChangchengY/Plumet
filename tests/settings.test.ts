import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SETTINGS,
  ENCRYPTED_SETTINGS_FILE_VERSION,
  MAX_AI_PROVIDERS,
  MAX_GLOSSARY_ENTRIES,
  MAX_POLISH_CHIPS,
  MAX_TRANSLATE_ENGINES,
  POPUP_WIDTH_MAX,
  SETTINGS_FILE_MAX_BYTES,
  SETTINGS_FILE_VERSION,
  SETTINGS_KDF_ITERATIONS,
  SETTINGS_MAX_CIPHERTEXT_CHARS,
  assertSettingsFileSize,
  decryptSettingsFile,
  defaultServices,
  exportSettingsFile,
  hasEmbeddedUrlCredentials,
  hasSensitiveSettings,
  normalizeSettings,
  openSettingsFile,
  parseSettingsFile,
  primaryTranslateEngine,
} from '../src/storage/settings'

describe('normalizeSettings', () => {
  it('空数据返回默认值', () => {
    const settings = normalizeSettings(undefined)
    expect(settings.version).toBe(2)
    expect(settings.services['google-free'].enabled).toBe(true)
    expect(settings.services.baidu.appId).toBe('')
    expect(settings.aiProviders).toEqual([])
    expect(settings.polishEggUnlocked).toBe(false)
  })

  it('彩蛋解锁只接受布尔值，已选彩蛋胶囊时自动视为已解锁', () => {
    expect(normalizeSettings({ polishEggUnlocked: 'yes' }).polishEggUnlocked).toBe(false)
    expect(normalizeSettings({ polishEggUnlocked: true }).polishEggUnlocked).toBe(true)
    expect(normalizeSettings({ polishChips: ['formal', 'cat'] }).polishEggUnlocked).toBe(true)
    expect(normalizeSettings({ polishChips: ['natural', 'poetic'] }).polishEggUnlocked).toBe(false)
  })

  it('v1 的 mtEnabled 迁移到 services', () => {
    const settings = normalizeSettings({
      version: 1,
      mtEnabled: { 'google-free': false, mymemory: true },
      translateEngine: 'mt:mymemory',
    })
    expect(settings.services['google-free'].enabled).toBe(false)
    expect(settings.services.mymemory.enabled).toBe(true)
    expect(settings.translateEngines).toEqual(['mt:mymemory'])
    expect('mtEnabled' in (settings as unknown as Record<string, unknown>)).toBe(false)
    expect('translateEngine' in (settings as unknown as Record<string, unknown>)).toBe(false)
  })

  it('保留已存凭证，非法字段收敛成空串', () => {
    const settings = normalizeSettings({ services: { baidu: { appId: 'app', secret: 42 } } })
    expect(settings.services.baidu.appId).toBe('app')
    expect(settings.services.baidu.secret).toBe('')
    expect(settings.services.baidu.enabled).toBe(true)
    expect(settings.services.microsoft.key).toBe('')
  })

  it('aiProviders 缺字段时补默认值', () => {
    const settings = normalizeSettings({
      aiProviders: [{ id: 'x', label: 'A', baseUrl: 'https://a', model: 'm' }],
    })
    expect(settings.aiProviders[0]?.apiKey).toBe('')
    expect(settings.aiProviders[0]?.temperature).toBe(0.3)
    expect(settings.aiProviders[0]?.presetId).toBe('custom')
  })

  it('aiProviders 的思考强度只认已知档位，其余收敛成空', () => {
    const settings = normalizeSettings({
      aiProviders: [
        { id: 'a', label: 'A', baseUrl: 'https://a', model: 'm', reasoningEffort: 'high' },
        { id: 'b', label: 'B', baseUrl: 'https://a', model: 'm', reasoningEffort: 'extreme' },
        { id: 'c', label: 'C', baseUrl: 'https://a', model: 'm' },
      ],
    })
    expect(settings.aiProviders.map((provider) => provider.reasoningEffort)).toEqual(['high', '', ''])
  })

  it('多引擎列表会去重并剔除空值', () => {
    const settings = normalizeSettings({
      translateEngines: ['mt:baidu', '', '  ', 'mt:baidu', 'ai:abc', 42],
    })
    expect(settings.translateEngines).toEqual(['mt:baidu', 'ai:abc'])
  })

  it('旧版 translateEngine 迁移成单元素列表', () => {
    const settings = normalizeSettings({ translateEngine: ' mt:microsoft ' })
    expect(settings.translateEngines).toEqual(['mt:microsoft'])
  })

  it('空列表回退到默认引擎', () => {
    expect(normalizeSettings({ translateEngines: [] }).translateEngines).toEqual(['mt:google-free'])
  })

  it('默认设置里的 translateEngines 是独立副本', () => {
    const first = normalizeSettings(undefined)
    first.translateEngines.push('mt:baidu')
    expect(DEFAULT_SETTINGS.translateEngines).toEqual(['mt:google-free'])
  })

  it('主引擎取列表首个，列表为空时回退默认', () => {
    const settings = { ...DEFAULT_SETTINGS, translateEngines: [] }
    expect(primaryTranslateEngine(settings)).toBe('mt:google-free')
    expect(primaryTranslateEngine({ ...DEFAULT_SETTINGS, translateEngines: ['ai:x', 'mt:baidu'] })).toBe('ai:x')
  })

  it('默认设置里的 services 是独立副本', () => {
    const first = defaultServices()
    first.baidu.appId = 'changed'
    expect(DEFAULT_SETTINGS.services.baidu.appId).toBe('')
    expect(defaultServices().baidu.appId).toBe('')
  })

  it('数组不是合法设置对象，回退默认值', () => {
    expect(normalizeSettings([1, 2])).toEqual(normalizeSettings(undefined))
  })

  it('aiProviders 的坏条目被丢弃、重复 id 去重', () => {
    const settings = normalizeSettings({
      aiProviders: [
        null,
        'not-a-provider',
        42,
        [],
        { id: 'same', label: 'A', baseUrl: 'https://a', model: 'm' },
        { id: 'same', label: 'B', baseUrl: 'https://b', model: 'm' },
      ],
    })
    expect(settings.aiProviders).toHaveLength(1)
    expect(settings.aiProviders[0]).toMatchObject({ id: 'same', label: 'A', baseUrl: 'https://a' })
  })

  it('AI 服务的温度收敛到 0–2', () => {
    const settings = normalizeSettings({
      aiProviders: [
        { id: 'a', temperature: 9, baseUrl: 'https://a', model: 'm' },
        { id: 'b', temperature: -3, baseUrl: 'https://b', model: 'm' },
        { id: 'c', temperature: 'hot', baseUrl: 'https://c', model: 'm' },
      ],
    })
    expect(settings.aiProviders.map((provider) => provider.temperature)).toEqual([2, 0, 0.3])
  })

  it('glossary 与 polishChips 只保留合法条目', () => {
    const settings = normalizeSettings({
      glossary: [
        null,
        'x',
        { source: ' 羽译 ', target: ' Plumet ' },
        { source: 1, target: 'x' },
        { source: 'ok', target: '' },
      ],
      polishChips: ['natural', 42, '', ' natural ', null],
    })
    expect(settings.glossary).toEqual([{ source: '羽译', target: 'Plumet' }])
    expect(settings.polishChips).toEqual(['natural'])
  })

  it('枚举、数值与语言字段按白名单收敛', () => {
    const bad = normalizeSettings({
      sourceLang: 'xx',
      targetLang: null,
      theme: 'neon',
      selectionTrigger: 'drag',
      selectionContextChars: 9999,
      selectionContextScope: 'nope',
      pageMode: 'side',
      historyEnabled: 'yes',
      historyLimit: -5,
      popupWidth: 5000,
      popupHeight: 'tall',
      pageEngine: 42,
    })
    expect(bad.sourceLang).toBe('auto')
    expect(bad.targetLang).toBe(DEFAULT_SETTINGS.targetLang)
    expect(bad.theme).toBe('auto')
    expect(bad.selectionTrigger).toBe('icon')
    expect(bad.selectionContextChars).toBe(2000)
    expect(bad.popupWidth).toBe(POPUP_WIDTH_MAX)
    expect(bad.popupHeight).toBe(DEFAULT_SETTINGS.popupHeight)
    expect(bad.selectionContextScope).toBe('section')
    expect(bad.pageMode).toBe('bilingual')
    expect(bad.historyEnabled).toBe(true)
    expect(bad.historyLimit).toBe(20)
    expect(bad.pageEngine).toBe('')

    const good = normalizeSettings({
      sourceLang: 'en',
      targetLang: 'ja',
      theme: 'dark',
      selectionTrigger: 'shortcut',
      selectionContextChars: 900,
      selectionContextScope: 'page',
      pageMode: 'replace',
      historyEnabled: false,
      historyLimit: 50,
      popupWidth: 420,
      popupHeight: 480,
      pageEngine: 'mt:baidu',
    })
    expect(good.sourceLang).toBe('en')
    expect(good.targetLang).toBe('ja')
    expect(good.theme).toBe('dark')
    expect(good.selectionTrigger).toBe('shortcut')
    expect(good.selectionContextChars).toBe(900)
    expect(good.popupWidth).toBe(420)
    expect(good.popupHeight).toBe(480)
    expect(good.selectionContextScope).toBe('page')
    expect(good.pageMode).toBe('replace')
    expect(good.historyEnabled).toBe(false)
    expect(good.historyLimit).toBe(50)
    expect(good.pageEngine).toBe('mt:baidu')
  })

  it('数组字段有数量上限', () => {
    const settings = normalizeSettings({
      aiProviders: Array.from({ length: MAX_AI_PROVIDERS + 5 }, (_, index) => ({
        id: `p${index}`,
        baseUrl: 'https://a',
        model: 'm',
      })),
      glossary: Array.from({ length: MAX_GLOSSARY_ENTRIES + 5 }, (_, index) => ({
        source: `s${index}`,
        target: `t${index}`,
      })),
      polishChips: Array.from({ length: MAX_POLISH_CHIPS + 5 }, (_, index) => `chip-${index}`),
      translateEngines: Array.from({ length: MAX_TRANSLATE_ENGINES + 5 }, (_, index) => `mt:engine-${index}`),
    })
    expect(settings.aiProviders).toHaveLength(MAX_AI_PROVIDERS)
    expect(settings.glossary).toHaveLength(MAX_GLOSSARY_ENTRIES)
    expect(settings.polishChips).toHaveLength(MAX_POLISH_CHIPS)
    expect(settings.translateEngines).toHaveLength(MAX_TRANSLATE_ENGINES)
  })
})

describe('settings 文件导入导出', () => {
  it('导出文件带版本、导出时间与完整设置', async () => {
    const settings = normalizeSettings({
      services: { baidu: { appId: 'app', secret: 'sk' } },
      aiProviders: [{ baseUrl: 'https://ai.example', apiKey: 'key', model: 'm' }],
    })
    const raw = JSON.parse(
      await exportSettingsFile(settings, { includeSensitive: true, password: 'yuyi-pass' }, 1700000000000),
    ) as Record<string, unknown>
    expect(raw.version).toBe(ENCRYPTED_SETTINGS_FILE_VERSION)
    expect(raw.exportedAt).toBe(1700000000000)
    const opened = openSettingsFile(raw)
    if (opened.kind !== 'encrypted') throw new Error('应当识别为加密文件')
    const parsed = await decryptSettingsFile(opened.file, 'yuyi-pass')
    expect(parsed.settings.version).toBe(2)
    expect(parsed.exportedAt).toBe(1700000000000)
    expect(parsed.settings.services.baidu.appId).toBe('app')
    expect(parsed.settings.services.baidu.secret).toBe('sk')
    expect(parsed.settings.aiProviders[0]?.apiKey).toBe('key')
  })

  it('导出后重新导入得到同一份设置', async () => {
    const settings = normalizeSettings({
      translateEngines: ['ai:x', 'mt:baidu'],
      checkEngine: 'ai:x',
      theme: 'dark',
      glossary: [{ source: '羽译', target: 'Plumet' }],
      services: { microsoft: { key: 'mk', region: 'eastasia', enabled: false } },
    })
    const opened = openSettingsFile(
      JSON.parse(await exportSettingsFile(settings, { includeSensitive: true, password: 'yuyi-pass' })) as unknown,
    )
    if (opened.kind !== 'encrypted') throw new Error('应当识别为加密文件')
    const parsed = await decryptSettingsFile(opened.file, 'yuyi-pass')
    expect(parsed.settings).toEqual(settings)
  })

  it('默认导出不含服务密钥与 API 密钥，其余设置原样保留', async () => {
    const settings = normalizeSettings({
      translateEngines: ['ai:x', 'mt:baidu'],
      services: {
        baidu: { appId: 'app', secret: 'sk' },
        microsoft: { key: 'mk', region: 'eastasia', enabled: false },
      },
      aiProviders: [{ baseUrl: 'https://ai.example', apiKey: 'key', model: 'm' }],
    })
    expect(hasSensitiveSettings(settings)).toBe(true)
    const parsed = parseSettingsFile(JSON.parse(await exportSettingsFile(settings)) as unknown)
    expect(parsed.settings.services.baidu.appId).toBe('')
    expect(parsed.settings.services.baidu.secret).toBe('')
    expect(parsed.settings.services.microsoft.key).toBe('')
    expect(parsed.settings.services.microsoft.region).toBe('eastasia')
    expect(parsed.settings.translateEngines).toEqual(['ai:x', 'mt:baidu'])
    expect(parsed.settings.aiProviders[0]?.apiKey).toBe('')
    expect(parsed.settings.aiProviders[0]?.baseUrl).toBe('https://ai.example')
    expect(hasSensitiveSettings(parsed.settings)).toBe(false)
  })

  it('包含密钥的导出文件里没有明文凭证', async () => {
    const settings = normalizeSettings({
      services: { baidu: { appId: 'baidu-app-id', secret: 'baidu-secret-value' } },
      aiProviders: [{ baseUrl: 'https://ai.example', apiKey: 'ai-secret-value', model: 'm' }],
    })
    const text = await exportSettingsFile(settings, {
      includeSensitive: true,
      password: 'yuyi-pass',
    })
    expect(text).not.toContain('baidu-app-id')
    expect(text).not.toContain('baidu-secret-value')
    expect(text).not.toContain('ai-secret-value')
    const raw = JSON.parse(text) as Record<string, unknown>
    expect(raw.version).toBe(ENCRYPTED_SETTINGS_FILE_VERSION)
    expect(raw.encrypted).toBe(true)
    expect(raw.kdf).toBe('PBKDF2-SHA-256')
    expect(raw.iterations).toBe(SETTINGS_KDF_ITERATIONS)
    expect(typeof raw.salt).toBe('string')
    expect(typeof raw.iv).toBe('string')
    expect(typeof raw.data).toBe('string')
  })

  it('导出体积超过上限时拒绝，避免生成无法导入的备份', async () => {
    const settings = normalizeSettings({ polishDirection: 'x'.repeat(SETTINGS_FILE_MAX_BYTES) })
    await expect(exportSettingsFile(settings)).rejects.toThrow('设置文件不能超过 2 MB')
  })

  it('包含密钥但没有密码时拒绝导出', async () => {
    const settings = normalizeSettings({ services: { baidu: { secret: 'sk' } } })
    await expect(exportSettingsFile(settings, { includeSensitive: true })).rejects.toThrow(
      '导出密钥需要先设置密码',
    )
  })

  it('包含密钥导出时密码至少 8 位', async () => {
    await expect(
      exportSettingsFile(normalizeSettings({}), { includeSensitive: true, password: '1234567' }),
    ).rejects.toThrow('密码至少 8 位')
  })

  it('密码错误时拒绝解密', async () => {
    const settings = normalizeSettings({ services: { baidu: { secret: 'sk' } } })
    const opened = openSettingsFile(
      JSON.parse(await exportSettingsFile(settings, { includeSensitive: true, password: 'right-pass' })) as unknown,
    )
    if (opened.kind !== 'encrypted') throw new Error('应当识别为加密文件')
    await expect(decryptSettingsFile(opened.file, 'wrong-pass')).rejects.toThrow('密码错误或文件已损坏')
  })

  it('不含密钥的导出仍是明文，打开后无需密码', async () => {
    const settings = normalizeSettings({ services: { baidu: { secret: 'sk' } } })
    const raw = JSON.parse(await exportSettingsFile(settings)) as Record<string, unknown>
    expect(raw.version).toBe(SETTINGS_FILE_VERSION)
    expect(raw.encrypted).toBeUndefined()
    const opened = openSettingsFile(raw)
    if (opened.kind !== 'plain') throw new Error('应当识别为明文文件')
    expect(opened.file.settings.services.baidu.secret).toBe('')
  })

  it('拒绝损坏或超大的加密数据', async () => {
    const settings = normalizeSettings({ services: { baidu: { secret: 'sk' } } })
    const raw = JSON.parse(
      await exportSettingsFile(settings, { includeSensitive: true, password: 'yuyi-pass' }),
    ) as Record<string, unknown>
    expect(() => openSettingsFile({ ...raw, data: 'AAAA' })).toThrow('加密数据不完整')
    expect(() => openSettingsFile({ ...raw, data: '!!!' })).toThrow('加密参数不合法')
    expect(() => openSettingsFile({ ...raw, salt: 'AAAA' })).toThrow('加密参数不合法')
    expect(() => openSettingsFile({ ...raw, iv: 'AAAA' })).toThrow('加密参数不合法')
    expect(() => openSettingsFile({ ...raw, data: 'A'.repeat(SETTINGS_MAX_CIPHERTEXT_CHARS + 4) })).toThrow(
      '加密数据过大',
    )
  })

  it('拒绝非法加密参数', () => {
    const envelope = {
      version: ENCRYPTED_SETTINGS_FILE_VERSION,
      encrypted: true,
      iterations: SETTINGS_KDF_ITERATIONS,
      salt: 'AAAA',
      iv: 'AAAA',
      data: 'AAAA',
    }
    expect(() => openSettingsFile({ ...envelope, kdf: 'AES-CBC' })).toThrow('不支持的加密方式')
    expect(() => openSettingsFile({ ...envelope, kdf: 'PBKDF2-SHA-256', iterations: 5 })).toThrow('加密参数不合法')
    expect(() => openSettingsFile({ version: ENCRYPTED_SETTINGS_FILE_VERSION })).toThrow('加密设置文件缺少 encrypted 标记')
  })

  it('hasSensitiveSettings 对任一凭证字段都返回 true', () => {
    expect(hasSensitiveSettings(DEFAULT_SETTINGS)).toBe(false)
    const services = defaultServices()
    services.microsoft.key = 'mk'
    expect(hasSensitiveSettings({ ...DEFAULT_SETTINGS, services })).toBe(true)
  })

  it('导入文件里的坏数组条目会被收敛而不是抛错', () => {
    const parsed = parseSettingsFile({
      version: 1,
      settings: {
        aiProviders: [null],
        glossary: [null],
        polishChips: [{}, 'natural'],
        translateEngines: [null, 'mt:baidu'],
      },
    })
    expect(parsed.settings.aiProviders).toEqual([])
    expect(parsed.settings.glossary).toEqual([])
    expect(parsed.settings.polishChips).toEqual(['natural'])
    expect(parsed.settings.translateEngines).toEqual(['mt:baidu'])
  })

  it('导入旧版设置载荷时照常迁移', () => {
    const parsed = parseSettingsFile({
      version: 1,
      exportedAt: 1700000000000,
      settings: { version: 1, mtEnabled: { mymemory: false }, translateEngine: 'mt:baidu' },
    })
    expect(parsed.settings.services.mymemory.enabled).toBe(false)
    expect(parsed.settings.translateEngines).toEqual(['mt:baidu'])
    expect('mtEnabled' in (parsed.settings as unknown as Record<string, unknown>)).toBe(false)
  })

  it('缺少导出时间时记为 0 并照常收敛设置', () => {
    const parsed = parseSettingsFile({ version: 1, settings: { theme: 'dark' } })
    expect(parsed.exportedAt).toBe(0)
    expect(parsed.settings.theme).toBe('dark')
  })

  it('明文文件必须带版本号且包含有效设置', () => {
    expect(() => parseSettingsFile({ settings: { theme: 'dark' } })).toThrow('文件内容不是羽译设置')
    expect(() => parseSettingsFile({ version: 1, settings: {} })).toThrow('文件里没有有效的设置内容')
    expect(() => parseSettingsFile({ version: 1, settings: { mystery: 1 } })).toThrow('文件里没有有效的设置内容')
    expect(parseSettingsFile({ version: 1, settings: { theme: 'dark' } }).settings.theme).toBe('dark')
  })

  it('拒绝不是羽译设置的文件', () => {
    expect(() => parseSettingsFile(null)).toThrow('文件内容不是羽译设置')
    expect(() => parseSettingsFile([1, 2])).toThrow('文件内容不是羽译设置')
    expect(() => parseSettingsFile({ version: 1 })).toThrow('文件里没有 settings 对象')
  })

  it('拒绝未知的文件版本', () => {
    expect(() => parseSettingsFile({ version: 9, settings: {} })).toThrow('设置文件版本 9 不支持')
  })
})

describe('设置文件里的 URL 凭证检测', () => {
  it('识别 userinfo 与常见凭证查询参数', () => {
    expect(hasEmbeddedUrlCredentials(DEFAULT_SETTINGS)).toBe(false)
    const withUserInfo = normalizeSettings({
      aiProviders: [{ id: 'a', baseUrl: 'https://user:pass@api.example.com/v1', model: 'm' }],
    })
    expect(hasEmbeddedUrlCredentials(withUserInfo)).toBe(true)
    const withQuery = normalizeSettings({
      aiProviders: [{ id: 'b', baseUrl: 'https://api.example.com/v1?api-key=secret', model: 'm' }],
    })
    expect(hasEmbeddedUrlCredentials(withQuery)).toBe(true)
    const withEndpoint = normalizeSettings({
      services: { microsoft: { endpoint: 'https://eastasia.api.cognitive.microsoft.com?token=secret' } },
    })
    expect(hasEmbeddedUrlCredentials(withEndpoint)).toBe(true)
  })
})

describe('settings 文件大小限制', () => {
  it('超过上限的文件被拒绝，未超过的放行', () => {
    expect(() => assertSettingsFileSize(0)).not.toThrow()
    expect(() => assertSettingsFileSize(SETTINGS_FILE_MAX_BYTES)).not.toThrow()
    expect(() => assertSettingsFileSize(SETTINGS_FILE_MAX_BYTES + 1)).toThrow('设置文件不能超过 2 MB')
  })
})
