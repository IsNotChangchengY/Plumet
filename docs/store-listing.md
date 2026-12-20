# 商店上架文案与素材

> Chrome Web Store 与 Microsoft Edge Add-ons 提交手册，当前版本 **1.1.0**；后台字段与上限以实际页面为准。功能变化改第 2、6 节；权限、内置服务商或数据处理变化同步第 3、4 节与[隐私政策页](privacy.html)；名称或简短描述同步 `public/_locales/zh_CN/messages.json` 的 `extName` / `extDesc`；兼容范围或上架状态同步速查与根 [README.md](../README.md) 徽章。文档规则见 [docs/README.md](README.md)，发布见 `CONTRIBUTING.md` 第 8 节。

## 1. 速查

| 项目 | 值 |
|---|---|
| 当前版本 | **1.1.0**；`package.json` 与 `public/manifest.json` 必须一致 |
| 名称与元数据 | 展示名「羽译」；manifest 的 `name` / `description` 走 `__MSG_extName__` / `__MSG_extDesc__`，文案在 `public/_locales/zh_CN/messages.json` |
| 上传包 | 两店只传 `pnpm package` 产出的 `release/yuyi-1.1.0-chromium.zip`（manifest 无 `background.scripts`；带此字段的通用包会被 Edge / Chrome 校验器拒绝）。`release/yuyi-1.1.0.zip` 供 Firefox / AMO 与手动安装；两包根目录直接是 `manifest.json` |
| 定价 / 许可 | 免费，无内购；Apache-2.0 |
| 隐私政策 URL | https://isnotchangchengy.github.io/Plumet/privacy.html |
| 源码 / 支持 | https://github.com/IsNotChangchengY/Plumet（问题走 Issues） |
| 浏览器 | Chromium ≥ 121（Edge / Chrome）MV3；Firefox ≥ 140（AMO 尚未上架）。商店传 `-chromium.zip`，Firefox / 手动装通用包 |
| 开发者账号 | Chrome：一次性注册费 5 美元（信用卡 + 邮箱验证）；Edge：免费（Microsoft 账号 + Partner Center） |
| 素材与状态 | 素材在 `assets/store/`（第 6 节）。Edge **已通过审核上架**（2026-11-22）：https://microsoftedge.microsoft.com/addons/detail/cmcfmbmapffophfccompdeefdabhfafa ；Chrome、Firefox Add-ons（AMO）尚未提交（AMO 流程见 8.3） |

## 2. 文案（可直接粘贴）

### 2.1 名称

```text
羽译
```

### 2.2 简短描述

```text
翻译、语法检查、润色与生词学习一体的浏览器翻译扩展
```

与包内 `extDesc` 完全一致，改动同步 `public/_locales/zh_CN/messages.json`；Chrome 上限 132 字符，当前 25 字符。Edge 的 **Short description 不在后台手填**，取自 manifest 的 `description`，须改 `_locales` 后重新打包；Store listings 只填详细描述。

### 2.3 详细描述

两店按纯文本渲染，不支持 Markdown；整段（934 字符）可直接粘贴。Edge 的 **Description** 要求 **250–10,000 字符**（Microsoft Learn《Publish a Microsoft Edge extension》字段表；实测 2026-11-22），不足会报 `The description does not meet the minimum character limit of 250.`，常见原因是误填 25 字符的简短描述或只贴第一段。Chrome 上限 16,000 字符，同样用这段。

