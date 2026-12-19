import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { EncryptedSettingsFile, ParsedSettingsFile, Settings } from '../storage/settings'
import {
  DEFAULT_SETTINGS,
  POPUP_HEIGHT_MAX,
  POPUP_HEIGHT_MIN,
  POPUP_WIDTH_MAX,
  POPUP_WIDTH_MIN,
  SETTINGS_MIN_PASSWORD_CHARS,
  assertSettingsFileSize,
  decryptSettingsFile,
  exportSettingsFile,
  hasEmbeddedUrlCredentials,
  hasSensitiveSettings,
  loadSettings,
  normalizeSettings,
  openSettingsFile,
  saveSettings,
} from '../storage/settings'
import { engineReadiness, listEngines } from '../core/providers/registry'
import { LANGUAGES, SMART_TARGET_LANG, TARGET_LANGUAGES } from '../core/lang'
import { clearCache } from '../core/cache'
import { clearDictionaryCache } from '../core/dictionary/lookup'
import { isNewerVersion } from '../core/updates'
import { clearHistory } from '../storage/history'
import { applyTheme } from '../ui/apply-theme'
import { rememberPopupSize } from '../ui/popup-size'
import { extensionVersion } from '../ui/version'
import { SectionTitle } from '../app/SectionTitle'
import { DictSection } from './DictSection'
import { EnginesSection } from './EnginesSection'
import { ServicesSection } from './ServicesSection'
import { ShortcutSection } from './ShortcutSection'
import { requestUpdateCheck } from './update'

const TABS = [
  { id: 'general', label: '通用' },
  { id: 'translate', label: '翻译' },
  { id: 'dict', label: '词典' },
  { id: 'engines', label: '引擎' },
  { id: 'services', label: '服务' },
  { id: 'misc', label: '其它' },
] as const

type Tab = (typeof TABS)[number]['id']

function readHash(): { tab: Tab; detail: string } {
  const raw = location.hash.replace(/^#/, '')
  const [head, ...rest] = raw.split(':')
  const tab = (TABS.some((item) => item.id === head) ? head : 'general') as Tab
  return { tab, detail: tab === 'services' ? rest.join(':') : '' }
}

function slotsBadge(settings: Settings): number {
  const aiReady = listEngines(settings).some((engine) => engine.kind === 'ai' && engine.ready)
  const unready = (engineId: string, onlyAi: boolean): number => {
    if (!engineId) return onlyAi && !aiReady ? 1 : 0
    return engineReadiness(settings, engineId).ready ? 0 : 1
  }
  const translateReady = settings.translateEngines.some((id) => engineReadiness(settings, id).ready)
  return (
    (translateReady ? 0 : 1) +
    unready(settings.pageEngine, false) +
    unready(settings.checkEngine, true) +
    unready(settings.polishEngine, true)
  )
}

type SizeFieldProps = {
  label: string
  value: number
  min: number
  max: number
  onCommit: (value: number) => void
}

function SizeField({ label, value, min, max, onCommit }: SizeFieldProps) {
  const [text, setText] = useState(String(value))

  useEffect(() => {
    setText(String(value))
  }, [value])

  const commit = () => {
    const parsed = Number(text)
    const next = Number.isFinite(parsed) ? Math.min(max, Math.max(min, Math.round(parsed))) : value
    setText(String(next))
    if (next !== value) onCommit(next)
  }

  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <input
        className="input"
        type="number"
        min={min}
        max={max}
        step={20}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
      />
    </label>
  )
}

