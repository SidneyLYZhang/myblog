# maxos

maxos 是一个极简、深色优先、自托管的 Hugo 个人站点主题，基于
[nuno](https://github.com/that-daniel/nuno) fork 后重新制作。仓库同时包含主题代码
与一个可运行的中英双语示例站。

- 演示站：<https://sidneylyzhang.github.io/maxos/>
- 配置指南：[简体中文](docs/guides/zh/README.md) · [English](docs/guides/en/README.md)
- [English README](README.en.md)

## 特性

- **中英双语**：中文默认在根路径，英文在 `/en/`；内容成对使用 `.zh.md` / `.en.md`，
  菜单、日期、搜索、界面文案和简历数据都按语言切换。
- **中文字体**：自托管 Noto Sans SC Variable（按 `unicode-range` 分片），拉丁字母
  继续使用 Nunito，不向 Google Fonts 发请求。
- **LaTeX**：自托管 KaTeX，支持 `$...$`、`$$...$$`、`\(...\)`、`\[...\]`，可用
  `data/katex.yaml` 配置宏，只在含公式的页面加载。
- **AI 摘要**：构建前独立 Node CLI，调用 OpenAI 兼容接口或离线 mock，把
  `summary` 与 `ai` 元数据写入 front matter；Hugo 构建期不调用模型。
- **更准确的阅读时间**：本地按 CJK 字符与英文单词分别计数，排除代码块，可用
  `readingMinutes` 手动覆盖。
- **点击加载的媒体嵌入**：YouTube（隐私增强域名）、Bilibili、QQ 音乐和通用 iframe；
  读者点击后才加载第三方播放器，普通页面不产生第三方请求。
- **项目展示**：两列封面卡片，可选的站内详情页，或直接外链到外部项目。
- **个人阅读分享**：保留书架元数据，新增豆瓣等外部链接、阅读状态、开始/读完日期
  与第一人称阅读笔记。
- **照片画廊**：相册 page bundle、瀑布流、原生 `<dialog>` 灯箱、响应式图片与
  键盘导航，不依赖第三方灯箱库。
- **保留原有能力**：深色优先、四套配色、⌘K 搜索、目录、代码复制、系列章节导航、
  认证、简历、giscus 评论（默认关闭）、RSS 与 JSON 搜索索引。

## 要求

- Hugo **0.169.0 或更新版本**。主题不要求扩展版（extended）Hugo。
- 仅 AI 摘要 CLI 需要 Node.js 18+ 和 pnpm；主题本身没有 Node 构建步骤。
- 示例站默认 `baseURL` 为 `https://sidneylzhang.github.io/maxos/`，部署到别处时修改
  `exampleSite/hugo.toml`。

## 运行示例站

```sh
git clone https://github.com/SidneyLYZhang/maxos.git
cd maxos/exampleSite
hugo server --themesDir ../..
```

生产构建：

```sh
cd exampleSite
hugo --themesDir ../.. --panicOnWarning --printPathWarnings --printI18nWarnings
```

<a id="install"></a>

## 作为主题使用

### Git submodule

```sh
git submodule add https://github.com/SidneyLYZhang/maxos.git themes/maxos
```

然后在站点配置中：

```toml
theme = "maxos"
```

### Hugo Modules

```sh
hugo mod init github.com/<you>/<site>
hugo mod get github.com/SidneyLYZhang/maxos
```

```toml
[module]
  [[module.imports]]
    path = "github.com/SidneyLYZhang/maxos"
```

也可以直接复制 `exampleSite/hugo.toml` 作为站点配置起点。完整字段说明见
[中文配置指南](docs/guides/zh/README.md) 或 [English guides](docs/guides/en/README.md)。

## 内容与配置速览

双语内容文件：

```text
content/
├── _index.zh.md / _index.en.md
├── about.zh.md / about.en.md
├── posts/example.zh.md / example.en.md
├── books/example.zh.md / example.en.md
├── certs/example.zh.md / example.en.md
├── projects/example.zh.md / example.en.md
└── gallery/album/index.zh.md / index.en.md
```

新功能的字段模板可以在以下位置直接复制：

- Certs：`exampleSite/content/certs/example-associate.zh.md`
- About：`exampleSite/content/about.zh.md`
- 阅读分享：`exampleSite/content/books/the-pragmatic-shelf.zh.md`
- 项目：`exampleSite/content/projects/maxos.zh.md`
- 相册：`exampleSite/content/gallery/city-lights/index.zh.md`

AI 摘要 CLI：

```sh
cd tools
pnpm install

# 离线预览
node ai-summary.mjs --content-dir ../exampleSite/content --mock --dry-run

# 真实接口（默认 DeepSeek，OpenAI 兼容）
export AI_API_KEY=sk-...
node ai-summary.mjs --content-dir ../exampleSite/content
```

完整参数、环境变量和退出码见 [`tools/README.md`](tools/README.md)。

## 设计决策与限制

- **自托管优先**：字体、KaTeX、灯箱代码都随站点发布；YouTube、Bilibili、QQ 音乐
  以及通用 iframe 在点击后才加载。`params.mediaDirect = true` 或单个短代码的
  `direct="true"` 可改为直接加载。
- **阅读时间不用 AI**：AI 只写摘要；阅读时间由主题本地算法计算，保证可复现。
- **内容驱动**：项目、书籍、认证和图库都使用内容文件/page bundle，而不是数据文件；
  Resume 和首页 quotes 仍使用按语言目录组织的数据文件。
- **QQ 音乐**：官方外链播放器目前是单曲条；歌单请使用你有办法嵌入的通用
  `iframe` 地址。
- **搜索范围**：站内搜索仍只索引 `mainSections`（默认 `posts`），新栏目不会自动
  成为搜索结果。
- **完整改名**：主题对外名称和内部标识都是 maxos；从 nuno 迁移时，自定义 CSS/JS
  如果选择过 `.nuno-*` 或 `window.NUNO`，需要同步改为 `maxos` / `window.MAXOS`。
  站点配置和内容 front matter 保持兼容。

设计记录见 [`docs/adr/`](docs/adr/)，词汇表见 [`CONTEXT.md`](CONTEXT.md)。

## 许可与致谢

- maxos 使用 MIT 许可，见 [`LICENSE`](LICENSE)。
- 基于 [nuno](https://github.com/that-daniel/nuno)（MIT）改造，感谢原作者。
- 第三方字体与 KaTeX 的许可见 [`NOTICE`](NOTICE)。

[English README](README.en.md)
