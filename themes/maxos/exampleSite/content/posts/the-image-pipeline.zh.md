---
title: "图片处理管线"
description: "每张图片都会在构建时转换、限制尺寸并测量宽高。这是让页面保持轻量的最大功臣。"
date: 2026-03-02T09:00:00Z
lastmod: 2026-05-20T09:00:00Z
categories: ["Performance"]
series: ["Getting to know maxos"]
seriesOrder: 3
seriesGroup: "Performance"
tags: ["Performance", "Images", "Hugo"]
cover:
  image: "images/example-figure.png"
summary: "文章里的每张图片都会在构建时被自动处理：转换为 WebP、限制宽度、测量真实宽高并启用懒加载。本文逐一介绍这条图片管线能处理哪些输入、远程图片如何抓取，以及图注短代码为何也走同一条路径。"
---

主题为性能所做的一切当中，图片处理管线功劳最大。早期测试中有一篇文章，从
2.5 MB、加载耗时 12.9 秒，降到了 118 KB、533 毫秒；除了图片的处理方式，其他什么都
没改。

## 一张图片会经历什么

写一个普通的 Markdown 图片语法，渲染钩子（render hook）就会拦截它：

```markdown
![A build-time processed image](images/example-figure.png)
```

![一张在构建时处理过的图片](images/example-figure.png)

Goldmark 原本只会输出一个指向原始文件的裸 `<img>`，既没有尺寸信息，也不带懒加载。
主题的做法是：

1. 在 `assets/` 下解析路径。
2. 转换为质量 82 的 WebP。
3. 将宽度上限设为 1360px——正好是 680px 阅读栏的两倍。
4. 输出真实的 `width` 和 `height`，这样图片陆续加载时页面也不会跳动。
5. 添加 `loading="lazy"`，除非调用方要求 `eager`。

## 处理的情形

| 输入 | 处理方式 |
|---|---|
| 本地位图 | 转换为 WebP、限制尺寸并测量宽高 |
| 远程 URL | 在构建时抓取，然后按本地文件处理 |
| SVG | 原样透传——无需栅格化 |
| 动图 GIF | 原样透传——Hugo 会把它压成第一帧 |
| 本就足够小的 WebP | 保持原样，不重新编码 |
| 文件缺失 | 按原路径链接，并给出构建警告 |

最后一行比看起来更重要。一个会因为图片路径里打错一个字就直接报错的主题，会在最
糟糕的时刻让你的整个构建失败。

{{< callout type="warning" >}}
资源路径区分大小写，macOS 上也不例外：本地构建会顺利找到 `Photo.JPG`，而 CI 上找不到。构建警告里会写明无法解析的路径——请务必读一下。
{{< /callout >}}

## 远程图片

远程 URL 会在构建时拉取进来，而不是直接外链引用：

```markdown
![A badge](https://example.com/badge.png)
```

这样文章在阅读时就不依赖别人的主机、CDN 或速率限制。如果抓取失败，主题会给出警告
并退回直接外链的方式；这能让构建保持通过，但值得修掉。

{{< callout type="tip" >}}
认证徽章和书籍封面走的都是同一条路径，所以 `certMeta.badgeImage` 和 `bookMeta.coverImage` 可以放心接受本地路径或远程 URL。
{{< /callout >}}

## 图注

需要图注时，请使用短代码，而不是 Markdown 语法。它同样走这条管线：

```
{{</* figure src="images/example-figure.png" alt="A diagram"
      caption="Everything above happens at build time." */>}}
```

{{< figure src="images/example-figure.png" alt="一张示意图" caption="上面这些都在构建时完成一次，而不是在每个访客的浏览器里重复一遍。" >}}
