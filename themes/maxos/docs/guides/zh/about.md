# About（关于）配置

About 页由 `layout: about` 选中：左栏是正文与自动摘要行，右栏是肖像和社交图标。
它和普通内容页共用 front matter，不需要单独的数据文件。

## 最小示例

```yaml
---
title: "关于"
layout: about
heading: '<span class="about__title-part">极简。</span> <span class="about__title-part">快速。</span> <span class="about__title-part accent">属于你。</span>'
---

这里写自我介绍。支持普通 Markdown，链接、列表、图片都可以。
```

对应的英文文件为 `content/about.en.md`；中文页面通常是 `content/about.zh.md`。
`content/_index.zh.md` 之类的首页文件不需要重复设置 About 内容。

## 字段说明

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 页面标题；没有设置 `heading` 时也用作标题回退。 |
| `layout` | 否 | 建议写 `about` 以使用 About 布局；没有写 layout 时，位于 `/about/` 的页面也会被识别为 About。显式写 `layout: single` 可以强制当普通页面处理。 |
| `heading` | 否 | 标题 HTML。主题按 HTML 渲染，可以用多个 `about__title-part` span 分段，`accent` 类突出其中一段。省略时依次回退到 `params.aboutHeading`、页面标题加一个强调色句点。 |
| `portrait` | 否 | 本页肖像，覆盖站点 `params.portrait`。值按“页面资源 → `assets/`”的顺序查找。省略且站点也没有设置时，显示空相框。 |

`heading` 的每个部分请用独立的 span 而不是 `<br>`：桌面端会分行堆叠，手机端会
重排成一句话。`<br>` 只能强行换行，做不到这种随宽度切换的排版。

## 肖像

- 全局设置：`[params]` 下的 `portrait = "images/portrait.jpg"`。
- 单页覆盖：About 页 front matter 写 `portrait: "images/about.jpg"`。
- 查找顺序：页面 bundle 资源 → `assets/`。没有设置或文件不存在时显示空相框。
- 主题会自动缩放为 800px 宽、转换为 WebP，并输出宽高，避免加载时跳动。

如果图片放在 `static/` 而不是 `assets/`，当前主题的 portrait partial 不会查找它；
请放到 `assets/` 或在页面 bundle 中作为资源使用。

## 自动摘要行

About 页正文下方会自动出现若干行，不需要手写链接：

- **Certs 行**：当 `params.certsSection` 指向的 Certs 页面存在时出现。显示认证数量和
  `params.certHighlights` 中的关键词。
- **Resume 行**：当 `params.resumePath` 指向的页面存在时出现。文字优先使用
  `params.resumeLabel`，否则使用 `downloadPdf` 文案。
- **Elsewhere 行**：默认不显示。设置 `params.aboutElsewhereRow = true` 后，会显示
  `params.socialIcons` 里的文字链接以及自动追加的 RSS。

相关站点参数：

```toml
[params]
  aboutHeading = ""                    # 页面没有 heading 时的标题回退
  portrait = "images/portrait.jpg"     # 站点级肖像；About 页可单独覆盖
  certsSection = "certs"
  certHighlights = ["Professional", "Associate", "Foundations"]
  resumePath = "/resume"
  resumeLabel = "查看简历"
  aboutElsewhereRow = false
```

## 社交图标

右栏肖像下方的图标来自 `params.socialIcons`，RSS 会自动追加，不要重复写 RSS：

```toml
[[params.socialIcons]]
  name = "github"
  url = "https://github.com/your-name"

[[params.socialIcons]]
  name = "email"
  url = "mailto:you@example.com"
```

`name` 决定使用哪个内置图标：`email`、`github`、`linkedin`、`rss`、`twitter`、
`youtube` 和 `mastodon`。其他名称会回退为文字标签；`rss` 会自动追加，不要重复填写。

## 示例与注释模板

- 中文：`exampleSite/content/about.zh.md`
- 英文：`exampleSite/content/about.en.md`

两个示例文件的 front matter 都带逐字段注释，可直接复制后替换内容。

## 常见问题

- **看到空相框**：没有设置 `portrait`，或路径不是 `assets/` 下的文件、也不是页面资源。
- **认不出 About 布局**：确认 front matter 有 `layout: about`，或路径真的是 `/about/`。
- **改语言后页面没有切换链接**：确认同时存在 `about.zh.md` 和 `about.en.md`；
  语言切换只列出实际存在的翻译。
