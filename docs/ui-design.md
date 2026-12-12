# 羽译 UI 设计规范（v1 柔光 Soft Bloom）

> 这份文档是界面外观与组件的**唯一标准**：颜色、圆角、阴影、动效、三处界面的结构与尺寸都写在这里。
> 状态类信息（里程碑、命令、测试数）以根目录 `AGENTS.md` 为准；设计取舍的「为什么」以 [design.md](design.md) 为准。
> 本版方案来自 `AGENTS/ui-design/v1-soft.html`（设计对照板，不提交版本库），落地代码即 `src/ui/theme.css`、`src/popup/popup.css`、`src/content/theme.ts`。

## 1. 设计原则

1. **白纸优先**：界面主体是一只白卡片，层级靠柔和阴影与浅色底，不靠粗边框和重色块。
2. **主色只做主事**：`--brand` 只出现在主按钮、选区、激活态与关键图标上；一屏里主色面积越小越像工具。
3. **圆角自成一套**：外层大、内层小，内层圆角 = 外层 − 内衬（`calc(var(--radius-md) - 3px)` 这类几何减法），不做随手圆角。
4. **动效只表达状态**：入场、悬停、状态切换才动；常驻循环动画只有加载点、流式光标与「翻译中」圆点。
5. **深色是独立设计**：不是把浅色反相。深色降低饱和、主色提亮、输入框比卡片更暗（`--field`），主按钮改深字（`--on-brand`）。

## 2. 设计变量

全部定义在 `src/ui/theme.css`。浅色是 `:root` 默认值；深色有两处入口——系统深色（`@media (prefers-color-scheme: dark)` 且未显式设 `data-theme="light"`）与手动（`:root[data-theme="dark"]`）。扩展页面由 `applyTheme()` 写 `data-theme`，`auto` 时移除属性交给系统。

### 2.1 语义色

- 底色：`--bg` 页面底 / `--surface` 卡片、弹窗、气泡底 / `--surface-2` 次级底（设置条、空态、引文块）/ `--surface-3` 三级底（tag、进度轨、hover）。
- 文字：`--text` 正文与标题 / `--text-muted` 次要文字与元信息 / `--text-faint` 占位、禁用、极弱信息。
- 品牌：`--brand` 主色 / `--brand-strong` 主色深一档（文字）/ `--brand-soft` 主色浅底（聚焦环、激活底）。
- 语义：`--danger` / `--danger-soft` 错误，`--warn` / `--warn-soft` 警告，`--ok` / `--ok-soft` 成功与改法。
- 荧光笔：`--mark-error` / `--mark-warn` / `--mark-add` / `--mark-muted`。

深浅两套取值都在 `src/ui/theme.css`（浅色 `:root` 默认，深色走 `@media` 与 `:root[data-theme="dark"]`），扩展页面由 `applyTheme()` 写 `data-theme`。新增配色方案只加变量块、重定义全部变量，组件只写 `var(...)`。

### 2.2 派生变量

- `--brand-grad` 主按钮与页脚分体按钮底（取插件图标渐变中段到深端）；`--on-brand` 主色底上的文字色（深色下必须深字）；`--raised` 「浮起来」的块（tab 指示器、语言胶囊、空态图标座）。
- `--field` 输入框底（深色比卡片更暗才像凹槽）；`--brand-glow` 主按钮 / 分体按钮的彩影；`--mark-error-bg` / `--mark-add-bg` / `--mark-warn-bg` 荧光笔底色；`--wash` 页面柔光径向背景（可选）。

### 2.3 几何与动效变量

- 圆角四档：`--radius-sm` 10（按钮、输入框、chip、小图标座）/ `--radius-md` 14（卡片、气泡、composer、分段控件）/ `--radius-lg` 20（设置页卡片、设置条外框）/ `--radius-xl` 26（预留）。
- 阴影：`--shadow-sm` 卡片默认；`--shadow-md` 悬停抬升、气泡、状态条。
- 动效：`--ease` 默认（快出慢停）、`--ease-pop` 仅气泡入场（唯一允许轻微回弹）；`--dur-fast` 240ms（hover / 颜色）、`--dur-base` 320ms（区块入场）、`--dur-pop` 340ms（气泡弹入）。
- 字体：`--font` 系统 UI 字体栈；`--mono` 地址、Key、快捷键。像素级取值以 `src/ui/theme.css` 为准。

## 3. 排版

| 场景 | 字号 / 字重 | 行高 | 备注 |
|---|---|---|---|
| 设置页标题 | 21px / 700 | 1.3 | `.page-title` |
| 设置页副标题 | 12.5px / 400，`--text-muted` | 1.6 | `.page-subtitle` |
| 分区标题 | 13.5px / 650 | 1.4 | 前置 24px 图标座 `.card-ico` |
| 气泡单词 | 19px / 650 | 1.35 | 单词卡原文 |
| 气泡译文 | 14.5px / 400 | 1.62 | `.text` |
| 气泡元信息 | 10.5px，tabular-nums | 1.4 | `.meta` |
| 弹窗正文 | 13px / 400 | 1.55 | `.popup` 基准 |
| 结果正文 | 13.5px / 400 | 1.65 | `.result-text` |
| 弹窗元信息 | 11.5px，tabular-nums | 1.4 | `.result-meta` |
| 输入框文字 | 12.5–13px | 1.55 | 设置页 12.5、弹窗 composer 13 |
| 标签/胶囊 | 10.5px / 550 | 1 | `.tag`、`.pill` |
| 辅助说明 | 11–11.5px，`--text-muted` | 1.5–1.6 | `.hint` |