```text
羽译（Plumet）：把「翻译 → 检查 → 润色 → 记住」串成一条线的浏览器扩展。

它不只是一个翻译按钮。选中网页上的句子，羽译会把页面标题、所在章节和相邻段落一起带上，让译文落在语境里；输入框里写完一段英文，可以直接检查语法与用词、按方向润色；遇到生词，词典卡给音标、释义与例句，收进生词本按记忆曲线复习，读过的词才留得下来。

• 划词即译：选中任意文字出现羽译图标，点开即译；气泡里可复制、朗读、收藏，也能展开查看本次实际发出的上下文。
• 整页翻译：按段落给出双语对照，一键切换「仅译文」，随时还原本页；代码块、输入框与已译段落自动跳过。
• 多引擎对照：AI 服务与传统机器翻译可同时勾选，同屏对照各自译文，顺序可拖拽调整；一张结果卡失败不影响另一张。
• 语法检查：拼写、语法、用词问题逐处标红或标黄，直接给出改法，可忽略误报，终稿一键复制。
• 润色：按「更自然 / 更正式 / 更有诗意」等方向重写，改动以 diff 呈现，纯净稿可复制。
• 查词与复习　英文词与 1–4 个汉字直接查词典，查看音标、发音、释义、词形和例句。生词本支持搜索、按标签分组、修改答案、写笔记、批量整理和 JSON 导入导出。按简化 SM-2 排期复习，标记掌握后暂停。
• 快捷键：Alt+T 翻译选中内容，Alt+P 翻译当前页面，都可在设置里改键；右键菜单同样可用。

数据与隐私：羽译没有开发者服务器，不要求账号，不做遥测，不出售数据。历史、生词本、缓存与 API Key 只保存在本机浏览器存储中。生词本导出文件含来源、个人笔记、标签和单卡进度。清空生词本会让其他页面的旧撤销记录失效。翻译与查词需要联网：被处理的文字会发往你在设置里选择的翻译 / 词典服务（默认使用免 Key 的谷歌翻译与有道词典；也可配置百度、微软、MyMemory、OpenAI、Gemini、DeepSeek、智谱、通义等，或自定义 OpenAI 兼容端点）。完整说明见 https://isnotchangchengy.github.io/Plumet/privacy.html 。

要求：Chromium 内核浏览器 121 及以上（Microsoft Edge / Google Chrome）。翻译与查词装好即用；语法检查与润色需要你在 设置 → 服务 里添加一个 AI 服务的 API Key。
```

### 2.4 类别、语言与链接

两店都选类别「生产工具 / Productivity」、语言「中文（简体）」；隐私政策与支持 URL 见第 1 节。Chrome 的 listing 语言是后台独立下拉，与包内 `_locales` 无关；Edge 按包内 `_locales` 识别（见 8.2）。

### 2.5 单一用途声明（两店必填）

中文（控制台接受中文时可直接粘贴）：

```text
羽译是外语阅读与写作的辅助工具：在用户主动触发时翻译选中的文字或整页内容、检查与润色用户输入的外文，并把生词收藏到本机生词本供复习。所有功能都围绕「帮用户读和写外语」这一件事。
```

English（英文后台或按英文审核时粘贴）：

```text
YuYi (羽译) is an assistance tool for reading and writing foreign languages. At the user's explicit request it translates selected text or whole web pages, grammar-checks and polishes foreign-language text the user enters, and looks up words and saves them to an on-device vocabulary list for spaced review. All features serve this one purpose: helping the user read and write foreign languages. There is no account system, no ads, no telemetry, and no developer-operated server.
```

### 2.6 Edge 搜索词（最多 7 个）

```text
翻译、划词翻译、网页翻译、语法检查、英文润色、生词本、英语学习
```

后台按单个词条计数就逐条填这 7 个；不要加品牌竞品词。

## 3. 权限用途

后台的权限理由（Permission justification）按控制台语言选用下方对应段。需解释：`storage`、`unlimitedStorage`、`contextMenus`、`host_permissions`（16 个内置域名）、`optional_host_permissions`（自定义 OpenAI 兼容端点，含 localhost）、内容脚本 `<all_urls>` + `all_frames`（按主机权限解释）。

### 3.1 可粘贴的理由

`storage`

```text
中文：保存用户设置、翻译历史、生词本卡片与译文 / 词典缓存到本机 chrome.storage.local；这些数据不会上传到开发者服务器。

English: Stores settings, translation history, vocabulary cards, and translation/dictionary cache in the browser's local extension storage (chrome.storage.local). No data is sent to a developer server.
```

`unlimitedStorage`

