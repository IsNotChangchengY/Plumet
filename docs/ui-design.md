# 羽译 UI 设计规范（v1 柔光 Soft Bloom）

> 本文定义 v1「柔光」的设计原则、token 语义、组件与界面规则、无障碍与验收；具体取值以 `src/ui/theme.css` 与各界面样式为准，操作见 `AGENTS.md`，取舍见 [design.md](design.md)。方案源自 `AGENTS/ui-design/v1-soft.html` 设计板；代码入口 `src/ui/theme.css`、`src/popup/popup.css`、`src/content/theme.ts`。
## 1. 设计原则

1. **白纸优先**：主体为白卡片，层级靠柔和阴影与浅色底，不靠粗边框和重色块。
2. **主色只做主事**：`--brand` 只用于主按钮、选区、激活态与关键图标；一屏主色面积越小越像工具。
3. **圆角自成一套**：外层大、内层小，内层圆角 = 外层 − 内衬（如 `calc(var(--radius-md) - 3px)`），不做随手圆角。
4. **动效只表达状态**：入场、悬停、状态切换才动；常驻循环仅加载点、流式光标与翻译中圆点。
5. **深色是独立设计**：不是浅色反相。深色降饱和、主色提亮、输入框比卡片更暗（`--field`）、主按钮改深字（`--on-brand`）。

## 2. 设计变量

全部 token 在 `src/ui/theme.css`：浅色 `:root` 默认；深色由 `@media (prefers-color-scheme: dark)`（未显式 `data-theme="light"`）或 `:root[data-theme="dark"]` 覆盖。组件只写 `var(...)`，新配色只加变量块并重定义全部变量，不写死颜色；主题见 §8。

- 表面：`--bg` 页面；`--surface` 卡片 / 弹窗 / 气泡；`--surface-2` 次级（设置条、空态、引文）；`--surface-3` 三级（tag、进度轨、hover）。
- 文字与语义：`--text` 正文；`--text-muted` 次要 / 元信息；`--text-faint` 占位 / 禁用；`--brand` 主色、`--brand-strong` 深档文字、`--brand-soft` 淡底（聚焦环、激活、译文底）；`--danger` / `--warn` / `--ok` 及 `-soft` 对应错误 / 警告 / 成功；荧光笔线色 `--mark-error` / `--mark-warn` / `--mark-add` / `--mark-muted`，底色 `--mark-error-bg` / `--mark-warn-bg` / `--mark-add-bg`。
- 特殊色组：`--egg-white-*`（淡白）、`--egg-pink-*`（淡粉）、`--egg-blue-*`（淡蓝）各有静止 / 激活底、静止 / 激活边框、深字与激活环，只用于弹窗润色的三枚口癖彩蛋。六组都是柔和粉蜡色，深色不反相，靠深字保持 ≥4.5:1 对比，激活再加同色系外环和更重字重。
- 派生与几何：`--brand-grad` 主按钮 / 分体按钮渐变底（插件图标中段到深端）；`--on-brand` 主色上的字（深色为深字）；`--raised` 浮起块（tab 指示、语言胶囊、空态图标座）；`--field` 输入底（深色比卡片更暗）；`--brand-glow` 主按钮彩影；`--wash` 柔光背景可选。`--radius-sm` 按钮 / 输入 / chip，`--radius-md` 卡片 / 气泡 / composer / 分段，`--radius-lg` 设置卡片 / 设置条外框，`--radius-xl` 预留；`--shadow-sm` 静止卡片，`--shadow-md` 悬停 / 气泡 / 状态条 / 浮层。
- 动效与字体：`--ease` 快出慢停、`--ease-pop` 仅气泡与彩蛋胶囊入场；`--dur-fast` hover / 颜色、`--dur-base` 入场、`--dur-pop` 气泡与彩蛋弹入。`--font` 系统 UI 栈，`--mono` 地址 / Key / 快捷键。
## 3. 排版