规则：
- 中英混排靠间距而不是空格字符；标题不额外加 `letter-spacing`。
- 数字（耗时、段数、版本、计数）一律 `font-variant-numeric: tabular-nums`，避免跳动。
- 中文标点用全角；代码、URL、Key 用 `--mono`。

## 4. 间距、圆角与阴影

- **间距只用 4 的倍数**：4 / 8 / 12 / 16 / 20 / 24。组件内部允许 6/7/9/10 这类紧凑值（默认 340px × 600px 的预算所限），但卡片、分区、栏与栏之间必须走 4 的倍数。
- **圆角几何减法**：外层 `--radius-md`（14）内衬 3px 时，内块圆角 = `calc(var(--radius-md) - 3px)`；`--radius-lg`（20）内衬 6px 时 = `calc(var(--radius-lg) - 6px)`。不要在同一个容器里混用两套内衬。
- **阴影只分两级**：静止卡片 `--shadow-sm`；悬停/浮层 `--shadow-md`。深色下阴影几乎不可见，靠 `--surface` 与 `--border` 的明度差建立层级，不要给深色加发光边框。
- 卡片内边距：设置页 `16px 20px 20px`；弹窗结果卡 `10px 11px 9px`；气泡 `8px 12px 8px`。

## 5. 动效规范

| 场景 | 参数 | 说明 |
|---|---|---|
| 卡片/区块入场 | `fade + translateY(10px→0)`，`--dur-base --ease` | 列表项错峰 40ms |
| 气泡弹入 | `scale(.96)+translateY(6px) → 1`，`--dur-pop --ease-pop` | 唯一回弹 |
| tab 指示器 | `translateX` 切换，260ms `--ease` | `--ti` 变量控制位置 |
| 交互反馈 | hover `translateY(-1px)`，active `scale(.97)`，`--dur-fast` | 按钮、图标按钮、历史卡 |
| 主色聚焦 | `box-shadow: 0 0 0 3px var(--brand-soft)` + 边框转主色 | 输入框、设置条、引擎条 |
| 流式光标 | `steps(1,end)` 1s 闪烁 | 只出现在流式译文末尾 |
| 加载点 | 5px 圆点三点呼吸，1.2s，错峰 160ms | loading 态 |
| 「翻译中」圆点 | `pulse` 1.4s（缩放+透明） | 状态行与页内状态条 |

约束：
- 不给常驻元素做位移循环，不做 `>400ms` 的常驻动画。
- `prefers-reduced-motion: reduce` 时：关闭弹入位移、三点/光标/圆点动画、hover 位移；只保留颜色过渡（`transition-duration: 150ms`）。
- 动效不承载唯一信息（状态必须同时有文字或图标）。

## 6. 组件规范

### 6.1 按钮

插件里的 class 与设计板的叫法对应关系如下（**这是最容易踩错的一处**）：

| class | 外观 | 用在哪 |
|---|---|---|
| `.btn`（默认） | 1px `--border` 边框 + `--field` 底 + 深字 | 设置页数据操作、AI 测试、检查/润色动作等次级按钮（页脚的「翻译本页」是 `.page-ctl` 分体按钮，不在此列） |
| `.btn.primary` | `--brand-grad` 渐变底 + `--on-brand` 字 + `--brand-glow` | 每个界面**只有一个**主操作：弹窗「翻译」、设置页「添加 AI 服务」、检查「复制终稿」 |
| `.btn.ghost` | 无边框无底，`--text-muted` 字，hover 出 `--surface-2` | 结果卡「复制/清空」、历史「删除/清空」、错误「去设置」、润色「修改清单」 |
| `.btn.danger` | `--danger-soft` 底 + `--danger` 字 | 清空历史、恢复默认、删除 AI 服务 |
| `.btn.small` / `.btn.xs` | 26px/22px 高，12/11.5px 字 | 紧凑动作区 |

态：hover 抬 1px（ghost 不抬）、active 缩到 .97、disabled 半透明且不响应。主按钮不做抬升以外的变形。

页脚的「翻译本页」不算 `.btn.primary`，而是专用的分体按钮 `.page-ctl`（见 7.3）：32px 高、通栏、`--brand-grad` 底 + `--brand-glow`，左段 `.page-run`、已译页面才出现的中段 `.page-restore`（「还原本页」）与右段 `.page-more` 拼成一个整体；悬停叠 12% `--on-brand`、按下 20%，展开时右段 18%，聚焦用 62% `--on-brand` 内描边。它仍占「主操作」位，所以同一界面里不要再放第二个主按钮。

### 6.2 图标按钮 `.ibtn`

