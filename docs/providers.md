# 服务商对接规范

> 只记契约、字段、协议与实测差异；缓存、路由、UI 见 `AGENTS.md`，文档规则见 [README.md](README.md)。

## 1. 契约与就绪

`TranslateProvider`（`src/core/providers/types.ts`）含 `id`、`label`、`kind: 'mt' | 'ai'`、`translate(request)`。翻译引擎 id 为 `ai:<providerId>` 或 `mt:<baidu|microsoft|google-free|mymemory>`；词典独立，见第 6 节。

- `TranslateRequest`：`segments`、`sourceLang`（可为 `auto`，MT 自行转码或本地检测）、`targetLang`、可选 `context` / `segmentContexts` / `glossary` / `signal` / `onDelta`。上下文与术语只用于 AI 消歧，提示词限定只译【原文】；MT 忽略二者，缓存键也不计。
- `TranslateResponse`：`segments`、`engineLabel`，可选 `model`、`detectedLang`。
- `onDelta` 只在 AI 单段且调用方传入时为真流式；其余无增量，MT 仅在返回后推整段或整批。服务商层不做失败降级：未就绪报 `config`，运行失败报原始错误。

就绪条件（`src/core/providers/services.ts`）：`mt:google-free` / `mt:mymemory` 服务开关开启；`mt:baidu` AppID 与密钥非空；`mt:microsoft` Key 非空，区域与 Endpoint 可选；`ai:<id>` Base URL、模型、API Key 均非空，`localhost` / `127.0.0.1` 免 Key。检查、润色只用 AI：槽位空时按翻译面板顺序找首个可用 AI，再从已添加的 AI 中找；都没有报 `config`。

## 2. 错误映射

请求走 `src/core/providers/http.ts` 的 `fetchWithTimeout()`（默认 90 秒，联动 `signal`）与 `ensureOk()`，抛 `AppError`，界面原样显示提示。

| code | 触发 | 提示 |
|---|---|---|
| `auth` | HTTP 401/403；百度 52003、54001 | 密钥、签名或权限有误 |
| `config` | HTTP 404；未选引擎、缺凭证、方向不支持；百度 54000、58000、58001、58002、90107 | 配置不对，去设置页 |
| `quota` | HTTP 429；百度 54003、54004、54005 | 请求过频或额度不足 |
| `network` | 90 秒超时、TypeError、HTTP 5xx；百度 52001、52002 | 网络不通或服务端出错 |
| `parse` | 格式不符、段数不符、非法或空 JSON | 服务商返回意外数据 |
| `abort` | 用户取消 | 已取消 |
| `unknown` | 其余 HTTP 状态或百度错误码 | 原始信息或通用失败提示 |

## 3. AI 适配（OpenAI 兼容）

- `POST {baseUrl}/chat/completions`（去尾部 `/`）。JSON：`model`、`messages`、`stream`、`temperature`（非数值时 0.3）；Key 非空才带 `Authorization: Bearer <key>`（Ollama 空 Key 不发）。
- 单段且传 `onDelta`：`stream: true`，逐行解析 `data: {...}` 取 `choices[0].delta.content`，`[DONE]` 止；单段无 `onDelta` 时用非流式 `choices[0].message.content`；润色恒流式。
- 多段：非流式、串行分组，每组 **≤16 段 / 2200 字符**；要求只回 `{"translations":[...]}`，经 `extractJsonObject()` + zod 校验，条数不符直接 `parse`，防段落错位。多段即便传了 `onDelta` 也整批返回后推送。
- 网页逐段语境 `segmentContexts` 可选，长度与 `segments` 一致，空串表示该段没有额外语境。多段时按分组切片，与 `texts` 一起写入输入 JSON 的 `contexts`。单段和修复重试时将本段语境放入「页面上下文，仅用于理解」。模型只返回原文对应的译文，输出协议不变。
- 预设（`src/core/providers/ai/presets.ts`）：OpenAI / ChatGPT、Gemini、Grok（xAI）、DeepSeek、硅基流动、Moonshot、智谱、通义千问兼容模式、Ollama、LM Studio、自定义；模型名只是建议，可手改。
- Gemini 走官方 OpenAI 兼容层，Base URL 为 `https://generativelanguage.googleapis.com/v1beta/openai`（不是 `/v1beta/models`），复用适配器（流式与批量 JSON 稳定性待实测）。Grok 用 `https://api.x.ai/v1`；ChatGPT 是 OpenAI 官方接口，须自备 API Key，网页版无公开接口。
- `AiProviderConfig.reasoningEffort` 为 `'' | 'low' | 'medium' | 'high'`。空串即设置页「跟随模型默认」，请求体**不带 `reasoning_effort`**，选档位才发；兼容层支持不一，老模型或网关可能直接 400。档位对该服务的翻译、检查、润色与「授权并测试」均生效。
- 内置厂商域名写入 `public/manifest.json` 的 `host_permissions`，装好即用；自定义 / 本地端点走 `optional_host_permissions`，设置页「授权并测试」在点击中调 `chrome.permissions.request()`（须用户手势；权限模式不带端口）。

