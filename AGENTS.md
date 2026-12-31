# 羽译（Plumet）项目约定

> 给 AI 编码助手的操作手册。与 [CONTRIBUTING.md](CONTRIBUTING.md) 的分工：这里写操作事实、不变量与验证；贡献流程看该文件，设计取舍看 [docs/design.md](docs/design.md)，文档维护看 [docs/README.md](docs/README.md)。

## 1. 项目是什么

浏览器翻译扩展「羽译」：翻译、语法检查、润色、生词学习一条线。AI 负责语境与表达，传统机器翻译负责快和便宜。目标为 Chromium MV3 ≥ 121 与 Firefox ≥ 140：`public/manifest.json` 同时声明 `background.service_worker` 与 `background.scripts`，并由 `browser_specific_settings.gecko` 适配 Firefox 事件页；`minimum_chrome_version` 为 121，`strict_min_version` 为 `140.0`。本机 Edge 157、Chrome 158 与 Firefox 均已加载验收。

## 2. 技术栈（不要随意换）

- TypeScript 固定 5.9.3；Vite 8 + React 19；纯 CSS（`src/ui/theme.css` 的设计变量），无 Tailwind、UI 组件库或状态库。
- 运行时依赖只有 `react`、`react-dom`、`zod`、`diff`；pnpm，Node ≥ 22.12（本机 24.22）。

## 3. 常用命令

```
pnpm install        安装依赖
pnpm build          构建到 dist/（页面 / background / content 三次 Vite 构建）
pnpm dev            监听构建（改动仍需到扩展页刷新）
pnpm typecheck      tsc --noEmit
pnpm test           vitest 单测（默认 575 个，另有 2 个可选联网测试）
pnpm verify         检查 dist/ 的 manifest 与页面资源引用
pnpm package        dist/ 打成通用包与商店包
pnpm docs:check     检查文档中的路径与链接
pnpm check          typecheck + test + build + verify + docs:check
```

推 `v*.*.*` 标签触发 `.github/workflows/release.yml`（ubuntu、Node 24、pnpm 11）：`pnpm check` → `pnpm package` → 通用包复制为 `release/extension.zip` → 创建 GitHub Release。标签版本必须与 `package.json`、`public/manifest.json` 一致；Release 正文只原样取 `.github/release-notes/<标签>.md`，缺文件即失败，重建会重写正文。发布步骤见 [CONTRIBUTING.md](CONTRIBUTING.md) §8。

隐私政策源码 `docs/privacy.html` 由 `.github/workflows/pages.yml` 发布到 https://isnotchangchengy.github.io/Plumet/privacy.html ；数据处理、第三方服务或权限变化时同步更新。

真实网络冒烟（会联网）：

```
$env:NODE_OPTIONS='--use-system-ca'; $env:YUYI_LIVE='1'; pnpm vitest run tests/live.test.ts
```

## 4. 加载与调试

1. `pnpm build`。Edge 在 `edge://extensions` 开「开发人员模式」→「加载解压缩的扩展」；Chrome 在 `chrome://extensions` 开「开发者模式」→「加载已解压的扩展程序」，两者都选项目根的 `dist/`。Firefox 140+ 在 `about:debugging#/runtime/this-firefox`「临时载入附加组件」选 `dist/manifest.json`，重启失效。
2. 点工具栏「羽 en」打开 `action.default_popup`（`src/popup/`）；图标被折叠时先点拼图按钮固定。后台日志：Chromium 扩展卡片「Service Worker → 检查」，Firefox 在 `about:debugging` 的附加组件条目点「检查」。
3. 改代码后重新 `pnpm build`，回扩展页刷新（Firefox「重新载入」），关掉弹窗重开并刷新已打开网页（旧 content script 失效）。

## 5. 目录结构

```
src/background/  唯一联网处，SW/事件页：菜单、快捷键、Port 任务；page.ts 转发页翻译命令；update.ts 经 GitHub Releases 检查更新（6 小时缓存、失败静默）
src/content/     划词与网页翻译（不引 React）：page/ 含 text、collect、inline、render、translate、pill；selection-hit.ts 统一读选区；scanSelectionText() 扫隐藏/脚本内容供守卫态；structure.ts 装配上下文，conversation.ts 识别对话与回复关系；ui-mark.ts 识别自身 UI；theme.ts 是页面 Shadow DOM 的主题变量镜像
src/popup/       工具栏弹窗：翻译/历史、设置条、输入框动作与清空、翻译本页及显示切换
src/options/     设置页（6 分类）：App、DictSection、EnginesSection、ServicesSection、ShortcutSection、test.ts、update.ts
src/learning/    生词本：App、CardManager、filters.ts、CardEditor、CardList、CardDictionary、ReviewSession、learning.css
src/app/         弹窗 React 组件：TranslatePanel、EnginePicker、DictCard、CheckView、PolishView、marks/MarksView、LangBar、HistoryList、PageButton、SectionTitle、useJob
src/core/        无界面逻辑：providers/（services、labels、ai、mt、dict）、dictionary/、snapshot、engine 路由、inline-markup、cache、lang、text、errors、messaging、updates、check、marks、polish、polish-eggs、shortcuts、webext
src/storage/    存储封装：local（local 与 session 读取、测试可清空）、polish-session（当前浏览器会话的润色方向与彩蛋解锁）、settings（含导入导出）、history、learning（卡片、SM-2、统计）
src/ui/          theme.css、设置页组件与主题、openOptions()（支持 hash 深链）、popup-size.ts、version.ts
public/          manifest.json、_locales/zh_CN/messages.json、图标；原图 assets/icon-master.png 与矢量源 assets/icon-master.svg
scripts/         build.mjs、verify-dist.mjs、check-docs.mjs、package.mjs（纯 Node 零依赖 ZIP）
tests/           Vitest 单测与可选联网测试
docs/            文档索引、设计/界面/服务商/商店资料、privacy.html、guide/ 教程
```

## 6. 关键设计（改代码前先理解）