28×28，圆角 `--radius-sm`，默认 `--text-muted`，hover 底 `--surface-2` + 字变深 + 抬 1px。图标统一 17px、内联 SVG、`stroke-width: 1.7`、圆头圆角连接。**不用 emoji 当图标**。

### 6.3 分段控件（tab / 视图切换）

- 弹窗主 tab `.tabs > .tab`：外层 3px 内衬、底 `--surface-2`、容器圆角 14；`.tab-ind` 是 24px 高的白色（`--raised`）指示器，`transform: translateX(calc(var(--ti) * 100%))` 滑动 260ms；`.tab.active` 只负责文字变深，不负责底色。
- 检查/润色的三视图 `.view-tabs > .view-tab`：同构，高度 24、字号 11.5；激活项 `--raised` + `--shadow-sm`。

### 6.4 标签与胶囊

`.tag`：高 19px、左右 7px、圆角 10、10.5px/550。变体 `brand`/`ok`/`warn`/`error`/`sev-*`。
`.tag` 只放短词（缓存命中、0.8s、2 处、错误），不放句子。

### 6.5 输入类

- `.input` / `.select`：高 36、圆角 10、`--field` 底、1px 边框；聚焦边框转主色 + 3px `--brand-soft` 环。
- `.select` 用内联 SVG 背景画下拉箭头（12px，`right 10px center`），不依赖系统箭头。
- **原生下拉列表（`<option>` 弹出层）不吃 CSS 变量**：它的深浅皮肤跟随 `color-scheme`，底色取控件自身背景。因此：① 深色分支必须声明 `color-scheme: dark`（否则变量是深色、UA 仍按浅色画弹层）；② **select 的背景不能是 `transparent`**，必须给不透明底色（`.select` 用 `var(--field)`），透明底会让弹层回落到浅色；③ 在 `theme.css` 里给 `select option` 显式补 `background-color: var(--field)` 与 `color: var(--text)` 兜底。
- 弹窗内的语言胶囊 `.sb-chip` 是 **原生 select 伪装成胶囊**：无边框、居中文字、`--raised` 底、`--shadow-sm`；引擎行 `.sb-engine` 是「label + 多选控件」的一整行，整行 hover 才出现主色环。
- 引擎多选 `.engine-picker`（`details/summary` 自绘，`src/app/EnginePicker.tsx`）：summary 28px 高（弹窗里压到 26）、无边框透明底；只选一个时显示它的名称，选了多个时只显示第一个（按已选顺序）并在右侧挂 17px 主色计数胶囊，summary 的 `title` 给全量顺序。菜单绝对定位在下方 4px、`--raised` 底 + 边框 + 圆角 + `--shadow-md`、最多 220px 内部滚动；**已选引擎按顺序置顶，第一行右侧挂 9.5px「主引擎」主色胶囊**，未选的可用引擎排在下方。`.engine-option` 是 30px 高的勾选行（14px checkbox + 名称省略 + 未配置原因 10.5px `--warn`）。勾选多个时每个已选行左侧有 18×24 的六点拖动把手 `.engine-grip`：用 Pointer Events 拖动，落点用 2px 品牌色线标出（行前 `.drop-before` / 菜单末尾 `.drop-end::after`），聚焦把手后也可用 ↑ / ↓ 键重排；只剩一项勾选时把手消失、该项 checkbox 禁用。一个可用引擎都没有时给 `.engine-picker-empty` 一行 11.5px 提示。设置页的 `.slot-eng .engine-picker` 把 summary 升到 36px、套 `.input` 外观（1px 边框、`--field` 底、聚焦主色环），最大 380px。目标语言下拉第一项是「智能（中⇄英）」（其他语言→中文，中文→英文），选中时交换按钮禁用（`.sb-swap:disabled`），`title` 说明完整规则。
- `.textarea` 只用于设置页以外的长文本场景；弹窗输入框用 `.composer` 容器 + 无边框 `.composer-input`，聚焦环画在容器上。

### 6.6 开关

`.switch` 是 label 包三段：`input[type=checkbox]`（视觉隐藏）+ `.sw` 轨道 + 文案。轨道 44×24、圆角 10、关闭 `--surface-3`、开启 `--brand`；滑块 16×16、圆角 6、白色、`translateX(20px)` 切换，260ms。键盘聚焦时轨道出现 3px 主色环。

### 6.7 卡片

- 设置页 `.card`：圆角 20、1px 边框、`--shadow-sm`、内边距 16/20/20；分区之间间距 16。
- 弹窗结果卡 `.result-card`：圆角 14、1px 边框、`--shadow-sm`、内部滚动、底部分隔线（`.result-actions`）。
- 内嵌服务卡 `.provider-card`：`--surface-2` 底 + 边框 + 圆角 14 + 内边距 16；里面的输入框改回 `--surface` 底以形成层次。
- 空态 `.empty`：在结果卡里是 `--surface-2` 圆角块，居中图标座（38×38 `--raised` + 主色图标）+ 标题 + 一句提示。
- 多引擎对照 `.engine-results` / `.engine-result`：一叠 `.engine-result` 小卡（`--surface-2` 底、1px 边框、圆角 10、间距 8）。卡头一行放 6px 状态点 + 引擎名（550 字重、单行省略、`flex: 1`）+ 单卡复制按钮；耗时/缓存/说明标签另起一行 `.engine-result-meta`（11.5px `--text-muted`，与引擎名左对齐），卡内 `.result-text` 13px；结果卡按勾选顺序排列，第一位是主引擎。弹窗里单个引擎时仍平铺，只有多引擎才套这一层。划词气泡不同：**单引擎也套同构小卡**，卡头右侧换成图标动作（朗读/复制/收藏，AI 多扩上下文），见 §7.2。

