# 贡献指南（Contributing to 羽译）

羽译是跨浏览器的翻译扩展（Chromium MV3 ≥ 121 / Firefox ≥ 140），把翻译、语法检查、润色和生词学习串成一条线，没有后端。**照 [AGENTS.md](AGENTS.md) 写代码，照本文件把改动合进来。** 命令、目录、架构、陷阱和验收细节只在机器手册维护。

## 0. 先读什么

- 安装、使用、配置服务：看 [README.md](README.md)。
- 跑起来、改代码、排错：看 [AGENTS.md](AGENTS.md)；入门教程依次是 [扩展是怎么跑的](docs/guide/00-扩展是怎么跑的.md)、[加载与调试](docs/guide/01-加载与调试.md)、[代码地图与数据流](docs/guide/02-代码地图与数据流.md)、[常见错误对照](docs/guide/03-常见错误对照.md)。
- 接新服务商或改界面：看 [服务商对接](docs/providers.md)、[UI 设计规范](docs/ui-design.md)。
- 看设计取舍、维护文档：看 [设计文档](docs/design.md)、[文档索引与维护规则](docs/README.md)。

## 1. 环境

准备 Node.js ≥ 22.12、pnpm，以及任意一个目标浏览器；Safari 未适配。项目只调用用户配置的服务商，不需要自建后端。中文文档与源码统一 UTF-8，不要用会改编码或添加 BOM 的方式整文件重写；Windows 上的注意事项见 AGENTS.md 第 9 节。

## 2. 本地跑起来

```powershell
pnpm install
pnpm build
```

按 [AGENTS.md](AGENTS.md) 第 4 节把 `dist/` 载入浏览器，细一点的调试流程见[加载与调试](docs/guide/01-加载与调试.md)。

## 3. 提交前的门禁

```powershell
pnpm check
```

它依次检查类型、单测、构建产物和文档路径。任何一项失败都不要提 PR。解析、缓存键、消息协议、SM-2 排程、快捷键、错误映射等纯逻辑改动必须带单测；联网测试默认跳过，玩法见 AGENTS.md 第 3 节。不要提交 `dist/`、`release/`、`node_modules/`、密钥或真实凭据，测试与截图一律用假值。仓库目前没有 PR CI，由维护者本地跑门禁；欢迎补上 PR 检查。

## 4. 改代码的底线

动手前读 AGENTS.md 第 6、7 节。运行时只允许 `react`、`react-dom`、`zod`、`diff`；新增依赖先证明现有依赖和浏览器 API 做不到，并在 PR 说明理由，不引 UI 库、状态库或 Tailwind。保持 strict TypeScript，不用 `any` 或 `@ts-ignore`；跨模块走 `src/core/messaging.ts` 的类型化协议。Content Script 不引 React、不拖入 `registry.ts`，产物保持 IIFE；主题变量在 `src/ui/theme.css` 与 `src/content/theme.ts` 同步。代码内不写注释，用命名和文档表达意图；界面文案直接写中文。

## 5. 改之前查哪里

具体链路查 AGENTS.md 第 6 节，服务商、界面与设计问题查第 0 节列出的专题文档；该同步哪几份由 [文档索引与维护规则](docs/README.md) 决定。

## 6. 提交与 PR

- 一个 PR 只做一件事。提交信息用 `<type>: <中文摘要>`，常用 `feat` / `fix` / `style` / `docs`。
- 描述写清三件事：改了什么、怎么验证、没做什么或有什么风险。行为、结构或流程变化要在同一次提交里同步文档。
- 大规模重构、文件重排、换技术栈或构建工具、新增运行时依赖、大改视觉或交互，先开 Issue 对齐范围；范围克制是项目特性。可优先考虑的贡献包括 CI、主题一致性测试和 UI / 编排层测试。

## 7. 人工验收

没有自动化 E2E。正式版 Chrome 137+ 与 Edge 158 不再支持命令行 `--load-extension`，只能在扩展页手动加载 `dist/`；自动化要用 Chrome for Testing 或 Chromium。合并前在 Edge、Chromium 或 Firefox（140+，临时载入）上执行 [AGENTS.md](AGENTS.md) 第 10 节的清单，贡献者最低集与其一致。

## 8. 发布（维护者）

1. 同步升级 `package.json` 与 `public/manifest.json` 的版本号。
2. 新建 `.github/release-notes/v<版本>.md`，例如 `v1.0.0.md`；它原样成为 Release 正文，缺文件时流水线直接失败。
3. 本地跑 `pnpm check`、`pnpm package`，按第 7 节验收解压后的包；通用包与商店包的区别见 AGENTS.md 第 3、6 节。
4. 推送 `v*.*.*` 标签，`.github/workflows/release.yml` 会复检、打包并创建 GitHub Release。上架资料见 [商店上架说明](docs/store-listing.md)；隐私政策源码在 `docs/privacy.html`，由 Pages 发布。Firefox Add-ons（AMO）尚未上架。

## 9. 许可与沟通

项目采用 [Apache-2.0](LICENSE)，提交 PR 即同意贡献按同一许可分发，无需 CLA。讨论以中文为主，对事不对人。安全漏洞不要公开可复制的利用细节，先通过 GitHub 仓库所有者 @IsNotChangchengY 私下联系。欢迎用 AI 辅助，但提交者要理解并能解释自己的改动，同样受门禁与依赖约束。
