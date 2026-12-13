# 羽译（Plumet）项目约定

> 本文件是写给 AI 编码助手的操作手册，放在项目根目录，扩展开发会话会自动加载它。
>
> 与 `CONTRIBUTING.md` 的分工：本文是**机器手册**（操作事实、关键设计、陷阱、验证清单），`CONTRIBUTING.md` 是**人和机器的贡献入口**（环境、门禁、PR 礼仪、最小验收、发布）；两边不重复对方内容，操作事实以本文为准，贡献流程以 `CONTRIBUTING.md` 为准。

## 1. 项目是什么

浏览器翻译扩展「羽译」：翻译、语法检查、润色、生词学习一条线。AI 负责语境与表达，传统机器翻译负责快和便宜。
目标平台：Chromium MV3 ≥ 121 与 Firefox ≥ 140（同一份 manifest 用 `background.scripts` + `browser_specific_settings.gecko` 跑事件页；本机 Edge 157、Chrome 158.0.8127.37 与 Firefox 均已加载验收）。`public/manifest.json` 的 `minimum_chrome_version` 是 121，`gecko.strict_min_version` 是 140.0。

## 2. 技术栈（不要随意换）

- TypeScript **固定 5.9.3**（当前 latest 是 7.0.2，首期不冒新编译器的险）
- Vite 8 + React 19，纯 CSS（`src/ui/theme.css` 的设计变量），**没有 Tailwind、没有 UI 组件库、没有状态库**
- 运行时依赖只有 4 个：`react`、`react-dom`、`zod`、`diff`
- 包管理 pnpm；Node >= 22.12（本机 24.22）

## 3. 常用命令

```
pnpm install        安装依赖
pnpm build          构建到 dist/（三次 Vite 构建：页面 / background / content）
pnpm dev            监听构建（改完仍需在扩展页点刷新）
pnpm typecheck      tsc --noEmit
pnpm test           vitest 单元测试（472 个）
pnpm verify         检查 dist/manifest 与页面资源引用是否完整
pnpm package        把 dist/ 打成通用包与商店包
pnpm docs:check     检查 AGENTS.md / CONTRIBUTING.md / docs 里提到的路径与链接是否还存在
pnpm check          一次性跑：类型 + 单测 + 构建 + verify + docs:check
```

发布流水线：推 `v*.*.*` 标签会触发 `.github/workflows/release.yml`（ubuntu + Node 24 + pnpm 11），依次跑 `pnpm check` → `pnpm package` → 把通用包复制成 `release/extension.zip` → 创建 GitHub Release 并附 `extension.zip`；标签版本必须与 `package.json`、`public/manifest.json` 一致，否则 workflow 直接失败。Release 正文只取 `.github/release-notes/<标签>.md`（如 `v1.0.0.md`）的内容，原样发布、不自动追加日期、提交、校验值等任何内容；没有这个文件时 workflow 直接失败，所以打标签前必须先写本次更新说明。重建 Release 时正文会被重写。发布步骤见 `CONTRIBUTING.md` 第 8 节。

隐私政策页：商店上架需要公开 URL，页面源码在 `docs/privacy.html`，由 `.github/workflows/pages.yml` 部署到 GitHub Pages（https://isnotchangchengy.github.io/Plumet/privacy.html）；数据处理方式、第三方服务或权限变化时同步更新这一页。

真实网络冒烟测试（会联网）：

```
$env:NODE_OPTIONS='--use-system-ca'; $env:YUYI_LIVE='1'; pnpm vitest run tests/live.test.ts
```

## 4. 加载与调试

1. `pnpm build`
2. 加载（Edge 与 Chrome 流程相同，入口位置与按钮文案不同）：
   - Edge：打开 `edge://extensions` → 左下角「开发人员模式」→「加载解压缩的扩展」→ 选项目根下的 `dist/` 目录
   - Chrome：打开 `chrome://extensions` → 右上角「开发者模式」→「加载已解压的扩展程序」→ 选同一个 `dist/` 目录
   - Firefox（140+）：打开 `about:debugging#/runtime/this-firefox` → 「临时载入附加组件」→ 选 `dist/manifest.json`；重启 Firefox 即失效，改完代码点「重新载入」
3. 点工具栏的「羽 en」图标 → 图标下方弹出翻译窗口（`action.default_popup` → `src/popup/`）；图标没出现就点工具栏的拼图按钮固定
4. 后台日志：Chromium 扩展卡片上的「Service Worker」→「检查」；Firefox 在 `about:debugging` 的附加组件条目上点「检查」打开后台脚本 Console
5. 改了代码：`pnpm build` → 回扩展页点该扩展的刷新按钮（Firefox 为「重新载入」）→ 打开的弹窗关掉重开；已打开的网页也要刷新（旧 content script 已失效）

## 5. 目录结构

```
src/background/    背景脚本（Chromium 用 Service Worker，Firefox 用事件页）：唯一联网的地方；右键菜单、快捷键、端口任务；page.ts 把弹窗的网页翻译命令转给标签页；update.ts 经 GitHub Releases 公开接口检查新版本（6 小时缓存、失败静默）
src/content/       Content Script：划词气泡与网页翻译；page/ 下是网页翻译（text/collect/inline/render/translate/pill），selection-hit.ts 统一读取选区（普通 Range / Shadow DOM / 输入框三种来源），scanSelectionText() 按 DOM 结构扫出选区文字并标出夹带的脚本/隐藏节点（划词守卫态用它），structure.ts 把选区周围结构（标题链 / 相邻段（评论区与聊天列表按对话顺序取上下各最多 2 条评论/消息） / 列表 / 表格；跳过站点框架）装配成有预算的上下文（读取文字时穿透 open shadowRoot，B 站评论卡这类 Web Components 也能取到相邻评论），ui-mark.ts 统一识别自己的 UI，theme.ts 是页面内 Shadow DOM 的主题变量镜像
src/popup/         工具栏弹窗（唯一界面，默认 340×600，宽高可在设置 → 通用里调）：翻译/历史 tab 在头部、设置条（含润色方向）、输入框内动作（检查/润色/翻译）与右上角 × 清空、翻译本页与页面显示切换菜单
src/options/       设置页（新标签页，顶栏 6 分类）：App.tsx 外壳与通用/翻译/词典/其它分区（其它含备份与迁移）、DictSection 词典开关与展示项、EnginesSection 引擎槽位（翻译面板多选 + 拖动/键盘排序）、ServicesSection 服务列表与详情、ShortcutSection 快捷键录制与冲突校验、test.ts 连接测试与授权、update.ts 发起版本检查
src/learning/      生词本页面：App 统筹统计/列表/导入导出，ReviewSession 是复习台，CardList 是卡片列表，CardDictionary 是卡片内的富词条块，learning.css 是页面专用样式
src/app/           弹窗里用的 React 组件：TranslatePanel / EnginePicker 引擎多选与排序 / DictCard 词典卡 / CheckView / PolishView / marks/MarksView / LangBar / HistoryList / PageButton / SectionTitle / useJob 统一任务 hook（翻译任务按引擎分槽）
src/core/          与界面无关的逻辑：providers/ 引擎（services.ts 服务定义与就绪判定、labels.ts 引擎显示名（content 侧也用，不拖入 provider 实现）、ai/ 预设与 OpenAI 兼容适配、mt/ 谷歌、MyMemory、百度、微软、md5、lang-map、batch、dict/ 有道与 Free Dictionary 词典）、dictionary/ 词判断与查词缓存、收藏用的词条快照（snapshot.ts）、engine 路由、inline-markup 内联标记解析与占位符编解码、cache、lang、text、errors、messaging、updates 版本比较、check、marks、polish、shortcuts 快捷键绑定与录入规则、webext.ts（browser/chrome 命名空间适配与 contextMenus/menus 差异）
src/storage/       扩展存储（chrome.storage.local）封装：local / settings（含导入导出）/ history / learning（卡片与 SM-2 排程、统计、导入导出）
src/ui/            theme.css 设计变量与设置页组件、主题应用、页面跳转（openOptions 支持 hash 深链）、popup-size.ts 应用弹窗宽高（渲染前先套 localStorage 缓存，避免开启时跳变）、version.ts 读扩展版本号
public/            manifest.json、图标（原图在 assets/icon-master.png，矢量源在 assets/icon-master.svg）与 _locales/zh_CN/messages.json（manifest 的 name / description 走 __MSG_extName__ / __MSG_extDesc__，改文案改这里）
scripts/           build.mjs（三次构建）、verify-dist.mjs（产物自检）、check-docs.mjs（文档路径自检）、package.mjs（打 zip，纯 Node 无依赖）
tests/             vitest 单测 + 可选真实网络测试
docs/              README.md 文档索引与维护规则、design.md 设计大纲、ui-design.md UI 设计规范、providers.md 服务商对接、privacy.html（商店用隐私政策页，GitHub Pages 发布）、store-listing.md（商店上架文案与素材）、guide/ 新手四篇
```