### 6.8 荧光笔标记

语义固定：红 = 错误、黄 = 警告/建议、绿 = 改法、灰 = 已忽略。

| class | 视觉 |
|---|---|
| `.mark-del` | 底色 `--mark-error-bg`、文字 `--text`、删除线（1.5px，颜色 `--mark-error`） |
| `.mark-del.sev-warning` | 底/线换 `--mark-warn` |
| `.mark-ins` | 底 `--mark-add-bg`、文字 `--ok`、600 字重（不加下划线） |
| `.mark-warn` | 底 `--mark-warn-bg` + 波浪下划线 `--mark-warn` |
| `.mark-warn.ignored` | 去掉底色，灰色虚线删除线 |
| `.active` | `outline: 2px solid var(--brand)`，用于「点击卡片定位高亮」 |

`.issue-item` 对应问题卡：`--surface-2` 底、左侧 3px 语义色竖条（`::before`，上下各留 6px）、圆角 14、激活时 `--surface-3` + 2px 主色环。

### 6.9 设置页：分类顶栏与服务组件

- `.topbar` / `.tb`：吸顶顶栏，半透明底 + 模糊 + 1px 下边框；左侧「羽译」字标、中间分类胶囊、右侧保存状态。
- `.version` 紧随分类胶囊：当前版本号用 `--text-faint`、11.5px、`tabular-nums`；有新版时旁边多一枚 `.version-update` 胶囊（`--brand-soft` 底、`--brand-strong` 字、24px 高），文案「新版本 vX.Y.Z」，点击打开 Release 说明，hover 加深底色、`focus-visible` 用 2px 主色环。
- `.cats` / `.cat`：分类分段控件（`--surface-2` 轨道），`.cat .badge` 是「引擎」不可用槽位计数。
- `.cat-head` 分类页头（22px 标题 + 动作区）；`.group-head` 服务分组标题行（标题 + 计数 + 横线，可挂添加动作）。
- `.card.list` / `.svc-row` 服务行：图标座 + 名称 + 类型胶囊 + 状态/动作；`.st` 状态点（`i` 为 6px 实心圆，`ok`/`warn`/`err` 取语义色，默认 `--text-faint`）。
- `.grid-svc` / `.svc`：AI 服务卡片网格（3 列，窄屏 2 列），`.svc-top`（图标 + 名称 + 状态）+ `.svc-foot`（等宽模型名 + 动作）。
- `.slot` 引擎槽位三列 `190px / 1fr / auto`：`.slot-id`（图标 + 名称，检查/润色挂「仅 AI」胶囊）、`.slot-eng`（单选 select 或多选 `.engine-picker`，最大 380）、`.slot-side`（状态 + 「去配置」）。
- `.detail-head` / `.detail-grid` 服务详情：左凭证卡 + 右 292px 说明栏（`.aside-card` 含 `.steps` 编号步骤、`.quota` 额度），`.back` 返回列表。
- `.kbd` / `.kv-row` 键帽与键值行；快捷键录制用 `.shortcut-cell` / `.shortcut-acts` / `.shortcut-plus`，录制态 `.shortcut-live`、未设置 `.shortcut-empty`、非法/重复 `.shortcut-error`（`flex: 1 0 100%` 独占一行）。

### 6.10 词典卡

弹窗（`.dict` 在 `.result-card` 里）与划词气泡（`buildDictionaryCard()` 生成同构 DOM）共用这套排版：

- 结构：`.dict-head`（`.dict-word` 原词 20px/650，气泡里 19px；下面一行 `.dict-phonetics` 音标胶囊）→ 若干 `.dict-sec`（10.5px 小字标题 + `.dict-sec-body`）。
- 音标胶囊 `.dict-phon`：24px 高、`--surface`/`--surface-2` 底、1px 边框、圆角 10、12px 等宽数字；「英 / 美」标签 10.5px `--text-muted`；右侧 11px 喇叭图标；hover 转主色深一档（`--brand-strong`）。点击播放发音。
- 词性 `.dict-pos`：11px/600 `--brand-strong`，跟在释义行首（`int.` / `n.` / `CONVENTION`）。中文查英文时释义标题改「英文释义」，音标胶囊标签改「拼音」（`nǐ hǎo`），正文是英文对应词（`hello` / `apple`）。
- 中文释义 13.5px；英英释义 12.5px，其下 `em.dict-def-ex` 11.5px `--text-muted`；词形变化是 12px 行内对（`.dict-form-name` `--text-muted` + 值）；例句英文一行、中文 `--text-muted` 一行；词组加粗短语 + 释义。
- 六个区块（音标 / 中文释义（中文词为英文释义） / 英英释义 / 词形变化 / 例句 / 词组）由设置裁剪，服务没有的块与关闭的块都不渲染；全部关掉时显示一行 `在设置 → 词典里选择要展示的内容`。
- 气泡里的词典卡固定用默认宽度（340，视口过窄时再收），不跟着被选中的短词一起收窄——240px 里两个音标胶囊会折行、释义挤成一根柱子。
## 7. 界面规格