```text
中文：译文缓存与词典缓存可能超过本地存储默认配额（约 10 MB），申请更大本机空间以避免重复请求同一个服务、减少用户费用；只影响本机存储容量，不涉及额外数据收集。

English: The translation and dictionary caches can exceed the default local storage quota (~10 MB). More local space avoids repeating identical requests to paid services. This permission only increases local storage capacity and does not involve extra data collection.
```

`contextMenus`

```text
中文：在右键菜单增加「翻译选中内容」与「翻译此页」两项，只在用户点击时执行。

English: Adds the context menu items "Translate selection" and "Translate this page". They run only when the user clicks them.
```

`host_permissions`（16 个域名）

```text
中文：这些域名是扩展内置的翻译、AI 与词典服务 API 端点——
clients5.google.com、translate.googleapis.com、api.mymemory.translated.net 是免费翻译通道；
fanyi-api.baidu.com、api.cognitive.microsofttranslator.com、*.cognitiveservices.azure.com 是百度与微软翻译；
api.openai.com、generativelanguage.googleapis.com、api.x.ai、api.deepseek.com、api.siliconflow.cn、api.moonshot.cn、open.bigmodel.cn、dashscope.aliyuncs.com 是内置 AI 服务；
dict.youdao.com、api.dictionaryapi.dev 是词典。
请求只在用户主动翻译、检查、润色或查词时发出，且只发往用户在设置里选择的那个服务。

English: These origins are the built-in translation, AI, and dictionary service API endpoints. Requests are made only when the user explicitly triggers translation, grammar check, polish, or dictionary lookup, and only to the service the user selected in Settings. The extension has no developer-operated server.
```

`optional_host_permissions`（`https://*/*`、`http://localhost/*`、`http://127.0.0.1/*`）

```text
中文：用于用户自定义的 OpenAI 兼容端点，包括在本机运行的模型服务。该权限不默认授予：只有用户在设置页点击「添加 / 授权并测试」时，扩展才通过 chrome.permissions.request() 向浏览器申请对应域名；用户可随时在扩展详情页撤销。

English: Used for user-defined OpenAI-compatible endpoints, including local model servers (localhost / 127.0.0.1). Not granted by default: the extension calls chrome.permissions.request() only after the user clicks "Add / Authorize and test" in Settings, and the user can revoke the grant anytime in the browser's extension settings.
```

内容脚本（`<all_urls>`，`all_frames: true`）

```text
中文：划词翻译与整页翻译必须在用户当前阅读的任意网页上工作。脚本不会主动读取或上传页面内容：只有用户划选文字或点击「翻译本页」后，才读取对应选区 / 段落，并只把需要翻译的文字（外加少量上下文）发往用户选择的翻译服务。iframe 也需要注入，因为文章正文常嵌在 iframe 中。浏览器内部页面、扩展页面与新标签页不会注入。

English: Selection and full-page translation must work on any page the user is reading. The content script does not read or upload page content on its own: it reads the selection or paragraphs only after the user selects text or clicks "Translate this page", and sends only the text to be translated (plus a small context window) to the selected translation service. Frames are included because article text is often embedded in iframes. Browser-internal pages, extension pages, and the new tab page are never injected.
```

主机权限合并说明（975 字符）：Edge 隐私页只有一个 Host permission justification 框，Chrome 也只有一个主机权限框时用这段；覆盖内置域名、`<all_urls>` 内容脚本与可选主机权限。

```text
Two scopes. (1) Built-in API endpoints for the translation, AI and dictionary services the extension ships with: Google (clients5.google.com, translate.googleapis.com), MyMemory, Baidu, Microsoft Azure Translator, OpenAI, Gemini, xAI, DeepSeek, SiliconFlow, Moonshot, Zhipu, Alibaba DashScope, Youdao Dictionary, and Free Dictionary API. Requests are made only when the user explicitly translates, checks, polishes or looks up a word, and only to the service selected in Settings. (2) The content script matches <all_urls> with all_frames: selection and full-page translation must work on any page the user reads, including article text inside iframes. It never reads or uploads page content on its own; only the selection or paragraphs are read after the user selects text or clicks "Translate this page". Optional https://*/*, localhost and 127.0.0.1 are used only for user-defined OpenAI-compatible endpoints, granted after a user click and revocable. No developer server.
```