| 场景 | 字号 / 字重 | 行高 | 备注 |
|---|---|---|---|
| 设置页标题 / 副标题 | 21px / 700；12.5px / 400 `--text-muted` | 1.3；1.6 | `.page-title` / `.page-subtitle` |
| 分区标题 | 13.5px / 650 | 1.4 | 前置图标座 `.card-ico` |
| 气泡单词 / 译文 / 元信息 | 19px / 650；14.5px / 400；10.5px 等宽数字 | 1.35；1.62；1.4 | `.text`、`.meta` |
| 弹窗正文 / 结果正文 | 13px / 400；13.5px / 400 | 1.55；1.65 | `.popup` 基准、`.result-text` |
| 弹窗元信息 | 11.5px，tabular-nums | 1.4 | `.result-meta` |
| 输入框文字 | 12.5–13px | 1.55 | 设置页 12.5、弹窗 composer 13 |
| 标签 / 胶囊；辅助说明 | 10.5px / 550；11–11.5px `--text-muted` | 1；1.5–1.6 | `.tag` / `.pill`；`.hint` |

规则：中英混排靠间距不加空格，标题不加 `letter-spacing`；数字一律 `tabular-nums`；中文标点用全角，代码、URL、Key 用 `--mono`。

## 4. 间距与层级

- 卡片、分区、栏与栏之间间距只用 4 的倍数；组件内部可容 6 / 7 / 9 / 10 等紧凑值。
- 内层圆角 = 外层 − 内衬：`calc(var(--radius-md) - 3px)`、`calc(var(--radius-lg) - 6px)`，同一容器不混用两套内衬。
- 阴影只分 `--shadow-sm`（静止）与 `--shadow-md`（浮起）；深色靠 `--surface` 与 `--border` 明度差分层，不加发光边框。
## 5. 动效规范

- **入场**：卡片 / 区块 `fade + translateY(10px→0)`，`--dur-base --ease`，列表错峰 40ms；气泡 `scale(.96)+translateY(6px) → 1`，彩蛋胶囊 `scale(.92)+translateY(4px) → 1`，均用 `--dur-pop --ease-pop`，是仅有的两处回弹。
- **反馈**：tab 指示器 `translateX` 260ms `--ease`（`--ti` 控位）；hover 抬 1px、active 缩 `.97`，`--dur-fast`（ghost 不抬）；聚焦用 3px `--brand-soft` 外环 + 主色边框。
- **加载**：流式光标 `steps(1,end)` 1s 只在译文末尾；loading 三点呼吸 1.2s、错峰 160ms；状态行与状态条的「翻译中」圆点 `pulse` 1.4s。
- **约束**：常驻元素不做位移循环或超过 400ms 的常驻循环动画；状态不能只靠动效表达。`prefers-reduced-motion: reduce` 关闭弹入、加载点、流式光标、状态呼吸与答案淡入，取消 hover 抬升，非必要过渡降为 `none` 或 `1ms`，保留颜色等反馈。
## 6. 组件规范

### 6.1 按钮

| class | 语义与外观 | 典型用途 |
|---|---|---|
| `.btn`（默认） | `--border` 边框 + `--field` 底 + 深字的次级按钮 | 设置操作、AI 测试、检查 / 润色动作 |
| `.btn.primary` | `--brand-grad` + `--on-brand` + `--brand-glow`，每屏唯一主操作 | 弹窗「翻译」、添加 AI 服务、复制终稿 |
| `.btn.ghost` | 无边框无底、`--text-muted` 字，hover 出 `--surface-2` | 结果卡复制 / 清空、历史删除 / 清空、去设置、修改清单 |
| `.btn.danger` | `--danger-soft` 底 + `--danger` 字 | 清空历史、恢复默认、删除 AI 服务 |