## 6. 关键设计（改代码前先理解）

- **四个运行环境**：背景脚本（联网：Chromium 用 Service Worker，Firefox 用事件页）、Content Script（读写页面 DOM）、扩展页面（弹窗/设置/生词本）、页面本身。扩展页面可直接用扩展存储（`src/storage/local.ts` 经适配层），不需要经过背景脚本。
- **跨浏览器适配层**：业务代码不直接写 `chrome.*`，统一走 `src/core/webext.ts` 的 `ext()`——优先 `globalThis.browser`（Firefox 与 Chrome 148+ 原生 Promise），否则 `globalThis.chrome`；判定标准是 `runtime.id` 存在。`hasExtension()` 供「非扩展环境退内存」用。`contextMenus` 在 Firefox 叫 `menus`（别名），用 `menusApi()` 取、`clearMenus(done)` 包掉 Promise 与回调两种签名。manifest 一份清单同时声明 `background.service_worker` 与 `background.scripts`：Chromium 用 SW、Firefox 用事件页，所以 `minimum_chrome_version` 抬到 121（更早的 Chrome 拒绝带 `scripts` 的 MV3）。Firefox 事件页空闲约 30 秒会卸载且 Port 不保活，`jobs.ts` 在任务表非空时每 20 秒调一次 `runtime.getPlatformInfo()` 重置空闲计时，任务清空即停；Port 消息进 `handleJobMessage` 前先过 `isJobRequest()`，未知 `kind` 或空 `requestId` 不得建任务，否则 keepalive 会把事件页永久钉住。
- **入口**：只有 `action.default_popup`（`src/popup/`，默认 340×600，尺寸由 `settings.popupWidth` / `popupHeight` 决定，点到别处即关）；manifest 里没有 `side_panel`，右键菜单只有「翻译选中内容 / 翻译此页」。设置页与生词本是独立标签页，页翻译命令由弹窗底部 `PageButton` 发出：左段是「翻译本页 / 取消 N/M / 重译本页」，已译页面多一枚「还原本页」分段；右段箭头向上弹出「网页翻译设置」菜单（「双语显示 / 覆盖原文」按当前页面实时切换，不重发请求），点菜单外关闭。输入框右上角 × 清输入、结果与收藏态并聚焦回输入框；弹窗打开及从历史 tab 切回翻译都会聚焦输入框。
- **版本检查**：设置页顶栏在分类右侧始终显示当前版本（`extensionVersion()` 读 `runtime.getManifest().version`），打开设置页时经后台 `runtime.sendMessage({type:'yuyi:check-update'})` 问最新版本。SW 是唯一联网处：`background/update.ts` 用 `fetch` 读 GitHub `releases/latest`（10 秒超时），`core/updates.ts` 只按数字段比较（忽略 `v` 前缀与预发布后缀），快照写 `chrome.storage.local` 的 `update.v1`、6 小时内直接复用；失败静默回退到快照。只有比本机新才回 `{latestVersion, releaseUrl}`，设置页在原位渲染高亮「新版本 vX.Y.Z」，点击标签在新标签页打开 Release 说明（`target="_blank"` + `rel="noreferrer"`）。GitHub 公开接口带 CORS 通配头，**不申请 `api.github.com` 主机权限**；它是普通一次性消息，不要塞进 Port 任务（无需 keepalive），请求/响应由 `isUpdateCheckRequest()` / `isUpdateCheckResponse()` 双向校验。
- **Content Script 不能跨域 fetch**：MV3 里 fetch 受页面 CORS 约束，所有翻译请求必须走 SW（`chrome.runtime.connect({name:'yuyi'})` 的 Port 协议，见 `src/core/messaging.ts`）。SW 收到 `translate` 任务后边收边 `delta`、结束发 `done`、失败发 `error`；请求 ID 由界面生成，用 `requestId` 对齐。
- **引擎路由**：翻译面板存有序数组 `translateEngines`（至少一个，第一位是主引擎 `primaryTranslateEngine()`；`EnginePicker` 支持拖动把手或聚焦后 ↑/↓ 排序，顺序即结果卡顺序，弹窗与设置页共用）；网页翻译 / 检查 / 润色三个槽位（`pageEngine` / `checkEngine` / `polishEngine`）各存一个引擎 id（`ai:<providerId>`、`mt:baidu`、`mt:microsoft`、`mt:google-free`、`mt:mymemory`）→ `resolveEngine()`。多引擎时 `jobs.ts` 按 `TranslateJobRequest.engineIds` 并发、`delta` 带 `engineId`、每引擎回一条 `engineDone`（成功带译文，失败带 code/message），`done` 取第一个成功结果且历史只记一条；划词把整个 `translateEngines` 当 `engineIds` 传下去，网页翻译不传、只跑主引擎。content 侧算引擎名用 `providers/labels.ts` 的 `engineLabelOf()`，**别 import `registry.ts`**（会把 provider 实现一起拖进 content bundle）。**没有失败降级**：未配置或运行失败直接报 `config` / 原始错误（多引擎里只影响那一张卡），是否可用由 `services.ts` 的 `missingMtFields()` / `aiProviderMissing()` 统一判定，UI 与运行时共用。
- **语言方向（智能目标语言）**：`settings.targetLang` 可以是 `smart`（默认值）：其他语言译成中文、中文译成英文，判据是 `src/core/lang.ts` 的 `detectLang()`（按书写系统占比，假名优先、韩文比例优先于汉字，所以日语韩语不会被当成中文）。解析一律在客户端做：弹窗与划词在发请求前解析，网页翻译**整页只解析一次**（前 12 段拼样本）后用同一个值做跳过判断、分批与 `span[lang]`；`jobs.ts` 只做兜底。
- **服务配置（settings v2）**：`settings.services` 存四家 MT 服务的开关与凭证（百度 appId/secret、微软 key/region/endpoint），`settings.aiProviders` 存 AI 服务实例（含 `reasoningEffort` 思考强度：`''` 跟随模型默认、`low` / `medium` / `high`；空串时请求体不带 `reasoning_effort`），`settings.translateEngines` 存翻译面板与划词共用的有序引擎数组（第一位即主引擎）；旧版 `mtEnabled` 与单个 `translateEngine` 读入即迁移，载荷 `version: 2`。划词上下文长度与范围分别由 `settings.selectionContextChars`（前后字符数，默认 600）与 `settings.selectionContextScope`（`segment` / `section` / `page`，默认 `section`）控制。
- **缓存**：`src/core/cache.ts` 有主缓存 `cache.v1`（最多 1000 条）与段缓存 `cache.segments.v1`（最多 3000 条），都落盘 `chrome.storage.local`、SW 内再放内存 Map 加速；TTL 7 天且**滑动过期**（命中刷新 `at`，7 天未被用过才失效）。主缓存键 = 引擎 + 修订（AI 引擎为 `PROMPT_VERSION` + 模型，MT 引擎固定值 2）+ 语言 + 上下文（只有 AI 引擎计入；MT 不读上下文，同一句跨页面复用）+ 原文；段缓存键 = 引擎 + 修订 + 语言 + 单段原文（不含上下文与批内顺序）。原文与上下文进键前归一空白、零宽字符、宽空格与换行写法（保留段落结构）。网页翻译请求带 `cacheSegments: true`：批次命中直接回；否则逐段查段缓存，只把未命中的段发给引擎（部分命中整批回包、不推流），拼好后回写段缓存与批次缓存，所以不同批次里重复出现的句子（改版页面没变的段落、站内同一句话）也能复用。网页翻译读缓存时校验内联标记，条目损坏就丢弃重译。改 prompt 或换模型后旧译文自动失效；设置页「清空译文与词典缓存」同时清主缓存、段缓存与 `dict.v1`。
- **词典链路**：输入/选区是**单个词**——1–40 个拉丁字母（可带撇号/连字符）或 1–4 个汉字，两端标点先裁掉；`parseDictionaryQuery()` 给出 `en-zh` / `zh-en` 方向，`dictionaryQueryFor(settings, text)` 再叠加开关与服务能力（Free Dictionary 不能查中文词，遇到中文直接走翻译），弹窗与气泡据此发 `{kind:'dict'}` 任务（`messaging.ts`），由 `jobs.ts` 调 `core/dictionary/lookup.ts` 查 `src/core/providers/dict/` 的服务：有道 `jsonapi`（`ec` 英→中：音标 + 英美发音、中文释义、英英释义、词形变化、双语例句、词组；`ce` 中→英：拼音 + 发音、英文对应词、中文例句的英文译文）或 Free Dictionary API（英英释义、音标、例句，仅英→中）。结果以 `dictDone` 事件回界面，`src/app/DictCard.tsx`（弹窗）与 `bubble.ts` 的 `buildDictionaryCard()`（气泡）按 `settings.dictionary.sections` 的六项开关裁剪（词典卡固定用默认宽度 340，不跟短选区一起收窄）。词典未收录（`entry === null`）或请求失败时**刻意回退**到翻译：`DictJobRequest` 带 `engineIds` 时跑全部已勾选引擎（顺序即结果卡顺序），不带时退回主引擎（`primaryTranslateEngine()`）；弹窗 `useJob` 与气泡 `requestWordLookup` 都消费 `engineDone` / `done` 的多引擎结果，`JobResult.notice` 里说明「词典未收录 / 查询失败，已改用翻译」；命中词典仍只回 `dictDone` 一张卡——这是唯一允许的降级，只作用于查词；查词缓存落盘 `chrome.storage.local` 的 `dict.v1`（键 `服务:小写词`，TTL 24 小时滑动：命中刷新时间、上限 200 条；过期与坏条目在读入时丢弃，SW 被回收后照样命中）。发音用 `dictvoice?audio=<词>&type=1|2`，失败退回 `speechSynthesis`。
- **划词链路**：`selection-hit.ts` 统一读取选区，三种来源按顺序尝试——① 输入框/文本域的 `selectionStart/End`（截 `value`，`password` 与数字/日期类不参与）② `window.getSelection()` 的 Range ③ 拖动过程中从 `pointerdown / pointermove / mouseup` 的 `composedPath` 里累计到的 open `ShadowRoot`（不是只看 mouseup 那一个事件），用 `getComposedRanges()` 重建 Range，重建不出文字时用 `selection.toString()` 兜底 + 鼠标点定位。触发也汇合到一处：`mouseup`（立即）、`selectionchange`（140ms 防抖，键盘/触摸选区靠它）、`pointerdown` 收尾（指针按住期间不响应）；拿到文字与语境（页面标题 + 网站 + 所在块前后 N 字符 + 按「上下文范围」装配的章节标题链 / 相邻段 / 列表 / 表格，整页范围再加页面大纲与首段，总预算 2000 字；所在块取选区最近的块级祖先（`pickBlock`），跨块选区取起点块到终点块之间的窗口；相邻段跳过 nav / aside / footer / pre / code 等标签噪音、无 ARIA 的站点框架（`isChrome`：header/menu 类标签、landmark role、id/class 黑名单）与链接/按钮文本占比 ≥0.5 的导航块，评论区与聊天界面按对话顺序取上下各最多 2 条相邻评论/消息（上文远→近、下文近→远），与源语言不同的段落同样跳过；选区在块里定位不到时不带段落窗口；超过 2000 字的选区照常翻译，但只带标题与网站）。输入框的语境按 `aria-labelledby` → `aria-label` → `label[for]` → 包裹 `<label>` → `placeholder` → `fieldset legend` 的顺序取；iframe 里 `pageContext()` 在同源时改用顶层窗口的标题与域名。随后光标右下角（无光标时用选区末端）出现 28px 插件图标（`assets/icon-master.svg` 以 `?raw` 内联进 Shadow DOM），点它经同一条 Port 协议发翻译任务 → 气泡（Shadow DOM）贴在选区下方：宽度取选区矩形宽 + 卡片内边距（`BUBBLE_WIDTH_EXTRA = 56`，正文比选区宽约 8px；下限 240、上限视口宽的一半且不超过 `视口 - 24`，视口窄到半宽不足 240 时保留下限；拿不到宽度时 340；词典卡固定 340），按住头部可拖动（拖动后固定位置，不再跟随滚动）；头部 × 左边的钉子把面板钉住（`bubble.isStuck()`）——钉住只阻止关闭：点页面别处、换选区、滚动都不关闭，未拖动过仍贴选区跟随（滚动、换选区后在新区位重排），拖动过才固定在拖到的位置，钉住期间点图标翻新选区时 `current` 仍是面板正在展示的那份（图标指向新选区用 `pendingHit`），再点钉子、`Esc` 或 × 解除。打开气泡前按 DOM 结构扫一遍选区（`scanSelectionText()`）：文本里夹到 `<script>` / `<style>` / `<noscript>` / `<template>`，或元素被 `display:none` / `visibility:hidden|collapse` / `content-visibility:hidden` 隐藏时进入 guard 态——正文只放这次原文的模糊预览（最多 240 字），盖一层黄色提示「选中了隐藏内容，请重新选择或继续翻译」、一句后果说明（继续翻译会跳过隐藏内容，整段都不可见时按原文发送、译文可能是一段代码）与「继续翻译」按钮，不发请求、底栏收起；点「继续翻译」只把扫出来的可见文本发出去（可见文本为空才退回原文），关气泡或换选区即清空。请求带 `engineIds`（整个 `translateEngines`）。**所有句子翻译（单引擎也一样）都渲染成 `.engine-result` 结果卡**：卡头是服务名、状态点与右侧四枚 22px 纯图标动作（朗读 / 复制 / 收藏，AI 卡在完成态多一枚「扩上下文」，用途只靠 `title` / `aria-label`），下面是译文；每张卡的复制、收藏、朗读只作用于自己那份译文，失败的卡只红自己。单词/词典卡底栏是朗读 / 复制 / 收藏，词典卡最左另有「引擎翻译」：点它跳过词典、把这次划词改发 `translate`（`selection.ts` 的 `engineMode`，等同临时关掉词典、不改设置），按钮收起、重试仍走引擎、引擎结果底栏最左换成「词典翻译」（`onDictionaryTranslate` 复位 `engineMode` 并重新查词典，命中 `dict.v1` 秒回），错误态也保留这枚按钮；整句完成时不再有底部动作组，底栏只留「上下文预览」（有语境时点开显示本次实际发出的上下文，没有语境就整条收起）；加载态文案是「正在用 N 个引擎翻译」（单引擎为「正在翻译」）。「扩上下文」只在范围不是整页、有块元素且选区不超过 2000 字时出现，点了用整页结构重译一次。图标与气泡挂载点会避开全屏：`document.fullscreenElement` 存在时挂进全屏元素。素材：选区文本保留换行（行内空白压成单个空格，最多留一个空行），译文因此与原文分段对齐；气泡里的译文能直接拖选复制，选中高亮是气泡自带的一条（不依赖宿主页）。流式渲染只往下追加文本节点，不重建 `<pre>`，所以边生成边选也不会被打断。`Esc` 或右上角 × 关闭。
- **网页翻译链路**：弹窗底部「翻译本页」/ 右键 / `Alt+P` → SW `page.ts` 用 `tabs.sendMessage` 转给 content script → `page/collect.ts` 从 `document.body` 挑「不含块级子元素的块级元素」当单元（跳过代码 / 输入框 / 隐藏 / 已译 / 已是目标语言），同时由 `page/inline.ts` 把带格式的内联片段（`a` 与 `b/strong/i/em/u/ins/s/del/mark/code/kbd/samp/var/sub/sup/small/q/cite/abbr`，以及按 computed style 对比父节点识别出的加粗 / 斜体 / 下划线 / 删除线 / 背景高亮）包成 `<yN>…</yN>` 编号标记，`translate.ts` 发的是标记文本（没有内联格式的段落仍是纯文本）→ `page/text.ts` 按 8 段 / 1200 字符分批 → 每批走同一条 Port（`silent:true` 不写历史，`cacheSegments:true` 让批次只发没命中过的段）；引擎层对 `mt:` 引擎把标记换成 `【N】` / `【/N】` 方括号占位符再发、回包再还原（百度会把 `<y0>` 当 HTML 标签在多段拼行里跨段重排 / 泄漏），单段校验不过就单独重发一次，仍不过才降级纯文本，坏译文不进缓存 → `page/render.ts` 把译文写回 `span[data-yuyi="trans"]`（双语追加在原文块末尾；仅译文模式把原有子节点搬进 `span[data-yuyi="orig"]` 隐藏）；带模板的单元由 `page/inline.ts` 解析标记、按本地 descriptor 用 `createElement` 重建链接与格式（`a` 的 `href` 只放行 http/https/mailto/tel 与相对 `/` `#`，绝不 `innerHTML` 引擎输出），标记丢失 / 重复 / 嵌套错乱 / 片段超过 48 个时整段降级纯文本 → `page/pill.ts` 在页面右下角显示进度 / 取消 / 重试 / 还原 → `MutationObserver`（500ms 防抖）只扫新增节点，过滤 `[data-yuyi]` 自己的节点；`location.href` 变化触发整页重扫。呈现方式实时切换走 `PageCommandName 'mode'`（`PageCommand.mode`）→ `translate.ts` 的 `applyPageMode()` → `render.ts` 的 `switchPageMode()`：在已译单元上就地搬移 `[data-yuyi="orig"]`，不重发请求，同时把 `settings.pageMode` 写回。AI 引擎的系统提示词要求原样保留编号标记（`PROMPT_VERSION` 3；改标记规则要跟着升版本，让旧缓存失效）。
- **快捷键（可编辑）**：`settings.shortcuts` 存 `selection` / `page` 两个绑定（`{code, alt, ctrl, shift, meta}`）或 `null`（未设置）。`src/core/shortcuts.ts` 负责事件→绑定、校验与文案：组合里必须带 Ctrl 或 Alt，Win / Command 键和浏览器保留组合直接拒绝，`normalizeShortcuts()` 读入时把非法值回退默认、两个动作撞键时优先保 `selection`。**MV3 的 `chrome.commands` 只有 `getAll()`，没有 `update()`**，所以 manifest 里的原生命令固定是 Alt+T / Alt+P：SW 收到 `onCommand` 后先 `loadSettings()`，只有该动作的绑定仍等于默认值才转发给标签页；用户改过的动作由 content script 在页面里监听 `keydown`（capture）执行。两条路径可能同时触发，content 用 200ms 的 `lastAction` / `lastActionAt` 去重；自定义键只在网页有焦点时生效，`page` 只认顶层帧，站内脚本的 `preventDefault` 或更早的 capture 监听可能抢走按键。设置页的 `ShortcutSection` 负责录制：按 `Backspace` / `Delete` 清除、`Esc` 取消、非法与重复组合就地报错。
- **服务商契约**：实现 `TranslateProvider`（`id` / `label` / `kind` / `translate()`），单段可流式、多段走批量 JSON。新增 MT 服务三步：写 `src/core/providers/mt/*.ts` → 在 `services.ts` 加服务定义（凭证字段 / 就绪判定 / 工厂）→ `registry.ts` 与设置页自动出现。新增 AI 服务只需在 `ai/presets.ts` 加一条预设（OpenAI 兼容协议）。
- **检查链路**：`splitForCheck()` 按 1400 字符切段（保留原文 offset）→ 每段一次 AI 调用 → `parseIssues()`（zod 宽松枚举 + JSON 抽取）→ `locateIssues()` 用 quote 三级定位（精确 → 忽略大小写 → 忽略空白）→ `mergeIssues()` 按位置去重 → `applyIssues()` 得终稿。定位失败的条数计入 `dropped`，UI 会明说，不假装定位成功。
- **润色链路**：AI 只输出润色后的全文（流式），**diff 全部由前端计算**（`diffArrays` + `Intl.Segmenter` 分词），修改清单也从 diff 生成，不让模型给偏移量或理由。
- **Mark 模型**：`{ kind: 'equal'|'del'|'ins'|'warn', severity?, state?, issueId? }`。检查默认是「原文划掉（红/黄按严重度）+ 绿色改法」；点「忽略」变成灰色虚线的 warn；润色是 git diff 风格。颜色语义：红=错误、黄=警告、绿=修改后、灰=已忽略。
- **检查/润色的引擎槽**：`settings.checkEngine` / `polishEngine`，留空 = 自动（按翻译面板的引擎顺序找第一个可用 AI，否则用第一个可用 AI 服务）。只能用 AI，没有 AI 时错误码是 `config`，UI 给「去设置」。
- **AI JSON 容错**：`extractJsonObject()` 剥掉代码块 / 前后缀 → zod 校验 → 失败一次修复重试（把上次输出回灌）→ 仍失败报 `parse`，绝不猜。
- **收藏链路**：气泡结果卡「收藏」（单词/词典卡在底栏；`selection.ts` 调 `saveCard`，带原文 / 译文 / 页面标题 / URL / 语言对；卡片已无 `context` 字段，旧数据读入即丢弃；单词把词典服务返回的 `DictionaryEntry` 存成 `dictionary` 快照，句子取译文）与弹窗结果卡「收藏」（`TranslatePanel`，只有译文结果可收藏）。快照由 `src/core/dictionary/snapshot.ts` 收敛：音标 / 释义 / 英英释义 / 词形 / 例句 / 词组六类，条数与长度都有上限，坏数据丢弃。同一 `text + targetLang` 视为同一张卡（同一个词句换译入语言算另一张卡）：重复收藏直接返回已有卡、不再写入，按钮显示「已收藏」，**不新增卡片、不改动已存内容与 SRS 进度**。
- **学习链路**：`src/storage/learning.ts` 存 `learning.v1`（`{version, cards, days, correct}`）→ 卡片字段含 `dictionary`（词典快照，旧卡为 `null`）/ `ease / interval / dueAt / reps / lapses`，`schedule()` 是简化 SM-2（again 10 分钟后重来并重置 reps、hard 间隔 ×1.2、good 首次 1 天 / 第二次 3 天后按 `interval × ease`、easy 在 good 基础上 ×1.3 且 ease +0.15，区间 1.3–2.8）→ `dueCards()` 按到期时间升序取前 20 张给复习台 → `gradeCard()` 同时累加 `days[今日]` 与 `correct`（只有 again 算错）→ `bookStats()` 派生今日新增 / 待复习 / 连续天数 / 正确率。导入只并卡片、不并统计；导出是 `{version, exportedAt, cards}` 的 JSON。生词本列表有快照时渲染音标（可点发音）、释义、英英释义、词形与例句的富卡片，没有快照退回 `translation` 纯文本；复习台答案仍只用 `translation`。
- **设置备份与迁移**：`src/storage/settings.ts` 的 `exportSettingsFile()` 把整份设置写成 JSON（写前先 `normalizeSettings()`）。导出入口是设置页的原生 `<dialog>` 选项框：默认「不含密钥」，`services[].appId/secret/key` 与 `aiProviders[].apiKey` 清空后才写，文件仍是 `{version: 1, exportedAt, settings}` 明文；只有选择「包含密钥」才写完整凭证，而且必须设置密码——文件改写成加密信封 `{version: 2, exportedAt, encrypted: true, kdf: 'PBKDF2-SHA-256', iterations, salt, iv, data}`：PBKDF2-SHA-256 迭代 600,000 次派生 AES-256-GCM 密钥，盐 16 B、IV 12 B，salt / iv / data 都是 base64，明文密钥不进文件。密码至少 8 位，导出对话框要求输入两次确认；忘记就无法恢复（GCM 没有找回通道）。`hasSensitiveSettings()` 供导入确认判断文件没有任何凭证、且本机有凭证时多提醒一句。`openSettingsFile()` 按 `encrypted` 标记分流明文与加密文件：明文交给 `parseSettingsFile()` 校验信封（必须 `version: 1` 且 `settings` 至少含一个已知字段，空 settings / 缺版本的文件直接拒绝）、拒绝未知版本与非设置文件后再收敛一次；加密文件先弹「输入密码」对话框，`decryptSettingsFile()` 用同一 KDF 派生后解密，密码错或文件被改统一报「密码错误或文件已损坏」。设置页「其它 → 备份与迁移」导出 `yuyi-settings-YYYY-MM-DD.json`，导入前 `window.confirm` 二次确认。导入只覆盖 `settings.v1`，不动 `history.v1` / `learning.v1` / 缓存，也**不迁移浏览器级的 `optional_host_permissions`**（自定义 / 本地端点换设备后要重新「授权并测试」）。旧版设置载荷（`version: 1`、`mtEnabled`、单个 `translateEngine`）与旧版明文含密钥文件导入时照常生效。导入前先过大小与字段收敛：`assertSettingsFileSize()` 在读取前拒绝超过 2 MB（`SETTINGS_FILE_MAX_BYTES`）的文件，`normalizeSettings()` 对语言 / 主题 / 页面模式 / 划词触发 / 上下文长度、历史上限与弹窗宽高（320–800 × 400–600）等枚举和数值做白名单收敛，并丢弃 `aiProviders` / `glossary` / `polishChips` / `translateEngines` 里的坏条目（元素不是对象、字段类型不对、重复 id）并限制数量（AI 服务 50、术语表 500、润色 chip 50、翻译引擎 50），AI 服务温度收敛到 0–2、缺 id 时补新 id。导出同样按这个上限检查，避免生成无法再导入的备份。非敏感导出会检测 `baseUrl` / `endpoint` 里的 URL 凭证（userinfo 与 token 类查询参数），命中时在导出对话框用 `.banner.warn` 提示，不会自动剥离（避免改坏服务地址）。
- **打包**：`scripts/package.mjs` 用纯 Node（`zlib.deflateRawSync` + 手写 ZIP 结构，零依赖）把 `dist/` 打成通用包 `release/yuyi-<manifest.version>.zip`（manifest 原样）与商店包 `release/yuyi-<manifest.version>-chromium.zip`（zip 内 manifest 副本删掉 `background.scripts` 与 `browser_specific_settings`）；`release/` 已在 `.gitignore` 里。