### 3.2 明确没有申请的权限

没有申请 `tabs`、`activeTab`、`scripting`、`webRequest`、`cookies`、`history`、`bookmarks`、`downloads`、`identity`、`notifications`。「翻译本页」靠 `chrome.tabs.query` + `chrome.tabs.sendMessage` 与已注入的内容脚本通信，不需 `tabs` 或 `activeTab`；`scripting` 与 `activeTab` 已移除并回归。扩展只在内容脚本里处理页面，不拦截网络请求、不读 Cookie、不读浏览历史。审核备注可直接写：`The extension does not request tabs, activeTab, scripting, webRequest, cookies, history, bookmarks, downloads, identity, or notifications.`

## 4. 隐私实践与数据披露

统一口径（后台按此回答）：

1. 开发者不收集、不存储、不出售用户数据；无账号系统，无自建服务器。
2. 仅用户主动触发翻译 / 检查 / 润色 / 查词时，待处理文字经 HTTPS 发往用户自己配置的第三方；默认是免 Key 的谷歌翻译与有道词典。AI 划词和网页翻译在评论、聊天中可能附带页面标题、父评论、已展开的直接回复及相邻发言。网页翻译每段附加内容最多 240 字，范围设为「仅所在段落」或长度为 0 可关闭。
3. 设置、API Key、历史、生词本、译文与词典缓存只写入本机 `chrome.storage.local`，不同步、不上传，卸载即删除。
4. 打开设置页会向 GitHub 公开 Release 接口读最新版本号与说明链接；不带待处理文字、凭证或浏览记录，结果仅本机缓存 6 小时。

### 4.1 两店隐私字段的共同口径

- **单一用途**：填 2.5；英文后台粘英文段。
- **远程代码**：选 **No, I am not using remote code**。代码全在安装包内，无远程脚本、`eval` / `new Function` 或外部模块加载；Justification 可填 `All code is bundled in the extension package: no remote scripts, no eval / new Function, no external module loading.`（Edge 可留空）。
- **数据使用**：只勾「网站内容 / Website content」——待译文字会发往用户选择的第三方。个人身份信息、健康、金融、身份验证信息、个人通信、位置、网络历史、用户活动都不勾：开发者拿不到这些数据，扩展也不向第三方发送。若控制台或审核把本机翻译历史计入用户活动：Chrome 按最保守口径勾选，Edge 按最保守口径解释「历史只在 `chrome.storage.local`，从不上传，不属于收集」；两店都在测试说明写明，并同步本节与[隐私政策页](privacy.html)口径，不得矛盾。
- **三项认证**：不出售 / 转交数据、不用于单一用途之外、不用于信用评估，项目如实符合，全部勾选。
- **隐私政策 URL**：填第 1 节的地址。

### 4.2 两店后台的对应字段

- Chrome：在「隐私」页逐项填写单一用途、远程代码、数据使用、三项认证与隐私政策 URL（4.1）；权限理由用 3.1 的中文或英文段，测试说明见第 5 节。
- Edge：Privacy 页为英文。**Single purpose description** 用 2.5 英文；**storage / unlimitedStorage / contextMenus justification** 用 3.1 对应条目英文；**Host permission justification** 用 3.1 末尾合并说明；远程代码、数据使用、三项认证与隐私 URL 按 4.1 英文口径。**Notes for certification** 仅提交页选 Yes 时填写，见第 5 节。

## 5. 审核测试说明（Test instructions / Notes for certification）

两店都无需账号或测试密钥，安装后即可验证核心功能。中文审核环境用第一段。Edge 的 **Notes for certification** 仅在 tester credentials 选 **Yes** 时可填，上限 **2,000 字符**（实测 2026-11-22）；此时粘第二段英文精简版（1793 字符）；选 **No** 字段置灰、直接跳过。

