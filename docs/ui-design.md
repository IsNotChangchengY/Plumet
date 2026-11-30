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

| 变量 | 浅色 | 深色 | 用途 |
|---|---|---|---|
| `--bg` | `#F7F8FC` | `#0F1118` | 页面底色 |
| `--surface` | `#FFFFFF` | `#171A23` | 卡片、弹窗、气泡底 |
| `--surface-2` | `#F2F4FA` | `#1D2130` | 次级底（设置条、结果空态、引文块） |
| `--surface-3` | `#E9EDF7` | `#262B3D` | 三级底（tag、进度轨、hover） |
| `--border` | `#E6EAF3` | `#2A3042` | 1px 边框、分割线 |
| `--text` | `#1A1D2B` | `#E9ECF5` | 正文与标题 |
| `--text-muted` | `#5F6779` | `#9AA4BB` | 次要文字、元信息 |
| `--text-faint` | `#98A0B3` | `#7A8399` | 占位、禁用、极弱信息 |
| `--brand` | `#1F8EE2` | `#4FA8EC` | 主色（与插件图标同族的蓝） |
| `--brand-strong` | `#0B6CB8` | `#7CC4F6` | 主色深一档（文字） |
| `--brand-soft` | `#E8F3FC` | `rgba(79,168,236,.15)` | 主色浅底（聚焦环、激活底） |
| `--danger` / `--danger-soft` | `#D93B32` / `#FDECEA` | `#FF8078` / `#331B1B` | 错误 |
| `--warn` / `--warn-soft` | `#A85A00` / `#FEF3E2` | `#E7A93C` / `#2C2413` | 警告 |
| `--ok` / `--ok-soft` | `#067A4D` / `#E7F6EE` | `#4ADE80` / `#12291C` | 成功、改法 |
| `--mark-error` / `--mark-warn` / `--mark-add` / `--mark-muted` | `#EF4444` / `#F59E0B` / `#16A34A` / `#98A2B3` | `#F87171` / `#FBBF24` / `#4ADE80` / `#8A93A8` | 荧光笔语义色 |

### 2.2 派生变量

| 变量 | 浅色 | 深色 | 说明 |
|---|---|---|---|
| `--brand-grad` | `linear-gradient(135deg,#1B87E2,#0E61D1)` | `linear-gradient(135deg,#6CBCF4,#4FA8EC)` | 主按钮与页脚分体按钮底（取插件图标渐变的中段到深端） |
| `--on-brand` | `#FFFFFF` | `#10131C` | 主色底上的文字色（深色必须深字） |
| `--raised` | `#FFFFFF` | `#262B3D` | 「浮起来」的块：tab 指示器、语言胶囊、空态图标座 |
| `--field` | `#FFFFFF` | `#12141D` | 输入框底（深色比卡片更暗才像凹槽） |
| `--brand-glow` | `0 6px 16px -10px rgba(31,142,226,.6)` | 同结构、提亮 | 主按钮/页脚分体按钮的彩影 |
| `--mark-error-bg` / `--mark-add-bg` / `--mark-warn-bg` | 13% / 13% / 18% 透明 | 18% / 16% / 20% | 荧光笔底色 |
| `--wash` | 左上角柔光径向渐变 | 同结构、低透明 | 页面/舞台的柔光背景，可选 |

### 2.3 几何与动效变量

| 变量 | 值 | 说明 |
|---|---|---|
| `--radius-sm` | `10px` | 按钮、输入框、chip、小图标座 |
| `--radius-md` | `14px` | 卡片、气泡、composer、分段控件 |
| `--radius-lg` | `20px` | 设置页卡片、设置条外框 |
| `--radius-xl` | `26px` | 预留（大展示块） |
| `--shadow-sm` | `0 1px 2px rgba(20,28,60,.06)` | 卡片默认 |
| `--shadow-md` | `0 14px 34px -14px rgba(43,60,140,.28)` | 悬停抬升、气泡、状态条 |
| `--ease` | `cubic-bezier(.22,1,.36,1)` | 默认缓动（快出慢停） |
| `--ease-pop` | `cubic-bezier(.34,1.5,.64,1)` | 仅气泡入场（唯一允许轻微回弹的地方） |
| `--dur-fast` | `240ms` | hover / color / background |
| `--dur-base` | `320ms` | 区块入场 |
| `--dur-pop` | `340ms` | 气泡弹入 |
| `--font` | `system-ui, "Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif` | 全站字体 |
| `--mono` | `ui-monospace, "Cascadia Mono", Consolas, monospace` | 地址、Key、快捷键 |