- 状态：hover 抬 1px（ghost 不抬），active 缩到 `.97`，disabled 半透明不响应；`.small` / `.xs` 为紧凑变体。**每屏只能有一个主操作**。
- 页脚 `.page-ctl` 是通栏分体主按钮（不算 `.btn.primary`）：`--brand-grad` + `--brand-glow`，`.page-run` 主动作、仅已译页出现的 `.page-restore`「还原本页」、`.page-more` 箭头共用一底；悬停 / 按下 / 展开叠 `--on-brand` 提亮，聚焦内描边。它同样占主操位，同屏不再放第二个主按钮。

### 6.2 图标按钮 `.ibtn`

方形图标按钮，默认弱色，hover 出 `--surface-2` 并抬 1px；图标统一内联 SVG、圆头圆角、`stroke-width: 1.7`，**不用 emoji**。

### 6.3 分段控件

主 tab `.tabs > .tab` 是 `--surface-2` 凹槽，`.tab-ind` 为 `--raised` 浮片，用 `translateX(calc(var(--ti) * 100%))` 滑动 260ms；`.tab.active` 只让文字变深。三视图 `.view-tabs > .view-tab` 同构更紧凑，激活项用 `--raised` + `--shadow-sm`。

### 6.4 标签与胶囊

`.tag` 有 `brand` / `ok` / `warn` / `error` / `sev-*` 变体，只放短词（缓存命中、耗时、处数），不放句子。

- 普通润色方向 `.chip` 是 `--raised` 底 + `--border` 边的 26px 胶囊，激活用 `--brand-soft` / `--brand` / `--brand-strong` 并发 `aria-pressed`。
- 口癖彩蛋是 `.chip.egg[data-egg]`：`dragon` 用淡白、`cat` 用淡粉、`fish` 用淡蓝；静止态也保留粉蜡底和深字，hover / 激活提亮底色、加深边框，激活再叠 2px 同色系环与 650 字重，不只靠颜色表示选中。只有解锁后才渲染并在挂载时播放入场。

### 6.5 输入类

- `.input` / `.select`：`--field` 底、边框、`--radius-sm`，聚焦转主色边框 + `--brand-soft` 环；`.select` 自绘箭头。**原生 option 弹层只认 `color-scheme`**：深色分支声明 dark，select 用不透明 `--field`，`select option` 显式配背景与前景色；自绘菜单不受影响。
- `.sb-chip` 是原生 select 伪装的胶囊（无边框居中、`--raised` + `--shadow-sm`）；`.sb-engine` 整行 hover 才亮主色环。`.engine-picker`（`src/app/EnginePicker.tsx`）是自绘限高浮层：摘要只显一个名称（多选显首位 + 计数，`title` 给全序），**已选置顶、首行挂「主引擎」胶囊**，未选可用项在下；每项有勾选、省略名称与未配置原因（`--warn`），多选时 `.engine-grip` 可拖放（品牌色落点线）或聚焦 ↑/↓，只剩一项则禁用。设置页里放大成 `.input`；目标语言首项「智能（中⇄英）」，选中时交换按钮禁用。`.textarea` 只给设置页外长文本；弹窗用 `.composer` + 无边框 `.composer-input`，聚焦环在容器。
### 6.6 开关

`.switch` 是 label 包住视觉隐藏的 checkbox、轨道 `.sw` 与文案：关闭 `--surface-3`、开启 `--brand`，白色滑块带位移，键盘聚焦出 3px 主色环。

### 6.7 卡片

- `.card`（设置页）用 `--radius-lg` + 边框 + `--shadow-sm`；`.result-card`（弹窗）用 `--radius-md` + 边框 + 内部滚动，底部 `.result-actions` 有分隔线；`.provider-card` 用 `--surface-2` 托起、内嵌输入回到 `--surface`；`.empty` 是 `--surface-2` 圆角块 + `--raised` 图标座 + 标题 + 一句提示。
- 弹窗多引擎用 `.engine-results` 叠 `.engine-result`（`--surface-2` 底、边框、`--radius-sm`）：卡头为状态点 + 可省略的引擎名 + 复制，`.engine-result-meta` 另起一行；顺序即勾选顺序，首位主引擎。**弹窗单引擎平铺，多引擎才套层；气泡单引擎也套卡**，但改用 `--surface` 底、品牌 16% 边框与纯图标动作（§7.2）。失败只染本卡状态点、边框与文案。