```text
无需账号、无需测试密钥，安装后即可验证核心功能。默认使用免 Key 的谷歌翻译与有道词典；语法检查与润色需要用户自备 AI API Key，属可选功能，不影响其余功能验收。

测试步骤：
1. 安装扩展，打开任意英文网页（例如 https://example.com 或一篇英文新闻）。
2. 点工具栏的「羽 en」图标，在输入框输入一句英文，按 Enter。应出现中文译文。
3. 在网页上选中一句英文，选区旁会出现羽译图标；点击后弹出气泡并给出译文。展开「上下文预览」能看到随请求发送的页面标题、章节与相邻段落。
4. 再次打开弹窗，点底部「翻译本页」；页面按段落出现译文，右下角状态条可切换「仅译文 / 双语显示」并「还原本页」。
5. 在弹窗输入单个英文单词（如 hello）后按 Enter，出现词典卡（音标、中文释义、英英释义）。
6. 右键菜单的「翻译选中内容」、快捷键 Alt+T / Alt+P 同样可以触发；设置页可从弹窗右上角齿轮图标打开。
7. 可选：在 设置 → 服务 添加任一 AI 服务并填入 Key 后，弹窗的「检查」与「润色」即可验证。

网络说明：默认翻译通道需要访问 clients5.google.com 与 dict.youdao.com。若审核环境无法访问这些域名，可在 设置 → 引擎 把 MyMemory 加入翻译引擎，或在 设置 → 服务 配置百度 / 微软翻译后再验证；扩展的界面、设置与本地数据功能不依赖网络。

数据说明：无账号、无遥测；历史、生词本与缓存只存在本机。隐私政策：https://isnotchangchengy.github.io/Plumet/privacy.html 。
```

Edge 选 Yes 时粘这版（1793 字符 < 2,000；保留全部测试步骤与网络 / 隐私说明）：

```text
No account or test credentials are required. The extension works out of the box with the default free translation channel (Google Translate, no API key) and the built-in dictionary (Youdao, no key). Grammar check and polish are optional features that require the user to add an AI service API key; they are not needed to verify the rest of the extension.

How to test:
1. Install the extension and open any English article, for example https://example.com.
2. Click the YuYi toolbar icon, type an English sentence and press Enter. A Chinese translation should appear.
3. Select an English sentence on a page. A small YuYi icon appears next to the selection; click it to open the translation bubble. Expand the context preview to see the page title, headings and adjacent paragraphs sent with the request.
4. Open the popup again and click "Translate this page". Paragraphs get Chinese translations; the bottom-right status pill switches between bilingual, translation-only and restore.
5. Type a single word such as "hello" in the popup: a dictionary card appears (phonetics, Chinese and English definitions).
6. The context menu entries and Alt+T / Alt+P shortcuts trigger the same features; the gear icon opens Settings.
7. Optional: add an AI service and API key in Settings → Services to test grammar check and polish.

Network note: the default free channel uses clients5.google.com and dict.youdao.com. If unreachable in the review environment, add MyMemory as an engine in Settings → Engines, or configure Baidu / Microsoft Translator in Settings → Services. UI, settings and local data work offline.

Privacy: no account, analytics or developer server; history, vocabulary and caches stay in browser local storage. Privacy policy: https://isnotchangchengy.github.io/Plumet/privacy.html
```

## 6. 商店素材