**新增配色方案时**：不要改组件，只在 `theme.css` 里加一个 `:root[data-theme="xxx"]` 变量块（或一组 `prefers-color-scheme` 分支），把 §2.1–2.2 的变量全部重定义。组件只写 `var(...)`，从不写颜色字面量。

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

- **间距只用 4 的倍数**：4 / 8 / 12 / 16 / 20 / 24。组件内部允许 6/7/9/10 这类紧凑值（340px 宽度与 600px 高度预算所限），但卡片、分区、栏与栏之间必须走 4 的倍数。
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

设置页 v4 专用组件（样式都在 `src/ui/theme.css`）：

- `.topbar` / `.tb`：吸顶顶栏，半透明底 + 12px 模糊 + 1px 下边框，高 58；左侧「羽译」字标、中间分类胶囊、右侧保存状态。
- `.cats` / `.cat`：分类分段控件（`--surface-2` 轨道 + 3px 内衬，激活项 `--surface` 底 + 1px 边框 + `--shadow-sm`）。`.cat .badge` 是 15px 警示数标，只在「引擎」存在不可用槽位时出现。
- `.cat-head`：分类页头，22px 标题 + 右侧动作区。
- `.group-head`：服务分组标题行：13px 标题 + 计数 + 1px 横线，横线之后可放添加动作。
- `.card.list` / `.svc-row`：服务行列表，行高约 48（11px 上下内边距 + 1px 分隔线），左侧 26px 图标座、名称、10px 类型胶囊，右侧状态与动作。
- `.st`：状态点，`i` 是 6px 实心圆；`ok` / `warn` / `err` 取 `--ok` / `--warn` / `--danger`，默认 `--text-faint`。用于服务与引擎槽位的「就绪 / 未配置」。
- `.grid-svc` / `.svc`：AI 服务卡片网格（3 列，窄屏 2 列），卡片分 `.svc-top`（图标 + 名称 + 状态）与 `.svc-foot`（等宽模型名 + 动作）。
- `.slot`：引擎槽位行，三列 `190px / 1fr / auto`；`.slot-id` 放 26px 图标座 + 名称（检查 / 润色额外挂 `仅 AI` 胶囊），`.slot-eng` 放引擎选择控件（单选 select 或多选 `.engine-picker`，最大 380），`.slot-side` 放状态与「去配置」。
- `.detail-head` / `.detail-grid`：服务详情，左侧凭证卡 + 右侧 292px 说明栏（`.aside-card`：`.steps` 编号步骤、`.quota` 额度）。`.back` 返回「全部服务」。
- `.kbd` / `.kv-row`：「其它」页的键帽与键值行。
- `.shortcut-cell` / `.shortcut-acts` / `.shortcut-plus`：「其它 → 快捷键」的录制行。键帽沿用 `.kbd`，组合之间用分色的 `+` 连接，右侧动作（修改 / 恢复默认）用 `.shortcut-acts` 靠右；行内可换行，换行时错误文案独占一行。
- `.shortcut-live` / `.shortcut-empty` / `.shortcut-error`：录制态提示用 `--brand-strong` 11.5px；未设置用继承的灰字；非法或重复组合用 `--danger` 11.5px 且 `flex: 1 0 100%` 占满整行，不与键帽挤在一行。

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