### 7.1 划词触发图标

- 直接用插件图标本体：`assets/icon-master.svg` 经 Vite 的 `?raw` 内联进 Shadow DOM，按 22×22 渲染、圆角 4（约按图标自身 101/512 的圆角等比）、无边框无底色，`--shadow-md`；hover 抬 2px 并加深阴影（阴影取主色族 `rgba(15,105,214,.55)`），按下复位。图标随 content bundle 打包，不占 `web_accessible_resources`，也不受宿主页 CSP 影响。
- 位置取鼠标释放点，出现在光标**右下角**（`+8px`）；右边或下边放不下时翻到光标左上角，四周留 6px。
- 挂在 `document.documentElement` 下的 Shadow DOM 宿主里。
- 主题：宿主上 `data-theme` 由设置决定；`auto` 时移除属性，走 `prefers-color-scheme`。

### 7.2 划词气泡

- 宽度 `clampBubbleWidth()`：desired = 选区宽 + 56（面板/卡片边框与内边距合计，正文比选区宽约 8px），下限 240，上限 `max(240, min(视口宽 / 2, 视口宽 - 24))`；拿不到选区宽度时 340，查词命中词典固定 340。最大高度 `min(60vh, 420px)` 内部滚动；圆角 14、1px 边框、`--shadow-md`。
- 译文区分层：`.body` 铺 `--brand-soft`，顶部 1px 品牌 12% 分隔线，与头部、底栏分层；错误态透明底。骨架条用 `color-mix(in srgb, var(--brand) 22%, transparent)`（同色底上也可见）。
- 滚动条自绘 8px（`.panel::-webkit-scrollbar`：滑块 `--surface-3`、轨道透明、hover `--text-faint`）；内层 `.ctx-text` 不继承这组规则，要单独写（滑块 `color-mix(in srgb, var(--text-faint) 55%, transparent)`）。
- 正文可拖选复制：`.panel` 显式 `user-select: text`（`.head` 拖动区保持 `none`），`pre-wrap` 保留原文分段。`.panel ::selection` 用 `color-mix(in srgb, var(--brand) 40%, transparent)` + `var(--text)`——宿主页的 `::selection` 会漏进 Shadow DOM，不加这条会出现「选上了却没高亮」。流式只追加文本节点。
- 定位：默认贴选区正下方（间距 8），放不下才翻到上方并贴边修正；头部可拖动，拖动后固定、关闭重开恢复跟随；头部 × 左边的钉子把面板钉住（`.pin.on` 主色 `--brand-soft` 底 + 实心图标，hover 换品牌 16% 淡色，`aria-pressed`），钉住只阻止关闭——滚动、点页面别处与换选区都不关闭，未拖动时面板仍随选区重排，再点取消，`Esc` 与 × 仍能关闭。
- 结构：头部（「羽译 · 划词翻译」+ 右侧 22×22 钉子与关闭，`.head-acts` 横向 2px 间距，两个按钮都不触发拖动）→ 正文 → 底栏。整句正文是一叠 `.engine-result` 卡（单引擎也套卡，按勾选顺序），无底部动作，底栏只留 10.5px「上下文预览」（无语境整条收起）。单词/词典/错误态用底栏文字动作；词典卡最左「引擎翻译」、引擎结果最左「词典翻译」；宽度 <300px 时收成纯文字（`compact`，切换动作保留 12px 图标，四颗约 180px 排一行）。
- 隐藏内容守卫（`.guard-*`）：`.guard-body` 蒙层 + 顶部绝对定位的模糊原文（`blur(4px)`、`opacity .32`、禁选、最高 116px / 240 字），正常流 `.guard-layer` 内放黄色 `.guard-msg`、11px `.guard-hint` 与 `.guard-go` 主按钮；底栏整条收起（`.foot[hidden]` 显式 `display:none`）。
- 结果卡 `.engine-result`：`--surface` 底、品牌 16% 边框、圆角 10、内边距 8/10/9、间距 8；卡头 = 6px 状态点（呼吸/绿/红）+ 服务名 11.5px/600 + 右侧动作组；第二行 10.5px 胶囊标签（耗时 / 缓存 / 说明，无标签隐藏）；译文 13.5px、行高 1.62。失败只红状态点、边框与文案。加载文案「正在用 N 个引擎翻译」（单引擎「正在翻译」）。
- 卡片动作：每张卡右上角三枚 22×22 纯图标 `.engine-act`（12px 图标、圆角 6、`--text-faint`，hover `--surface-2`），只靠 `title` 与 `aria-label`；复制后变对勾 1.5 秒恢复，收藏成功后对勾并禁用；AI 完成态多「扩上下文」（整页或不满足条件时不出现）；失败卡无动作。底栏文字动作 26px 高、11px。
- 状态：加载（三点呼吸 + 两条骨架 + 底栏收起）→ 流式（逐字输出 + 2px 光标）→ 完成整句（动作在卡头，无底部动作）→ 完成单词（词典卡，或 `word-line` 原文 → 译文；底栏「引擎 · 耗时」+ 朗读/复制/收藏 + 引擎翻译）→ 错误（`--danger-soft` 图标座 + 12.5px 文案，底栏只「重试」、背景透明）。入场 `--ease-pop` + `--dur-pop`。