## 7. 代码约定

1. **代码内不写注释**（用命名和文档说明意图）。
2. TypeScript strict + `noUnusedLocals` + `noUnusedParameters`；不要用 `any` 绕过。
3. UI 文案中文直接写在组件里；错误文案集中在 `src/core/errors.ts` 的类型与各 provider 里。
4. 跨模块通信必须走 `src/core/messaging.ts` 的类型化协议，不要裸字符串。
5. 新增依赖前先问自己：能否用现有 4 个运行时依赖 + 浏览器 API 做到？不能才加，并说明理由。
6. 每完成一块，交付要写清：改了哪些文件、怎么验证的、还剩什么没做/有什么风险。

## 8. 文档自迭代（每次改动必须同步）

**改代码的同时改文档，不允许「先写代码，下次补文档」。** 完整规则、文档地图和检查清单见 `docs/README.md`。

| 本次改了什么                               | 必须同步更新                                                                               |
| ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| 新增 / 删除 / 重命名源文件                 | 本文档的目录结构；`docs/guide/02-代码地图与数据流.md`                                      |
| 新增命令、脚本、依赖                       | 本文档的常用命令；用户可见的能力变化写进 `README.md`                                       |
| 新踩到的坑、新的实测结论                   | 本文档的已知陷阱；服务商相关的同时进 `docs/providers.md`                                   |
| 接入新服务商、改错误码                     | `docs/providers.md`                                                                        |
| 设计取舍变化（数据流、呈现方式、交互语义） | `docs/design.md` 对应章节                                                                  |
| 改样式、设计变量、界面结构、新增 UI 组件   | `docs/ui-design.md` 对应章节；同时改 `src/ui/theme.css` 与 `src/content/theme.ts` 两处变量 |
| 用户可见功能变化                           | `README.md` 功能章节（只写现在能做什么）                                                   |
| 里程碑推进                                 | `docs/design.md` 里程碑表（本文档 §11 只留摘要）                                           |
| 测试数量变化                               | 本文档常用命令里的数量                                                                     |
| 新增文档                                   | `docs/README.md` 的文档地图                                                                |