export default function App() {
  const initial = useMemo(readHash, [])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [update, setUpdate] = useState<{ version: string; url: string } | null>(null)
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState<Tab>(initial.tab)
  const [detail, setDetail] = useState(initial.detail)
  const [exportIncludesSecrets, setExportIncludesSecrets] = useState(false)
  const [exportPassword, setExportPassword] = useState('')
  const [exportPasswordConfirm, setExportPasswordConfirm] = useState('')
  const [exportBusy, setExportBusy] = useState(false)
  const [exportError, setExportError] = useState('')
  const [importPassword, setImportPassword] = useState('')
  const [importPasswordError, setImportPasswordError] = useState('')
  const [importBusy, setImportBusy] = useState(false)
  const [pendingEncryptedFile, setPendingEncryptedFile] = useState<EncryptedSettingsFile | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const exportDialogRef = useRef<HTMLDialogElement | null>(null)
  const importDialogRef = useRef<HTMLDialogElement | null>(null)
  const exportAttemptRef = useRef(0)
  const importAttemptRef = useRef(0)

  useEffect(() => {
    void loadSettings().then(setSettings)
  }, [])

  useEffect(() => {
    void requestUpdateCheck().then((result) => {
      if (!result?.latestVersion || !result.releaseUrl) return
      if (!isNewerVersion(result.latestVersion, extensionVersion())) return
      setUpdate({ version: result.latestVersion, url: result.releaseUrl })
    })
  }, [])

  useEffect(() => {
    if (!settings) return
    applyTheme(settings.theme)
  }, [settings])

  useEffect(() => {
    if (!settings) return
    rememberPopupSize(settings)
    const timer = setTimeout(() => {
      void saveSettings(settings).then(() => setSavedAt(Date.now()))
    }, 400)
    return () => clearTimeout(timer)
  }, [settings])

  if (!settings) {
    return <div className="shell">正在加载设置…</div>
  }

  const patch = (partial: Partial<Settings>) => {
    setSettings({ ...settings, ...partial })
  }

  const go = (next: Tab) => {
    setTab(next)
    if (next !== 'services') setDetail('')
    history.replaceState(null, '', `#${next}`)
  }

  const openService = (key: string) => {
    setTab('services')
    setDetail(key)
    history.replaceState(null, '', `#services${key ? `:${key}` : ''}`)
  }

  const closeService = () => {
    setDetail('')
    history.replaceState(null, '', '#services')
  }

  const handleClearCache = async () => {
    await clearCache()
    clearDictionaryCache()
    setNotice('译文与词典缓存已清空')
  }

  const handleClearHistory = async () => {
    if (!window.confirm('清空全部翻译历史？这个操作不能撤销。')) return
    await clearHistory()
    setNotice('翻译历史已清空')
  }

  const handleReset = async () => {
    if (!window.confirm('恢复默认设置？服务密钥与 AI 服务配置都会被清除。')) return
    const next = normalizeSettings(DEFAULT_SETTINGS)
    await saveSettings(next)
    setSettings(next)
    setNotice('已恢复默认设置')
  }

  const openExportDialog = () => {
    exportAttemptRef.current += 1
    setExportIncludesSecrets(false)
    setExportPassword('')
    setExportPasswordConfirm('')
    setExportBusy(false)
    setExportError('')
    exportDialogRef.current?.showModal()
  }

  const handleExportSettings = async () => {
    const withSecrets = exportIncludesSecrets
    const attempt = exportAttemptRef.current + 1
    exportAttemptRef.current = attempt
    setExportBusy(true)
    setExportError('')
    try {
      const text = await exportSettingsFile(settings, {
        includeSensitive: withSecrets,
        password: exportPassword,
      })
      if (exportAttemptRef.current !== attempt || !exportDialogRef.current?.open) return
      exportDialogRef.current?.close()
      const blob = new Blob([text], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `yuyi-settings-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setExportPassword('')
      setExportPasswordConfirm('')
      setNotice(
        withSecrets
          ? '设置已导出为加密文件（含服务密钥与 API 密钥，导入时需要密码）'
          : '设置已导出为 JSON 文件（不含服务密钥与 API 密钥）',
      )
    } catch (error) {
      if (exportAttemptRef.current === attempt && exportDialogRef.current?.open) {
        setExportError(error instanceof Error ? error.message : '文件生成失败')
      }
    } finally {
      if (exportAttemptRef.current === attempt) setExportBusy(false)
    }
  }

  const applyImportSettings = async (parsed: ParsedSettingsFile) => {
    const exported = parsed.exportedAt ? new Date(parsed.exportedAt).toLocaleString('zh-CN') : '未知时间'
    const secretWarning =
      !hasSensitiveSettings(parsed.settings) && hasSensitiveSettings(settings)
        ? '\n\n这个文件不含服务密钥与 API 密钥，导入后本机现有密钥会被清空。'
        : ''
    const confirmed = window.confirm(
      `导入 ${exported} 备份的设置？这会覆盖当前全部设置（引擎顺序、服务密钥、快捷键等），但不会改动翻译历史、生词本与缓存。${secretWarning}`,
    )
    if (!confirmed) return
    await saveSettings(parsed.settings)
    setSettings(parsed.settings)
    setNotice(
      `设置已导入：${parsed.settings.aiProviders.length} 个 AI 服务、${parsed.settings.translateEngines.length} 个翻译引擎`,
    )
  }

  const handleImportSettings = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      assertSettingsFileSize(file.size)
      const opened = openSettingsFile(JSON.parse(await file.text()) as unknown)
      if (opened.kind === 'encrypted') {
        importAttemptRef.current += 1
        setPendingEncryptedFile(opened.file)
        setImportPassword('')
        setImportPasswordError('')
        setImportBusy(false)
        importDialogRef.current?.showModal()
        return
      }
      await applyImportSettings(opened.file)
    } catch (error) {
      setNotice(`导入失败：${error instanceof Error ? error.message : '文件格式不对'}`)
    }
  }

  const handleDecryptImport = async () => {
    if (!pendingEncryptedFile || importBusy) return
    const file = pendingEncryptedFile
    const attempt = importAttemptRef.current + 1
    importAttemptRef.current = attempt
    setImportBusy(true)
    setImportPasswordError('')
    try {
      const parsed = await decryptSettingsFile(file, importPassword)
      if (importAttemptRef.current !== attempt || !importDialogRef.current?.open) return
      importDialogRef.current?.close()
      setPendingEncryptedFile(null)
      try {
        await applyImportSettings(parsed)
      } catch (error) {
        setNotice(`导入失败：${error instanceof Error ? error.message : '设置写入失败'}`)
      }
    } catch (error) {
      if (importAttemptRef.current === attempt && importDialogRef.current?.open) {
        setImportPasswordError(error instanceof Error ? error.message : '解密失败')
      }
    } finally {
      if (importAttemptRef.current === attempt) setImportBusy(false)
    }
  }

  const savedText = savedAt ? `已自动保存 ${new Date(savedAt).toLocaleTimeString('zh-CN')}` : '修改后自动保存'
  const version = extensionVersion()
  const badge = slotsBadge(settings)
  const passwordTooShort = exportPassword.trim().length < SETTINGS_MIN_PASSWORD_CHARS
  const passwordsDiffer = exportPassword !== exportPasswordConfirm
  const showUrlCredentialWarning = !exportIncludesSecrets && hasEmbeddedUrlCredentials(settings)

  return (
    <div className="options">
      <header className="topbar">
        <div className="tb">
          <div className="brand">
            <span className="brand-txt">
              羽译<i>设置</i>
            </span>
          </div>
          <nav className="cats">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`cat${tab === item.id ? ' is-on' : ''}`}
                onClick={() => go(item.id)}
              >
                {item.label}
                {item.id === 'engines' && badge > 0 ? <span className="badge">{badge}</span> : null}
              </button>
            ))}
          </nav>
          <span className="version">
            v{version}
            {update ? (
              <a
                className="version-update"
                href={update.url}
                target="_blank"
                rel="noreferrer"
                title={`发现新版本 v${update.version}，点击查看更新说明`}
              >
                新版本 v{update.version}
              </a>
            ) : null}
          </span>
          <span className="spacer" />
          <span className="save">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            {savedText}
          </span>
        </div>
      </header>

      <div className="shell">
        {notice ? (
          <div className="banner info" style={{ marginBottom: 16 }}>
            <span>{notice}</span>
            <span className="spacer" />
            <button type="button" className="btn ghost small" onClick={() => setNotice('')}>
              知道了
            </button>
          </div>
        ) : null}

        {tab === 'general' ? (
          <>
            <div className="cat-head">
              <h1>通用</h1>
            </div>

            <section className="card section">
              <SectionTitle icon="sliders">外观与语言</SectionTitle>
              <div className="grid-2">
                <label className="field">
                  <span className="field-label">界面主题</span>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={settings.theme}
                    onChange={(event) => patch({ theme: event.target.value as Settings['theme'] })}
                  >
                    <option value="auto">跟随系统</option>
                    <option value="light">浅色</option>
                    <option value="dark">深色</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">默认目标语言</span>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={settings.targetLang}
                    onChange={(event) => patch({ targetLang: event.target.value })}
                  >
                    {TARGET_LANGUAGES.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  {settings.targetLang === SMART_TARGET_LANG ? (
                    <span className="hint" style={{ display: 'block' }}>
                      智能：其他语言译成中文，中文译成英文
                    </span>
                  ) : null}
                </label>
                <label className="field">
                  <span className="field-label">默认源语言</span>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={settings.sourceLang}
                    onChange={(event) => patch({ sourceLang: event.target.value })}
                  >
                    {LANGUAGES.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <SizeField
                  label="弹窗宽度（px）"
                  value={settings.popupWidth}
                  min={POPUP_WIDTH_MIN}
                  max={POPUP_WIDTH_MAX}
                  onCommit={(value) => patch({ popupWidth: value })}
                />
                <SizeField
                  label="弹窗高度（px）"
                  value={settings.popupHeight}
                  min={POPUP_HEIGHT_MIN}
                  max={POPUP_HEIGHT_MAX}
                  onCommit={(value) => patch({ popupHeight: value })}
                />
              </div>
              <p className="hint">
                弹窗宽 {POPUP_WIDTH_MIN}–{POPUP_WIDTH_MAX}、高 {POPUP_HEIGHT_MIN}–{POPUP_HEIGHT_MAX}，默认 340×600；浏览器弹窗最大约 800×600，超出会被截断，改完关掉弹窗再打开即生效。
              </p>
            </section>

            <section className="card section">
              <SectionTitle icon="type">翻译历史</SectionTitle>
              <div className="grid-2">
                <label className="switch" style={{ alignSelf: 'end' }}>
                  <input
                    type="checkbox"
                    checked={settings.historyEnabled}
                    onChange={(event) => patch({ historyEnabled: event.target.checked })}
                  />
                  <span className="sw" aria-hidden="true" />
                  <span>记录翻译历史</span>
                </label>
                <label className="field">
                  <span className="field-label">最多保留条数</span>
                  <input
                    className="input"
                    type="number"
                    min={20}
                    max={1000}
                    step={20}
                    value={settings.historyLimit}
                    onChange={(event) =>
                      patch({ historyLimit: Math.max(20, Math.min(1000, Number(event.target.value) || 200)) })
                    }
                  />
                </label>
              </div>
              <p className="hint">只存在本机，不上传。</p>
            </section>
          </>
        ) : null}

        {tab === 'translate' ? (
          <>
            <div className="cat-head">
              <h1>翻译</h1>
            </div>

            <section className="card section">
              <SectionTitle icon="type">划词翻译</SectionTitle>
              <div className="grid-2">
                <label className="field">
                  <span className="field-label">触发方式</span>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={settings.selectionTrigger}
                    onChange={(event) =>
                      patch({ selectionTrigger: event.target.value as Settings['selectionTrigger'] })
                    }
                  >
                    <option value="icon">选中后显示小图标</option>
                    <option value="shortcut">只用快捷键与右键菜单</option>
                    <option value="off">关闭划词翻译</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">上下文范围</span>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={settings.selectionContextScope}
                    onChange={(event) =>
                      patch({ selectionContextScope: event.target.value as Settings['selectionContextScope'] })
                    }
                  >
                    <option value="segment">仅所在段落</option>
                    <option value="section">同节（附标题、相邻段与列表）</option>
                    <option value="page">整页（再加页面大纲与首段）</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">上下文长度（前后各多少字符）</span>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={2000}
                    step={100}
                    value={settings.selectionContextChars}
                    onChange={(event) =>
                      patch({
                        selectionContextChars: Math.max(0, Math.min(2000, Number(event.target.value) || 0)),
                      })
                    }
                  />
                </label>
              </div>
              <p className="hint">
                AI 划词翻译在「同节」范围内会参考章节标题、邻段、列表和表格，在评论区优先参考父评论、已展开的回复和同层发言。「整页」再加页面大纲与首段。长度为 0 或选区超过 2000 字时，只附页面标题与网站。可在「引擎 → 翻译与划词」勾选多个引擎并排查看译文。
              </p>
            </section>

            <section className="card section">
              <SectionTitle icon="globe">网页翻译</SectionTitle>
              <div className="grid-2">
                <label className="field">
                  <span className="field-label">呈现方式</span>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={settings.pageMode}
                    onChange={(event) => patch({ pageMode: event.target.value as Settings['pageMode'] })}
                  >
                    <option value="bilingual">双语对照（原文下面加译文）</option>
                    <option value="replace">仅译文（隐藏原文，可一键还原）</option>
                  </select>
                </label>
              </div>
              <p className="hint">
                跳过代码块与输入框。切换呈现方式会立即应用到已翻译的页面。AI 翻译评论时，每段最多附带 240 字的页面标题和对话内容。上方选择「仅所在段落」或将上下文长度设为 0 可关闭。
              </p>
            </section>
          </>
        ) : null}

        {tab === 'dict' ? <DictSection settings={settings} onPatch={patch} /> : null}

        {tab === 'engines' ? (
          <EnginesSection settings={settings} onPatch={patch} onOpenService={openService} />
        ) : null}

        {tab === 'services' ? (
          <ServicesSection
            settings={settings}
            onPatch={patch}
            detail={detail}
            onOpenDetail={openService}
            onCloseDetail={closeService}
          />
        ) : null}

        {tab === 'misc' ? (
          <>
            <div className="cat-head">
              <h1>其它</h1>
            </div>

            <section className="card section">
              <SectionTitle icon="swap">备份与迁移</SectionTitle>
              <p className="hint">
                导出时可选择是否包含服务密钥与 AI API 密钥：不包含适合分享或普通备份；包含时会用密码加密，适合自己换设备完整迁移。导入会覆盖当前全部设置，但不会改动翻译历史、生词本与缓存；自定义
                AI 服务的域名授权属于浏览器权限，换设备后需要到「服务」里重新「授权并测试」。
              </p>
              <div className="row wrap">
                <button type="button" className="btn" onClick={openExportDialog}>
                  导出设置
                </button>
                <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                  导入设置
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  hidden
                  onChange={(event) => void handleImportSettings(event)}
                />
              </div>
            </section>

            <section className="card section">
              <SectionTitle icon="shield">数据与隐私</SectionTitle>
              <p className="hint">密钥只存在本机；清理操作不可撤销。</p>
              <div className="row wrap">
                <button type="button" className="btn" onClick={() => void handleClearCache()}>
                  清空译文与词典缓存
                </button>
                <button type="button" className="btn" onClick={() => void handleClearHistory()}>
                  清空翻译历史
                </button>
                <span className="spacer" />
                <button type="button" className="btn danger" onClick={() => void handleReset()}>
                  恢复默认设置
                </button>
              </div>
            </section>

            <ShortcutSection settings={settings} onPatch={patch} />

            <section className="card section">
              <SectionTitle icon="info">关于</SectionTitle>
              <div className="kv-row">
                <span className="k">版本</span>
                <span className="d">v{version} · Chromium MV3</span>
              </div>
            </section>
          </>
        ) : null}
      </div>

      <dialog
        ref={exportDialogRef}
        className="dialog"
        aria-labelledby="export-dialog-title"
        onClose={() => {
          setExportBusy(false)
          setExportPassword('')
          setExportPasswordConfirm('')
          setExportError('')
        }}
      >
        <h2 className="dialog-title" id="export-dialog-title">
          导出设置
        </h2>
        <p className="hint">选择是否把服务密钥与 AI API 密钥写进文件。不包含适合分享或普通备份；包含时会用密码加密。</p>
        <div className="choice-group">
          <label className={`choice${exportIncludesSecrets ? '' : ' is-on'}`}>
            <input
              type="radio"
              name="export-sensitive"
              checked={!exportIncludesSecrets}
              disabled={exportBusy}
              onChange={() => {
                setExportIncludesSecrets(false)
                setExportError('')
              }}
            />
            <span className="choice-body">
              <span className="choice-title">不含密钥</span>
              <span className="hint">只导出语言、引擎顺序、词典与快捷键等设置；导入后需要重新填写服务密钥。</span>
            </span>
          </label>
          <label className={`choice${exportIncludesSecrets ? ' is-on' : ''}`}>
            <input
              type="radio"
              name="export-sensitive"
              checked={exportIncludesSecrets}
              disabled={exportBusy}
              onChange={() => {
                setExportIncludesSecrets(true)
                setExportError('')
              }}
            />
            <span className="choice-body">
              <span className="choice-title">包含密钥</span>
              <span className="hint">连同服务密钥与 AI API 密钥一起导出，并用密码加密；仅用于自己换设备迁移。</span>
            </span>
          </label>
        </div>
        {showUrlCredentialWarning ? (
          <p className="banner warn">
            检测到服务地址里可能内嵌了 token 或密钥；选「不含密钥」导出时这些地址会原样写进明文文件。建议改用「包含密钥」加密导出，或先到「服务」里清掉地址中的凭证。
          </p>
        ) : null}
        {exportIncludesSecrets ? (
          <>
            <label className="field">
              <span className="field-label">设置密码</span>
              <input
                className="input"
                type="password"
                value={exportPassword}
                autoComplete="new-password"
                disabled={exportBusy}
                placeholder="导入这个文件时需要输入同一个密码"
                onChange={(event) => {
                  setExportPassword(event.target.value)
                  setExportError('')
                }}
              />
            </label>
            <label className="field">
              <span className="field-label">确认密码</span>
              <input
                className="input"
                type="password"
                value={exportPasswordConfirm}
                autoComplete="new-password"
                disabled={exportBusy}
                placeholder="再输入一次密码"
                onChange={(event) => {
                  setExportPasswordConfirm(event.target.value)
                  setExportError('')
                }}
              />
            </label>
            <p className="hint">密码至少 {SETTINGS_MIN_PASSWORD_CHARS} 位；文件会用 AES-256 加密保存，忘记密码就无法恢复密钥。</p>
            {passwordsDiffer && exportPasswordConfirm !== '' ? (
              <p className="banner error">两次输入的密码不一致</p>
            ) : null}
          </>
        ) : null}
        {exportError ? <p className="banner error">{exportError}</p> : null}
        <div className="row">
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={() => exportDialogRef.current?.close()}>
            取消
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => void handleExportSettings()}
            disabled={exportBusy || (exportIncludesSecrets && (passwordTooShort || passwordsDiffer))}
          >
            {exportBusy ? '导出中…' : '导出'}
          </button>
        </div>
      </dialog>

      <dialog
        ref={importDialogRef}
        className="dialog"
        aria-labelledby="import-dialog-title"
        onClose={() => {
          setPendingEncryptedFile(null)
          setImportPassword('')
          setImportPasswordError('')
          setImportBusy(false)
        }}
      >
        <h2 className="dialog-title" id="import-dialog-title">
          输入密码
        </h2>
        <p className="hint">这个设置文件已加密，请输入导出时设置的密码。</p>
        <label className="field">
          <span className="field-label">密码</span>
          <input
            className="input"
            type="password"
            value={importPassword}
            autoComplete="current-password"
            disabled={importBusy}
            onChange={(event) => {
              setImportPassword(event.target.value)
              setImportPasswordError('')
            }}
          />
        </label>
        {importPasswordError ? <p className="banner error">{importPasswordError}</p> : null}
        <div className="row">
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={() => importDialogRef.current?.close()}>
            取消
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => void handleDecryptImport()}
            disabled={importBusy || importPassword.trim() === ''}
          >
            {importBusy ? '解密中…' : '解密并导入'}
          </button>
        </div>
      </dialog>
    </div>
  )
}