- 宽度跟随选区矩形宽并加卡片内边距：`clampBubbleWidth()` 取 `desired = 选区宽 + 56`（56 = 面板边框 2 + body 左右 padding 24 + 卡片边框 2 + 卡片左右 padding 20 + 8，让正文比选区宽约 8px），下限 240，上限 `max(240, min(视口宽 / 2, 视口宽 - 24))`；视口窄到半宽不足 240 时保留下限，拿不到选区宽度（Shadow DOM 文本兜底）时用 340。长句最多半屏、短词不窄于 240，滚动与缩放时随选区重算。查词命中词典时固定 340（短词选区不把词卡挤窄）。最大高度 `min(60vh, 420px)`，内部滚动；圆角 14、1px 边框、`--shadow-md`。
- 译文区底色：`.body` 铺 `--brand-soft`（浅色 `#e8f3fc` / 深色品牌蓝 15%），顶部 1px `color-mix(in srgb, var(--brand) 12%, transparent)` 分隔线，译文、单词卡、加载态都落在这一层上，与头部、底栏分层。错误态例外（透明底，保留 `--danger-soft` 图标语义）。骨架条用 `color-mix(in srgb, var(--brand) 22%, transparent)`，否则落在同色底上看不见。
- 滚动条自绘 8px：`.panel::-webkit-scrollbar` 滑块 `--surface-3`、轨道透明、hover 变 `--text-faint`。不用系统滚动条——深色卡片里它会是一条浅色 17px 条；`scrollbar-color` 也不行，两端的箭头按钮仍是系统浅色（实测）。内层滚动容器（`.ctx-text` 的语境预览）不会继承这组规则，必须单独写一份；它铺在 `--surface-2` 上，滑块用 `color-mix(in srgb, var(--text-faint) 55%, transparent)` 才看得清。
- 正文可拖选复制：`.panel` 显式 `user-select: text`，宿主页写了 `html/body { user-select: none }` 也照样能选（头部要拖动，`.head` 保持 `none`）。译文按原文换行分段（`pre-wrap`），多段选区不会挤成一段。
- 选中高亮自带一条：`.panel ::selection` 用 `color-mix(in srgb, var(--brand) 40%, transparent)` + `color: var(--text)`，深浅色都清晰。宿主页的 `::selection`（编辑器、深色皮肤常写 `background: transparent`）会漏进 Shadow DOM，不写这条就会出现「明明选上了却没有高亮」；实测页面侧加 `!important` 也压不过这条。流式输出只追加文本节点，边生成边选不会被打断。
- 定位：默认贴在选区**正下方**（间距 8），不遮挡被选中的文字；下方空间不足才翻到上方，贴边修正。头部可拖动，拖动后改为固定位置、不再跟随滚动，关闭再打开恢复跟随。
- 结构：头部（「羽译 · 划词翻译」+ 22×22 关闭按钮）→ 正文 → 底栏。整句翻译的正文是一叠 `.engine-result` 小卡，**单引擎也套卡**（不再直接铺 `pre.text`），卡按勾选顺序排列；每张卡的卡头一行放服务名与图标动作，下面是译文。整句卡没有底部动作组：底栏只留一行 10.5px「上下文预览」（有语境时整行可点，展开实际发出的上下文；没有语境时整条收起）。单词/词典/错误态仍用底栏动作；词典卡底栏最左多一枚「引擎翻译」（文字动作，非 compact 时带 12px 语言图标），点它跳过词典、按当前引擎组合重译，按钮随后收起；引擎结果（含失败态）的底栏最左换成「词典翻译」，点它重新查词典、切回词典卡。宽度不足 300px 时这些文字动作收成纯文字（内边距收到 6px、切换动作之外的图标隐藏，240px 下四颗仍排一行；词典卡是「引擎翻译」+ 朗读/复制/收藏；引擎模式的单词结果卡是「词典翻译」+ 那三颗，都还是四颗；「引擎翻译 / 词典翻译」这两颗切换动作保留 12px 图标，四颗合计约 180px），整句卡的动作在卡头，不受此影响。头部整条是拖动区（`cursor: grab`），关闭只有右上角这一个入口。
- 隐藏内容守卫（`.guard-*`）：气泡打开时若选区里混进脚本或隐藏节点，正文换成 `.guard-body`（`--brand-soft` 62% 蒙层）——原文 `.guard-text` 绝对定位在顶部（`top: 8px`，左右各 12px）加 `filter: blur(4px)` + `opacity: .32` 并禁用选择与指针（最高 116px 裁切，预览文本最多 240 字、超出补 `…`），上层的 `.guard-layer` 走正常文档流、由内容撑高气泡（内边距 18px 14px 20px、`gap: 8px`、`--brand-soft` 78% 蒙层，压住模糊预览保证可读），居中放 12.5px、字重 600 的提示 `.guard-msg`（`color: var(--warn)`，浅色 `#a85a00` / 深色 `#e7a93c`）、11px 后果说明 `.guard-hint`（`color: var(--text-muted)`、行高 1.5）与主按钮 `.guard-go`（28px 高、`--brand-grad` 底、`--on-brand` 字、`--radius-sm`、`--brand-glow` 阴影）；此时底栏整条收起（`.foot[hidden]` 仍需显式 `display: none`）。
- 底栏元信息：整句卡显示「上下文预览」，有语境时整行是按钮，点击在正文与底栏之间展开 `pre`（`--surface-2` 底、虚线分隔、最高 120px、可拖选），再点收起；没有语境时整条底栏收起。单词/词典卡仍是「引擎 · 1.4s · 缓存」的纯文本，耗时与缓存标签同时显示在结果卡内。
- 卡片动作：每张结果卡右上角固定三枚 22×22 纯图标按钮（`.engine-act`，12px 图标、圆角 6、默认 `--text-faint`，hover 出 `--surface-2`）——朗读、复制、收藏，作用只靠 `title` 与 `aria-label` 说明，不占文字宽度；复制后图标换对勾、品牌色 + `--brand-soft`，1.5 秒后恢复，收藏成功后变对勾并禁用；AI 服务卡在完成态多一枚「扩上下文」图标（范围已是整页或不满足条件时不出现），点击后回到加载态「正在带上整页结构重译」。失败卡不显示任何动作。单词/词典卡仍用底栏的文字动作（朗读/复制/收藏，词典卡另有「引擎翻译」、引擎模式的单词卡另有「词典翻译」），错误态是「词典翻译」+「重试」；文字动作均为 26px 高、11px，hover 出 `--surface-3`。
- 结果卡（单引擎与多引擎统一）：正文是一叠 `.engine-result` 小卡，按引擎勾选顺序排列（`--surface` 底、1px `color-mix(in srgb, var(--brand) 16%, var(--border))` 边、圆角 10、内边距 8px 10px 9px、卡片间距 8）。卡头是 6px 状态点（呼吸=进行中、绿=完成、红=失败）+ 服务名（11.5px/600、单行省略、`flex: 1`）+ 右侧图标动作组；第二行是 10.5px 胶囊标签（耗时 / 缓存命中 / 说明，`--surface-2` 底，缓存与说明分别用 `--ok-soft` / `--warn-soft`），没有标签时整行隐藏；译文 13.5px、行高 1.62、可拖选。失败的卡只把状态点、边框与错误文案转红（`.engine-error` 11.5px），不出现译文与动作。加载态文案是「正在用 N 个引擎翻译」（单引擎为「正在翻译」）；词典查询仍只出一张词典卡，底栏没有任何内容可显示时整条收起。
- 状态：
  1. **加载**：三点呼吸 +「正在翻译」（多引擎时「正在用 N 个引擎翻译」）+ 两条骨架线（100% / 72%）；不回显原文，底栏收起。
  2. **流式**：每张结果卡内 `pre.engine-text` 逐字输出，末尾 2px 主色光标闪烁；卡头状态点呼吸，标签行先空着；没有 `runs` 的旧调用退回单段 `pre.text` +「生成中…」。
  3. **完成（整句）**：结果卡显示服务名、耗时/缓存标签与 13.5px 译文；动作在卡头（朗读/复制/收藏，AI 多扩上下文）；没有底部动作，只有「上下文预览」或整条底栏收起。
  4. **完成（单词）**：走词典时是词典卡（见 6.10），音标可点发音、六个区块按设置裁剪；词典关闭或未收录退回 `word-line`（19px/650 原文）→ 10px 间距 → 14px 译文，这时不显示音标与词性。底栏显示「引擎 · 1.4s」与朗读/复制/收藏，最左还有「引擎翻译」——点击跳过词典、按当前引擎组合重译（等同临时关掉词典），加载态回到「正在翻译」/「正在用 N 个引擎翻译」，切走后这枚按钮不再出现，底栏最左换成「词典翻译」——点它重新查词典、回到词典卡（引擎失败时也保留这枚按钮）。
  5. **错误**：`--danger-soft` 圆角图标座 + 12.5px 文案；底栏只留「重试」、背景改透明，同样不回显原文。
