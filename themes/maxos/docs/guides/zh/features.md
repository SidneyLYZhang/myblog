# 内容与功能配置

本指南覆盖面较全：多语言、首页与外观、中文字体、数学公式、代码块与正文元素、媒体嵌入、
归档与搜索、阅读体验、AI 摘要与阅读时间、简历、评论、项目、阅读分享、照片画廊和 SEO。
Certs 与 About 有单独的指南：

- [Certs 配置](certs.md)
- [About 配置](about.md)

主题的主要配置和示例内容在 `exampleSite/` 中；下文部分可选参数使用模板默认值，
并未全部写入示例站配置。

## 多语言

示例站采用“中文默认、英文在 `/en/`”的结构：

```toml
defaultContentLanguage = "zh"
defaultContentLanguageInSubdir = false

[languages]
  [languages.zh]
    label = "简体中文"
    locale = "zh-CN"
    weight = 1
    [languages.zh.params]
      DateFormat = "2006年1月2日"
    [[languages.zh.menus.main]]
      identifier = "posts"
      name = "写作"
      pageRef = "/posts"
      weight = 10

  [languages.en]
    label = "English"
    locale = "en-GB"
    weight = 2
    [languages.en.params]
      DateFormat = "2 January 2006"
    [[languages.en.menus.main]]
      identifier = "posts"
      name = "Writing"
      pageRef = "/posts"
      weight = 10
```

要点：

- 使用 `label` 和 `locale`；旧版的 `languageName` / `languageCode` 在新 Hugo 中会
  产生弃用警告。
- 每页写成一对文件：`foo.zh.md` / `foo.en.md`，section 首页为
  `_index.zh.md` / `_index.en.md`。英文文件名和 URL slug 保持不变，英文 URL 自动带
  `/en/` 前缀。
- 每个语言一套菜单；示例菜单顺序是“写作 → 项目 → 阅读分享 → 照片 → 证书 →
  简历 → 关于”。
- 界面文案在 `i18n/en.toml` 与 `i18n/zh.toml`，两者键集合必须一致。需要给 JavaScript
  的字符串由 `layouts/partials/scripts.html` 传给 `window.MAXOS.i18n`。
- Resume 与首页 quotes 支持按语言读取：`data/<lang>/resume.yaml`、
  `data/<lang>/quotes.yaml`，找不到时回退 `data/resume.yaml` / `data/quotes.yaml`。
- 分类、标签、系列名也是 taxonomy 的 URL 键。示例站保留英文 taxonomy 名，以便两种
  语言共享 taxonomy URL；如果把它们翻译成中文，中文 taxonomy 页面会使用中文 URL，
  且不再与英文 taxonomy 互相链接。
- 站内链接建议使用 `{{< relref "/archives" >}}` 或相对路径，不要写死带 baseURL
  子路径的绝对路径。
- 语言切换只显示当前页实际存在的翻译。

## 首页与外观

首页、导航、页脚和配色都由 `[params]` 控制。`masthead`、`tagline`、`profileBio`
和各语言日期格式常按语言不同，放在 `[languages.<lang>.params]` 中即可覆盖公共值。

### 首页

```toml
[params]
  homeHeader = "masthead"   # masthead | profile
  homeStyle = "grid"        # grid | ledger
  postsOnHome = 6
  postsOnHomeMax = 12       # 可选；不写或小于 postsOnHome 时没有“显示更多”
  homeGroupByYear = false   # 仅影响 ledger
  mainSections = ["posts"]
```

- `homeHeader = "masthead"`（默认）显示 `masthead`（可含 HTML）和 `tagline`，以及从
  quotes 文件读取的打字机句子；省略 `masthead` 时回退到站点标题。设为 `profile` 会改用
  肖像、作者名、`profileBio` 和社交图标。作者名取 `params.author`（字符串或
  `{ name = "..." }`），未设置时使用站点标题；`profileBio` 省略时回退到 `description`；
  肖像查找规则与 About 相同，首页可在自己的 `_index` front matter 中用 `portrait` 覆盖。
- `homeStyle = "grid"`（默认）是三列文章卡片，`ledger` 则是每篇一行的列表。
  `homeGroupByYear = true` 只对 `ledger` 生效，会按年份分组。
