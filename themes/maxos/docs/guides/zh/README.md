# maxos 配置指南

maxos 需要 Hugo **0.169.0 或更新版本**。示例站可以直接构建：

```sh
cd exampleSite
hugo server --themesDir ../..
```

## 从这里开始

- [Certs 认证页配置](certs.md)：`certMeta` 的全部字段、排序规则、About 认证行。
- [About 关于页配置](about.md)：`heading`、肖像、自动摘要行、社交图标。
- [内容与功能](features.md)：主题功能总览——多语言、首页与外观、配色、导航与页脚、
  中文字体、数学公式、代码块与正文元素、媒体嵌入、归档与搜索、阅读体验、AI 摘要与
  阅读时间、简历、评论、项目、阅读分享、照片画廊、SEO 与输出，以及改名迁移和构建验证。

示例站的页面本身就是可复制的模板：

- `exampleSite/content/certs/example-associate.zh.md`
- `exampleSite/content/about.zh.md`
- `exampleSite/content/books/the-pragmatic-shelf.zh.md`
- `exampleSite/content/projects/maxos.zh.md`
- `exampleSite/content/gallery/city-lights/index.zh.md`

这些文件的 front matter 都带中文注释。英文模板在对应的 `.en.md` 文件中。

首页与简历的数据模板在 `exampleSite/data/zh/quotes.yaml` 和
`exampleSite/data/zh/resume.yaml`；`exampleSite/content/search.zh.md` 与
`exampleSite/content/archives.zh.md` 分别是对应的页面模板。

AI 摘要 CLI 的完整参数与退出码见仓库根目录的
[`tools/README.md`](../../../tools/README.md)。它是独立工具，不参与 Hugo 构建。

设计取舍（为什么自托管、为什么点击加载、为什么采用内容驱动与双语结构、为什么彻底
改名）记录在 `docs/adr/`，词汇表见 `CONTEXT.md`。

[English version](../en/README.md)
