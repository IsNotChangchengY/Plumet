<h1 align="center">羽译 · Plumet</h1>

<p align="center">
  <strong>懂上下文的浏览器翻译扩展</strong>
</p>

<p align="center">
  翻译 · 检查 · 润色 · 记住
</p>

<p align="center">
  <a href="https://github.com/IsNotChangchengY/Plumet/releases/latest">
    <img src="https://img.shields.io/github/v/release/IsNotChangchengY/Plumet?color=3b82f6" alt="Latest Release">
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/IsNotChangchengY/Plumet?color=22c55e" alt="License">
  </a>
  <img src="https://img.shields.io/badge/Manifest-V3-8b5cf6" alt="Manifest V3">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB" alt="React">
</p>

<p align="center">
  <a href="https://microsoftedge.microsoft.com/addons/detail/cmcfmbmapffophfccompdeefdabhfafa"><strong>Edge 商店安装</strong></a>
  ·
  <a href="https://github.com/IsNotChangchengY/Plumet/releases/latest"><strong>下载最新版</strong></a>
  ·
  <a href="#从源码构建">从源码构建</a>
  ·
  <a href="https://github.com/IsNotChangchengY/Plumet/issues">反馈问题</a>
  ·
  <a href="https://isnotchangchengy.github.io/Plumet/privacy.html">隐私政策</a>
</p>

---

**Token 是「词元」「令牌」，还是「代币」？**

阅读大模型文档、登录接口说明和区块链白皮书时，同一个词，可能有三种完全不同的译法。

羽译（Plumet）是一款开源的浏览器翻译扩展。它可以结合网页中的段落、章节标题与相邻内容进行 AI 翻译，也能帮你检查语法、润色表达，把遇到的生词收进自己的复习计划。

从读懂一句话，到写好一句话，再到记住一个词。

## 功能特性

### 翻译、检查、润色

工具栏弹窗中输入要翻译的内容：`Enter` 直接翻译，点「检查」用荧光笔标出错误，点「润色」拿到可复制的 diff 改稿。

<p align="center">
  <img src="assets/store/screenshots/04-check-polish.png" width="720" alt="检查与润色" />
</p>
<p align="center"><sub>同一个输入框：翻译入口、语法检查标注与润色 diff</sub></p>

### 划词翻译自带上下文

选中文字后点击插件图标即可翻译。AI 能参考所在段落、章节标题、邻段和列表或表格。在「同节」和「整页」范围内，选中主评论时，AI 可以参考已展开的直接回复和相邻评论。选中回复时，AI 可以参考能识别的父评论和同层回复。插件不会自动展开或加载更多回复。展开「上下文预览」可以核对具体引用了哪些内容。

气泡右上角的钉子可以把面板钉住：钉住后点页面别处、换选区或滚动都不会关掉（没手动拖过的话，面板仍跟着选区走），再点一次取消。

<p align="center">
  <img src="assets/store/screenshots/01-selection-translate.png" width="720" alt="划词气泡与上下文预览" />
</p>
<p align="center"><sub>气泡贴着选区；展开「上下文预览」能看到本次实际发出的段落与章节</sub></p>

### 查词典、收藏、复习

英文词与 1–4 个汉字不走句子翻译，直接查有道词典或 Free Dictionary：音标与真人发音、中文释义、英英释义、词形变化、双语例句、常用词组；未收录时自动回退句翻模式；词典卡底栏的「引擎翻译」可以一键跳过词典、直接看翻译引擎的译文，引擎结果底栏的「词典翻译」再切回词典卡。

从划词气泡或弹窗点「收藏」，把词和句子放进生词本。重复收藏会保留原译文与复习进度。已打开的生词本会同步本机其他页面的改动。

- **找卡片**　搜索原文、译文、词典释义、笔记或标签。可以同时按状态、目标语言、标签筛选，再按收藏时间、到期时间、最近复习或遗忘次数排序。
- **编辑和分组**　点「编辑」修改原文或复习答案、写笔记、用逗号分隔多个标签。原来的音标、释义、例句与复习进度都会保留。标记「已掌握」会暂停复习，恢复后沿用原排期。
- **批量整理**　点「批量管理」勾选卡片或全选各页匹配结果，一起增删标签、标记掌握、恢复复习、导出或删除。更改筛选或排序会清空勾选。单张或批量删除后可在提示中撤销。清空整本会同时取消所有已打开页面的撤销操作。