- 入场：`--ease-pop` + `--dur-pop` 弹入；主题变化不重播。

### 7.3 工具栏弹窗（340 × 600）

高度预算（固定，不整体滚动）：

| 区域 | 高度 | 内容 |
|---|---|---|
| 头部 `.popup-header` | 40 | 品牌字标「羽译」+ 胶囊 tab（翻译/历史，滑动指示器）+ 生词本/设置两个图标按钮 |
| 主体 `.popup-body` | 508 | 内边距 `0 12px 12px`，纵向 stack，间距 8 |
| 底部 `.popup-footer` | 52 | 1px 上边框 + 通栏分体按钮 `.page-ctl`：左段 `.page-run`「翻译本页 / 取消 N/M / 重译本页」+ 已译时的 `.page-restore`「还原本页」，右段 30px `.page-more` 箭头向上弹出「网页翻译设置」菜单（页面显示两项） |

主体自上而下：设置条 `.setbar`（语言两枚胶囊 + 交换 + 引擎多选 →「润色方向」折叠条 `.polish-config`，两者同一张框内）→ 输入卡 `.composer`（输入区 + 右上角 × 清空 + 右下动作：检查 / 润色 / 翻译）→ 结果卡 `.result-card`（`flex: 1`、内部滚动）。弹窗打开时输入框自动聚焦（`TranslatePanel` 挂载时 focus，从「历史」tab 切回也会重新聚焦），点图标即可直接打字。