约定：

1. **删旧留新**：过时内容直接改掉或删掉，不要在旧说法后面追加新段落。
2. **只改涉及段落**，不做整篇重排。
3. **路径、命令、数量必须与代码一致**：`pnpm docs:check` 会校验 `AGENTS.md`、`CONTRIBUTING.md`、`docs/design.md`、`docs/providers.md` 里用反引号写出的路径是否存在，以及所有文档里的相对链接；它报错通常意味着你改了文件名却漏了文档。
4. **未经实测的结论标注 `（待验证）`**，不要写成既成事实。
5. 状态类信息（测试数、命令）以本文档为准，里程碑状态以 `docs/design.md` 里程碑表为准；设计理由以 `docs/design.md` 为准；冲突时先改本文档，再回填设计文档。
6. 教程类文档（`docs/guide/`）可以提到尚未实现的目标文件；带事实路径的四份文档不写不存在的路径。

## 9. 已知陷阱（都是实测）

### 构建、环境与发布
- **content script 必须 IIFE**：`scripts/build.mjs` 里单独用 `formats:['iife']` 打包成 `dist/content.js`；写 ESM import 会加载失败。
- **Firefox 用事件页、不用 Service Worker**：Firefox 不支持 `background.service_worker`（bug 1573659），只认 `background.scripts`；`public/manifest.json` 同时写两个键，Chromium ≥ 121 忽略 `scripts`、Firefox 忽略 `service_worker`（`web-ext lint` 会对 `service_worker` 报 BACKGROUND_SERVICE_WORKER_IGNORED 警告，另有 Firefox for Android 142 之前不识别 `data_collection_permissions` 的提示，均属预期）。Firefox 事件页约 30 秒空闲卸载（`extensions.background.idle.timeout` 默认 30000ms），**打开的 Port 不能保活**；流式任务期间靠 `jobs.ts` 的 20 秒扩展 API 调用续命，否则长请求会被腰斩。
- **Firefox 的 `chrome.*` 是回调风格、不返回 Promise**：`await chrome.storage.local.get()` 在 Firefox 拿到 `undefined`；适配层优先 `browser.*`（原生 Promise），Chrome 121–147 只有 `chrome.*` 但已 Promise 化。`contextMenus` 在 Firefox 是 `menus`（`contextMenus` 是别名），`removeAll()` 在 `browser` 下返回 Promise、在 `chrome` 下走回调，统一由 `clearMenus()` 处理。
- **Firefox 上 `Alt+T` / `Alt+P` 可能被菜单快捷键抢走**：Firefox 菜单栏 Tools 的 accesskey 是 Alt+T、Page 是 Alt+P，manifest 的 `suggested_key` 能通过 Firefox 的快捷键校验（Alt + 单字母合法）；按键被菜单截走时让用户去设置页改自定义键（content 的 keydown 路径不依赖 manifest）。
- **Firefox MV3 签名与数据同意**：`browser_specific_settings.gecko.id` 是必需项（AMO 不分配 id），`strict_min_version` 写 `140.0`；`data_collection_permissions.required` 必须声明实际外发数据——羽译把选中文字 / 网页正文 / 页面标题与 URL 发给用户配置的翻译与 AI 服务，因此填 `websiteContent` + `browsingActivity`，没有可选项所以不写 `optional`。`minimum_chrome_version` 只对 Chromium 生效，Firefox 会忽略不认识的 manifest 键。
- **Edge 商店拒绝 MV3 的 `background.scripts`**：上传校验直接报错（2026-12-13 实测；Chrome 待验证），运行时忽略；商店只传 `-chromium.zip`。
- **后台 Port 消息必须先过 `isJobRequest()`**：`jobs.ts` 的 `handleJobMessage` 以前只校验 `kind` 是字符串，未知 `kind` 或空 `requestId` 也会 `jobs.set()` + `ensureKeepAlive()`，留下永不执行、永不删除的任务——Firefox 事件页被 20 秒一次的 `runtime.getPlatformInfo()` 永久钉住，Chromium 的 Service Worker 也白耗电。现在 `src/core/messaging.ts` 的 `isJobRequest()` 按 `kind` 白名单与各自必填字段校验，`background/index.ts` 与 `jobs.ts` 都先过它；新增请求类型必须同时补 `isJobRequest()` 分支与 `tests/messaging.test.ts` 用例。
- **连接测试的 `port.onDisconnect` 必须 settle**：`src/options/test.ts` 的 `runTest` 以前在 `onDisconnect` 里只 `clearTimeout`，后台提前断开时 Promise 既不 resolve 也不 reject，设置页「测试连接」永远转圈。现在用 `settled` 标志 + `settle(action)` 统一收尾（置位、清定时器、断开端口、再 resolve/reject），超时 / `testDone` / `error` / `onDisconnect` / `postMessage` 抛错五条路径都走它；回归测试见 `tests/options-test.test.ts`。
- **存储写失败不能把已成功的翻译变成 error**：`jobs.ts` 的 `recordHistory()` 与 `cache.ts` 的 `flush()` / `ensureLoaded()` 都吞掉存储异常——翻译已成功回包，只因 `chrome.storage.local` 写失败（Firefox 走 `browser.*` 的 Promise）又发一条 error，用户会以为翻译失败。`clearCache()` 是例外：用户主动清缓存，失败要能看见。别把这份容错推广到设置 / 生词本等「写成功即成功」的路径。
- **`useJob` 的 `run()` catch 要清 `portRef`**：`postMessage` 抛错时端口可能已经死了，旧代码只置 error 不清 `portRef.current`，下一次请求复用坏端口再报一次「无法连接到扩展后台」。现在 catch 里先 `portRef.current = null` 再置 error。
- **异步 `sendResponse` 要接住异常**：`background/page.ts` 的 `void forwardPageCommand(message).then(sendResponse)` 在消息通道提前关闭时 `sendResponse` 会抛错，变成 unhandled rejection；链尾必须补 `.catch(() => undefined)`。
- **SW 约 30 秒空闲会被回收**：长流式请求期间 Port 保活；界面重开后靠 `history.v1` 恢复，不依赖 SW 内存。
- **Vite 8（Rolldown）的 `manualChunks` 只接受函数**，对象写法会构建失败。
- **本机 Node 直连谷歌报 `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`**（MITM 代理）：联网测试要 `NODE_OPTIONS=--use-system-ca`；偶发 502/504 重试即可。**happy-dom 会做 CORS 拦截**，联网测试必须 `// @vitest-environment node`。
- **正式版 Chrome 137+ 不再支持命令行 `--load-extension`**（CDP 里只有组件扩展）：验收只能在 `chrome://extensions` 手动加载；自动化 E2E 得用 Chrome for Testing（158 可下载，约 215 MB）或 Chromium。**Edge 158 正式版同样不加载**。别按 SW 是否存在判断扩展是否加载（内置「Gemini in Chrome」也跑 `background.js`）。
- **GitHub Pages 首次启用要管理员权限**：默认 `GITHUB_TOKEN` 访问 Pages API 一律 404，`configure-pages` 的 `enablement: true` 在未启用仓库上失败；首次让管理员在 Settings → Pages 选 GitHub Actions（或 admin 凭据 `POST /repos/{owner}/{repo}/pages` 带 `{"build_type":"workflow"}`）再重跑。
- **manifest 的 name / description 走 `__MSG_`**：文案在 `public/_locales/zh_CN/messages.json`，必须同时有 `default_locale: "zh_CN"`，目录名用下划线（`zh-CN` 浏览器不认）；只提供 zh_CN，其他语言回落中文；改文案后重新 build/package，`verify-dist.mjs` 会校验。Edge 商店 listing 语言按包内 `_locales` 识别（没有时后台只有 English (United States)）。
- **权限**：`permissions` 只留 `storage` / `unlimitedStorage` / `contextMenus`（`scripting` / `activeTab` 已移除，别加回；`tabs.query` / `tabs.sendMessage` 靠 `content_scripts` 即可用）；`<all_urls>` 内容脚本带「读取所有网站数据」安装警告；内置服务商固定域名进 `host_permissions`；自定义/本地端点走 `optional_host_permissions` + `chrome.permissions.request()`（必须在用户点击里调用）。**可选主机权限不支持端口**：`originPattern()` 只拼协议+主机名。
- **`action.default_popup` 设了后 `chrome.action.onClicked` 不再触发**：项目已删 `side_panel` 声明与 `sidePanel` 权限。
- **弹窗最大约 800×600，点到别处即关**：尺寸由设置 → 通用的「弹窗宽度 / 弹窗高度」决定（`settings.popupWidth` / `popupHeight`，宽 320–800、高 400–600，默认 340×600，超出上限会被浏览器截断），内部仍按固定高度预算、内容自己滚；尺寸写在 `documentElement` 的 `--popup-width` / `--popup-height` 上，弹窗渲染前先用 `src/ui/popup-size.ts` 的 `applyCachedPopupSize()` 套一遍 localStorage 缓存，否则会先按 340 排一帧再跳变；关掉后 SW 任务不中止（`removePort()` 只摘 port、不 abort），结果仍写 `history.v1`；默认 340px 下 `PolishView` 的「并排对照」（需 560px+）打不开，把宽度调过 560 才出现。**页翻译按钮只能放弹窗**：`background/page.ts` 用 `tabs.query({active:true,currentWindow:true})` 在弹窗里才拿得到网页。
- **手写 ZIP 时 EOCD 的「注释长度」在偏移 20，不是 18**：写错会把目录偏移高 2 字节清零，大小看着正常但解压工具读到 0 条目。EOCD = 4 签名 + 2 磁盘号 + 2 目录磁盘号 + 2 本盘条目 + 2 总条目 + 4 目录大小 + 4 目录偏移 + 2 注释长度。
- **PowerShell 5.1 中文坑**：写带中文的 `.ps1` 要 BOM 或纯 ASCII；别用 PS 批量改中文文档——`Get-Content -Raw` 按 GBK 解码 UTF-8、`Set-Content -Encoding utf8` 再带 BOM 会二次损坏且不可逆；改 `.md` 用编辑工具或 `[System.IO.File]::WriteAllText(..., UTF8Encoding($false))`。已跟踪文件写坏可 `git checkout --`，未跟踪只能重建；`npm` 里 vitest 的中文断言按 UTF-8 走。
- **无头截图验样式**：Edge headless 最小窗口约 500px，验 360px 弹窗要把内容放进固定 360px 容器；带入场动画的页面普通 `--screenshot` 会截到透明首帧，要 `--virtual-time-budget=6000`；不设 `data-theme` 时跟随系统深浅色（验浅色传 `?theme=light`）。