- **环境**：背景脚本联网；Content Script 读写页面 DOM；弹窗/设置/生词本是扩展页面，可直接经适配层用 `src/storage/local.ts`；另有宿主页面本身。
- **跨浏览器**：业务不直接写 `chrome.*`，走 `src/core/webext.ts` 的 `ext()`：有 `runtime.id` 时优先 `globalThis.browser`，否则 `globalThis.chrome`；`hasExtension()` 供非扩展环境退内存；`menusApi()` 兼容 Firefox 的 `menus`，`clearMenus()` 统一 Promise/回调。manifest 双声明见 §1。
- **后台任务**：Content Script 不能跨域 fetch，所有引擎请求走 `chrome.runtime.connect({name:'yuyi'})` 的 Port 协议（`src/core/messaging.ts`）；SW 收 `translate` 后流式回 `delta`，结束 `done`，失败 `error`，用 `requestId` 对齐。SW/事件页空闲约 30 秒会卸载且 Port 不保活；`jobs.ts` 在任务非空时每 20 秒调 `runtime.getPlatformInfo()` 续命，清空即停。入队前必须过 `isJobRequest()`：未知 `kind` 或空 `requestId` 不得建任务。长任务由后台保活，界面关闭后仍写 `history.v1`。
- **入口**：只有 `action.default_popup`（`src/popup/`，默认 340×600，尺寸见 `settings.popupWidth` / `popupHeight`），点到别处即关；没有 `side_panel`，右键菜单只有「翻译选中内容 / 翻译此页」。设置页与生词本是独立标签页；页翻译按钮只能在弹窗底部 `PageButton`：左段「翻译本页 / 取消 N/M / 重译本页」及已译页的「还原本页」，右段箭头向上打开菜单，可实时切「双语显示 / 覆盖原文」不重发请求。输入框右上角 × 清输入、结果、收藏态并聚焦；打开弹窗、从历史切回翻译也聚焦输入框。交互视觉规范见 [docs/ui-design.md](docs/ui-design.md)。
- **移动端弹窗**：`src/ui/popup-size.ts` 的 `watchPopupViewport()` 在 Android 或匹配 `(hover: none), (pointer: coarse)` 时给根元素加 `data-mobile`。面板按宿主宽度和可见高度布局，键盘收起后恢复。桌面默认 340×600、自定义尺寸及缓存逻辑不变。
- **版本检查**：设置页顶栏常显当前版本（`extensionVersion()` 读 `runtime.getManifest().version`），打开时经 `runtime.sendMessage({type:'yuyi:check-update'})` 请后台检查。`background/update.ts` fetch GitHub `releases/latest`（10 秒超时），`core/updates.ts` 按数字段比较（忽略 `v` 与预发布后缀）；快照存 `update.v1`，6 小时内复用，失败静默回退。只有更新才回 `{latestVersion, releaseUrl}`，设置页原位渲染「新版本 vX.Y.Z」，新标签页打开说明（`target="_blank"` + `rel="noreferrer"`）。公开接口带 CORS `*`，不申请 `api.github.com` 主机权限；这是一次性消息，不塞进 Port，用 `isUpdateCheckRequest()` / `isUpdateCheckResponse()` 双向校验。
- **引擎路由**：`settings.translateEngines` 是至少一个元素的有序数组，首位即 `primaryTranslateEngine()`，`EnginePicker` 支持拖动把手与聚焦 ↑/↓，顺序即结果卡顺序。网页翻译 / 检查 / 润色槽位 `pageEngine` / `checkEngine` / `polishEngine` 各存一个 id（`ai:<providerId>`、`mt:baidu`、`mt:microsoft`、`mt:google-free`、`mt:mymemory`）交 `resolveEngine()`。弹窗与划词把整个数组当 `engineIds`；`jobs.ts` 并发，`delta` 带 `engineId`，每引擎一条 `engineDone`（成功带译文，失败带 code/message），`done` 取首个成功且历史只记一条；网页翻译只跑主引擎。content 侧只用 `providers/labels.ts` 的 `engineLabelOf()`，禁止 import `registry.ts`。**没有失败降级**：未配置或运行失败直接报 `config` / 原始错误（多引擎仅影响本卡），可用性由 `services.ts` 的 `missingMtFields()` / `aiProviderMissing()` 统一判定。检查与润色只用 AI：槽位留空时按翻译引擎顺序找首个可用 AI，否则找首个可用 AI 服务；无 AI 报 `config`，UI 导去设置。新增 MT：写 `src/core/providers/mt/` 适配器（实现 `TranslateProvider` 的 `id` / `label` / `kind` / `translate()`，单段可流式、多段走批量 JSON）→ `services.ts` 加定义（凭证、就绪、工厂）→ `registry.ts` 与设置页自动出现；新增 OpenAI 兼容 AI 只需 `ai/presets.ts` 加预设。细则见 [docs/providers.md](docs/providers.md)。
- **语言与配置**：`settings.targetLang` 默认 `smart`：其他语言译中文、中文译英文；`src/core/lang.ts` 的 `detectLang()` 按书写系统占比，假名优先、韩文比例优先于汉字，避免日语韩语误判中文。弹窗/划词请求前解析；网页翻译整页只解析一次（前 12 段取样）复用于跳过、分批和 `span[lang]`；`jobs.ts` 兜底，绝不把 `smart` 下发 provider。settings v2：`services` 存四家 MT 开关与凭证（百度 appId/secret，微软 key/region/endpoint），`aiProviders` 存 AI 实例（`reasoningEffort` 为 `''`/`low`/`medium`/`high`，默认空串，仅非空才在请求体带 `reasoning_effort`），`translateEngines` 见上；旧 `mtEnabled`、单个 `translateEngine` 读入即迁到 v2 并删旧字段。划词上下文由 `selectionContextChars`（前后字符数，默认 600）与 `selectionContextScope`（`segment`/`section`/`page`，默认 `section`）控制。
- **缓存**：`src/core/cache.ts` 管主缓存 `cache.v1`（≤1000）与段缓存 `cache.segments.v1`（≤3000），写 `chrome.storage.local`，SW 内存 Map 加速；TTL 7 天、滑动过期（命中刷新 `at`）。主键 = 引擎 + 修订（AI 为 `PROMPT_VERSION` + 模型，MT 固定 2）+ 语言 + 上下文（仅 AI 计入，MT 不读）+ 归一后的原文；段键 = 引擎 + 修订 + 语言 + 单段原文 + 该段 AI 语境（不含批内顺序）。AI 批次键按顺序纳入逐段语境。归一空白、零宽字符、宽空格与换行，保留段落结构。`cacheSegments:true` 时先查批次，未整批命中则逐段查，只把缺失段发引擎（部分命中整批回包、不推流），拼好后回写两级；缓存译文先校验内联标记，坏条目丢弃重译、坏结果不写。改 prompt/换模型使旧译文失效；设置页「清空译文与词典缓存」清主/段缓存与 `dict.v1`。
- **词典**：单次查询须为 1–40 个拉丁字母（可含撇号/连字符）或 1–4 个汉字，先裁两端标点；`parseDictionaryQuery()` 判 `en-zh`/`zh-en`，`dictionaryQueryFor(settings,text)` 叠加开关与服务能力（Free Dictionary 不能查中文，中文直接翻译）。弹窗与气泡发 `{kind:'dict'}`，`jobs.ts` 调 `core/dictionary/lookup.ts` 查 `providers/dict/`：有道 `jsonapi`（英→中用 `ec`，中→英用 `ce`）或 Free Dictionary（仅英→中，英英/音标/例句）。`dictDone` 回界面，`src/app/DictCard.tsx` 与 `bubble.ts` 的 `buildDictionaryCard()` 按 `settings.dictionary.sections` 六类开关裁剪。**唯一允许的降级是查词回退翻译**：未收录（`entry === null`）或查询失败时，`DictJobRequest.engineIds` 存在则按序跑全部已选引擎，否则主引擎；`useJob` 与 `requestWordLookup` 都消费 `engineDone`/`done`，`JobResult.notice` 提示「词典未收录 / 查询失败，已改用翻译」，命中词典只回 `dictDone`。查词缓存 `dict.v1`：键 `服务:小写词`，TTL 24 小时滑动，≤200 条，过期/坏条目读入即弃，跨 SW 回收持久化。发音用 `dictvoice?audio=<词>&type=1|2`，失败退 `speechSynthesis`。服务字段见 [docs/providers.md](docs/providers.md)。
- **划词读取**：`selection-hit.ts` 按序取 ① `<input>`/`<textarea>` 的 `selectionStart/End` 截 `value`（`password` 永不上送，number/date/range 等按白名单排除）② `window.getSelection()` 的 Range ③ `pointerdown/pointermove/mouseup` 的 `composedPath` 累计到的 open `ShadowRoot`（去重、≤32、剔除自身 UI 与 `isConnected===false`），交 `selection.getComposedRanges({shadowRoots})` 后 `document.createRange()` 重建，跨根失败退 `shadowRoot.getSelection()`，空串再以 `selection.toString()` + 鼠标点定位。触发：`mouseup` 立即；`selectionchange` 140ms 防抖（键盘/触摸）；`pointerdown` 收尾，按住期间不触发。Shadow Selection 可能 `isCollapsed===true`、`getRangeAt(0)` 是空 Range、`anchor/focus` 被重定向，不能只信它们。选区图标挂于光标右下角（无光标取选区末端），28px，SVG 以 `?raw` 内联。
- **划词上下文**：标题 + 网站 + 所在块前后 N 字 + 按范围装配的章节标题链 / 相邻段 / 列表 / 表格，整页再加页面大纲与首段，总预算 2000 字。所在块取最近有文字的块级祖先（`pickBlock`；Shadow 选区在本根找不到块时退到 `root.host`）；跨块用 `buildContextWindowForRange` 取起点块 head、终点块 tail，中间补原文；定位不到则不带段落窗口。相邻段跳过 nav/aside/footer/pre/code/script/style/表单控件、无 ARIA 的站点框架（`isChrome` 查自身及 ≤6 层祖先的 header/nav/aside/footer/menu 标签、landmark role、id/class 黑名单；`interactiveDensity` 把链接/按钮文本占比 ≥0.5 当导航），仅下钻块级子元素；跨语言邻段跳过：CJK 占比一侧 ≥0.6、另一侧 ≤0.2（邻段至少 20 字、选区至少 12 字）。读取穿透 open shadowRoot（`structure.ts` 的 `collectText()` 深度 ≤8，跳过不可见文本；`edgeUnit()` 经 `parentAcrossShadow()` 跨根找兄弟）；标题/大纲用 `headingText()`（`textContent` + WeakMap 缓存 + 截断，至多 480 个，禁止逐个 `innerText`）。输入框语境按 `aria-labelledby` → `aria-label` → `label[for]` → 包裹 `<label>` → `placeholder` → `fieldset legend`；iframe 的 `pageContext()` 同源时取顶层标题/域名。超过 2000 字的选区照常翻译但只带标题与网站，不给「扩上下文」。
- **评论与聊天**：划词「同节 / 整页」与 AI 页翻译共用 `src/content/conversation.ts` 的 `conversationAt()`，按元素语义、ARIA、对话容器和正文特征识别，禁止按域名分流。向上最多 20 层、穿透包装最多 6 层、每层每方向最多扫 8 个兄弟，单条正文最多访问 240 个节点。识别父评论、主评论已展开的直接回复与同层邻居，跳过操作区、隐藏内容、编辑区和译文。允许短句与跨语言对话，普通邻段仍过滤语言差异。划词给对话预留预算，回复、上文、下文各最多 2 条，避免列表重复。AI 网页翻译仅为对话正文附带标题和对话语境，每段最多 240 字，回复、上文、下文各最多 1 条，范围为 `segment` 或长度为 0 时关闭。覆盖模式补译用 `pageOriginal()` 找回插件记录的原文。Port 的 `segmentContexts` 与 `segments` 一一对应，部分命中、二次分批、内联标记修复都同步取对应语境。
- **气泡**：Shadow DOM 挂在 `document.documentElement` 下，全屏时改挂 `document.fullscreenElement`；只 import `core/dictionary` 的 word/query/format/audio 等轻模块，`lookup.ts` / `providers/dict/*` 经 `registry.ts` 会把解析器拖进 content。宽度取选区矩形宽 + `BUBBLE_WIDTH_EXTRA`（56），下限 240，上限为视口一半且 ≤视口−24（半宽不足 240 仍保下限），量不到用 340；词典卡固定 340；`applyWidth()` 在 `<300px` 挂 `compact`（收紧内边距、隐藏非切换动作的 svg，保留切换文案的 12px 图标）。拖动固定是 `dragged`，钉子钉住是 `stuck`，都只在关闭态（`hide()`/`destroy()`/重新 `showAt`）清；`position()` 仅 `dragged` 提前返回。钉住只阻止关闭：点别处、换选区、滚动都不关；未拖动仍贴选区跟随，拖过才固定；钉住时翻新选区，`current` 仍是展示中的内容，图标指向新选区用 `pendingHit`；再点钉子、`Esc` 或 × 关闭。打开前 `scanSelectionText()` 按 DOM 扫选区：夹到 script/style/noscript/template 或 `display:none` / `visibility:hidden|collapse` / `content-visibility:hidden` 元素即 guard：仅显示原文模糊预览（≤240 字）、黄色提示「选中了隐藏内容，请重新选择或继续翻译」、后果说明（继续会跳过隐藏内容，全不可见则按原文发送，译文可能是代码）与「继续翻译」，不发请求、底栏收起；继续只发扫出的可见文本，空才退原文；关闭或换选区清空。`Range.toString()` 会带隐藏文本，跳过按 DOM 结构而非文本特征（`//<![CDATA[`、`function(` 会误伤代码）。请求带整个 `engineIds`。**所有句子（含单引擎）渲染为 `.engine-result`**：服务名、状态点、四枚 22px 纯图标动作（朗读/复制/收藏，AI 完成态多「扩上下文」），均须同时有 `title` 与 `aria-label`；各自动作只作用本卡，失败只红本卡。AI 卡仅在完成态、范围非整页、有块元素且选区 ≤2000 字时可「扩上下文」，点后按整页结构重译。单词/词典卡底栏为朗读/复制/收藏，词典卡最左另有「引擎翻译」：跳词典改发 `translate`（`selection.ts` 的 `engineMode`，不改设置），按钮收起，重试仍走引擎，引擎结果最左换「词典翻译」（`onDictionaryTranslate` 复位并重查，命中 `dict.v1` 秒回），错误态也保留；整句完成态无底部动作组，只留「上下文预览」（实际发出的上下文，无语境则收起）。加载文案「正在用 N 个引擎翻译」/「正在翻译」。只有 `view.word && latestRuns.length <= 1` 画单词卡，多引擎必走结果卡。`looksLikeWord()` 的汉字词只认 1–4 个连续汉字。收藏按钮等 `BubbleHandlers.onSave` 确认新建或已存在才换对勾，失败提示并恢复可点。选区保留换行（行内空白压单空格、至多留一个空行），译文可直接拖选复制；流式新文本以旧文本为前缀时只在光标前追加一个文本节点，否则重建，多引擎各自保存前缀（`runShown: Map<engineId,string>`，不可共用），`render()` 后重调 `applyWidth()`（其重置 `className`）。
- **网页翻译**：弹窗「翻译本页」/右键/`Alt+P` → SW `page.ts` 用 `tabs.sendMessage` 转 content（必须 `frameId:0`；右键用 `info.frameId`，`Alt+T` 不带让各帧自判）→ `page/collect.ts` 从 `document.body` 选不含块级子元素的块级单元，跳过代码/输入/隐藏/已译/已是目标语言。`page/inline.ts` 把带格式内联片段（`a`、`b/strong/i/em/u/ins/s/del/mark/code/kbd/samp/var/sub/sup/small/q/cite/abbr` 及 computed style 对比父节点识别的粗体/斜体/下划线/删除线/背景高亮）包成 `<y0>`…`<yN>`；`page/text.ts` 按 8 段 / 1200 字分批，每批同 Port，带 `silent:true`（不写历史）与 `cacheSegments:true`。MT 引擎层把标记换成 `【N】`/`【/N】`（百度会误认 HTML 标签导致跨段重排/泄漏），回包还原；单段标记不完整先单独重发一次，仍坏才降级纯文本，坏译文不缓存。`page/render.ts` 写 `span[data-yuyi="trans"]`：双语追加在块末；仅译文把原有子节点整体搬入隐藏的 `span[data-yuyi="orig"]`，还原搬回原位，跳过 `isConnected===false`，绝不 `innerHTML` 重写。带模板时按本地 descriptor 用 `createElement`/`textContent` 重建，`href` 仅 http/https/mailto/tel/相对 `/` `#`，`target` 仅 `_blank`/`_self`/`_parent`/`_top`，绝不塞引擎输出进 `innerHTML`；每个 `<yN>` 必须恰好成对一次，允许重排不允许嵌套；缺失/重复/错乱/片段超 `MAX_INLINE_MARKERS`（48）整段降级纯文本，绝不泄漏标记。`page/pill.ts` 在右下显示进度/取消/重试/还原。`MutationObserver` 500ms 防抖只扫新增节点并过滤 `[data-yuyi]`，`location.href` 变化整页重扫（隔离世界补 history.pushState 看不到页面调用）。`PageCommandName 'mode'` → `translate.ts` 的 `applyPageMode()` → `render.ts` 的 `switchPageMode()` 就地搬 orig、不重发并写回 `settings.pageMode`。AI 系统提示要求原样保留标记，`PROMPT_VERSION` 为 4，改标记规则必须升版；缓存译文同样校验。读单元用 `readUnitText()` 遍历节点并把 `<br>` 补空格（不能只用 `textContent`）。
- **快捷键**：`settings.shortcuts` 存 `selection` / `page` 的绑定 `{code,alt,ctrl,shift,meta}` 或 `null`；`src/core/shortcuts.ts` 管事件到绑定、校验与文案：必须带 Ctrl 或 Alt，拒 Win/Command 与浏览器保留键；`normalizeShortcuts()` 非法值回退默认，两个动作撞键优先 `selection`。MV3 的 `chrome.commands` 只有 `getAll()`、没有 `update()`，故 manifest 原生命令固定 Alt+T / Alt+P；SW `onCommand` 先 `loadSettings()`，仅当该动作仍为默认绑定才转发。改过键的动作由 content 在页面 capture 监听 `keydown`；两路同时触发用 200ms 的 `lastAction` / `lastActionAt` 去重。自定义键仅网页有焦点时生效，`page` 只认顶层帧，站点更早的 capture 或 `preventDefault` 可能吞键。`ShortcutSection` 录制：`Backspace`/`Delete` 清除、`Esc` 取消、非法与重复就地报错。
- **润色口癖彩蛋**：`src/core/polish-eggs.ts` 定义三枚隐藏胶囊：防御龙（淡白，`dragon`）、极其猫（淡粉，`cat`）、八股鱼（淡蓝，`fish`）。未解锁时不渲染；连续点击 `details.polish-config > summary` 10 下且相邻间隔 ≤1000ms 才解锁，第 10 下保持展开并写当前浏览器会话的 `polishEggUnlocked: true`。彩蛋解锁、已选润色胶囊和自定义方向只存在 `storage.session` 的 `polish.session.v1`，由 `src/storage/polish-session.ts` 管理（`local.ts` 提供 `readSession` / `writeSession` / `clearSession`，非扩展环境退内存）：同一浏览器会话内关闭弹窗再打开仍保留，退出浏览器后浏览器自动清空会话存储，下次打开恢复未选方向、未解锁，三枚彩蛋重新隐藏；连续补丁串行写入避免解锁与选胶囊互相覆盖。`normalizePolishSession()` 对坏数据回退默认值，已含任一彩蛋 id 时强制视为已解锁；`Settings` 与导出文件不再包含这三个字段，`normalizeSettings()` 丢弃旧版本留在 `settings.v1` 的 `polishChips` / `polishDirection` / `polishEggUnlocked`，导入设置也不会带回临时选择。弹窗 `App` 同时加载设置与会话状态，`TranslatePanel` 经独立 `onPolishPatch` 写会话，不再用 `patchSettings` 写彩蛋或方向；会话存储读写、并发补丁、浏览器会话清空后的回退由 `tests/polish-session.test.ts` 与 `tests/popup-polish-session.test.tsx` 回归。`nextPolishChipIds()` 保证彩蛋彼此互斥、与普通方向互斥，选普通方向会清掉彩蛋。`buildPolishInstruction()` 遇彩蛋返回整份口癖提示词（自定义要求以 `【额外要求】` 追加在末尾）；`PolishJobRequest.egg` 只允许三枚已知 id，`buildPolishMessages()` 在这种请求下把该提示词当 `system`、原文单独作 `user`，不套通用润色师提示；普通润色与翻译不变。三份提示词以用户提供的三张「如何像 Gemini／GPT／DeepSeek 一样说话」图片为口癖与语气蓝本，但高于图片的是同说话人、同指称的润色契约；图片原稿不少是助手在回话，直接当润色会换掉说话人。三套各 11 组风格对照逐条写入对应 `prompt`，但不再以图片原句的轻度口吻为防御龙上限：防御龙 11 组全部升格为正式公函式叠甲，极其猫改写 3 组（晚安、你别骗我、我不会忘记）并保留 8 组，八股鱼保留 11 组，共 19 组沿用原句、14 组按同视角校正；极其猫与八股鱼各附「帮我做饭」「我好困」「准备到元旦了」三条同人称迁移示例，防御龙另加「新年快乐」高浓度目标示例，共四条，其中「准备到元旦了」专门示范省略主语的原句仍保持无主句。**最高优先级是锁定说话人、受话人与叙述视角**：彩蛋是润色而非聊天、陪聊或替原文作答；原句有「我／我的／我们／你」就保持原指称，原文没有出现的人称不补，唯一例外是原说话人可用第一人称单数「我」或极其猫的「本猫猫」自称。中文省略主语时保留无主句：原文没有「我们」就绝不能加「我们／咱们」表达共同打算，也绝不能新增「你／你们／大家」当主语、对象或动作发起者。不得把自述改成角色对原说话人的回复、安慰、评价、祝福、邀约或反问；陈述、请求、提问、感叹各自保持言语行为。框架显式禁止「我好困→你好困快去睡觉」「帮我做饭→当然可以我来帮你做」「准备到元旦了→如果你愿意，我们可以先一起聊聊接下来的打算」。三套均移除“遇倾诉就按角色回应”“最后总问你要不要继续”“宠着对方”等代答诱导，规则改为原说话人视角；示例里删掉自加的第二人称、第一人称复数和邀请句，只保留指原说话人的第一人称自称；零主语输入的三套示范改写均不含任何人称代词。改提示词与示例必须同步逐条回归、人称与零主语负向断言及说明文档。运行期兜底在 `src/core/providers/ai/polish.ts`：普通润色继续逐片流式；仅 `egg` 请求把完整回答先缓冲，不把模型原文直接推给界面，交 `eggPersonDrift(source, result)` 检查凭空新增的指称。原文没有第二人称时成稿不得出现「你／您／妳」，原文没有第一人称复数时不得出现「我们／咱们／咱俩」，原文没有泛称时不得出现「大家」；原说话人自称「我／本猫猫」允许。命中后 `buildPolishRepairMessages()` 用同一目标声线、原文和具体违规原因重新请求一次，不把上一份错稿喂回去以免二次污染；合格重写只作为一整片 `delta` 推送，第二次仍违规则抛 `AppError('parse', '彩蛋润色改写了人称…')`，错稿不展示。此检查是代词级兜底，不覆盖第三人称性别、语法主宾语或英文等非中文代词，保真仍以提示词为主；回归见 `tests/ai-flow.test.ts` 的「彩蛋把零主语句改出人称时不向界面推送…不会把错稿当成结果」。防御龙是 GPT 式「礼貌、严谨、先叠甲」的满级官方辞令：基础仍是先承接、再不过，常用可能、条件与退路，只有原句本是答应才用「当然可以」，禁止自称本龙／龙娘。进一步校准后，不再停在日常口语的轻量客气版，而把防御写成正式公函、工作报告与风险提示的腔调：用「值此……之际」「谨致以」「烦请」「已收悉」郑重起势，用「总体／关键／系统」三层抽象祝愿或判断，再用「基于实时实际情况进行动态评估与校准」「分阶段、可迭代、可回滚」「保持稳健节奏与风险可控」「避免一次性过度承诺」等管理、工程与风控词层层叠甲，做到措辞隆重、关怀周全而承诺高度克制。原句有「你」可同一指称下提升为正式的「您」；原文没有第二人称时只能用「谨致以」「建议」「宜」等不点名说法，不能加「您／你」，更不能把原文祝福改成「收到您的祝福」「向您致以」这类回礼、客服答复；原句省略主语时依然不补我／我们／你。简短应答可写成一到三句、约三十到九十字的紧凑正式措辞；祝愿、较完整的评价、请求或自述常扩为一个连贯的正式小段，约三到五句、九十字到一百八十字，祝愿类不超过约二百五十字；不论长短都不能退回日常口语，长度必须来自新增的礼仪式起势、体面祝愿、抽象判断、前提条件、风险边界或替代方案，不能同义反复凑字，不主动加标题、编号、列表、粗体或落款。晚安＝「值此休整之际……愿今夜睡眠质量总体稳定、身心状态得到充分恢复」；请求仍为第一人称「关于用餐安排，想在此提出一个不情之请：能否为我做顿饭？」并说明时间、精力与条件约束，无新增你或我们；困＝第一人称评估困倦状态与能否继续集中精神，不反过来嘱咐对方；零主句元旦＝「相关准备工作目前仍处于初步推进阶段……动态评估与校准，分阶段稳妥推进」，仍无任何人称。「新年快乐」的高浓度目标为「值此新年之际，谨致以诚挚问候：愿新的一年各项事务总体顺遂、关键目标稳步达成、系统运行保持稳定。同时，关于具体规划与执行节奏，建议基于实时实际情况进行动态评估与校准，采用分阶段、可迭代、可回滚的推进方式，保持稳健节奏与风险可控，避免一次性过度承诺。新年快乐，万事顺遂！」只吸收公文体、指标化祝愿与风控式叠甲，不照搬回礼口吻或添加人称。极其猫是 Gemini 式「热情、直接、满嘴极其」：高浓度夸赞、直击本质，不每句硬贴喵、不写动作旁白；夸赞只说原说话人自己的感受或判断，不凭空夸对方的逻辑或计划；困＝「我极其困……」自己说要去睡，请求＝「帮我做顿饭吧！我的胃正在……」只保留第一人称与请求，不新增你、我们或代答。八股鱼是 DeepSeek 式「更稳、更重、有压」：少直白肯定否定，多用「这话／这事／我……」；原说话人可用「我」自称，但原文无主语时可不补；困＝「行，我认：我是真困了……」，请求＝「行，这顿就拜托了……做好叫我，我等着」不含新增你或我们。「准备到元旦了」三套都改写成无主句的近况陈述，不添称呼、对象或邀约。
- **检查 / 润色**：`splitForCheck()` 每 1400 字切段并保留原文 offset → 每段一次 AI → `parseIssues()`（zod 宽松枚举 + JSON 抽取）→ `locateIssues()` 的 quote 三级定位（精确→忽略大小写→忽略空白）→ `mergeIssues()` 按位置去重 → `applyIssues()` 得终稿；定位失败计入 `dropped` 并在 UI 明说。`extractJsonObject()` 剥代码块/前后缀 → zod → 失败一次把上次输出回灌修复 → 仍失败报 `parse`，绝不猜。润色由 AI 流式输出全文，diff 全由前端算（`diffArrays` + `Intl.Segmenter` 分词），修改清单也由 diff 生成，不让模型给偏移或理由。Mark：`{ kind:'equal'|'del'|'ins'|'warn', severity?, state?, issueId? }`；检查默认原文划掉（红/黄按严重度）+ 绿色改法，忽略变灰色虚线 warn；润色用 git diff 风格；颜色语义红=错误、黄=警告、绿=修改后、灰=已忽略。
- **收藏与学习**：气泡结果卡「收藏」（单词/词典卡在底栏）由 `selection.ts` 调 `sendLearningRequest()`，带原文、译文、页面标题、URL、语言对；单词把 `DictionaryEntry` 存为 `dictionary` 快照，句子只存译文；`TranslatePanel` 只有译文结果可收藏。`src/core/dictionary/snapshot.ts` 收拢音标/释义/英英释义/词形/例句/词组六类，条数长度有上限，坏数据丢弃。卡片无 `context`，旧数据读入丢弃。同原文和目标语言归一卡，英文单词及词典卡用 `parseDictionaryQuery()` 去两端标点后比对并保留大小写，原文照存，重复收藏返回 `created:false`，不新增、不改内容与 SRS。`src/storage/learning.ts` 存 `learning.v1` `{version,cards,days,correct,clearId}`，卡片含 `dictionary`（旧卡 `null`）与 `ease/interval/dueAt/reps/lapses`。累计次数用 `reviewCount`，无此字段且已遗忘过的旧卡只展示连续记住次数。`schedule()` 是简化 SM-2：again 10 分钟后重来，reps 与 interval 归零且 ease −0.2；hard 首次 1 天、之后间隔 ×1.2，ease −0.15；good 首次 1 天、第二次 3 天、之后 `interval × ease`；easy 首次 2 天、之后 `interval × ease × 1.3`，ease +0.15；日期间隔四舍五入，ease 限 1.3–2.8。`isDue()` 排除已掌握和无答案的卡片，恢复复习或补全答案后沿用原排期。`dueCards()` 按 dueAt 升序取 ≤20 张；复习台进入时拷贝队列，评分后不得重排；`gradeCard()` 累加 `days[今日]` 与 `correct`（仅 again 算错）；`bookStats()` 派生今日新增/待复习/连续天数/自评记住率。导入只并卡片不并统计，导出 `{version,exportedAt,cards}`。列表有快照渲染音标（可点发音）、释义、英英、词形、例句富卡，无快照回退 `translation`；复习台翻面后显示 `translation` 和 `note`。
- **卡片管理**：`CardManager` 用 `filterCards()` 组合关键词、状态、目标语言与标签，每页 50 张。全选覆盖所有匹配页，换条件或排序清空勾选。列表可按筛选范围复习到期卡，顶部复习和导出始终针对整本。编辑只改原文、答案、个人笔记、标签和掌握状态，保留来源、词典与最新评分。批量操作按选中编号执行一次写入。移出匹配范围的卡片取消勾选。删除的卡片和原有同名卡编号仅暂存当前页，撤销走 `restoreCards()`，避开删除后新增的同名卡。清空整本时刷新 `clearId`，各页重置管理界面，后台也拒绝旧撤销。
- **生词本写入与同步**：扩展页经 `requestLearning()` 发 `yuyi:learning`，划词直接用 `sendLearningRequest()`，避免内容脚本引入本地写入逻辑，经 `src/core/messaging.ts` 检查请求和回包。后台 `src/background/index.ts` 只接受本扩展消息，除收藏外只接受生词本页面的操作。`src/storage/learning.ts` 将读取、修改、写回一起排队，失败不影响后续操作。编辑校验原始可编辑字段，评分校验 id、该轮 dueAt、原文和答案，避免跨页覆盖。列表监听本地存储变更，重新可见、开始复习及导出时重读，到期和本地午夜更新统计。旧库重号在读取时稳定分配编号。文件导入一律分配新的本机编号，避免复用旧勾选或误执行延迟请求。普通列表跳过重复项与无答案卡。带导出时间的羽译备份保留文件内原本独立的同名旧卡和待补答案卡，遇到本机已有的词仍跳过。
- **设置备份**：`src/storage/settings.ts` 的 `exportSettingsFile()` 先 `normalizeSettings()`；导出入口为设置页原生 `<dialog>`，默认「不含密钥」：清空 `services[].appId/secret/key` 与 `aiProviders[].apiKey`，写明文 `{version:1,exportedAt,settings}`。选「包含密钥」必须设并二次输入密码（≥8 位），写加密信封 `{version:2,exportedAt,encrypted:true,kdf:'PBKDF2-SHA-256',iterations,salt,iv,data}`：PBKDF2-SHA-256 迭代 600,000 次派生 AES-256-GCM，盐 16B、IV 12B，salt/iv/data 为规范 base64，明文密钥不落文件；GCM 无找回通道，密码错或文件动过统一报「密码错误或文件已损坏」，不细化。`openSettingsFile()` 按 `encrypted` 分流，明文交 `parseSettingsFile()`：必须 `version:1` 且 `settings` 至少一个已知字段，拒未知版本/非设置文件/空 settings；加密文件先弹密码框，`decryptSettingsFile()` 校验顶层 `version:2`、`encrypted:true`、`kdf`、合法 `iterations`、三段齐全；base64 长度须为 4 倍数且字符规范，salt/iv 解码须 16/12B，`data` 为 24 字符–4MB，读取阶段只解码 salt/iv。导入前 `assertSettingsFileSize()` 拒 >2MB（`SETTINGS_FILE_MAX_BYTES`）；`normalizeSettings()` 白名单收敛语言/主题/页面模式/划词触发/上下文长度、历史上限与弹窗宽高（320–800 × 400–600），丢弃 `aiProviders`/`glossary`/`translateEngines` 坏条目（非对象、字段类型错、重复 id）并限量（AI 50、术语表 500、翻译引擎 50），剔除旧版遗留的 `polishChips`/`polishDirection`/`polishEggUnlocked`（临时润色状态只存 `storage.session`），温度收敛 0–2，AI 缺 id 补新 id，所有凭证字符串收敛。导出也按上限校验；`hasSensitiveSettings()` 供导入确认在本机有凭证而文件没有时加提醒。非敏感导出若 `baseUrl`/`endpoint` 含 URL 凭证（userinfo 或 token 类查询参数），仅以 `.banner.warn` 提示不自动剥离。设置页「其它 → 备份与迁移」导出 `yuyi-settings-YYYY-MM-DD.json`，导入前 `window.confirm`。导入只覆盖 `settings.v1`，不动 `history.v1`/`learning.v1`/缓存，不迁浏览器级 `optional_host_permissions`；旧设置与旧明文含密钥文件照常导入。
- **打包**：`scripts/package.mjs` 用纯 Node `zlib.deflateRawSync` + 手写 ZIP（零依赖）把 `dist/` 打成通用包 `release/yuyi-<manifest.version>.zip`（manifest 原样）与商店包 `release/yuyi-<manifest.version>-chromium.zip`（副本删 `background.scripts` 与 `browser_specific_settings`）；`release/` 已忽略。