### 检查与润色

- 检查：`/chat/completions`，`stream: false`，要求只返回 `{"issues":[{"quote","replacement","category":"grammar|spelling|punctuation|word-choice|style|other","severity":"error|warning|info","explanation"}]}`。`extractJsonObject()` 剥代码块 / 前后缀 → `JSON.parse` → zod；未知 `category` / `severity` 以 `.catch()` 回退 `other` / `warning`，不整条失败。解析失败把上次输出截断回灌、修复重试一次，仍失败报 `parse`；分段调用时每段回传进度。
- 润色：`/chat/completions`，`stream: true`，只输出润色后全文；diff 与修改清单由前端算，不让模型给偏移或理由。整段一次调用，保留事实与格式；空结果报 `parse`。普通润色逐片流式下发；`PolishJobRequest.egg` 为已知彩蛋 id 时走口癖契约：系统消息直接用完整彩蛋提示词（含追加的自定义要求），用户消息只含 `【原文】`。彩蛋 HTTP 响应仍为流式传输，但后台先缓冲整段，经运行期人称护栏检查；命中新增「你／我们／大家」等指称时按同一提示词和原文自动重写一次且不回灌错稿，只把合格成稿一次推送，前端 diff 不变；第二次仍违规则报 `parse`。未知 `egg` 在 `isJobRequest()` 拒绝。

## 4. 机器翻译

### 4.1 百度翻译（`src/core/providers/mt/baidu.ts`）

- `POST https://fanyi-api.baidu.com/api/trans/vip/translate`，`application/x-www-form-urlencoded`；参数 `q / from / to / appid / salt / sign`，`sign = md5(appid + q + salt + 密钥)` 的 32 位小写。浏览器无 `crypto.subtle` MD5，用纯 TS `src/core/providers/mt/md5.ts`；改签名跑 `tests/services.test.ts`（已知向量与 Node `crypto` 对拍）。
- 语言码（`src/core/providers/lang-map.ts`）：`zh-CN→zh`、`zh-TW→cht`、`ja→jp`、`ko→kor`、`fr→fra`、`es→spa`、`ar→ara`，`auto` 与其余原码直传。
- 官方单次 `q ≤ 6000` 字节；`chunkByBytes()` 按 UTF-8 以 **5500 字节**为上限切。标准版 **QPS = 1**：模块级 1 秒时间片 `waitForSlot()` 串行排队，网页翻译一批 8 段会明显变慢，批内不得加并发（否则 54003）。
- 多段各段无换行、拼后 ≤5500 字节时用 `\n` 拼成一条 `q`，按 `trans_result[]` 还原并验条数；官方按行返回，条数不符（`parse`）才退回逐段。单段含 `\n`（多行划词、弹窗粘贴）时返回多条 `trans_result`，不能按 1 段调 `parseBaidu()`，改走 `parseBaiduLines()` 把各条 `dst` 拼回 `\n`。
- 百度会把行内 `<yN>` 当 HTML 标签跨行重排 / 补全 / 泄漏；网页翻译标记由引擎层先换 `【N】`，见 4.3。
- 错误可能是 HTTP 200 + 响应体 `error_code`；解析先检查并按第 2 节抛 `AppError`，未知码为 `unknown`。个人认证免费额度约 5 万字符/月，以开放平台定价为准。

### 4.2 微软 / 必应翻译（`src/core/providers/mt/microsoft.ts`）

「必应翻译」与「微软翻译」是同一条 Azure AI Translator v3 接口，共用一个适配器。

- `POST {endpoint}/translate?api-version=3.0&to=zh-Hans[&from=en]`；默认 `https://api.cognitive.microsofttranslator.com`，可配自定义 Endpoint（VNET / 私有资源），去尾部 `/`。
- 请求头：`Ocp-Apim-Subscription-Key`、`Content-Type: application/json`；`Ocp-Apim-Subscription-Region` 只在填了区域时发送（区域资源必填，全球资源可空）。403 多为区域不匹配或 Key 无效。
- 请求体 `[{ "text": "..." }]`；上限 **100 条 / 5 万字符**，超限由 `src/core/providers/batch.ts` 串行分批。响应 `[{ translations: [{ text, to }], detectedLanguage }]`，逐项取 `translations[0].text` 并验条数。
- 语言码为 BCP-47：`zh-CN→zh-Hans`、`zh-TW→zh-Hant`；源语言 `auto` 不传 `from`。免费层 F0 约 200 万字符/月，以官网为准。

### 4.3 内联标记（网页翻译）