### 7.3 工具栏弹窗（默认 340 × 600，可调 320–800 × 400–600）

尺寸入口在设置 → 通用 → 外观与语言的「弹窗宽度 / 弹窗高度」（默认 340 / 600，上限受浏览器约 800×600 的弹窗尺寸约束）；宽度写在弹窗根节点的 `--popup-width` 上，高度写 `--popup-height`，`body` 与 `.popup` 都取这两个变量，其余布局全部随可用空间伸缩。

高度预算（默认 600，不整体滚动）：头部 `.popup-header` 40（字标 + 翻译/历史胶囊 tab + 生词本/设置图标）→ 主体 `.popup-body` 剩余空间（`flex: 1`、`min-height: 0`，内边距 `0 12px 12px`、间距 8）→ 底部 `.popup-footer` 52（1px 上边框 + 通栏分体按钮 `.page-ctl`）。

- 主体自上而下：设置条 `.setbar`（语言两枚胶囊 + 交换 + 引擎多选 +「润色方向」折叠条，同一张框）→ 输入卡 `.composer`（输入区 + 右上角 × 清空 + 右下检查/润色/翻译）→ 结果卡 `.result-card`（`flex: 1`、内部滚动）。弹窗打开即聚焦输入框，从「历史」切回也聚焦。
- `.page-ctl`：左段 `.page-run` 主动作（翻译本页 / 取消 N/M / 重译本页），已译页面在主动作与箭头间插入 `.page-restore`「还原本页」（一次点击发 `restore`）；右段 30px `.page-more` 向上弹菜单（宽 176、`页面显示` + 当前进度、两个 `role="menuitemradio"` 选项），点菜单外关闭。进度看页内状态条或菜单头。
- 结果卡：状态行 `.result-meta` 只放状态与元信息（查词多「词典」胶囊、回退多说明胶囊）；动作沉到卡片底部 `.result-actions`（1px 分隔）；清空移到输入框右上角（22px 圆形 ×，有内容或结果才出现），点它清输入、结果与收藏态并回焦。复制后按钮短暂显示「已复制」，1.5 秒恢复。
- 多引擎：状态行「已用 N 个引擎」+ 成功/失败计数，正文 `.engine-result` 堆叠，每张卡单独复制，失败只红自己；词典命中仍只出词典卡。
- 检查结果：状态行（处数/保留/忽略/引擎/耗时 + 三视图）→ 高亮块 → 问题卡列表。历史 tab：`最近 N 条` + 清空 → 卡片列表（原文/译文 + 类型标签 + 时间 + 引擎 + 删除）。默认 340px 下润色的「并排」视图不可用（需 560px+，把弹窗宽度调上去才出现）。

### 7.4 设置页

- 单列居中 `max-width: 1040px`、`padding: 0 24px 72px`；顶栏吸顶，分类切换 hash 同步、可深链。
- 顶栏：「羽译」字标 + 6 个分类胶囊（通用 / 翻译 / 词典 / 引擎 / 服务 / 其它）+ 分类右侧当前版本号（有新版本时加高亮标签）+ 右侧保存状态；「引擎」带不可用槽位计数徽标。每分类页只有 22px 页头 + 内容，不写副标题；「一屏一件事」：引擎只做分配、服务只做配置。
- 字段两列 `.grid-2`（间距 `16px 24px`，窄屏单列）：标签 11.5px + 控件。
- 引擎页：四行槽位卡；翻译与划词槽位是多选菜单（把手拖动或 ↑/↓ 排序，第一位标「主引擎」），其余三行 select + 可用状态；不可用显示「去配置」跳对应服务。
- 词典页：开关 + 词典服务下拉 + 说明 + 「测试词典」；六个展示项做成开关网格，服务不提供的项置灰并列出缺项。
- 服务页：三个分组（免费通道 / 机器翻译 / AI 服务）。前两组 `.card.list` 行列表，AI 服务 3 列卡片网格，右上角只放状态点。服务详情：`.back` + 名称状态 → 左侧凭证卡（字段 + 测试连接 + 结果条）→ 右侧「怎么拿密钥」步骤、额度与申请入口。AI 字段：显示名称 / 模型 → Base URL → API Key →「温度 / 思考强度」（四档：跟随模型默认 / 低 / 中 / 高）。
- 「其它 → 备份与迁移」：`.hint` 说明含密钥加密、导入覆盖、域名授权需重授；下方「导出设置」「导入设置」。导出弹原生 `<dialog>`（默认「不含密钥」，选中行品牌淡底；选含密钥展开两次密码，≥8 位且一致才可导出，导出中禁用单选/输入；URL 内嵌凭证用 `.banner.warn` 提醒）；导入走隐藏 file input，明文先 `window.confirm`，加密先弹密码 `<dialog>`（错误 `.banner.error`，解密中禁用）。危险操作（清空 / 恢复默认）只在「其它」，用 `.btn.danger` + `confirm`。

