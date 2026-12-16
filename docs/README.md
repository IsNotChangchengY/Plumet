# 文档索引与维护规则

文档只回答各自负责的问题：操作事实查 [AGENTS.md](../AGENTS.md)，贡献流程查 [CONTRIBUTING.md](../CONTRIBUTING.md)，设计取舍查 [设计文档](design.md)，改哪份看下面的矩阵。

## 文档地图

| 文档 | 回答什么问题 |
|---|---|
| [AGENTS.md](../AGENTS.md) | 给编码助手的机器手册：命令、加载调试、目录、关键设计、代码约定、已知陷阱、验证清单、路线图摘要 |
| [README.md](../README.md) | 给使用者的产品说明：现在能做什么、怎么装、怎么配 |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | 给贡献者的入口：环境、门禁、底线、PR 与验收、发布、许可与沟通 |
| [design.md](design.md) | 产品与技术总纲：定位、功能、荧光笔规范、UI/UX、架构、里程碑与取舍 |
| [ui-design.md](ui-design.md) | 界面规范：设计变量、排版、圆角阴影、动效、组件、三处界面结构、主题实现、一致性验收 |
| [providers.md](providers.md) | 服务商契约、接入方式、错误码、AI 调用细节、免费通道实测 |
| [privacy.html](privacy.html) | 对外隐私政策：哪些文本发给谁、哪些数据留本机、权限用途与联系方式 |
| [store-listing.md](store-listing.md) | 商店上架文案、权限理由、隐私披露、审核测试说明与素材清单 |
| [扩展是怎么跑的](guide/00-扩展是怎么跑的.md) | 入门：四个运行环境如何协作 |
| [加载与调试](guide/01-加载与调试.md) | 入门：在浏览器里装载、刷新、看日志和排错 |
| [代码地图与数据流](guide/02-代码地图与数据流.md) | 入门：功能对应文件，一次请求如何走完 |
| [常见错误对照](guide/03-常见错误对照.md) | 入门：现象、原因、解决办法 |

## 改了什么 → 同步哪份

| 本次改动 | 必须同步 |
|---|---|
| 新增、删除、重命名源文件 | `AGENTS.md` 的目录；`docs/guide/02-代码地图与数据流.md` |
| 新增命令、脚本或依赖 | `AGENTS.md` 的常用命令；用户可见的能力变化写进根 `README.md` |
| 新踩到的坑、新的实测结论 | `AGENTS.md` 的已知陷阱；服务商相关同时写 `docs/providers.md` |
| 接入服务商、改错误码或调用契约 | `docs/providers.md`；操作摘要变化回填 `AGENTS.md` |
| 改设计取舍、数据流、呈现方式或交互语义 | `docs/design.md`；稳定不变量写进 `AGENTS.md` |
| 改样式、设计变量、界面结构或 UI 组件 | `docs/ui-design.md`；颜色变量同时改 `src/ui/theme.css` 与 `src/content/theme.ts` |
| 改用户可见功能 | 根 `README.md` 的功能章节，只写现在能做什么；新手教程跟着示例更新 |
| 推进里程碑 | `docs/design.md` 的里程碑表；`AGENTS.md` 的路线图摘要只留结论 |
| 测试数量变化 | `AGENTS.md` 常用命令里的数量，以实跑为准 |
| 改数据处理、第三方服务、权限或内置服务商 | `docs/privacy.html`、`docs/store-listing.md`；涉及浏览器兼容时同步 `AGENTS.md`、`docs/design.md` 与加载、排错两篇教程 |
| 新增、删除或改名文档 | 上面的文档地图；`CONTRIBUTING.md` 的阅读入口 |

## 维护约定

- **同一次改动写完文档**，不拖到下次。删旧留新，只改涉及段落，不顺手整篇重排。
- **事实以代码和实跑为准**：路径、命令、版本、数量和链接必须一致；未经实测的结论标「（待验证）」。命令、数量、陷阱冲突以 `AGENTS.md` 为准，设计理由与里程碑以 `docs/design.md` 为准。
- **不把同一件事抄三份**：操作步骤归 `AGENTS.md`，贡献流程归 `CONTRIBUTING.md`，细节归专题文档；别处只留一句结论和链接。
- `pnpm docs:check` 只证明 `AGENTS.md`、`CONTRIBUTING.md`、`docs/design.md`、`docs/providers.md` 中反引号路径存在，以及各 Markdown 的相对链接有效；它不检查命令、数字、锚点或语义是否正确。

一次改动满足四件事才算写完：`pnpm check` 全绿（已含 `docs:check`）；目录、命令、陷阱和里程碑与改动一致；新人只看文档能跑起来并避开已知坑；为什么改记在 `docs/design.md` 或 `AGENTS.md`。