### 服务商与网络
- **免费通道现状**（详见 `docs/providers.md`）：谷歌 `clients5.google.com/translate_a/t?client=dict-chrome-ex` 可用（支持多 `q`、1200 字符正常）；`translate.googleapis.com/gtx` 会 429；微软 `edge.microsoft.com/translate/auth` 已 404；有道旧接口下线；腾讯 transmart 需鉴权。
- **没有失败降级**：`translateWithFallback()` / `fallbackEngineIds()` / `usedFallback` 已删除，`translateText()` 只用传入引擎，未就绪/运行失败直接抛；旧名字都是过时说法。
- **有道词典接口非官方公开 API**：`GET dict.youdao.com/jsonapi?q=<词>` 免 Key；`simple.word[0]` 音标、`ec.word[0]` 中文释义（`trs`）/词形（`wfs`）、`ee.word.trs` 英英（`ee.source.name` 可能是 Wikipedia，优先 `collins_primary.gramcat[].senses[].definition`）、`blng_sents_part` 双语例句、`phrs.phrs` 词组。未收录返回 200 且只有 input/meta/le/lang（`meta.isHasSimpleDict === "0"`），判「找到」看释义非空。发音 `dictvoice?audio=<词>&type=1|2`。解析失败按查词失败回退。
- **有道中→英的字段在 `ce`**（不是 `ec`）：英文词在 `ce.word[].trs[].tr[].l.i` 节点数组（含空格字符串，按序拼 `#text`），词性 `l.pos`；拼音优先 `ce.word[].phone` → `simple.word[].phone` → `ce_new.word[].phone`；中文发音 `type=1`；没有 `ce` 的查询返回 `null` 回退翻译。
- **Free Dictionary API 用 404 表示未收录**：`api.dictionaryapi.dev/api/v2/entries/en/<词>`，必须在 `ensureOk()` 之前判 404 为「未收录」；只有英英/音标/例句，不能查中文（`supportsChinese:false`，`lookupWord()` 直接报 `config`，`runDict` 不会显示查询失败）；设置页按 `capabilities` 禁用展示项。
- **查词回退是唯一例外**：词典未收录/超时/解析失败静默改走翻译并带 `notice`；多引擎回退必须整条链路带 `engineIds`（`DictJobRequest` → `runDict()` 的 `translateAndReport` → `translate-client.requestWordLookup` → 弹窗 `useJob` 的 dict 分支），缺一处退回单引擎；命中词典仍只发 `dictDone`。
- **页面内播放发音可能被站点 CSP 拦截**：`new Audio(url)` 在宿主页 `media-src` 白名单下会拒播（弹窗不受影响），`playPronunciation()` 失败退回 `speechSynthesis`（待验证具体站点表现）。
- **百度签名要 MD5**（`crypto.subtle` 只有 SHA 系）：自带 `src/core/providers/mt/md5.ts`；改签名必须跑 `tests/services.test.ts` 与 Node `crypto` 的对拍。
- **百度标准版 QPS = 1**：适配器用模块级 1 秒时间片 `waitForSlot()` 串行，网页翻译一批 8 段会排队，批内别加并发（否则 54003）。**百度单次 q ≤ 6000 字节**：`chunkByBytes()` 按 UTF-8 字节切；多段先换行拼一条再按 `trans_result` 还原，条数不符退回逐段。**单段含 `\n` 时百度返回多条 `trans_result`**：`parseBaidu()` 保持严格，单段多行走 `parseBaiduLines()` 拼回 `\n`。
- **必应 = 微软同一条 Azure v3**：免 Key 的 `www.bing.com/ttranslatev3` 需要页面 IG/IID、返回空体，已弃用；界面合并为「微软 / 必应」。区域资源必须带 `Ocp-Apim-Subscription-Region`，403 多半是区域不匹配或 Key 无效。
- **Gemini 走 OpenAI 兼容层**：Base URL 是 `https://generativelanguage.googleapis.com/v1beta/openai`（不是 `/v1beta/models`），复用 OpenAI 适配器；预设模型只是建议，可手改。