「开始复习」从整本选取到期卡。想只复习某个主题，可以先选标签，再点「复习筛选结果中的到期卡」。每轮按简化 SM-2 排期复习最多 20 张，点「显示答案」后才会看到个人笔记。「忘记了」会安排在 10 分钟后，到时按钮自动可用。学习概况显示今日新增、待复习、连续天数与自评记住率。

「导出 JSON」备份整本，「导出选中」只保存勾选的卡片。文件包含来源、笔记、标签、掌握状态和单卡进度，分享前请检查内容。导入时保留本机每日统计，跳过本机已有的词。普通列表还会跳过重复项和缺少答案的卡片。

用羽译导出的原始 JSON 备份恢复到空生词本时，旧版分别收藏的 `bank` 和 `bank.` 会保留各自的释义与进度。缺少答案的旧卡会标为「待补答案」，点「编辑」填好答案后按原排期复习。

<p align="center">
  <img src="assets/store/screenshots/05-dictionary-learning.png" width="720" alt="词典卡与生词本" />
</p>
<p align="center"><sub>左边是词典卡，右边是生词本：查词、收藏、复习一条线</sub></p>

### 整页双语对照

段落级翻译，双语显示与仅译文可随时切换；译文保留原文的内联格式与链接——加粗、斜体、代码、高亮与超链接按原文重建，链接同 `href`、可点击；相同原文和语境可复用缓存。

网页翻译选用 AI 引擎时，每段评论可附带最多 240 字的对话语境。同一句短回复出现在不同讨论里时，AI 会分别翻译。在「设置 → 翻译」将范围设为「仅所在段落」或把上下文长度设为 0，可以关闭这项补充。传统机器翻译只接收待译正文。

<p align="center">
  <img src="assets/store/screenshots/02-page-translate.png" width="720" alt="整页双语翻译" />
</p>
<p align="center"><sub>整页双语对照；右下角状态条可切换呈现、重试失败段落或还原本页，弹窗页脚的「还原本页」分段可一键还原</sub></p>

### 多引擎并列对照

AI 服务与机器翻译可勾选多个并拖动排序，同一句按顺序并排每家译文，划词气泡可单独复制、朗读和收藏各张卡，弹窗收藏按顺序首个成功的译文；只用配置完整的服务，失败直接报错，不偷偷换引擎。

<p align="center">
  <img src="assets/store/screenshots/03-multi-engine.png" width="720" alt="多引擎翻译结果" />
</p>
<p align="center"><sub>勾选多个引擎，同一句按顺序各出一张结果卡</sub></p>

### 版本提示

设置页顶栏一直显示当前版本号；检测到新版本时，紧挨着多一枚高亮的「新版本 vX.Y.Z」标签，点它打开这一版的更新说明。检查最多每 6 小时一次，失败时静默，不打断使用。

### 从商店安装