### 6.8 荧光笔标记

语义固定：红 = 错误，黄 = 警告 / 建议，绿 = 改法，灰 = 已忽略。

- `.mark-del`：`--mark-error-bg` 底、`--text` 字、`--mark-error` 删除线；`.sev-warning` 换警告色，`.sev-info` 用品牌色。`.mark-ins`：`--mark-add-bg` 底、`--ok` 字、加粗无下划线。
- `.mark-warn`：`--mark-warn-bg` 底 + `--mark-warn` 波浪线，按严重度可换色；`.ignored` 去底色、弱化文字并改灰色虚线删除线，保留原文。`.active` 加 2px `--brand` 描边用于定位。
- `.issue-item` 问题卡：`--surface-2` 底、左侧 3px 语义色竖条（`::before`）、`--radius-md`，激活时 `--surface-3` + 主色环。

### 6.9 设置页顶栏与服务组件

- `.topbar` / `.tb` 吸顶、半透明模糊。`.version` 紧跟分类胶囊（`--text-faint` 等宽数字）；有新版时旁边加 `.version-update`（`--brand-soft` / `--brand-strong`，「新版本 vX.Y.Z」），`focus-visible` 出主色环。`.cats` / `.cat` 是分段轨道，`.cat .badge` 为引擎不可用计数，`.cat-head` / `.group-head` 为分类与分组标题。
- `.svc-row` / `.card.list` 行式服务，`.st` 状态点取语义色；AI 用 `.grid-svc` / `.svc` 网格（3→窄 2 列）。`.slot` 三列 `.slot-id`（检查 / 润色挂「仅 AI」）、`.slot-eng`、`.slot-side`；详情 `.detail-grid` 左凭证右 `.aside-card`（`.steps`、`.quota`），`.back` 返回。快捷键录制状态 `.shortcut-live` / `.shortcut-empty` / `.shortcut-error`（错误独占一行）。

### 6.10 词典卡

弹窗 `.dict` 与气泡 `buildDictionaryCard()` 同构：`.dict-head`（`.dict-word` 原词 + `.dict-phonetics` 音标胶囊）→ 若干 `.dict-sec`（弱化小标题 + 正文）。

- `.dict-phon` 可点发音，带「英 / 美」标签、喇叭图标与等宽数字，hover 转 `--brand-strong`；词性 `.dict-pos` 用 `--brand-strong` 起头。中文查英文时释义标题改「英文释义」、音标标签改「拼音」，正文给英文对应词。
- 层级：中文释义最突出，英英释义次之，例句与词形弱化；例句英中两行，词形为「弱化词形名 + 值」行内对，词组为加粗短语 + 释义。
- 六区块（音标 / 中文释义（中文词为英文释义）/ 英英释义 / 词形变化 / 例句 / 词组）由设置与服务能力裁剪，缺失或关闭不渲染；全关时提示「在设置 → 词典里选择要展示的内容」。气泡词典卡固定宽 340（视口过窄再收），不随短词收窄——240px 会让两个音标胶囊折行、释义挤成细柱。

## 7. 界面规格

### 7.1 划词触发图标

- 用插件图标本体 `assets/icon-master.svg`，经 Vite `?raw` 内联进 Shadow DOM；无边框底色、带 `--shadow-md`，hover 抬 2px 并加深主色族阴影，按下复位。随 content bundle 打包，不占 `web_accessible_resources`，不受宿主页 CSP 影响。
- 位于光标右下（偏移 8px，键盘选区取末端），放不下翻左上并留 6px；挂 `document.documentElement` 下的 Shadow DOM，主题取宿主 `data-theme`（`auto` 移除走系统）。