- 页脚只放一枚 `.page-ctl` 分体按钮：左段 `.page-run` 是主动作（`--on-brand` 13px/550、超长省略），已译页面在主动作与箭头之间插入 `.page-restore`（12.5px/500、左侧同样 1px `color-mix(in srgb, var(--on-brand) 24%, transparent)` 分隔线、一次点击发 `restore`）；右段 `.page-more` 固定 30px、左侧 1px 分隔线、14px 向下箭头（`aria-haspopup="menu"`、`aria-expanded` 跟随开合）。菜单 `.page-menu-list` 宽 176px、向上 `calc(100% + 8px)` 弹出：`.page-menu-head` 是「页面显示」+ 当前进度（如「已译 12 段」），两个 `role="menuitemradio"` 的 `.page-menu-item`（选中项文字 `--brand-strong`、右侧 14px 对勾；hover 底 `--surface-2`、选中项 hover `--brand-soft`）；点菜单外关闭。原「还原」次级按钮与页脚进度 hint 已删，进度看页内状态条或菜单头。
- 结果卡状态行 `.result-meta` 只放状态与元信息；可用动作（收藏/复制）沉到卡片底部 `.result-actions`，用 1px 分隔线与正文分开；清空移到输入框右上角（22px 圆形 ×，输入框有内容或结果时才出现，点它清输入、结果与收藏态并回焦输入框）。查词结果在状态行里多一枚 `词典` 胶囊（`.tag.brand`）；回退翻译时多一枚说明胶囊（如「词典未收录，已改用翻译」）。点击「复制」后按钮短暂显示「已复制」，1.5 秒后恢复。
- 多引擎对照（翻译面板勾了多个引擎时）：状态行显示「已用 N 个引擎」+ 成功/失败计数标签，正文变成 §6.7 的 `.engine-result` 小卡堆叠，每张卡单独复制、失败的卡只在自己的卡里报错；查词命中词典时仍只出词典卡，词典未收录而回退翻译时同样按勾选顺序堆叠每家的结果卡。
- 检查结果：状态行（处数/保留/忽略/引擎/耗时 + 三视图切换）→ 高亮块（`.card.flat` + `.marks-view`）→ 问题卡列表（`.issue-item`）。列表可滚动，不压缩行高。
- 历史 tab：`最近 N 条` + 清空 → 卡片列表（原文一行 + 译文一行 + 类型标签 17×17 + 时间 + 引擎 + 删除）。
- 弹窗只有 340px 宽，润色的「并排」视图始终不可用（需要 560px 以上），这是既有约束，不在本次改动范围内。