- `postsOnHome` 是默认显示的文章数（默认 6）。设置更大的 `postsOnHomeMax` 后，页面
  会多渲染文章，并由“显示更多”按钮在原位展开，不会发起第二次请求；禁用 JavaScript
  时多出的文章会直接显示。无效的 `homeHeader` / `homeStyle` 会触发构建警告并回退到
  默认值。
- 文章范围为 `mainSections` 中的常规页面（默认 `posts`），按 Hugo 默认顺序排列；
  没有手动设置 `weight` 时，即按发布日期从新到旧。首页的归档链接优先指向 `/archives/`，
  没有归档页时指向第一个 main section 的列表页。

打字机句子按语言优先从 `data/<lang>/quotes.yaml` 读取；找不到时使用
`data/quotes.yaml`（站点文件优先，主题自带的占位内容兜底）。每行用 `pre` 和 `accent`
控制两段文字的颜色，`\n` 表示强制换行：

```yaml
lines:
  - pre: "写下它。\n"
    accent: "然后把它改短。"
```

启用“减少动态效果”时，打字机改为静态展示，不再轮播。

### 配色与切换

```toml
[params]
  accent = "#e8b04b"      # 深色模式强调色
  accentLight = ""        # 浅色模式强调色
  ground = "brown"        # brown | green
  defaultTheme = "auto"   # auto | light | dark
```

- 深浅主题与棕/绿底色是两个独立开关，组合出四套配色。首次访问使用 `defaultTheme`
  和 `ground`；`auto` 跟随 `prefers-color-scheme`。读者手动切换后会记住选择，并覆盖
  配置的默认值。
- `accent` 用于深色模式，`accentLight` 用于浅色模式。`accentLight` 留空时，四个内置
  `accent`（`#e8b04b`、`#d97b4f`、`#0f766e`、`#8fb8d6`）各有配套的浅色值；其他自定义
  `accent` 会回退到 `#9a5b12`，因此自定义时请显式设置 `accentLight`，并检查它在浅色
  背景上的对比度。
- 主题和底色在首次绘制前应用，避免页面闪烁。

### 导航、页脚与日期

- `params.brand` 是导航栏左侧的站点名；省略时取 `baseURL` 去掉协议和首尾斜杠后的文字。
  主菜单来自每种语言的 `[[languages.<lang>.menus.main]]`；语言切换只显示已有翻译。