### 7.2 划词气泡

- **壳体**：宽随选区（宽 + 56，下限 240，上限视口一半且 ≤ 视口 − 24；量不到或词典卡取 340），最大高度 `min(60vh, 420px)` 内滚；`--radius-md`、边框、`--shadow-md`。`.body` 铺 `--brand-soft`，顶部品牌淡线与头 / 底栏分层；错误态透明；骨架用主色混合，须在淡底可见。自绘 8px 主题滚动条，内层语境 `.ctx-text` 用弱色滑块。`.panel` 可选中、头部拖动区不可选、正文 `pre-wrap`；选区高亮由气泡自带，不依赖宿主页 `::selection`；流式只追加文本节点，不打断拖选。
- **定位与钉住**：默认贴下方 8px，放不下翻上方并贴边；拖头部后固定，重开恢复跟随。钉子 `.pin.on` 用 `--brand-soft` 底 + 实心图标并带 `aria-pressed`，**只阻止关闭、不改位置**：未拖动仍随选区重排，拖过才固定；再点、`Esc`、× 关闭，`.head-acts` 按钮不触发拖动。
- **结构**：头部「羽译 · 划词翻译」+ 钉子 / 关闭 → 正文 → 底栏。整句为 `.engine-result` 叠卡（单引擎也套），动作在卡头，底栏只留可展开的「上下文预览」（无语境收起）；单词 / 词典 / 错误态用底栏文字动作，词典卡最左「引擎翻译」、引擎结果最左「词典翻译」。`<300px` 挂 `compact` 转纯文字，仅保留两枚切换动作的 12px 图标。
- **守卫 `.guard-*`**：`.guard-body` 蒙层 + 顶部绝对定位的模糊原文（`blur(4px)`、低透明度、禁选，约 ≤240 字）；正常流 `.guard-layer` 放黄色提示、后果说明与主按钮「继续翻译」，底栏整条收起；240px 仍须完整换行。
- **结果卡与无障碍**：气泡卡用 `--surface`、品牌 16% 边框、`--radius-sm`；6px 状态点（运行呼吸/`--ok`/`--danger`）+ 服务名 + 纯图标 `.engine-act`（**须同时有 `title` 与 `aria-label`**），耗时/缓存胶囊另起一行。失败只红本卡状态点、边框、文案；复制短暂变对勾，收藏等待期间禁用，成功后显示对勾，重复时提示保留原译文，失败提示并恢复可点，失败卡无动作；「扩上下文」只给达标 AI 完成态。加载「正在用 N 个引擎翻译」/「正在翻译」。
- **状态**：加载三点 + 两骨架、底栏收起；流式为逐字 + 光标，动作在卡头；单词与错误态改用底栏（错误只留「重试」且背景透明）；入场 `--ease-pop` / `--dur-pop`。
### 7.3 工具栏弹窗