- canonical 形态 `<yN>…</yN>` 由 `src/content/page/inline.ts` 生成；AI 提示词要求原样保留，`PROMPT_VERSION` 为 4。
- `mt:` 引擎由 `src/core/engine.ts` 的 `toPlaceholderMarkup()` 把 `<yN>` / `</yN>` 换成 `【N】` / `【/N】`（U+3010 / U+3011）再发，`fromPlaceholderMarkup()` 还原。只转含 canonical 标记的段；原文自带占位符语法的段由采集层退纯文本。
- 百度标准版实测（2026-11-25）：`<y0>` 在批量拼行里会被当 HTML 标签跨段重排 / 补全 / 泄漏，单段有时保留、行为不一致；`【0】` / `【/0】` 在 3 行与 5 行批量中均原样保留、位置正确。其他写法不可用：`{{0}}` 变全角 `｛｛0｝｝`；`[[0]]` 与 `<0>` 被剥掉；`&lt;y0&gt;` 的分号变全角。
- 其他引擎（待验证）：MyMemory 单段保留 `【0】`；谷歌免费通道此前保留原始 `<y0>`；微软 / Azure 按纯文本处理（预期会剥标签，未复测）。
- 兜底：回包逐段验每个编号恰好成对一次、可重排不可嵌套、编号连续；坏段单独重发一次（仍用同一引擎），仍失败保留原译文、由页面侧降级纯文本。坏译文不写缓存，坏缓存读入即丢弃重译。改 `<yN>` 规则必须升 `PROMPT_VERSION`。

### 4.4 免费通道

- 谷歌免费：`GET https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=zh-CN&q=…&q=…`；返回 `[["译文","en"],…]`，也见过扁平形式，`parseGoogleFree()` 两种都兼容。按 **20 段 / 3000 字符**切分。非官方接口，可能随时变化或限流。
- MyMemory：`GET https://api.mymemory.translated.net/get?q=…&langpair=en|zh-CN`；取 `responseData.translatedText`。不支持 `auto`，先 `detectLang()`。单次约 500 字节，按 400 字符切（优先 `. ` / `。` / 换行处），片段间停 150ms；warning 文本含 `mymemory warning` 或 `quota` 映射为 `quota`。
- AI 长文按段计费，网页翻译默认走免费通道；无失败降级，关掉的免费通道不会被悄悄启用，省额度靠缓存与手动切引擎。

### 4.5 免费 / 免 Key 通道实测（2026 年）

本机 Edge 157；Chrome 158 同属 Chromium，可复用结论。

| 通道 | 结果 | 结论 |
|---|---|---|
| `clients5.google.com/translate_a/t?client=dict-chrome-ex` | 200；多 `q`、1200 字符正常 | 默认免费 MT |
| `translate.googleapis.com/translate_a/single?client=gtx` | 429 | 仅备用，未接入 |
| `edge.microsoft.com/translate/auth` | 404 | 免 Key 路径失效，不接入 |
| `www.bing.com/ttranslatev3`（无 IG/IID） | 200 但空体 | 需页面 token；必应走 Azure v3 |
| `api.mymemory.translated.net/get` | 200，`responseData.translatedText` | 免费兜底，约 5000 字符/天 |
| `fanyi.youdao.com/translate?doctype=json` | 返回 HTML | 旧接口下线 |
| `transmart.qq.com/api/imt` | `Auth-Failed` | 需鉴权 |
| LibreTranslate 公共实例 | 403 | 不接入 |
| DeepSeek `api.deepseek.com/v1` | 无 Key 401 → 网络可达 | 走用户 Key |
| `dict.youdao.com/jsonapi?q=hello` | 200；`simple` / `ec` / `ee` / `wfs` / `blng_sents_part` / `phrs` | 词典主通道；未收录见 6.2 |
| `dict.youdao.com/dictvoice?audio=hello&type=1` / `type=2` | 200 `audio/mpeg`（约 11.5 / 10.6 KB） | 英式 / 美式发音 |
| `api.dictionaryapi.dev/api/v2/entries/en/hello` | 200；不存在 404 + `{"title":"No Definitions Found"}` | 英英词典 |

## 5. 新增翻译服务

新增 MT：在 `src/core/providers/mt/` 实现并导出工厂；在 `src/core/providers/services.ts` 配显示名、凭证、就绪判定、申请入口与工厂，`src/core/providers/registry.ts` 与设置页自动带出。新增凭证字段同步 `src/storage/settings.ts` 的 `MtServiceConfig` 与 `normalizeSettings()`。新增 OpenAI 兼容 AI 只需在 `src/core/providers/ai/presets.ts` 加预设。

## 6. 词典接口

词典独立于翻译引擎：`src/core/providers/dict/` 各服务实现 `DictionaryProvider`，由 `src/core/dictionary/lookup.ts` 调用并缓存（细节见 `AGENTS.md`）。