- `params.copyright` 是页脚版权文字；省略时显示当前年份和作者名，没有作者时使用站点标题。
- `params.socialIcons` 同时用于页脚链接、About 页和 profile 首页页头。可用图标与
  `aboutElsewhereRow` 见 [About 配置](about.md#社交图标)；RSS 会自动追加，不要在
  `socialIcons` 里重复添加 `rss`。
- 日期格式写在 `[languages.<lang>.params]`，使用 Hugo（Go）的时间布局：`DateFormat`
  用于正文署名等长日期，`dateFormatShort` 用于卡片和列表，`dateFormatMonth` 用于索引
  元信息和相册，`dateFormatDay` 用于归档页。示例站为两种语言都配置了这四个值。

## 中文字体

- 中文使用自托管的 **Noto Sans SC Variable**，按 `unicode-range` 分成 101 个子集，
  浏览器只下载当前页面用到的字符；拉丁字母继续使用 Nunito。
- 字体 CSS 文件是 `assets/css/noto-sans-sc.css`，字体文件在
  `static/fonts/noto-sans-sc/`。主题在中文语言、站点配置了中文语言，或页面正文含
  汉字时加载它，不会从 Google Fonts 等第三方拉取字体。
- 字体回退栈为 `Nunito → Noto Sans SC Variable → system-ui`。没有加载字体 CSS 时，
  中文会回退到系统字体。
- 许可：Noto Sans SC 为 SIL OFL 1.1，见 `static/fonts/noto-sans-sc/OFL.txt`。

## 数学公式

公式由自托管的 KaTeX 在浏览器中渲染，主题只负责保留 TeX 原文并在需要的页面加载
KaTeX。

1. 在站点配置中开启 Goldmark passthrough（如果站点定义了自己的 `[markup]` 表，
   把这段合并进去；主题根目录的 `hugo.toml` 也有同样的默认配置）：

   ```toml
   [markup.goldmark.extensions.passthrough]
     enable = true
     [markup.goldmark.extensions.passthrough.delimiters]
       block = [['\[', '\]'], ['$$', '$$']]
       inline = [['\(', '\)'], ['$', '$']]
   ```

2. 在正文中写公式，支持四种定界符：

   ```markdown
   行内：$E = mc^2$ 或 \(e^{i\pi} + 1 = 0\)

   块级：

   $$
   \int_{-\infty}^{\infty} e^{-x^2}\,\mathrm{d}x = \sqrt{\pi}
   $$

   \[
   \mathbb{R}^n \text{ is a vector space for } n \ge 1.
   \]
   ```

3. 含 `$` / `$$` / `\(` / `\[` 的页面会自动加载 KaTeX；也可以在 front matter 中显式
   写 `math: true` 或 `math: false`。KaTeX 的 CSS、JS 和字体都由主题自托管，不产生
   第三方请求。
- 需要自定义宏时，在 `data/katex.yaml` 中写：

  ```yaml
  macros:
    '\RR': '\mathbb{R}'
    '\dd': '\mathrm{d}'
  ```

  宏名区分大小写，所以推荐使用 data 文件；`params.katex.macros` 也会被读取，但 Hugo
  会把站点参数 map 的键转成小写。
- 不默认加载 mhchem 等扩展；需要时可在自己的模板中追加。
- `$` 也可能被 Markdown 里的货币符号触发；不确定时用 `\(...\)`，或对货币写成
  `\$`。代码块和行内代码不会被 KaTeX 处理。

## 正文元素与短代码

### 代码块

在围栏开头写语言名，Hugo 的 Chroma 会生成语法高亮，主题会在代码块顶部加上语言标签与
“复制”按钮。省略语言名时标签回退为“代码”，复制按钮仍然保留。长行在代码块内横向
滚动，`pre` 可获得键盘焦点；行内代码用反引号包裹。

站点配置需保留：

```toml
[markup.highlight]
  noClasses = false
```

这样主题为 Chroma class 准备的浅色、深色 token 配色才会生效。复制按钮优先使用
Clipboard API；如果权限不可用或被拒绝，会回退到 `execCommand("copy")`。按钮成功时
短暂显示“已复制”，并在回退路径中恢复焦点。

### Callout 提示块

`callout` 短代码的 `type` 可为 `note`、`tip` 或 `warning`（省略时为 `note`），可选
`title` 会覆盖默认的本地化标签。正文按块级 Markdown 渲染，可以包含段落、列表和行内
代码：

```markdown
{{< callout type="warning" title="发布前检查" >}}
先确认 **备份** 已经完成，再继续发布。
{{< /callout >}}
```

`type` 不在三种取值内时会按 `note` 渲染。要在代码块中展示短代码本身，请使用 Hugo 的
转义写法 `{{</* callout ... */>}}`。

### 图片、图注与引用

Markdown 图片和 `figure` 短代码共用同一套图片管线：

- 本地图片从 `assets/` 读取，普通位图会转成 WebP；宽度超过 1360px 时缩到 1360px
  宽，并输出真实宽高。GIF、SVG 和 `data:` URL 原样保留；已经足够小的 WebP 不会
  重复编码。图片默认使用
  `loading="lazy"` 和 `decoding="async"`。
- 远程图片在构建时抓取，失败时给出警告并回退为直接外链。找不到的本地路径也会保留
  原链接并触发警告，所以不要忽略构建日志。
- `figure` 支持 `src`、`alt`（省略时使用 `caption` 的纯文本）、`title`（图注开头的
  粗体文字）、`caption`（支持 Markdown）、`link`、`target` 和 `class`：

```markdown
{{< figure src="images/example-figure.png" alt="构建流程示意图"
    title="构建时完成" caption="图注支持 **Markdown**。"
    link="https://example.com/article/" >}}
```

其他正文约定：

- 引用块最后一段如果以 `—` 开头，会被渲染为 `<cite>` 署名，例如 `> — 作者`。
  主题只消费第一个 `—`，写成 `——作者` 会留下一个多余的 `—`，所以推荐只写一个。
- 每个标题都会生成一个锚点链接（`.heading-anchor`），可用键盘聚焦，方便复制小节地址。
- 脚注使用 Goldmark 的 `[^1]` 语法；主题会把注释放到文章末尾，并在跳转后突出目标。

## 媒体嵌入

主题提供四个 shortcode：`youtube`、`bilibili`、`qqmusic` 和通用 `iframe`。默认是
**点击加载**：先渲染占位卡片，读者点击后才插入第三方 iframe，所以打开普通页面本身
不会访问视频/音乐平台。

```markdown
{{< youtube id="M7lc1UVf-VE" title="Inside the YouTube IFrame Player API" >}}
{{< youtube "https://www.youtube.com/watch?v=M7lc1UVf-VE" >}}

{{< bilibili id="BV1GJ411x7h7" page="1" title="A Bilibili video" >}}
{{< bilibili "https://www.bilibili.com/video/BV1GJ411x7h7" >}}

{{< qqmusic id="127570280" title="A QQ Music track" >}}

{{< iframe src="https://example.com/embed" title="Embedded page" ratio="16 / 9" >}}
```

参数与行为：

- `youtube`：`id` / `url`（视频 ID 或完整 URL）、`title`、`start`（秒）、`ratio`、
  `poster`（`assets/` 下的本地封面）、`direct`。使用 `youtube-nocookie.com`。
- `bilibili`：`id` / `bvid` / `aid`（支持 BV 或 av 号、完整 URL）、`page`、
  `danmaku`（默认 `0`）、`title`、`ratio`、`poster`、`direct`。
- `qqmusic`：`id` / `songid` / URL 中的纯数字歌曲 ID、`title`、`poster`、`direct`、
  `height`（默认 `86px`）。QQ 音乐官方外链播放器目前是单曲条；歌单请使用你有办法
  嵌入的 `iframe` 地址或直接外链。
- `iframe`：`src`（`https://`，也接受会补全为 HTTPS 的 `//` 地址）、`title`、`ratio`
  （CSS `aspect-ratio` 值）、`height`（优先于 `ratio`）、`label`、`kind`、`allow`、
  `poster`、`direct`。用于其他允许 iframe 的平台。
- 全局跳过占位层：`[params] mediaDirect = true`；单个嵌入用 `direct="true"` 或
  `direct="false"` 覆盖。直接模式会立即输出 `iframe`，但仍带 `loading="lazy"`。
- `poster` 是本地图片路径；主题不会为了占位图去请求第三方缩略图。
- `title` 是占位卡上的可见标题，也用作无障碍名称；QQ 音乐的紧凑占位条不显示可见
  标题，但仍使用它作为无障碍名称。请尽量填写 `title`。
- 在文章页里，嵌入块和代码块、callout 一样归 `.prose` 排版；无需额外容器。
- 没有实现站内自托管视频/音频播放器。

## 归档、搜索与阅读体验

### 归档页

新建一对内容文件 `content/archives.zh.md` / `content/archives.en.md`，在 front matter
里写 `layout: archives`，可按需添加 `title` 和正文导语。归档页列出 `mainSections`
中的所有文章，按年份分组，并显示摘要、日期和阅读时间。普通列表页（如 `/posts/`）
按 `[pagination] pagerSize` 分页；section 的 `_index` 可用 `kicker` 设置列表页顶部
的强调文字。

文章可以用 `categories`、`tags` 和 `series` 分类；这些 taxonomy 需在 `[taxonomies]`
中声明（示例为 `category = "categories"`、`tag = "tags"`、`series = "series"`）。
Hugo 会为它们生成术语概览页和对应术语的文章列表。

### 搜索

搜索完全在浏览器中运行。首页输出必须包含 JSON，供主题生成搜索索引：

```toml
[outputs]
  home = ["HTML", "RSS", "JSON"]
```

- 点击导航栏的搜索按钮，或按 `⌘K`（Windows/Linux 为 `Ctrl+K`），可打开搜索浮层；
  不在输入框中时，按 `/` 也可以。用方向键选择结果，`Enter` 打开，`Esc` 关闭。
- 搜索脚本和 `index.json` 只在首次打开时加载。索引仅包含 `mainSections` 中的文章，
  字段有标题、`description` 或 `summary` 摘要，以及标签和分类，不含正文。结果最多
  12 条，标题命中的排在前面。
- 要提供可收藏的搜索地址，可创建 `content/search.zh.md` / `content/search.en.md`，
  写 `layout: search`。页面加载后会打开搜索浮层；无 JavaScript 时仍会显示说明和
  返回首页的链接。

### 目录、阅读进度与更新日期

- 页面 front matter 的 `showToc` 默认开启；设为 `false` 可关闭该页目录。目录条目来自
  `[markup.tableOfContents]` 设置的标题层级（示例为 2–3 级）；至少有两条目录项时
  才会显示目录，并随滚动高亮当前小节。
- 在 `[params]` 中设置 `readingProgress = true` 会在 `mainSections` 的文章页显示
  阅读进度条（默认关闭）。
- 设置 `showLastmod = true` 会在文章署名处显示“更新于”日期，仅在 `Lastmod` 与 `Date`
  不在同一天时出现（默认关闭）。日期来自 front matter 的 `lastmod`，或启用 Hugo Git
  信息后来自提交时间。这个开关只控制署名处的可见日期；页面头部的
  `article:modified_time` 与 BlogPosting JSON-LD 的 `dateModified` 不受它控制。

```toml
[params]
  readingProgress = true
  showLastmod = true
  relatedCount = 3   # 默认 3
```

### 相关文章

文章底部的“相关阅读”使用 Hugo 的相关内容索引，只在 `mainSections` 内匹配，默认最多
3 条，可通过 `params.relatedCount` 调整。示例配置：

```toml
[related]
  threshold = 80
  includeNewer = true
  toLower = true

  [[related.indices]]
    name = "tags"
    weight = 100
  [[related.indices]]
    name = "categories"
    weight = 60
  [[related.indices]]
    name = "series"
    weight = 40
  [[related.indices]]
    name = "date"
    weight = 10
```

不配置 `[related]` 时，Hugo 默认只按 `keywords` 匹配；示例文章不使用该字段，因此不会
显示相关文章。

### 系列导航

先在站点配置中启用 `series` taxonomy（Hugo 默认只带 tags 和 categories）：

```toml
[taxonomies]
  category = "categories"
  tag = "tags"
  series = "series"
```

然后给同一组文章写相同的 `series` 值，即可启用系列导航：

```yaml
series: ["Getting to know maxos"]
seriesOrder: 1
seriesGroup: "Design"
```

- 系列至少有 2 篇文章时才显示。若**所有**文章都写了 `seriesOrder`，按数字升序排列；
  只要有一篇没写，就改为按发布日期从早到晚排序。
- `seriesGroup` 可选，用于章节列表中的分组标题。
- 默认在宽屏侧栏显示“章节 / 目录”标签面板，窄屏时移到浮动面板。设置
  `params.seriesPanel = false` 可关闭该面板，保留普通目录和正文上方的系列导航。
- 文章底部的上一篇/下一篇在同一 section 内自动生成，无需配置。

## AI 摘要与阅读时间

摘要由独立工具在构建前生成，不参与 Hugo 构建。工具位于 `tools/`，支持
OpenAI 兼容接口和离线 mock：

```sh
cd tools
pnpm install

# 离线生成（不联网、不需要 API key）
node ai-summary.mjs --content-dir ../exampleSite/content --mock --dry-run
node ai-summary.mjs --content-dir ../exampleSite/content --mock

# 真实接口：默认 DeepSeek，可切换 OpenAI 或其他兼容服务
export AI_API_KEY=sk-...
export AI_BASE_URL=https://api.openai.com/v1
export AI_MODEL=gpt-4o-mini
node ai-summary.mjs --content-dir ../exampleSite/content
```

PowerShell 用 `$env:AI_API_KEY = 'sk-...'`。完整参数见 [`tools/README.md`](../../../tools/README.md)
（工具说明目前为英文）。

写入 front matter 的字段：

```yaml
summary: "两到三句、跟随页面语言的摘要。"
ai:
  hash: "正文内容哈希"
  model: "deepseek-chat"
  generatedAt: "2026-12-17T08:00:00.000Z"
readingMinutes: 8   # 可选的手动阅读时间覆盖，不由 AI 写入
```

行为：

- 默认只扫描 `posts` section；可用 `--section` 扩展到其他 section。
- 页面有 `summary` 但没有 `ai.hash` 时视为作者人工摘要，默认跳过；`--force` 才会
  重写。
- 正文内容变化导致 `ai.hash` 不一致时才重新生成；未变化则跳过。
- `--mock` 用确定性摘要，不联网；`--dry-run` 只打印；`--check` 在需要更新时以非零
  退出，适合放在 CI 中。
- 摘要跟随页面语言。`--mock` 以中文约 60–120 字、英文约 35–55 词为目标；真实接口的
  提示词要求中文约 80–120 字、英文约 40–60 词。两者都要求中性、不编造、无 Markdown。
- 主题不会在 Hugo 构建期请求模型，也不会把 API key 放进站点。

展示规则：

- 页面 `description`（作者副标题）仍然优先用于卡片、列表和 SEO 描述；没有
  `description` 时才使用 `summary`。文章顶部会单独显示 `summary`（带“概要”标签）。
- `summary` 是 Hugo 0.169+ 的原生摘要字段，主题通过 `.RawSummary` 读取。
- `readingMinutes` 可覆盖阅读时间；不写时由主题按中文约 300 字/分钟、英文约 220
  词/分钟计算，排除代码块，向上取整，最少 1 分钟。若正文统计不到任何 CJK 字符或
  拉丁词（例如只有代码块），则不显示阅读时间。两个速率由
  `params.readingCjkPerMinute` 和 `params.readingWordsPerMinute` 调整。
- 站内搜索仍只索引 `mainSections`（默认 `posts`）；摘要会作为 excerpt 的回退进入
  索引，但项目、画廊等新栏目不会自动变成搜索条目。

## 项目展示

项目是 `content/projects/` section，每个项目写一对 `.zh.md` / `.en.md`：

```yaml
---
title: "maxos 主题"
description: "一句话介绍。"
date: 2026-05-04
projectMeta:
  status: "Active"              # Active / WIP / Archived；其他值原样显示
  stack: ["Hugo", "JavaScript", "CSS"]
  coverImage: "images/projects/maxos-theme.jpg"
  links:
    - label: "GitHub"
      url: "https://github.com/SidneyLYZhang/maxos"
    - label: "演示站点"
      url: "https://sidneylzhang.github.io/maxos/"
---

可选的详情正文。
```

- 有正文时，列表卡片进入站内详情页；没有正文时卡片直接打开第一个
  `links[0].url`。两者都用同一套两列封面卡片布局（手机单列）。
- 没有 `coverImage` 时卡片显示带箭头的占位块。
- 详情页聚合 `links`：第一个为强调按钮，其余为描边按钮。
- 把 section 改名时，在其 `_index.zh.md` / `_index.en.md` 中写 `type: projects`，并加
  `cascade: { type: projects }`（或给每个项目页单独写 `type: projects`），让列表页和
  子页都使用项目布局；只改 `_index` 不会自动改变子页的 type。
- 菜单项用 `pageRef = "/projects"` 指过来即可。

## 阅读分享

`content/books/` section 的正文是阅读分享（第一人称笔记、推荐或书摘）。元数据在
`bookMeta`：

```yaml
---
title: "务实的书架"
description: "一句话推荐。"
date: 2026-03-14
bookMeta:
  author: "A. Placeholder"
  coverImage: "images/covers/the-pragmatic-shelf.png"
  rating: 5
  status: "Read"                 # Want to Read / Reading / Read / Abandoned
  started: "2026-01-18"
  finished: "2026-03-11"
  publisher: "Example Press"
  published: "2024"
  isbn: "9780000000001"
  pages: 312
  genre: ["Craft"]
  goodreadsUrl: "https://www.goodreads.com/"
  links:
    - label: "豆瓣"
      url: "https://book.douban.com/subject/90000002/"
---

## 笔记

这里写个人阅读分享。
```

- `status` 使用英文规范值，界面按语言显示；非 `Read` 状态的书在卡片上带状态角标，
  `Reading` 的书还会排到书架前面并带强调色边框。
- `links` 是通用外部链接数组，可放豆瓣、Goodreads、博客或自己的书评；旧的
  `goodreadsUrl` 继续渲染为额外按钮。
- `rating` 是个人评分（1–5），不写则不渲染星级。
- `started` / `finished` 是可选阅读日期（`YYYY-MM-DD`），分别显示为“开始阅读”
  和“读完日期”。
- section 标题、菜单可用“阅读分享 / Reading”；路径保持 `/books/` 即可。改 section
  名时在 `_index` 写 `type: books` 并加 `cascade: { type: books }`，或逐个给书籍页写
  `type: books`，这样列表页和子页都会使用阅读分享布局。
- 示例站每本书都有中英两份，front matter 带注释；新书 `a-theory-of-small-tools`
  演示 `Want to Read` 状态。

## 照片画廊

照片是 `content/gallery/` 下的相册 page bundle。一个相册一个目录：

```
content/gallery/city-lights/
├── index.zh.md
├── index.en.md
├── city-01.jpg
├── city-02.jpg
└── ...
```

`index.zh.md` / `index.en.md` 分别提供本语言的标题、说明和照片文案：

```yaml
---
title: "城市光影"
description: "一句简短说明。"
date: 2026-02-14
coverImage: "city-01.jpg"      # 可选；不写时用第一张照片
photos:
  - src: "city-01.jpg"
    caption: "午夜之后，楼还醒着。"
    alt: "夜色中亮着窗户的城市楼群"
  - src: "city-02.jpg"
    caption: "竖着的街道，把夜色切成长条。"
    alt: "竖幅城市夜景"
---
```

- 图片必须是同一 page bundle 里的资源。普通位图会生成 900px 宽的 WebP 缩略图；灯箱
  大图仅当原图宽于 1600px 时才生成 1600px 宽的 WebP，否则直接使用原文件。普通位图的
  相册封面裁成 900×675；GIF 和 SVG 会全程原样透传，不转换也不裁切。
- 不写 `photos` 时会按资源顺序使用 bundle 中所有图片；此时 caption 为空，alt 回退为
  资源的 Title 或 Name。正式相册建议逐张列出，`photos` 的顺序就是显示顺序。
- 图片说明在相册页以瀑布流展示，`alt` 用于无障碍；建议每张都写。
- 点击照片打开原生 `<dialog>` 灯箱，支持键盘 ←/→、Esc、关闭按钮和焦点返回；
  无 JavaScript 时链接直接打开灯箱大图。灯箱脚本只在相册页加载。
- 相册列表显示封面、标题、说明、照片数量和日期。
- section 改名时在 `_index` 写 `type: gallery` 并加 `cascade: { type: gallery }`（或
  逐个给相册页写 `type: gallery`），让列表和相册详情仍使用画廊布局。菜单用
  `pageRef = "/gallery"`。

## 简历

在 `content/resume.zh.md` / `content/resume.en.md` 的 front matter 写 `layout: resume`。
主题优先读取 `data/<lang>/resume.yaml`，找不到再读取 `data/resume.yaml`；有数据时渲染
结构化的简历，没有数据时才显示页面正文。`params.resumePath`（默认 `/resume`）指定
About 页“简历”行链接到哪个页面，`params.resumeLabel` 控制该行文字。

`exampleSite/data/zh/resume.yaml`（英文为 `data/en/resume.yaml`）列出了所有字段：

```yaml
name: "示例作者" # 省略时使用页面标题
role: "平台工程师"
summary: "一句话简介。"
location: "地球某处"
pdf: "resume.pdf" # 经 relURL 解析；相对 static/，设置后出现下载按钮
contact:
  - label: "邮箱"
    value: "hello@example.com"
    url: "mailto:hello@example.com" # url 可省略
highlights: # 顶部数字
  - figure: "8 年"
    label: "构建平台"
achievements:
  - title: "部署时间减半"
    body: "说明文字。"
experience:
  - role: "高级平台工程师"
    company: "示例公司"
    from: "2022"
    to: "至今"
    current: true # 显示“当前”
    bullets: ["一项职责"]
    stack: "Kubernetes · Go" # 可选
skills:
  - group: "平台"
    items: "Kubernetes、AWS"
education:
  - school: "示例大学"
    award: "工学学士"
    years: "2013 — 2017"
languages: ["中文", "English"]
```

所有顶层键都是可选的，缺少数据的区块会直接省略；`contact[].url`、`experience[].current`、
`bullets` 和 `stack` 也都可省略。`highlights` 中的 `figure` 和 `label` 分别是数字与说明。

## 评论

评论使用 Giscus，默认关闭。配置 `[params.giscus]` 后，评论只会显示在 `mainSections`
的文章页；脚本在评论区接近视口时才加载，并会跟随深浅主题切换。

```toml
[params]
  # comments = false              # 可在站点级关闭；页面 front matter 写 comments: false 只关单页
  [params.giscus]
    repo = "owner/repo"
    repoId = "R_..."
    category = "Announcements"
    categoryId = "DIC_..."
    # mapping = "pathname"
    # strict = "1"
    # reactionsEnabled = "1"
    # emitMetadata = "0"
    # inputPosition = "bottom"
    # lang = "zh-CN"              # 省略时取站点 locale 的语言部分
    # themeLight = "light"
    # themeDark = "dark"
```

`repo`、`repoId`、`category` 和 `categoryId` 都必填；缺少任一项时会构建警告，并且
不渲染评论区。其余值可在 giscus.app 上查看说明后覆盖。

## SEO 与输出

- 页面 `<title>` 的格式是“页面标题 · 站点标题”，首页只用站点标题；`description`
  作为作者副标题，同时用于卡片、列表、meta description 等摘要位置。文章页缺少
  `description` 时回退到 `summary` 再回退到 Hugo 自动摘要；非文章页回退到站点
  `description`。`summary` 本身仍会单独显示在文章顶部。
- 分享预览图优先级为：页面的 `cover.image`（`cover` 必须是 map）→ 页面 `images`
  的首项 → 站点 `images` 的首项 → `params.ogImage`。本地资源会处理为 1200×630 的
  WebP；找不到时警告并省略预览图。封面图只用于分享元数据，不会渲染在文章里：

```yaml
cover:
  image: "images/share-card.png"
# 也可以用 images: ["images/share-card.png"]
```

- 主题自动输出 canonical、Open Graph、Twitter Card、多语言的 `hreflang`、首页的
  `WebSite` 与 `mainSections` 文章的 `BlogPosting` JSON-LD，以及 RSS 链接。搜索所需的
  首页 JSON 输出见[搜索](#搜索)。
- `params.favicon` 指定站点图标；未设置时主题会在 `assets/` 中依次查找
  `favicon.ico`、`favicon.svg`、`favicon.png`，找到才输出。`params.appleTouchIcon` 设置
  Apple Touch 图标；旧配置 `params.label.icon` 仍作为兼容别名被读取。
- 设置 `params.webmentionDomain` 后，页面头部会输出
  `https://webmention.io/<domain>/webmention` 端点。
- `params.prefetch` 默认开启同源链接预取，设为 `false` 可关闭。

## 主题改名与迁移

这个 fork 已改名为 maxos，内部标识也全部改为 maxos：

- `theme.toml` 名称、Hugo module 路径、CSS 文件（`assets/css/maxos.css`）、
  `maxos-*` class、`data-maxos-*` 属性、localStorage 键（`maxos-theme`、
  `maxos-ground`、`maxos-panel`）和 JS 全局（`window.MAXOS`、`window.maxosSearch`）。
- 站点配置与内容 front matter 保持兼容；从 nuno 迁移时通常只需把
  `theme = "maxos"` 写对。
- 如果你自定义过 `.nuno-*` 样式、脚本或读取过 `nuno-*` localStorage 键，需要同步改名；
  浏览器中的旧主题偏好不会自动迁移。
- 历史文件（`OLD_INFO.md`、`NOTICE`、`old.github/`）中的 nuno 引用是上游来源说明；
  maxos 的 `CHANGELOG.md` 从 v0.1.0 重新开始，nuno 的旧变更日志保留在 git 历史中。

最低支持的 Hugo 为 **0.169.0**（主题使用了 `.RawSummary` 等较新的 Hugo 接口）。

## 构建与验证

在 `exampleSite/` 中：

```sh
hugo --themesDir ../.. --printPathWarnings --printI18nWarnings
hugo server --themesDir ../..   # 本地预览
```

- 上面的构建命令会同时生成中文（根路径）和英文（`/en/`）站点。
- 主题要求目录名为 `maxos`；如果用 git submodule，放在 `themes/maxos`，示例配置中
  `theme = "maxos"`。
- 示例站 `baseURL` 带 `/maxos/` 子路径；文章内链建议用 `relref`，不要写死
  `/posts/...` 这种遗漏 baseURL 的根路径。
- 改动模板后至少检查中文、英文各一遍，并检查浅色/深色、棕色/绿色四种组合和移动端。