- **桌面尺寸**：默认 340×600，可调 320–800 × 400–600，入口在设置 → 通用。`body` 与 `.popup` 共用根变量 `--popup-width` / `--popup-height`。`.popup-body` 占去掉顶栏和页脚后的剩余空间，结果卡内部滚动。
- **移动面板**：按宿主宽度和可见高度布局。宽度 ≥560px 且高度 <520px 时，语言、引擎与润色入口同排，展开的润色方向独占一行。输入与操作并排，清空按钮留在输入区。窄屏高度 <400px 时输入框缩为一行，可在框内滚动。高度 ≥220px 时页脚贴底，主体可滚动，结果卡至少高 128px。更矮时整窗滚动，给输入与操作让出空间。
- **主体与页脚**：`.setbar`（语言两胶囊 + 交换 + 引擎多选 +「润色方向」折叠条，同一张框）→ `.composer`（输入区 + 右上 × 清空 + 右下检查 / 润色 / 翻译）→ `.result-card` 内滚。`.page-run` 主动作，已译页中间插 `.page-restore`「还原本页」，右段 `.page-more` 向上弹 `role="menu"`（两个 `role="menuitemradio"`：双语显示 / 覆盖原文），点外关闭；文案见根手册。
- **润色方向与口癖彩蛋**：折叠条标题禁止连点选中文字；未解锁时只渲染 8 枚普通胶囊，不留空位、不显示进度或提示。连续点击标题 10 下（相邻两次间隔 ≤1 秒；停顿更久会重新计数）后，第 10 下保持展开并追加「防御龙」「极其猫」「八股鱼」三枚彩蛋，340px 下为第三行、面板不横向溢出。彩蛋与普通方向及彼此互斥，选中即替换；再点取消；自定义输入始终可与彩蛋叠加。解锁后标题恢复普通展开 / 收起；同一浏览器会话内关闭彩蛋条或重开弹窗仍保留解锁、已选胶囊与自定义方向，退出浏览器后恢复默认隐藏与未选。`prefers-reduced-motion: reduce` 下关闭胶囊入场动画。
- **结果与历史**：`.result-meta` 只放状态与元信息（词典、回退胶囊）；动作沉底 `.result-actions`，清空上移到输入框右上 `.composer-clear`（有内容或结果才显现）；复制后短暂「已复制」约 1.5 秒恢复。多引擎状态「已用 N 个引擎」+ 成功 / 失败计数。检查态＝状态行（处数 / 保留 / 忽略 / 引擎 / 耗时 + 三视图）→ 高亮块 → 问题卡；历史＝「最近 N 条」+ 清空 → 卡片（原文 / 译文 + 类型 + 时间 + 引擎 + 删除）。「并排」需 ≥560px，默认 340 禁用。

### 7.4 设置页

- **骨架**：单列居中 `max-width: 1040px`、吸顶顶栏；字标 + 六分类胶囊 + 分类右侧版本号（新版加 `.version-update` 高亮）+ 保存状态，「引擎」带不可用徽标；hash 同步可深链。每分类只有页头与内容，不写副标题；一屏一件事：引擎只分配、服务只配置。
- **引擎与词典页**：字段两列 `.grid-2`（窄屏单列）。四行槽位卡：翻译与划词共用多选 `.engine-picker`（首位标「主引擎」），网页翻译 / 检查 / 润色三行 select + 可用状态；不可用显示「去配置」，检查 / 润色挂「仅 AI」。词典页：查词开关 + 服务下拉 + 说明 +「测试词典」，六项展示开关网格，不支持的置灰并列出缺项。
- **服务页**：三分组（免费通道 / 机器翻译 / AI 服务）；前两组行列表，AI 三列（窄屏降列）卡片、状态点只在右上。详情 `.back` + 名称状态 → 左凭证卡（字段 + 测试 + 结果条）→ 右「怎么拿密钥」步骤、额度与入口；AI 字段顺序：名称 / 模型 → Base URL → API Key → 温度 / 思考强度（跟随默认 / 低 / 中 / 高）。
- **备份与迁移**：`.hint` 说明加密、覆盖与重授权，下方「导出设置」「导入设置」。导出用原生 `<dialog>`：默认「不含密钥」，选中行品牌淡底；选含密钥才展开两次密码（≥8 位且一致），导出中禁用，地址内嵌凭证用 `.banner.warn`。导入明文先 `window.confirm`，加密先弹密码框（错误 `.banner.error`）。危险操作只在「其它」，用 `.btn.danger` + `confirm`。
### 7.5 页内状态条（pill）

右下角固定 16px，`max-width: min(460px, 100vw - 32px)`；`--surface` 底、`--radius-md`、`--shadow-md`，主题同 Shadow DOM。圆点：进行中 `--brand` 脉冲、完成 `--ok`、失败 `--danger`、停止 `--text-faint`；按钮按需出现「取消」「重试失败」「还原本页」与常驻可访问的 `×`。

### 7.6 生词本页面