- **Microsoft Edge**：已上架 [Microsoft Edge 加载项](https://microsoftedge.microsoft.com/addons/detail/cmcfmbmapffophfccompdeefdabhfafa)，点「获取」即可安装，后续版本由商店自动更新。
- **Google Chrome**：Chrome Web Store 上架后在此补充链接；现在可以先用下面的「打包分发包」或「从源码加载」。
- **Firefox**：Firefox Add-ons（AMO）尚未上架；现在可以用下面的「打包分发包」或按「从源码加载」的 Firefox 步骤临时载入。

### 前置要求

- Chromium 内核浏览器 **≥ 121**：Microsoft Edge 或 Chrome；或 **Firefox ≥ 140**（同一份扩展，用「临时载入附加组件」加载）
- 检查与润色需要至少一个可用的 AI 服务；翻译有免 Key 的免费通道，装好即可用

### 从源码加载

```powershell
git clone https://github.com/IsNotChangchengY/Plumet.git
cd Plumet
pnpm install
pnpm build
```

- Edge：地址栏输入 `edge://extensions` → 左下角「开发人员模式」→「加载解压缩的扩展」→ 选择 **`dist`** 目录。
- Chrome：地址栏输入 `chrome://extensions` → 右上角「开发者模式」→「加载已解压的扩展程序」→ 选择同一个 **`dist`** 目录。
- Firefox：地址栏输入 `about:debugging#/runtime/this-firefox` → 「临时载入附加组件」→ 选择 **`dist/manifest.json`**。

加载成功后点工具栏的「羽 en」图标（没看到就点浏览器右上角的拼图按钮固定），图标下方弹出翻译窗口；输入一句英文按 `Enter`，应看到译文。

### 打包分发包

```powershell
pnpm package
```

生成通用包 `release/yuyi-1.1.0.zip` 与商店包 `release/yuyi-1.1.0-chromium.zip`。通用包解压到任意目录后，按「从源码加载」的步骤加载解压出来的文件夹即可（Edge、Chrome 与 Firefox 都支持；Firefox 在 `about:debugging` 里选解压目录中的 `manifest.json`）。`-chromium.zip` 是商店上传用包（manifest 去掉了商店校验会拒绝的 `background.scripts`），手动加载也可以用。

或者从[Releases](https://github.com/IsNotChangchengY/Plumet/releases)页下载extension.zip。

### 配置翻译服务

- **免费通道**：谷歌翻译、MyMemory 免 Key。
- **需要密钥的机器翻译**：百度（AppID + 密钥）、微软 / 必应（Azure Translator v3：Key + 区域），在 设置 →「服务」里填写。
- **AI 服务**：检查与润色只能用 AI。在 设置 →「服务」里添加一个内置预设（OpenAI / Gemini / DeepSeek / 智谱 等）或自定义 OpenAI 兼容 Base URL。

## 项目结构

```text
src/background/   背景脚本（Chrome Service Worker / Firefox 事件页）：唯一联网方，消息路由、缓存、历史与任务表
src/content/      Content Script：划词气泡、守卫态与网页翻译（不引 React）
src/popup/        工具栏弹窗（唯一界面，默认 340×600，设置里可改宽高）：翻译 / 检查 / 润色 / 历史
src/options/      设置页（新标签页）：通用 / 翻译 / 词典 / 引擎 / 服务 / 其它
src/learning/     生词本页面：统计、搜索筛选、卡片编辑与批量管理、复习台
src/app/          弹窗里复用的 React 组件
src/core/         与界面无关的逻辑：服务商、词典、缓存、引擎路由、messaging、webext 跨浏览器适配层
src/storage/      扩展存储（chrome.storage.local）封装：settings（含导入导出）/ history / learning
src/ui/           设计变量（theme.css）与主题应用
public/           manifest.json 与扩展图标（矢量源在 assets/icon-master.svg）
scripts/          构建、产物自检、文档路径检查与零依赖打包
tests/            Vitest 单元测试与可选的联网冒烟测试
docs/             设计大纲、UI 规范、服务商文档与新手四篇教程、隐私政策页
```

## 贡献指南

开发环境、提交前门禁、代码约定、改动类型对照与 PR 流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。最少要记住三件事：

1. `pnpm check` 全绿（类型 + 单测 + 构建 + 产物自检 + 文档检查）再提 PR。
2. 按 [docs/README.md](docs/README.md) 的规则同步受影响的文档；用户可见功能变化更新本 README 的功能章节。
3. 新增依赖前先确认现有 4 个运行时依赖与浏览器 API 做不到；新增服务商先读 [docs/providers.md](docs/providers.md)。

提交信息用 `<type>: <中文摘要>` 的格式，一个 PR 只做一件事；沟通约定写在 CONTRIBUTING 第 9 节。

## 隐私

羽译不收集遥测、不要求账号、不出售数据。哪些文本会发往你配置的翻译服务、哪些数据只留在本机、扩展申请了哪些权限，见[隐私政策](https://isnotchangchengy.github.io/Plumet/privacy.html)（页面源码在 [docs/privacy.html](docs/privacy.html)，由 GitHub Actions 发布到 GitHub Pages）。

## 许可证

本项目以 **Apache License 2.0** 许可发布，完整条款见 [LICENSE](LICENSE)。

你可以自由使用、修改与分发本项目的代码（包括商用）；分发时需保留版权与许可声明，并在修改过的文件中注明改动。软件按「原样」提供，不附带任何明示或暗示的担保。