### 7.4 设置页

- 单列居中，`max-width: 1040px`，`padding: 0 24px 72px`；顶栏吸顶，分类切换不整页刷新（hash 同步，可深链）。
- 顶栏：「羽译」字标 + 6 个分类胶囊（通用 / 翻译 / 词典 / 引擎 / 服务 / 其它）+ 右侧保存状态胶囊；「引擎」分类带不可用槽位计数徽标。
- 每个分类页只有页头（22px 标题）+ 内容，不写副标题；分类按「一屏一件事」划分：引擎只做分配，服务只做配置。
- 字段两列 `.grid-2`（间距 `16px 24px`），窄屏退化为单列；字段 = 标签 11.5px + 控件。
- 引擎页：一张槽位卡，四行槽位；翻译与划词槽位是多选菜单（勾选后可拖动把手或按 ↑ / ↓ 排序，第一位标「主引擎」），其余三行是 select + 可用状态；不可用时显示「去配置」并跳到对应服务。
- 词典页：一张卡放开关键 + 词典服务下拉 + 说明 + 「测试词典」；另一张卡把六个展示项做成开关网格，当前服务不提供的项置灰并列出缺哪几项。
- 服务页：三个分组（免费通道 / 机器翻译 / AI 服务）。免费与机器翻译是 `.card.list` 行列表，AI 服务是 3 列卡片网格；行与卡片右上角只放状态点，不放说明文字。
- 服务详情：`.back` + 名称与状态 → 左侧凭证卡（字段 + 「测试连接」+ 结果条）→ 右侧「怎么拿密钥」步骤、额度与申请入口。AI 服务的左侧凭证卡字段依次是「显示名称 | 模型」→ Base URL（整行）→ API Key（整行）→「温度 | 思考强度」（`.grid-2`，思考强度是 `.select` 满宽，四档：跟随模型默认 / 低 / 中 / 高），下方 `.hint` 说明越高越慢越贵、只对支持该参数的模型有效。
- 「其它」顶部是「备份与迁移」卡片：`.hint` 说明导出可选是否含密钥（含密钥时用密码加密）、导入覆盖设置且域名授权需重新授权，下方「导出设置」「导入设置」两枚次级 `.btn`；点「导出设置」弹出原生 `<dialog>` 选项框（默认「不含密钥」，选中行品牌淡底 + 品牌色描边，底部「取消」ghost + 「导出」primary）；选「包含密钥」时就地展开「设置密码」与「确认密码」两个字段（密码至少 8 位且两次一致时「导出」才可用；导出中按钮显示「导出中…」、单选与输入框禁用；非敏感导出检测到地址内嵌凭证时用 `.banner.warn` 提醒）；导入走隐藏 file input，明文文件选完先 `window.confirm`（文件不含密钥时多一句提醒），加密文件先弹「输入密码」`<dialog>`（错误用 `.banner.error`；解密中按钮显示「解密中…」，关闭对话框会忽略已返回的结果）。
- 导出选项框是原生 `<dialog class="dialog">`：宽 `min(440px, calc(100vw - 32px))`、`--surface` 底、`--shadow-md`、`::backdrop` 用 `rgba(12,16,28,0.52)`；两个 `.choice` 单选行（选中 `is-on`：`--brand-soft` 底 + 品牌色描边），底部右对齐「取消」`.btn.ghost` + 「导出」`.btn.primary`；`Esc` 关闭。选「包含密钥」时选项下展开「设置密码」「确认密码」两个 `.field`（`type="password"`、`autoComplete="new-password"`，`.hint` 说明至少 8 位与「忘记密码就无法恢复密钥」，两次不一致时用 `.banner.error` 就地提示）；导入密码框复用同一 `.dialog` 样式（密码 `.field` + 错误 `.banner.error` + 「解密并导入」primary，密码空或解密中禁用）。
- 危险操作（清空 / 恢复默认）只放在「其它」，用 `.btn.danger`，且保留 `window.confirm`。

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
7. 340px 弹窗内无横向溢出、无按钮文字竖排、结果卡可滚动。
8. 图标全部内联 SVG（`stroke-width: 1.7`），没有 emoji 混排。
9. 新颜色进变量，两处主题文件同步。
10. 设置页六个分类逐一点开（浅色与深色各一遍）：顶栏徽标数与不可用槽位数一致；翻译面板多选勾两个引擎后弹窗并列两张结果卡、结果顺序与勾选顺序一致，拖动第一位后重开仍保序且该行标「主引擎」、部分不可用时显示「部分不可用」；不可用槽位点「去配置」能落到对应服务；服务详情能返回列表；删掉一个 AI 服务后引擎下拉不再出现它；「词典」里切换服务后，不支持的展示项变灰。
11. 划词气泡的译文区有品牌淡色底、与头部/底栏分层，浅色与深色各看一次；加载骨架在同色底上仍可见；错误态不铺底。只勾一个引擎时也出现结果卡（不是裸译文）：卡头是服务名、右上角朗读/复制/收藏三枚纯图标（悬停显示用途），AI 卡多一枚扩上下文；底部不再有朗读/复制/收藏，只有「上下文预览」或整条收起。勾两个引擎时两张卡并列、各自流式，单卡复制/收藏/朗读互不串台，失败的卡单独标红、另一张照常出译文。窄选区（触到 240 下限）时服务名可截断、四枚图标不溢出；展开的语境预览滚动条也是 8px 主题色细条（不是系统浅色条）；宽度上限为视口的一半，长句不再固定 340；结果卡顺序与引擎勾选顺序一致。选区里混进脚本或隐藏文本时先出守卫态（模糊预览 + 黄色提示 + 一句后果说明 + 「继续翻译」按钮、底栏收起；窄到 240px 时警告与说明都能完整换行、按钮不被挤出），点「继续翻译」只翻可见文字，不会先白跑一次请求。划选一个单词出现词典卡时，底栏最左有「引擎翻译」，点它跳过词典直接按引擎出译文（单引擎是单词卡、多引擎是结果卡，按钮收起、底栏最左换成「词典翻译」）；再点「词典翻译」能重新查词典、切回词典卡（引擎失败时也保留这枚按钮）；未命中词典的单词与整句卡没有这两枚按钮。
12. `pnpm check` 全绿。

