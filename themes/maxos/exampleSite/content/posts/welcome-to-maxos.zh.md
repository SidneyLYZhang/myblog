---
title: "欢迎来到 maxos"
description: "这个主题是什么、它刻意省去了什么，以及如何用大约十分钟让网站用上它。"
date: 2026-05-04T09:00:00Z
categories: ["Design"]
series: ["Getting to know maxos"]
seriesOrder: 1
seriesGroup: "Design"
tags: ["Hugo", "Design", "Getting started"]
summary: "maxos 是一个为写作者打造的 Hugo 主题：只有一种字体、四套配色和一个强调色，不发起任何第三方请求。本文主要介绍值得了解的各类功能、主题刻意省略掉的部分，以及如何在大约十分钟内让网站顺利跑起来。"
---

maxos 是一个为写作者打造的 Hugo 主题。它只有一种字体、四套配色、一个强调色，
完全没有任何第三方请求。你现在看到的首页就是它的全部设计主张：一个会逐字打出的页眉、
一列带编号的卡片，除此之外再没有别的东西来争抢注意力。

## 你会得到什么

值得了解的部分，大致按你会用到的频率排列：

- **文章**，可选的目录会跟随你的滚动位置。
- **⌘K 搜索**，覆盖每篇文章的标题、描述和标签——第一次按键时才获取，绝不在首次绘制时加载。
- **两个独立开关**：浅色/深色，以及暖棕或深绿底色。这就是四套配色，两种选择都会被记住。
- **认证区**和**书架**，如果你需要的话。不创建对应的内容目录，这些页面就根本不存在。
- **一份简历**，由 `data/resume.yaml` 渲染，而不是手写 HTML。

## 它刻意省去的东西

文章页面上不显示封面图。作者署名处没有头像。没有相关文章区块，没有社交分享按钮，没有
评论系统，没有统计分析。这些功能每一项都经过了考虑，最后被舍弃，因为每一项都是
你并不需要的请求，也是替读者做了一个他并未要求的决定。

{{< callout type="note" >}}
分享到 LinkedIn 或 WhatsApp 的链接仍然需要预览图，所以主题会用文章的 `cover` 生成 `og:image`，尽管它从不在页面上渲染封面。
{{< /callout >}}

> 你新增的每一个功能，都是别人不得不略过的东西。
>
> ——整份设计纲要，大概就是这样

## 快速开始

把主题放进 `themes/maxos/`，然后在配置里指向它：

```yaml
theme: maxos
outputs:
  home: [HTML, RSS, JSON]   # JSON is the search index — the theme needs it
markup:
  tableOfContents: { startLevel: 2, endLevel: 3 }
  highlight: { noClasses: false }
```

这是最低配置。`params` 下的所有内容都是可选的；全部省略，你就会得到设计的默认值。

{{< callout type="tip" >}}
从 `exampleSite/hugo.toml` 开始。它列出了主题会读取的每一个参数，并在旁边用注释写明了默认值。
{{< /callout >}}

## 让它成为你的

三处改动就能覆盖大部分需求。把 `params.masthead` 设成你自己的标题。创建
`data/quotes.yaml` 来替换那些逐字打出的句子。用 `params.accent` 挑选强调色。之后
你就只是在写 Markdown 了，而这正是重点。