### 7.5 页内状态条（pill）

- 右下角固定 16px；`max-width: min(460px, 100vw - 32px)`；高约 40；圆角 14、`--surface` 底、`--shadow-md`。
- 圆点语义：进行中 `--brand`（带 pulse）、完成 `--ok`、失败 `--danger`、已停止 `--text-faint`。
- 按钮 24px 高、11.5px：进行中显示「取消」；有失败显示「重试失败」；有译文显示「还原本页」；始终有 `×`。
- 主题同样走 `data-theme` + `prefers-color-scheme`。

### 7.6 生词本页面

- 布局沿用设置页：`.container`（`max-width: 880px`、`padding: 32px 24px 56px`）、页头 `.opts-head`、卡片 `.card` + `.section`。页头只放标题与副标题，右侧不放状态胶囊。
- 统计卡：4 列网格 `.learn-stats`，每格 `.learn-stat`（`--surface-2` 底、圆角 14、内边距 12/14）里一个大数字（22px/700、tabular-nums）与一行 11.5px 说明；窄屏（≤720px）退化为 2 列。
- 工具条：主操作「开始复习」（`.btn.primary`，显示 `（N 张）`）靠左，其余「导出 JSON / 导入 JSON / 清空」靠右；清空是 `.btn.danger` 且保留 `window.confirm`。
- 卡片列表 `.learn-list` / `.learn-card`：默认收起，标题行是整行按钮 `.learn-card-toggle`（`>` 箭头 + 原文 15px/600 + 到期标签，右侧「删除」）；展开后才渲染正文与元信息。有词典快照时正文是富词条块 `.learn-dict`（音标 pill 10–11.5px 可点发声、释义带词性 `--brand-strong`、英英释义/词形/双语例句/词组用 10px `--text-faint` 标签分段），没有快照才显示译文 13px；元信息一行 11px（来源域名链接、日期、语言对、复习次数、忘记次数）。到期显示 `.tag.brand`「待复习」，未到期显示「N 天后」。
- 复习台 `.review-stage`：进度行（`第 i/N 张` + 「结束复习」）→ 进度轨 → 原文卡（`--surface-2` 底，28px/700 原文）→「显示答案」→ 答案块（17px，`--dur-base` 淡入）→ 四档评分格（`.review-grade`：46px 高、两行 = 档位名 + 10.5px 提示，`记得` 用 `.btn.primary`）。窄屏评分格退化为 2 列。
- 复习完成态：`.review-done` 居中，44px `--ok-soft` 圆形勾图标 + 本轮统计 +「返回列表」。
- 空态复用 `.empty` + `.re-icon` + `.re-title` + `.re-hint`，提示从气泡与弹窗两处收藏。

## 8. 主题与深浅色

| 运行环境 | 主题来源 | 实现 |
|---|---|---|
| 弹窗 / 设置页 / 生词本（扩展页面） | `settings.theme`（auto/light/dark） | `applyTheme()` 写 `<html data-theme>`；auto 时移除属性，交给 `prefers-color-scheme` |
| 划词气泡 / 触发图标 / 状态条（页面内 Shadow DOM） | 同上，读取 `settings.theme` | `applyHostTheme()` 写宿主 `data-theme`；`auto` 时移除，样式内 `@media (prefers-color-scheme: dark)` 生效 |
| 网页译文 span | 跟随网页 | 只继承 `color`/`font`/`line-height`，不写死主题色 |

Shadow DOM 的限制：页面里的 `:root` 变量不会自动带进来，所以 `src/content/theme.ts` 的 `CONTENT_THEME_CSS` 在 `:host` 上重新声明了同一套变量。**新增或修改颜色时，`theme.css` 与 `content/theme.ts` 两处必须一起改**，否则气泡与弹窗会不一致。

## 9. 代码映射