## 7. 代码约定

1. 代码内不写注释，用命名与文档表达意图。
2. TypeScript strict、`noUnusedLocals`、`noUnusedParameters`，不用 `any` 绕过。
3. UI 文案中文直接写在组件里；错误类型与文案集中在 `src/core/errors.ts` 与各 provider。
4. 跨模块只用 `src/core/messaging.ts` 的类型化协议，不裸字符串。
5. 加依赖前先证明现有 4 个运行时依赖 + 浏览器 API 做不到，并说明理由。
6. 交付说清改哪些文件、如何验证、还剩什么/风险。

## 8. 文档自迭代

**改代码同时改文档，不拖到下次。** 文档地图、改了什么该同步哪份、写法与完成定义统一见 [docs/README.md](docs/README.md)。`pnpm docs:check` 校验指定文档反引号路径与全部相对链接；路径、命令、测试数量必须与代码一致。未实测结论标「（待验证）」。命令/数量/陷阱冲突以本文为准，里程碑与设计理由以 [docs/design.md](docs/design.md) 为准，先改本文再回填设计。

## 9. 已知陷阱（实测，只列上文的补充）

### 构建、兼容与发布

- content 必须 IIFE：`scripts/build.mjs` 单独设 `formats:['iife']` 打 `dist/content.js`，ESM import 会加载失败。Vite 8（Rolldown）的 `manualChunks` 只接受函数，对象会构建失败。
- Firefox 不支持 `background.service_worker`（bug 1573659），只认 `background.scripts`；Chromium ≥121 忽略 `scripts`，Firefox 忽略 `service_worker`。`web-ext lint` 的 BACKGROUND_SERVICE_WORKER_IGNORED 及 Android 142 前不识别 `data_collection_permissions` 警告属预期。Firefox 的 `chrome.*` 是回调风格，`await chrome.storage.local.get()` 得 `undefined`，必须走 `browser.*`（适配层已处理）；Chrome 121–147 只有 `chrome.*` 但已 Promise 化。
- Firefox 菜单栏 Tools/Page 的 accesskey 是 Alt+T/Alt+P，可能截走同名扩展命令；让用户改自定义键，content 的 keydown 路径不依赖 manifest。AMO 要求 `gecko.id`（不自动分配）、`strict_min_version` 140.0，`data_collection_permissions.required` 必填 `websiteContent` + `browsingActivity`（选中文字、网页正文、标题与 URL 会发往用户配置的翻译/AI 服务），无可选项不写 `optional`；`minimum_chrome_version` 只对 Chromium 生效。
- Edge 商店拒绝 MV3 的 `background.scripts`（2026-12-13 实测，Chrome 待验证），商店只传 `-chromium.zip`。
- 本机 Node 走 MITM，直连谷歌可能 `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`，联网测试带 `--use-system-ca`；偶发 502/504 重试。happy-dom 会拦 CORS，联网测试必须 `// @vitest-environment node`。
- 正式版 Chrome 137+ 不再支持命令行 `--load-extension`，Edge 158 同样不加载；验收只能在扩展页手动加载，自动化要用 Chrome for Testing（158 约 215MB）或 Chromium。别按 SW 是否存在判断扩展已加载（内置 Gemini 也跑 `background.js`）。
- GitHub Pages 首次启用要管理员：默认 `GITHUB_TOKEN` 访问 Pages API 一律 404，`configure-pages` 的 `enablement:true` 在未启用仓库失败；让管理员在 Settings → Pages 选 GitHub Actions（或管理员凭据 `POST /repos/{owner}/{repo}/pages` 带 `{"build_type":"workflow"}`）再重跑。
- manifest 的 name/description 走 `__MSG_`，文案在 `public/_locales/zh_CN/messages.json`，必须 `default_locale:"zh_CN"` 且目录下划线（`zh-CN` 不识别）；只提供 zh_CN，其余回落中文，改后重 build/package，`verify-dist.mjs` 校验。Edge listing 语言按包内 `_locales` 识别。
- `permissions` 只留 `storage`、`unlimitedStorage`、`contextMenus`；`scripting`/`activeTab` 已移除，别加回（`tabs.query`/`sendMessage` 靠 `content_scripts` 即可）。`<all_urls>` 内容脚本会带来「读取所有网站数据」安装警告；固定内置域名进 `host_permissions`，自定义/本地端点走 `optional_host_permissions` + 用户点击里的 `chrome.permissions.request()`。**可选主机权限不支持端口**，`originPattern()` 只拼协议+主机名。`action.default_popup` 存在后 `chrome.action.onClicked` 不触发；已删 `side_panel` 声明与权限，别加回。
- 弹窗上限约 800×600，宽 320–800、高 400–600，超出被截断；内部按固定高度预算滚动。尺寸写到 `documentElement` 的 `--popup-width`/`--popup-height`，渲染前由 `src/ui/popup-size.ts` 的 `applyCachedPopupSize()` 套 localStorage 缓存，否则先按 340 跳一帧。关闭弹窗只 `removePort()` 不 abort，后台结果仍入历史；默认 340px 下 `PolishView` 并排对照（需 ≥560px）不显示。页翻译按钮只能放弹窗，因为 `background/page.ts` 用 `tabs.query({active:true,currentWindow:true})`。
- 手写 ZIP 的 EOCD「注释长度」在偏移 20（不是 18），写错会清零目录偏移，看似正常却解压出 0 条目。EOCD：4 签名+2 磁盘号+2 目录磁盘号+2 本盘条目+2 总条目+4 目录大小+4 目录偏移+2 注释长度。
- PowerShell 5.1 写中文 `.ps1` 要 BOM 或纯 ASCII；不要 `Get-Content -Raw`（按 GBK 解码 UTF-8）再 `Set-Content -Encoding utf8`（加 BOM）批量改中文文档。改 `.md` 用编辑工具或 `[System.IO.File]::WriteAllText(..., [System.Text.UTF8Encoding]::new($false))`；npm 里 Vitest 的中文断言按 UTF-8。
- 无头截图验样式：Edge headless 最小窗口约 500px，验 360px 弹窗需放进固定 360px 容器；有入场动画直接 `--screenshot` 会截到透明首帧，要 `--virtual-time-budget=6000`；不设 `data-theme` 跟随系统，验浅色传 `?theme=light`。