| 文件 | 尺寸 | 用途 |
|---|---|---|
| [01-selection-translate.png](../assets/store/screenshots/01-selection-translate.png) | 1280×800 | 划词气泡 + 上下文预览（example.com 演示文章）；两店第 1 张，最能说明产品 |
| [02-page-translate.png](../assets/store/screenshots/02-page-translate.png) | 1280×800 | 整页双语 + 状态条；两店第 2 张 |
| [03-multi-engine.png](../assets/store/screenshots/03-multi-engine.png) | 1280×800 | 多引擎弹窗（DeepSeek + 谷歌两张结果卡）；两店第 3 张 |
| [04-check-polish.png](../assets/store/screenshots/04-check-polish.png) | 1280×800 | 检查与润色两枚弹窗并排；两店第 4 张 |
| [05-dictionary-learning.png](../assets/store/screenshots/05-dictionary-learning.png) | 1280×800 | 有道词典卡 + 生词本；两店第 5 张 |
| [promo-440x280.png](../assets/store/promo-440x280.png) | 440×280 | 品牌 + 标语宣传图；Chrome 小型宣传图，可选 |
| [icon-300.png](../assets/store/icon-300.png) | 300×300 | 圆角蓝底羽翼图标；Edge 商店 logo |
| `public/icons/128.png` | 128×128 | 扩展图标；Chrome 商店图标（manifest `icons.128`） |

- 两店都收 1280×800（Chrome 另收 640×400，Edge 另收 640×480）；同组 5 张按 01→05 上传，顺序即展示顺序，第 1 张放划词。
- 截图为「真实 UI + 品牌排版」合成：UI 来自本地截图夹具，内容与数据为构造示例，不含真实个人信息；整页图带示例地址栏。审核若要求纯 UI 截图，用 `assets/screenshots/` 的真实截图重导出 1280×800 底板（去掉宣传文案）。
- Chrome 大型宣传图（1400×560）未制作、非必需，需要时沿用同一视觉语言。改主题、弹窗结构或品牌色后必须重拍，不沿用旧图。

## 7. 提交前检查清单

- [ ] `package.json`、`public/manifest.json` 与待提交包版本一致（1.1.0）；`pnpm check` 全绿；`pnpm package` 产出 `release/yuyi-1.1.0-chromium.zip`（商店上传）与 `release/yuyi-1.1.0.zip`（通用包）。商店包 `background` 只有 `service_worker`；两包解压根目录直接是 `manifest.json`，含 `_locales/zh_CN/messages.json`，`name` / `description` 为 `__MSG_extName__` / `__MSG_extDesc__`。
- [ ] 手动加载解压包过 `AGENTS.md` 第 10 节冒烟（尤划词与网页翻译）；隐私政策 URL 返回 200。
- [ ] 素材齐：5 张截图、300×300 logo、128×128 图标。
- [ ] Chrome：单一用途、权限理由、远程代码=否、数据使用、三项认证均已填。
- [ ] Edge：搜索词、隐私政策 URL、权限理由已填；**Description** 粘贴 2.3 整段（934 字符 ≥250），勿填 25 字符简短描述或只贴第一段；Short description 由包内 `description` 决定，不手填。
- [ ] Edge Notes：tester credentials 选 **No** 时不可填也无需填；选 Yes 粘第 5 节英文版（1793 字符 <2,000）。
- [ ] 开发者账号已注册、发布者已验证；支持邮箱可收信；上架地区与可见性已确认（默认全部地区、公开）。

## 8. 提交流程

### 8.1 Chrome Web Store

1. 注册开发者账号，付一次性 5 美元，完成邮箱与发布者验证。
2. 「新增项目」上传 `release/yuyi-1.1.0-chromium.zip`；通用包带有 `background.scripts`，MV3 校验会拒绝。
3. 填商店信息（名称、简短 / 详细描述、类别、语言、5 张截图、图标、可选宣传图、隐私政策 URL、支持 URL）与「隐私」页全部字段（第 3–5 节），提交；通常数个工作日，期间勿重复提交同版本。

### 8.2 Microsoft Edge Add-ons