## 11. 变更流程

1. 想改外观：先改 `src/ui/theme.css` 的变量或组件样式，**不要**在业务组件里写内联颜色。
2. 需要新的视觉方案时，在 `AGENTS/ui-design/` 用设计板对比，选定后再落到变量。
3. 改了变量或结构：同步本文件对应章节，并在 `docs/design.md` 的「UI/UX」里更新取舍。
4. 用真实 CSS 快速回归：`AGENTS/ui-design/_verify/` 里是渲染弹窗/设置页/气泡/状态条/生词本（`learning.html`）的静态夹具，
   先跑 `node AGENTS/ui-design/_verify/build-bubble-css.mjs` 生成 Shadow DOM 样式，再用无头 Chromium 截图对比（本机是 Edge）。

## 12. 已知取舍

- 单词卡现在有音标与词性：数据来自词典接口（有道 `jsonapi`、Free Dictionary API），不经过 AI；英英词典没有中文释义与词形变化，设置页把不支持的项置灰。词典关闭或未收录时仍退回「原文 + 译文」，排版沿用 `word-line → 10px → word-def`。
- 生词本的「标签」在数据里保留（`tags`），但 v1 界面不做打标签与按标签筛选；复习评分固定四档，不暴露 ease / interval 数值。
- 复习台一次最多 20 张，进复习时对队列拍快照，评分只刷新底层数据，不在复习中途重排队列。
- 弹窗检查态的示例文案按「2 个错误 + 1 个警告」标注（`borrow` 不标红），与高亮和计数自洽；v2/v3 设计板用的是 3 错误版本，只影响对照板。
- 本机只有 SimSun 可用作衬线；本版（v1）全站无衬线，不受影响。
- `src/ui/theme.css` 的变量是唯一真源；`src/content/theme.ts` 是 Shadow DOM 的镜像副本，属于有意重复。