### 6.1 契约

```ts
interface DictionaryProvider {
  id: 'youdao' | 'freedict'; label: string
  capabilities: DictionaryCapabilities; supportsChinese: boolean
  lookup(word: string, signal?: AbortSignal): Promise<DictionaryEntry | null>
}
```

- 定义在 `src/core/dictionary/types.ts`。返回 `null` = 未收录（非错误）；网络、HTTP、解析失败抛 `AppError`。调用方统一回退翻译并附 `notice`，这是唯一允许的降级；命中词典不再走翻译。
- 方向 `en-zh`（英文查中文）或 `zh-en`（1–4 个汉字查英文），`DictionaryEntry.direction` 标明结果方向。`supportsChinese` 标明能否查中文：Free Dictionary 为 `false`，界面 `dictionaryQueryFor()` 跳过，后台 `lookupWord()` 对该组合直接抛 `config`，不显示「词典查询失败」。
- `DictionaryEntry` 六类：`phonetics / translations / definitions / forms / examples / phrases`。`settings.dictionary.sections` 与 `capabilities` 的键为 `phonetic / translation / definition / forms / examples / phrases`。开关只裁剪展示；抓取始终取全量，切换无需重查。

### 6.2 有道词典（`src/core/providers/dict/youdao.ts`）

`GET https://dict.youdao.com/jsonapi?q=<词>`，免 Key；非官方接口，可能限流或改结构，解析失败按「查词失败」回退翻译。

- **英→中**：音标 `simple.word[0].ukphone / usphone`，缺失回退 `ec.word[0]`；英 / 美发音 `dictvoice?audio=<词>&type=1 / 2`。中文释义 `ec.word[0].trs[].tr[].l.i`（字符串自带词性前缀，拆为 `pos` + `text`）；词形 `ec.word[0].wfs[].wf`（`{name, value}`）。
- 英英释义优先 `collins_primary.gramcat[].senses[].definition`，例句取 `senses[].examples[].example`；没有再退 `ee.word.trs[].tr[].l.i`（`ee.source.name` 为 Wikipedia 时是百科句子，不适合当释义）。双语例句 `blng_sents_part['sentence-pair'][].sentence / sentence-translation`；词组 `phrs.phrs[].phr.headword.l.i` + `phr.trs[].tr.l.i`。
- 未收录仍 HTTP 200，响应只有 `input / meta / le / lang`（`meta.isHasSimpleDict === "0"`）；**判据是中文释义或英英释义非空**，不能只看状态码。响应大（hello 约 48 KB），只取六类并截断：中文 / 英英释义各 ≤8、例句 ≤3、词组 ≤6。
- **中→英**：英文对应词在 `ce.word[].trs[].tr[].l`（不是 `ec`）；单词在 `l.i` 节点数组（`{"#text":"hello"}` 与空格字符串按序拼接），词性 `l.pos`；`l.#tran` 是这条英文词的中文解释，不用。拼音优先 `ce.word[].phone` → `simple.word[].phone` → `ce_new.word[].phone`（`苹果` 仅 `ce_new` 有拼音）；发音 `dictvoice?audio=<中文词>&type=1`。例句同双语结构（`sentence` 中文、`sentence-translation` 英文）。
- 只有含 `ce` 的查询才可能返回条目；无 `ce` 或取不到对应词释义（如 `阿巴阿巴`）返回 `null`，回退翻译。

### 6.3 Free Dictionary API（`src/core/providers/dict/freedict.ts`）

- `GET https://api.dictionaryapi.dev/api/v2/entries/en/<词>`，免 Key。返回数组，含 `word / phonetic / phonetics[] / meanings[].definitions[]`；取 `phonetic`、`phonetics[].text / audio`、`meanings[].partOfSpeech`、`definitions[].definition / example`，去重并限量（音标 ≤3、释义 ≤10、例句 ≤3）。
- **404 = 未收录**：必须在 `ensureOk()` 之前单独返回 `null`，否则映射为 `config`；有数组但无有效释义同样返回 `null`。
- 只有音标、英英释义、例句，无中文释义、词形、词组；设置页按 `capabilities` 置灰。仅英→中，中文词不走这家。

### 6.4 新增词典服务

`src/core/providers/dict/` 新建实现并导出解析函数与工厂 → `src/storage/settings.ts` 的 `DictionaryServiceId` 与 `normalizeSettings()` 加合法 id → `src/core/providers/dict/services.ts` 补名称、标签、说明、测试词、`capabilities`、`supportsChinese` → `src/core/providers/dict/registry.ts` 接工厂 → 新域名加入 `public/manifest.json` 的 `host_permissions` → `tests/dictionary.test.ts` 补解析用例。设置页与 `src/core/dictionary/lookup.ts` 自动带出。