### 后台、存储与界面容错

- `src/options/test.ts` 的 `runTest` 必须在 `port.onDisconnect` 也 settle：用 `settled` 标志 + `settle(action)` 置位、清定时器、断端口、resolve/reject；超时、`testDone`、`error`、`onDisconnect`、`postMessage` 抛错五路统一走它。早期只 `clearTimeout` 会让「测试连接」永久转圈；回归见 `tests/options-test.test.ts`。
- 翻译已成功时，`jobs.ts` 的 `recordHistory()` 与 `cache.ts` 的 `flush()`/`ensureLoaded()` 必须吞掉存储写异常（Firefox `browser.*` Promise 可能 reject），否则多发一条 error 误导用户。`clearCache()` 例外：用户主动清缓存，失败必须可见；此容错不推广到设置/生词本等写成功即成功路径。
- `useJob` 的 `run()` catch 必须先 `portRef.current = null` 再置 error，否则死端口被下次请求复用，再报「无法连接到扩展后台」。
- `background/page.ts` 的异步响应 `void forwardPageCommand(message).then(sendResponse).catch(() => undefined)`，避免通道关闭时 `sendResponse` 抛错成 unhandled rejection。
- 深链：`openOptions('services:baidu')` → `options.html#services:baidu`；`chrome.runtime.openOptionsPage()` 不能带 hash，用 `chrome.tabs.create`。
- Android Firefox 模拟器可同时报告 5 个触点和精细指针，单靠触屏媒体查询会漏判。用扩展的 `runtime.getPlatformInfo()` 补判 Android。桌面 Edge 原生弹窗按内容定宽，触屏模拟下给 `#root` 加 `container-type: size` 会让宽度缩到 25px，须同时保留 `contain-intrinsic-size`。单独打开弹窗页面测不出这个问题。