1. 用 Microsoft 账号注册 Partner Center 的 Microsoft Edge 程序（免费）。
2. 上传 `release/yuyi-1.1.0-chromium.zip`。2026-12-13 实测：通用包报 `The background.scripts field cannot be used with manifest version 3`。
3. 填名称、简短 / 详细描述、类别、语言、搜索词、5 张 1280×800 截图、300×300 logo、隐私政策 URL、支持 URL。
4. **listing 语言**：Edge 按包内 `_locales` 识别（旧包无本地化只给 English (United States)，Add a language 无选项）。包内已有 `_locales/zh_CN` 与 `default_locale: "zh_CN"`，重传后应识别中文（简体），在 Edit details 填中文；仍只给 en-US 时直接在唯一 listing 填中文，回退展示同样过审（待核实）。
5. 填权限理由（第 3 节）与隐私字段（4.2）。提交页问 **Does a tester need credentials, accounts, or any other info to test your extension?** 选 **No**：无需账号或密钥，装好即用；AI 检查与润色可选且需自备 Key，不必提供。选 No 后 Notes for certification 置灰不可填，直接提交（2026-11-22 实测；通用 warning 不适用）；认证通常 1–7 个工作日。
6. 通过后把商店地址补进根 `README.md` 的徽章与「从商店安装」小节（Edge 已上架，地址见速查；Chrome 上架后再补）。

### 8.3 Firefox Add-ons（AMO，尚未提交）

1. 注册 AMO 开发者账号（免费，Mozilla 账号 + 邮箱验证）。
2. 上传通用包 `release/yuyi-<版本>.zip`：后台接受 zip，不必转 `.xpi`；勿传删了 `background.scripts` 的 `-chromium.zip`（Firefox 事件页会缺后台入口）。通过后 AMO 为每个文件签名，正式版 Firefox 只装签名包；也可用 `web-ext sign --source-dir=dist --api-key=... --api-secret=...` 提交。
3. manifest 已带 `browser_specific_settings.gecko.id: yuyi@plumet.dev`、`strict_min_version: 140.0`、AMO 要求的 `data_collection_permissions.required`（`websiteContent` + `browsingActivity`），提交时显示同意界面；改数据流向或新增第三方须同步此项与隐私政策页。
4. 权限理由与数据披露用第 3、4 节；`contextMenus` 在 Firefox 是 `menus` 别名，不必改 manifest。`web-ext lint` 的 `BACKGROUND_SERVICE_WORKER_IGNORED` 与 Firefox for Android 142 前不支持 `data_collection_permissions` 的提示均属预期；0 errors 即可提交（只发桌面版可忽略 Android 提示）。
5. AMO 后台填名称、简短 / 详细描述（第 2 节）、截图（1280×800 或 640×480）、隐私政策 URL、支持 URL。

### 8.4 后续版本更新

升级 `package.json`、`public/manifest.json` 版本并更新根 `README.md` 顶部徽章；写 `.github/release-notes/v<版本>.md`，推 `v<版本>` 标签触发 GitHub Release（见 `CONTRIBUTING.md` 第 8 节）；各后台用新包更新（Chrome / Edge 传 `release/yuyi-<版本>-chromium.zip`，AMO 传 `release/yuyi-<版本>.zip`）并提交说明。功能、权限、服务商或数据处理有变化时，先更新第 2–4 节与隐私政策页再上传。

## 9. 风险与待确认

- 内容脚本覆盖 `<all_urls>` 会触发「读取所有网站数据」安装警告，是划词翻译的固有代价，按第 3 节解释。若审核持续质疑，可评估改为用户手势后按需注入，但需重新引入 `scripting` 并重做划词链路冒烟，成本高，暂不做。
- 免费通道（谷歌 `clients5.google.com`、MyMemory）是非官方公开端点，可能限流或失效（实测见 [providers.md](providers.md)）；商店文案不承诺长期可用，审核环境访问不到时用第 5 节的替代路径。
- 语法检查与润色须由用户自备 AI Key，审核人员无法完整验证；文案与测试说明将其标为可选能力，避免被判功能不完整。
- 后台字段名、上限与数据类别名称会变化。文中 132 / 16000 字符、7 个搜索词等为写作时控制台口径，提交以页面为准；Edge Description 的 250–10,000 字符有 Microsoft Learn《Publish a Microsoft Edge extension》字段表依据并实测于 2026-11-22，其余待核对。
- 商店图是宣传合成图，若被要求换纯 UI 截图，按第 6 节回退。
- 开发者账号、发布者名称、支持邮箱、上架地区由维护者决定，属人工操作，脚本与 AI 不能代填。