- **骨架**：沿用设置页 `.container`（`max-width: 880px`）、`.opts-head`、`.card` + `.section`；页头只放标题与副标题，右侧不放状态胶囊。
- **统计与工具条**：`.learn-stats` 四列 `.learn-stat`（`--surface-2` 底、`--radius-md`）放大号粗体等宽数字 + 弱化说明，≤720px 降两列。主操作「开始复习」（`.btn.primary`，带「（N 张）」）靠左，导出 / 导入 JSON 与清空（`.btn.danger` + `confirm`）靠右。
- **检索**　`.learn-filters` 放关键词、状态、目标语言、标签和排序。窄屏搜索独占一行，其余控件分两列。标题显示匹配数和总数，每页 50 张。筛选后提供重置和复习匹配到期卡的入口，顶部工具条始终面向整本。
- **卡片列表**　`.learn-card-toggle` 展示原文、到期或已掌握状态、标签和笔记标识，编辑、删除按钮独立。旧卡缺少答案时显示「待补答案」，补全后显示原排期对应的状态。展开后显示自定义复习答案、笔记、原词典条目与来源。词典保留发音、释义、英英、词形、例句和词组。元信息含日期、语言对、累计复习与遗忘次数，旧卡无法推算时显示连续记住次数。
- **编辑与批量管理**　`.learn-editor` 使用原生对话框，失败时保留输入。批量模式以复选框替换单卡操作，`.learn-batch` 显示跨页全选、勾选数量和操作按钮，窄屏解除吸顶。批量删除需确认，单张与批量删除可在底部提示中撤销。明确清空整本时，各页同步关闭之前的撤销提示。
- **复习台 `.review-stage`**：进度行（`第 i/N 张` +「结束复习」）→ 进度轨 → 原文卡（`--surface-2` 底、大号粗体）→「显示答案」→ 答案块（含个人笔记，大号字、`--dur-base` 淡入）→ 四档 `.review-grade`（档位名 + 短提示；「记得」用 `.btn.primary`），窄屏两列。完成态 `.review-done` 居中：`--ok-soft` 圆勾 + 本轮统计（跳过的卡单独计数）+「返回列表」；评分失败时保留答案并在评分按钮前显示可重试提示。空态复用 `.empty` / `.re-*`。
## 8. 主题与深浅色

| 运行环境 | 主题来源 | 实现 |
|---|---|---|
| 弹窗 / 设置页 / 生词本 | `settings.theme`（auto / light / dark） | `applyTheme()` 写 `<html data-theme>`；`auto` 移除属性，交给 `prefers-color-scheme` |
| 气泡 / 触发图标 / 状态条（Shadow DOM） | 同上 | `applyHostTheme()` 写宿主 `data-theme`；`auto` 移除，样式内 `@media (prefers-color-scheme: dark)` 生效 |
| 网页译文 span | 跟随网页 | 只继承 `color` / `font` / `line-height`，不写死主题色 |

`:root` 变量不会自动进入 Shadow DOM，所以 `src/content/theme.ts` 的 `CONTENT_THEME_CSS` 在 `:host` 上重新声明整套变量。**改色必须同时改 `src/ui/theme.css` 与 `src/content/theme.ts`**；这是有意的镜像重复，否则气泡与弹窗会不一致。唯一例外是只挂在弹窗 `TranslatePanel` 的 `--egg-*-*` 彩蛋色组：它不用于 Shadow DOM，浅深主题共用同一组粉蜡色，因此只定义在 `src/ui/theme.css`，不复制进 `src/content/theme.ts`。

## 9. 代码映射