### 划词与气泡样式

- 评论组件常把宿主标签名作为样式类重复加在多层子节点上。把每层都当作独立评论会截断父评论和邻居正文。测试要从内层文字创建选区，并覆盖开放 Shadow DOM 中分配给插槽的正文，见 `tests/conversation.test.ts`。
- 划词 UI 全在 Shadow DOM、样式字符串注入、content 不引 React；`content.js` 约 112KB（gzip 37KB），拖入 `lookup.ts`/`providers/dict/*`/`registry.ts` 约 +8KB。监听里用 `event.composedPath()` 排除自己的宿主，防自身 UI 触发划词。
- 宿主页 `user-select:none` 会继承进 Shadow DOM：`:host{all:initial}` 只还原 auto，仍取宿主值；必须 `.panel{user-select:text}`，`.head` 保持 none。
- Shadow DOM 滚动条自绘，内层不继承：`.panel::-webkit-scrollbar` 8px、滑块 `--surface-3`、轨道透明，不能用 `scrollbar-color` 控两端箭头；`.ctx-text` 等内层 overflow:auto 另写 `color-mix(in srgb, var(--text-faint) 55%, transparent)`。宿主页 `::selection{background:transparent}` 会漏进来（`!important` 也压不过），气泡自带 `.panel ::selection`（brand 40% + `var(--text)`），别靠 UA 默认。
- 页面 UI 主题是镜像：`src/ui/theme.css` 不进 Shadow DOM，改色必须同步 `src/content/theme.ts` 的 `CONTENT_THEME_CSS`（`:host` 重声明）；`applyHostTheme()` 写 `data-theme`，`auto` 时移除属性走 `prefers-color-scheme`。按钮语义见 [docs/ui-design.md](docs/ui-design.md) §6.1，`.btn` 有边框次级、`.btn.ghost` 无边框安静、主操作只 `.btn.primary`。
- 原生 select 弹层不跟 CSS 变量：深色要在 `:root[data-theme="dark"]` 与 `@media` 两处设 `color-scheme:dark`，select 背景不能 transparent，并给 `select option` 补背景/前景色；弹窗引擎是自绘菜单不受影响。
- Shadow 宿主别写内联 `display`（压住 `:host([data-open])`）；`hidden` 属性压不住作者 `display`，要显式 `.foot[hidden]{display:none}`。气泡按钮的 `event.target` 常是 svg 内 `<path>`，动作判断用 `closest('[data-action]')` / `closest('.pin')` / `closest('.close')`。
- 流式不能整块重建：新文本以旧前缀开头只往光标前追加文本节点，否则重建；多引擎前缀分开存，共用会让整卡重建、打断拖选。气泡结果动作异步保存：等 `onSave` 确认后换对勾，已有卡提示保留原译文，失败保持可点；单引擎也必须走 `renderRuns()`。
- 宿主页可能在 `document` capture 清选区；气泡在 shadow 根 capture 拦 `mousedown/mouseup/selectstart` 冒泡，`document` 更早的 capture 拦不住，但 `pointerdown` 是另一事件不受影响。
- 气泡译文区铺底色会吃掉骨架条：`.skel i` 用 `color-mix(in srgb, var(--brand) 22%, transparent)`，`--surface-2` 在浅色下看不见。
- 引擎排序落点只按已选行算：取 `[data-selected="1"]` 行的 rect 算 `dropEngineIndex()`（0..n），再按 `slot > from` 扣掉被拖走的自己；把上用 Pointer Events + `setPointerCapture`，不用 HTML5 `dragstart`；`render` 的重置不要碰排序数组。
- `diffArrays` 会丢空 token：`tokenize('')` 返回 `[]`，`diffMarks` 跳过空文本 part。
- 回归要覆盖中文短句 + `word:true` + 两条 runs（必须结果卡）；设置页按服务 `capabilities` 禁用不支持项。
- `<details>` 的原生点击默认动作在 Chromium 里晚于 React `onClick`，happy-dom 则早于它。彩蛋条不能用受控 `open` 或只靠 `preventDefault()` 保证第 10 下仍展开；`TranslatePanel` 先比较实际 `details.open` 与自记状态，确定默认动作是否已发生，再决定取消默认并手动写入 `open`。回归见 `tests/polish-eggs.test.tsx`。