### 设置与存储
- **settings v2 迁移**：载荷 `version` 升到 2，旧 `mtEnabled` 合并进 `services`，单个 `translateEngine` 迁成单元素 `translateEngines`，随后删旧字段；不要再写 `mtEnabled` / `translateEngine`；`normalizeSettings()` 对所有凭证字段做字符串收敛。
- **设置页深链**：`openOptions('services:baidu')` → `options.html#services:baidu`；`chrome.runtime.openOptionsPage()` 不能带 hash，改用 `chrome.tabs.create`。
- **导入/导出的加密与收敛**（实现见 §6）：不含密钥的导出把凭证写成空串，导入仍整体覆盖 `settings.v1`，会清空本机密钥（确认框只在文件没凭证且本机有凭证时多提醒）；要带密钥必须重新导出并选「包含密钥」。含密钥文件是加密信封 v2（PBKDF2-SHA-256 600,000 次 → AES-256-GCM，盐 16B/IV 12B/base64）；顶层必须校验 `version:2` + `encrypted:true` + `kdf` + 合法 `iterations` + 三段都在；AES-GCM 自带完整性校验，任意改动统一报「密码错误或文件已损坏」，不要细化（避免解密 oracle）。base64 必须规范（长度 4 的倍数、标准字符），salt/iv 解码后必须 16/12B，`data` 24 字符–4MB；读取阶段只解码 salt/iv。导入先收敛：`normalizeSettings()` 丢坏条目/回退枚举（`glossary:[null]` 曾让 `glossaryBlock()` 抛 TypeError 被误报成网络失败）；>2MB 直接拒绝；明文必须 `version:1` 且 `settings` 至少含一个已知字段，`{"settings":{}}` 会被拒绝。导出按上限检查；非敏感导出检测 `baseUrl`/`endpoint` 里的 URL 凭证并用 `.banner.warn` 提示，不自动剥离。导入只覆盖 `settings.v1`，不动历史/生词本/缓存，不迁移浏览器级 `optional_host_permissions`。