入口：`src/ui/theme.css`（变量与通用组件）、`src/popup/popup.css` 与 `src/popup/App.tsx`（弹窗）；弹窗组件 `src/app/`（`TranslatePanel.tsx`、`LangBar.tsx`、`EnginePicker.tsx`、`SectionTitle.tsx`、`DictCard.tsx`）。设置 `src/options/`（`App.tsx`、`EnginesSection.tsx`、`ServicesSection.tsx`、`DictSection.tsx`、`ShortcutSection.tsx`、`test.ts`），生词本 `src/learning/`（`App.tsx`、`CardManager.tsx`、`CardEditor.tsx`、`CardList.tsx`、`CardDictionary.tsx`、`ReviewSession.tsx`、`learning.css`）。页面内 UI 在 `src/content/`：`bubble.ts`、`selection.ts`、`page/pill.ts`、`theme.ts`，图标 `assets/icon-master.svg`。词典解析 `src/core/dictionary/`、`src/core/providers/dict/{services,youdao,freedict}.ts`；口癖彩蛋文案与提示词 `src/core/polish-eggs.ts`，入口在 `src/app/TranslatePanel.tsx`。对照板与截图 `AGENTS/ui-design/`（不提交）。
## 10. 一致性验收清单

1. 浅色与深色都检查弹窗、设置页、气泡、状态条；**展开原生下拉列表**确认弹层与文字对比。
2. 主色只用于主操作 / 选区 / 激活态，每屏一个主按钮；圆角只四档且内层 = 外层 − 内衬；间距无随机值（组件内紧凑值除外）；正文对比度 ≥ 4.5:1，大字 / 图标 ≥ 3:1，深色主按钮用 `--on-brand` 深字。
3. 交互动效 150–380ms；图标全为内联 SVG（`stroke-width: 1.7`）、无 emoji；纯图标按钮有 `title` 与 `aria-label`；新颜色进变量并同步两处主题；`prefers-reduced-motion` 下不丢信息。
4. 弹窗在默认 340px 与自定义（含上限 800px）都无横向溢出、无按钮文字竖排、结果卡可滚；多引擎两卡顺序同勾选，拖第一位后重开保序并标「主引擎」，不可用有提示。移动端在横竖屏切换和键盘开合后无右侧留白，输入与操作可见或可滚动到达。展开「润色方向」后检查「翻译」和「翻译本页」不会相互遮挡。
5. 设置页六分类逐一点开（深浅各一遍）：版本号在分类右侧且新版标签不挤压布局；徽标数 = 不可用槽位数；「去配置」命中对应服务；删 AI 后下拉不出现；词典切换后不支持项置灰。
6. 气泡外观：译文区品牌淡底分层、骨架可见、错误不铺底；单引擎出卡（卡头动作、无底部动作、只留上下文预览）；双引擎并列、动作不串台且失败只红自己；窄至 240px 服务名可截断、动作不溢出；语境滚动条也主题化；宽度上限视口一半；守卫态 240px 完整换行。
7. 气泡交互：钉住后点别处 / 滚轮 / 换选区都不关，未拖仍跟随，拖过才固定，再点取消恢复失焦即关，钉住态图标主色实心；词典卡「引擎翻译」↔ 引擎卡「词典翻译」可来回切，未命中单词与整句卡无此按钮。
8. `pnpm check` 全绿。
9. 彩蛋：默认无三枚彩蛋；9 下不解锁、停顿重计、第 10 下出现并保持展开；浅深主题下三色与深字可辨；防御龙 / 极其猫 / 八股鱼与普通方向互斥；同一浏览器会话内取消选中与重开保留符合预期，完全退出并重启浏览器后已选方向和自定义要求清空、三枚彩蛋重新隐藏。

## 11. 已知取舍

- 音标与词性来自词典接口而非 AI；Free Dictionary 缺中文释义与词形变化，不支持项置灰；词典关闭或未收录时退回「原文 + 译文」。
- 生词本允许按多个标签分组，单次筛选选择一个标签。界面隐藏 ease / interval，每轮复习最多 20 张，中途不重排。
- 全站无衬线（本机仅 SimSun 可用作衬线，不受影响）；`src/ui/theme.css` 是变量唯一真源，`src/content/theme.ts` 是 Shadow DOM 的有意镜像。