## 10. 每次改动后的验证清单

机器门禁：`pnpm check` 全绿（类型 + 单测 + 构建 + verify + docs:check）。人工冒烟（贡献者最低集也以此为准）：

1. 重新加载扩展（Edge/Chrome/Firefox 140+ 手动加载 `dist/`，见 §4）。弹窗：中英双向、多引擎结果卡顺序与拖动排序、词典卡与发音、复制/收藏/清空、历史切回后聚焦。移动端另验横竖屏铺满面板、软键盘开合、展开润色方向后翻译按钮不与页脚重叠、滚动可达结果与页脚。桌面原生弹窗核对默认和自定义尺寸。
2. 检查/润色：三视图、忽略变灰、终稿；润色合并视图与纯净稿、再来一版。
3. 设置页：6 分类切换与刷新保持、顶栏当前版本及有新版时高亮、主题/目标语言生效、快捷键录制/冲突/清除/恢复默认；备份导出（不含密钥与加密信封字段、导入密码错误提示）；服务添加/测试/授权/删除、引擎槽位可用性。
4. 划词：普通页/输入框/contenteditable/Shadow DOM/iframe 均出图标；单/多引擎结果卡；窄气泡不换行；拖选复制与 `::selection` 高亮；隐藏内容 guard 态；上下文邻居与「扩上下文」、主评论和回复的「上下文预览」；钉子钉住后点别处/滚动/换选区都不关、未拖动仍跟随、拖过才固定，取消后恢复失焦即关；`Esc` 关闭。
5. 网页翻译：本页按钮自动关弹窗、双语/仅译文实时切换、还原无残留；取消/懒加载补译/缓存命中；失败路径无降级、只重试失败批次。
6. 深浅色各过一遍弹窗、气泡、状态条、设置页，对照 [docs/ui-design.md](docs/ui-design.md) 验收清单。
7. 生词本：并发收藏、双页同步与编辑冲突、搜索筛选、分页全选、批量分组与撤销删除、掌握与恢复、四档评分与到期刷新、统计、重号导入与选中导出、旧卡撤销与备份恢复、跨页清空、无答案卡补全。
8. `pnpm package` 两个包解压都能加载。

## 11. 路线图状态

已完成：M0–M7（骨架、服务商层与设置页、检查/润色、划词、网页翻译、学习与打包、多服务与设置页重设计、词典接口）、工具栏弹窗、UI v1「柔光」、快捷键编辑、设置导入导出、Firefox 140+ 兼容（代码、addons-linter 与真机验收）。进行中：移动端工具栏弹窗适配 Android、短面板与软键盘（真机回归待验证）。各里程碑范围、验收与后续计划见 [docs/design.md](docs/design.md) 的「里程碑与状态」表。