| 内容 | 位置 |
|---|---|
| 设计变量、通用组件、荧光笔、开关、卡片 | `src/ui/theme.css` |
| 弹窗尺寸与内部区块 | `src/popup/popup.css` |
| 弹窗头部与 tab 指示器 | `src/popup/App.tsx` |
| 设置条、输入卡、结果卡结构 | `src/app/TranslatePanel.tsx`、`src/app/LangBar.tsx` |
| 引擎多选控件 | `src/app/EnginePicker.tsx` |
| 分区标题图标 | `src/app/SectionTitle.tsx` |
| 设置页顶栏、分类、通用/翻译/其它分区（含备份与迁移） | `src/options/App.tsx` |
| 引擎槽位与就绪状态 | `src/options/EnginesSection.tsx` |
| 服务列表、服务详情、连接测试 | `src/options/ServicesSection.tsx`、`src/options/test.ts` |
| 生词本页面与复习台 | `src/learning/App.tsx`、`src/learning/CardList.tsx`、`src/learning/ReviewSession.tsx`、`src/learning/learning.css` |
| 词典卡（弹窗） | `src/app/DictCard.tsx`、`src/popup/popup.css` 的 `.dict-*` |
| 词典卡（气泡） | `src/content/bubble.ts` 的 `buildDictionaryCard()` 与 `STYLE` 里的 `.dict-*` |
| 词典设置页 | `src/options/DictSection.tsx` |
| 快捷键录制与冲突校验 | `src/options/ShortcutSection.tsx`、`src/core/shortcuts.ts` |
| 词典服务与解析 | `src/core/providers/dict/{services,youdao,freedict}.ts`、`src/core/dictionary/` |
| 气泡（样式字符串） | `src/content/bubble.ts` |
| 触发图标（内联插件图标 SVG） | `src/content/selection.ts`、`assets/icon-master.svg` |
| 页内状态条 | `src/content/page/pill.ts` |
| 页面内共享主题变量 | `src/content/theme.ts` |
| 设计对照板与截图 | `AGENTS/ui-design/`（不提交） |

## 10. 一致性验收清单

改完界面后逐条过：

1. 浅色与深色都看一遍（弹窗、设置页、气泡、状态条各一次）；**展开一次原生下拉列表**，确认弹层与选项文字对比正常。
2. 主色只出现在主操作、选区与激活态；一屏没有两处竞争的主按钮。
3. 圆角只有 10/14/20/26 四档，且内层 = 外层 − 内衬。
4. 间距不出现 5/7/11/13 这类随机值（组件内部紧凑值除外）。
5. 文字对比度：正文 ≥ 4.5:1，大字/图标 ≥ 3:1；深色下主按钮用 `--on-brand` 深字。
6. 动效时长 150–380ms，`prefers-reduced-motion` 下不丢信息。
7. 默认 340px 与自定义尺寸（含上限 800px）下弹窗都无横向溢出、无按钮文字竖排、结果卡可滚动。
8. 图标全部内联 SVG（`stroke-width: 1.7`），没有 emoji 混排。
9. 新颜色进变量，两处主题文件同步。
10. 设置页六个分类逐一点开（深浅各一遍）：顶栏分类右侧显示当前版本号，有新版时高亮标签不挤压分类与保存状态；徽标数 = 不可用槽位数；翻译面板勾两个引擎后弹窗两张结果卡、顺序与勾选一致，拖动第一位后重开保序且该行标「主引擎」、部分不可用有提示；不可用槽位「去配置」能落到对应服务；删 AI 服务后下拉不再出现；词典切换服务后不支持的展示项变灰。
11. 气泡：译文区品牌淡色底且与头/底栏分层，骨架在同色底上可见，错误态不铺底；单引擎也出结果卡（卡头动作、无底部动作、只有上下文预览）；勾两个引擎两张卡并列、单卡动作不串台、失败只红自己；窄至 240 时服务名可截断、四枚图标不溢出；展开的语境预览滚动条也是 8px 主题色；宽度上限为视口一半；守卫态在 240px 下也能完整换行、点「继续翻译」只翻可见文本；钉子钉住后点页面别处/滚动/换选区都不关闭、未拖动时仍贴选区跟随、拖动过才固定，再点取消恢复失焦即关，钉住态图标是主色实心；词典卡「引擎翻译」→ 引擎结果「翻译」「词典翻译」可来回切；未命中单词与整句卡没有这两枚按钮。
12. `pnpm check` 全绿。

## 11. 变更流程

1. 改外观先改 `src/ui/theme.css` 的变量或组件样式，**不要**在业务组件里写内联颜色。
2. 新视觉方案先在 `AGENTS/ui-design/` 的设计板对比，选定后再落到变量；改完同步本文件对应章节与 `docs/design.md` 的「UI/UX」取舍。
3. 回归用 `AGENTS/ui-design/_verify/` 的静态夹具（`build-bubble-css.mjs` 生成 Shadow DOM 样式），无头 Chromium 截图对比（本机 Edge）。

## 12. 已知取舍

- 单词卡现在有音标与词性：数据来自词典接口（有道 `jsonapi`、Free Dictionary API），不经过 AI；英英词典没有中文释义与词形变化，设置页把不支持的项置灰。词典关闭或未收录时仍退回「原文 + 译文」，排版沿用 `word-line → 10px → word-def`。
- 生词本的「标签」在数据里保留（`tags`），但 v1 界面不做打标签与按标签筛选；复习评分固定四档，不暴露 ease / interval 数值。
- 复习台一次最多 20 张，进复习时对队列拍快照，评分只刷新底层数据，不在复习中途重排队列。
- 弹窗检查态的示例文案按「2 个错误 + 1 个警告」标注（`borrow` 不标红），与高亮和计数自洽；v2/v3 设计板用的是 3 错误版本，只影响对照板。
- 本机只有 SimSun 可用作衬线；本版（v1）全站无衬线，不受影响。
- `src/ui/theme.css` 的变量是唯一真源；`src/content/theme.ts` 是 Shadow DOM 的镜像副本，属于有意重复。