### 划词、选区与 Shadow DOM
- **划词 UI 全在 Shadow DOM**：气泡/图标挂 `document.documentElement` 下、样式字符串注入，content 不引 React；`content.js` 约 104KB（gzip 35KB），界面侧只许 import `core/dictionary/{word,query,format,audio}.ts` 这类轻模块，`lookup.ts` / `providers/dict/*` 经 `registry.ts` 会把解析器拖进 content bundle（实测 +8KB）。
- **自己的 UI 不能触发划词**：监听里用 `event.composedPath()` 判断是否自己的宿主。
- **Shadow DOM 选区 `window.getSelection()` 读不到**：Chromium 把选区端点顶到宿主，`getRangeAt(0).toString()` 为空（issue 41112024，官方视为预期）；收集 `composedPath` 里的 open `ShadowRoot` 传给 `selection.getComposedRanges({shadowRoots})`，再 `document.createRange()` 重建（跨根会抛，退回 `shadowRoot.getSelection()`）。
- **划过最后一个字后 mouseup 的 `composedPath` 没有内层 root**（拖到 padding/按钮松手时只剩外层）：把 `pointerdown/pointermove/mouseup` 里出现过的 root 都记住（去重、上限 32、剔除自己的 UI 与 `isConnected===false`）整组传进去，否则不出图标。
- **shadow 选区的 Selection 有三个假象**：`isCollapsed===true`（其实有选）、`getRangeAt(0)` 是塌缩在文档级祖先上的空 Range、`anchorNode/focusNode` 被重定向；只有 `toString()` 有字。判空不能只看 `isCollapsed`，跨根重建的空串要用 `toString()` 兜底 + 鼠标点定位。
- **`Range.toString()` 会把隐藏文本带出来**：整块选中时 `<script>` 文本会拼进来（`display:none` / `visibility:hidden|collapse` / `content-visibility:hidden` 同理）。按 DOM 结构跳过 script/style/noscript/template 与隐藏元素，**不要按文本特征过滤**（`//<![CDATA[` / `function(` 会误伤教程代码）；可见文本为空才退回 `range.toString()`。
- **输入框里的选区不进 Selection API**：`<input>`/`<textarea>` 只能用 `selectionStart/End` 截 `value`，没有 Range，图标位置退化成控件矩形或鼠标点；`type=password` 永不上送，number/date/range 等按白名单排除。
- **`all_frames:true` 后网页翻译必须显式 `frameId:0`**：否则每个 iframe 各开一份页翻译；右键划词用 `info.frameId` 只发给点击帧；`Alt+T` 不带 frameId 让每帧自判。
- **`crypto.randomUUID` 在 http 页面可能不存在**：请求 ID 必须有 fallback（`translate-client.ts` 已处理）。
- **隔离世界里补 `history.pushState` 看不到页面调用**：SPA 换页只能靠 `location.href` 比对触发整页重扫。
- **选区所在块只取最近块级祖先**：`pickBlock()` 遇到第一个有文字的块级祖先就停；`maxChars` 向外扩张会把整块评论列表当「所在块」（B 站实测）；Shadow DOM 选区直接以宿主为块（`root.host`），不要求宿主是块级。
- **Shadow DOM 里的文字不在宿主 `textContent` 里**：`structure.ts` 的 `collectText()` 递归穿透 open shadowRoot（深度 8）并跳过 style/script 等不可见文本，`textOf()` 统一收口；`edgeUnit()` 靠 `parentAcrossShadow()` 跨根找兄弟，嵌套 shadow 也能取到另一条评论。
- **没有语义标签的站点框架靠交互密度识别**：`isChromium()` 看自身与 ≤6 层祖先的 header/nav/aside/footer/menu 标签、landmark role 与 id/class 黑名单，`interactiveDensity()` 把链接/按钮文本占比 ≥0.5 判为导航；下钻候选只走块级子元素。
- **跨块选区取不到段落窗口**：`buildContextWindow` 按 `indexOf` 定位在跨 `p`/`li` 时失败；改用 `buildContextWindowForRange` 取起点块 head 与终点块 tail，中间按选区原文补齐。
- **超 2000 字的选区照常翻译**：上下文只剩标题与网站，底栏不给「扩上下文」。
- **iframe 里的页面标题问同源顶层窗口**：`pageContext()` 在 `top !== window` 且同源时用顶层标题/域名，跨域才回落本帧。
- **标题与大纲不要用 `innerText`**：最多 480 个标题逐个 `innerText` 会强制 layout、长文档几十 ms；统一 `headingText()`（`textContent` + WeakMap 缓存 + 超长截断）。
- **邻段过滤噪音与外语**：nav/aside/footer/pre/code/script/style/表单控件不进上下文；CJK 占比一侧 ≥0.6、另一侧 ≤0.2 视为跨语言（触发阈值：邻段 20 字、选区 12 字）。
- **会话条目识别是启发式**：`isConversationItem()` 看 tag/id/class 里的 comment/message/chat/reply/thread 并排除 body/content/header/action；自定义元素与 `li` 只收同标签兄弟；短于 12 字、每条评论多包一层 wrapper 的站点可能只拿到一条。

