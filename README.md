# 无始斋·空 / Nought

这是 [lyzhang.me](https://lyzhang.me/) 的 Hugo 源仓库。博客用中文作为默认语言显示在站点根路径，英文位于 `/en/`。

所有文章的版权采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 协议共享；主题代码采用 MIT 许可。

## 主题与要求

- 主题：[maxos](https://github.com/SidneyLYZhang/maxos)，以 Git submodule 固定在 **v0.2.2**（提交 `287427d`），位于 `themes/maxos/`。
- Hugo **0.169.0 或更新版本**；本地与 Netlify 使用 **0.172.4**。
- 主题本身没有 Node 构建步骤。站点通过 Netlify 构建并发布到 `public/`。

```sh
# 首次克隆仓库后，初始化并获取主题
git submodule update --init --recursive

# 本地预览
hugo server

# 严格生产构建（与 netlify.toml 的检查一致）
hugo --gc --minify --panicOnWarning --printPathWarnings --printI18nWarnings
```

## 内容结构

```text
content/
├── _index.zh.md / _index.en.md        # 可选首页 front matter
├── about.zh.md / about.en.md          # layout: about
├── archives.zh.md / archives.en.md    # layout: archives
├── search.zh.md / search.en.md        # layout: search
├── resume.zh.md / resume.en.md        # layout: resume
├── posts/
│   ├── _index.zh.md / _index.en.md
│   ├── example.zh.md / example.en.md  # 同一 URL slug，两种语言
│   └── ...
├── projects/
│   ├── _index.zh.md / _index.en.md
│   └── example.zh.md / example.en.md
└── ...

assets/images/
├── avatar.png
├── og-default.png
├── posts/<slug>/...                   # 文章图片、封面 / 社交预览
└── projects/...                       # 项目封面

data/
├── zh/resume.yaml
└── en/resume.yaml

themes/maxos/                           # maxos v0.2.2（Git submodule）
```

maxos 还提供 books、certs、gallery 三类内容；当前还没有对应的真实书籍、证书或相册，因此没有创建空栏目和菜单项。以后有内容时按 maxos 的字段约定直接新增即可。

maxos 的约定与旧主题不同，新增或修改内容时请注意：

- 成对使用 `.zh.md` / `.en.md`（中文为默认语言）；没有真实译文时不要复制中文充作英文版。
- 文章与项目使用平铺文件，不再使用旧的 `posts/<slug>/index.*.md` 页面包。
- 本地图片放到 `assets/`，正文写 `images/posts/<slug>/<file>`；`cover.image` 仅用于社交分享预览，不会在文章中显示封面。
- `description` 是一句话副标题；`summary` 是文章顶部的 2–3 句概要。卡片和搜索结果优先使用 `description`。
- `categories`、`tags`、`series` 使用英文 taxonomy 键，中英文页面共享同一组归档 URL。具体取值参考现有文章。
- 引用块使用普通 Markdown（末段以 `—` 开头会渲染为署名）；提示块使用 `{{< callout type="note|tip|warning" title="..." >}}`。
- 媒体嵌入使用 maxos 的 `{{< bilibili id="BV..." title="..." >}}` 等短代码，默认点击后才加载第三方播放器。
- 正文、About 页、简历和项目都通过内容或数据文件维护，不需要修改模板。

## 路由与链接

`config.toml` 中的 `[permalinks] posts = ":contentbasename"` 保留了旧博客的文章地址：中文文章仍在站点根路径（如 `/archlinux_beginning/`），英文文章自动位于 `/en/archlinux_beginning/`。`/posts/` 仍是文章列表页。

内部链接使用站内相对路径或 `relref`；英文文章引用其他文章时请使用 `/en/...` 路径。

## 本次迁移（2026-12-21）

- 从 `LoveIt_fix` 切换到 maxos v0.2.2，重写 `config.toml` 与 Netlify 构建配置。
- 中文文章迁入 `.zh.md`，保留原有发文与更新时间；旧的 `admonition`、`bilibili` 短代码、front matter 和页面资源图片全部迁移到 maxos 形式。
- 按 maxos 的双语框架停用德文站点，删除误复制为英文和德文的中文副本；两篇真实的德文译文保留在 `archive/de/` 供参考，不计入构建。为全部已发布文章补齐真实的英文版本；草稿只保留已有中文稿。
- 新增 maxos 的文章摘要、Neo4j 系列导航、归档页、搜索页、项目页、双语结构化简历和重写的双语 About 页。
- 首页采用 maxos 的 `masthead` 打字机头图与网格文章列表，轮播内容来自 `data/quotes.yaml`；配色、字体、KaTeX、搜索索引和分类标签体系均由 maxos 管理。
- `Programming_Environment_Setup` 这个没有正文的占位页面已移除。

## 更新记录

### 2026-12-30

将 maxos 主题从仓库内副本改为 Git submodule，固定在 v0.2.2（提交 `287427d`）。

### 2025-09-17

改变，永远不晚。

### 2021-06-16

这真的是一次偶然。颇有重新开始的感觉。也许，这就是我需要的，不能停下，要用各种方法继续走下去，后面会遇到什么真的不知道，期望也只有走下去才会遇到。 —— 2021-06-16

> 圣人所以能成其事者有五：有以阳德之者，有以阴贼之者，有以信诚之者，有以蔽匿之者，有以平素之者。阳励于一言，阴励于二言，平素、枢机以用；四者微而施之。于事度之往事，验之来事，参之平素，可则决之。 —— 鬼谷子·决篇