### 气泡与界面样式
- **`user-select` 会被宿主页 `none` 继承进来**：`:host { all: initial }` 只还原成 `auto`（仍取宿主值），必须显式 `.panel { user-select: text }`，`.head` 保持 `none`。
- **Shadow DOM 滚动条要自己画，内层滚动容器也不继承**：UA 17px 浅色系统条与深色气泡不搭，`scrollbar-color` 管不了两端箭头；用 `.panel::-webkit-scrollbar` 画 8px、滑块 `--surface-3`、轨道透明；`.ctx-text` 这类 `overflow:auto` 内层要单独写 `color-mix(in srgb, var(--text-faint) 55%, transparent)`。
- **`::selection` 会从宿主页漏进 Shadow DOM**：页面写 `::selection{background:transparent}` 时气泡里的选区完全看不见（字已选中、`Ctrl+C` 有内容）；页面加 `!important` 也压不过气泡里的 `.panel ::selection`，气泡必须自带一条（brand 40% + `var(--text)`），不要靠 UA 默认高亮。
- **页面内 UI 的主题变量是镜像**：`src/ui/theme.css` 不进 Shadow DOM，`src/content/theme.ts` 的 `CONTENT_THEME_CSS` 在 `:host` 上重声明一套，改色必须两处同步；`applyHostTheme()` 写 `data-theme`，`auto` 时移除属性走 `prefers-color-scheme`。
- **`.btn` 与 `.btn.ghost` 的语义**：`.btn` 是有边框次级按钮，`.btn.ghost` 是无边框安静按钮，主操作只给 `.btn.primary`；新按钮先看 `docs/ui-design.md` §6.1，别一屏两个主按钮。
- **原生 select 弹出列表不跟 CSS 变量**：深色下要 ① `:root[data-theme="dark"]` 与 `@media` 两处都 `color-scheme:dark` ② select 背景不能 `transparent` ③ `theme.css` 给 `select option` 补 `background-color`/`color`；弹窗引擎已改自绘菜单不受影响。
- **Shadow DOM 宿主的 `display` 别写内联样式**（会压住 `:host([data-open])`）；**`hidden` 属性压不住作者写的 `display`**，要显式补 `.foot[hidden]{display:none}`。
- **气泡的「被拖走」与「钉住」是两个状态**：拖动固定是 `dragged`、钉子钉住是 `stuck`，两者都只在关闭态（`hide()` / `destroy()` / 重新 `showAt`）才清；`position()` 只在 `dragged` 时提前返回——`stuck` 只管「关不关」，不管「在哪」，钉住后未拖动仍贴选区跟随、拖动过才固定；**气泡按钮要点到 svg 里的 path**：`event.target` 是 `<path>`，动作判断用 `closest('[data-action]')` / `closest('.pin')` / `closest('.close')`。
- **窄气泡底栏文字动作要收成纯文字**：240px 下限下四颗「图标+文字」必然换行；`applyWidth()` 给 `<300px` 挂 `compact`（收紧内边距、只隐藏非切换动作的 svg，保留「引擎翻译/词典翻译」12px 图标）；`render()` 会重置 `panel.className`，`applyWidth()` 必须在 render 末尾再调（`dragged` 时 `position()` 提前返回，宽度写不进定位）。
- **流式渲染不能重建节点**：新文本以旧文本为前缀时只往光标前追加一个文本节点，前缀对不上才整块重建；多引擎各自存前缀（`runShown: Map<engineId,string>`），共用一个 `streamedText` 会让整卡重建、拖选被打断。
- **宿主页可能在 document 上清选区**：气泡在 shadow 根 capture 拦 `mousedown/mouseup/selectstart` 冒泡；`document` 的 capture 更早、拦不住，`pointerdown` 是另一事件不受影响。
- **无空格不等于单词**：`looksLikeWord()` 含汉字只认 1–4 个连续汉字；气泡完成态只有 `view.word && latestRuns.length <= 1` 才画单词卡，多引擎必须结果卡；回归测试要覆盖中文短句 + `word:true` + 两条 runs。
- **结果卡动作是纯图标且保存异步**：四枚 `.engine-act` 必须同时给 `title` 与 `aria-label`；收藏按钮等 `BubbleHandlers.onSave` 返回 `true` 才换对勾，`false` 保持可点；单引擎也必须走 `renderRuns()`。
- **气泡译文区铺底色会吃掉骨架条**：`.skel i` 用 `color-mix(in srgb, var(--brand) 22%, transparent)`（用 `--surface-2` 在浅色下看不见）。
- **引擎排序落点只按已选行算**：用只含 `[data-selected="1"]` 行的 rect 算插入槽位（`dropEngineIndex()` 0..n），再按 `slot > from` 扣掉被拖走的自己；把手上用 Pointer Events + `setPointerCapture`，别用 HTML5 `dragstart`；`render` 的重置逻辑不要碰排序数组。
- **`diffArrays` 空 token 会被丢**：`tokenize('')` 返回 `[]`，`diffMarks` 要跳过空文本 part。

### 网页翻译
- **网页翻译写入的节点会触发自己的观察器**：译文 span 也带 `data-yuyi`，`pickScanRoots()` 必须先过滤，否则无限循环。
- **读单元文本不能用 `textContent`**：`Hello<br>world` 会粘成 `Helloworld`，`readUnitText()` 遍历节点并把 `<br>` 补成空格。
- **只译文模式不能改 `innerHTML`**：把原有子节点整体搬进 `span[data-yuyi="orig"]` 隐藏、还原时搬回原位，页面节点引用才不断；跳过已删除（`isConnected===false`）的节点。
- **内联标记可能被引擎改写或吃掉**：每个 `<yN>` 必须恰好成对出现一次，允许重排不允许嵌套；缺失/重复/嵌套错乱/片段超 `MAX_INLINE_MARKERS`（48）整段降级纯文本，绝不漏标记到页面；重建只用本地 descriptor 的 `createElement`/`textContent`，**不要 `innerHTML` 塞引擎输出**；`a` 的 `href` 只放行 http/https/mailto/tel/相对/`#`，`target` 只放行 `_blank`/`_self`/`_parent`/`_top`；改标记规则必须升 `PROMPT_VERSION`；`mt:` 引擎用 `【N】`/`【/N】` 占位符再还原，坏标记单段重发一次仍不完整才降级；缓存译文同样先校验，坏条目丢弃重译、坏结果不写缓存。
- **网页翻译要带 `silent:true`**：否则翻一页往 `history.v1` 灌 5–10 条记录。

### 学习、收藏与目标语言
- **复习队列要拍快照**：`ReviewSession` 进入时拷贝 `dueCards()`，评分后不能让队列重排，否则 `index` 跳卡/越界；复习完回列表重新算队列。
- **收藏去重按 `text + targetLang`，重复收藏直接跳过**：命中已有卡原样返回（`created:false`）且不写存储，译文/来源/SRS 都不动；导入同样去重；卡片不存 `context`（`normalizeCard()` 丢弃旧数据）；词典快照只在收藏时写一次，去重命中不覆盖。
- **`targetLang: 'smart'` 不能下发给 provider**：它只是设置值，请求前必须解析成具体语言（弹窗/划词/网页翻译各解析一次，`jobs.ts` 兜底），否则 `tl=smart` 与语言码映射报错。
- **思考强度默认不下发**：`reasoningEffort` 默认空串，`postChat` 只在非空时才带 `reasoning_effort`；OpenAI 兼容层对该字段接受度不一（不支持的老模型/网关直接 400）；设置页档位只对这一家生效。

### 快捷键
- **MV3 的 `chrome.commands` 没有 `update()`**：只能 `getAll()` 读，manifest 里 `Alt+T`/`Alt+P` 固定；SW 收到 `onCommand` 先 `loadSettings()`，只有该动作仍是默认绑定才转发，否则自定义键会变成「旧键+新键」都能用；两条路径同时触发靠 content 的 200ms `lastAction` 去重。
- **页面内快捷键会被焦点和站点抢占**：自定义键只在网页有焦点时生效（地址栏/开发者工具/扩展弹窗里不触发）；页面更早的 capture 监听或 `preventDefault` 会吞键；`page` 只认顶层帧；用户在浏览器快捷键页改的原生键设置页看不到，显示仍是 manifest 值（待验证）。

## 10. 每次改动后的验证清单

机器门禁：`pnpm check` 全绿（类型 + 单测 + 构建 + verify + docs:check）。人工冒烟（人类贡献者的最低集见 `CONTRIBUTING.md` 第 7 节，冲突时以本节为准）：

1. 重新加载扩展（Edge / Chrome / Firefox（140+）手动加载 `dist/`，见 §4）。弹窗：中英双向、多引擎结果卡顺序与拖动排序、词典卡与发音、复制/收藏/清空、历史切回后聚焦。
2. 检查 / 润色：三视图、忽略变灰、终稿；润色合并视图与纯净稿、再来一版。
3. 设置页：6 分类切换与刷新保持、顶栏当前版本与有新版时的高亮标签、主题/目标语言生效、快捷键录制/冲突/清除/恢复默认；备份导出（不含密钥与加密信封字段、导入密码错误提示）；服务添加/测试/授权/删除、引擎槽位可用性。
4. 划词：普通页/输入框/contenteditable/Shadow DOM/iframe 都能出图标；单/多引擎结果卡；窄气泡不换行；拖选复制与 `::selection` 高亮；隐藏内容 guard 态；上下文邻居与「扩上下文」；钉子钉住后点页面别处/滚动/换选区都不关闭、未拖动时仍贴选区跟随、拖动过才固定，取消后恢复失焦即关；`Esc` 关闭。
5. 网页翻译：本页按钮自动关弹窗、双语/仅译文实时切换、还原无残留；取消/懒加载补译/缓存命中；失败路径无降级、只重试失败批次。
6. 深浅色各过一遍弹窗、气泡、状态条、设置页，逐条对照 `docs/ui-design.md` 第 10 节。
7. 生词本：收藏去重、复习四档评分、统计、导入导出。
8. `pnpm package` 两个包解压都能加载。

## 11. 路线图状态

已完成：M0–M7（骨架、服务商层 + 设置页、检查 / 润色、划词、网页翻译、学习 + 打包、多服务 + 设置页重设计、词典接口）、工具栏弹窗、UI v1「柔光」、快捷键编辑、设置导入导出、Firefox 140+ 兼容（代码、addons-linter 与 Firefox 真机验收均已通过）。各里程碑的范围与验收、后续计划见 `docs/design.md` 的「里程碑与状态」表（本文只留这份摘要）。
