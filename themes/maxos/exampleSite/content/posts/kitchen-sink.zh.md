---
title: "正文元素综合示例"
description: "用一页展示 maxos 的各类正文样式：callout、引用块、代码、表格、列表、公式和媒体嵌入。"
date: 2026-01-15T09:00:00.000Z
categories: ["Homelab"]
tags: ["Homelab", "Kubernetes", "Networking"]
summary: "这篇综合示例读起来就是一篇普通的文章，集中展示 maxos 的各类正文样式：callout、引用块、代码、表格、列表、脚注、公式和点击加载的媒体嵌入。文中的流水线故障纯属虚构，但 Markdown 与短代码的写法都可以直接用于自己的文章。"
---

刚过午夜，自动化流水线又一次中断了。几天来，故障总在同一时间出现：网络负载一升高，流水线就跟着停摆。这次，诊断结果终于锁定了根因。

## 症状

每次流水线拉取体积较大的镜像，节点都会直接进入 `NotReady`，而不是逐渐变慢。

```bash
kubectl get nodes
NAME       STATUS     ROLES           AGE   VERSION
homelab    NotReady   control-plane   212d  v1.31.2
```

> 瓶颈很少出现在你以为的地方；它常常是整条链路上最不起眼、也最便宜的那一环。
>
> — 写给未来的自己

## 找到瓶颈

我先排查了最可疑的 CPU、内存和磁盘，结果都正常。接着检查网络，数据却对不上了。

下面用三个 callout 分别演示 `note`、`tip` 和 `warning` 三种类型：

{{< callout type="tip" >}}
逐跳检查 LAN 口的协商速率，不要只盯着交换机。

扩展器和廉价路由器常常把有线网口限制在 100 Mbps，即使 Wi-Fi 更快。
{{< /callout >}}

{{< callout type="warning" >}}
手动设置端口速率前，先确认链路两端都支持相同的配置。

只改一端可能让链路断开，而不是变得更快。
{{< /callout >}}

{{< callout type="note" >}}
这次故障只在拉取大镜像时出现，访问其他内网服务一直正常。
{{< /callout >}}

### Callout 写法

`callout` 短代码支持 `note`、`tip` 和 `warning` 三种类型，分别用于补充说明、建议和警告。上面三个提示块对应的 Markdown 写法如下：

```markdown
{{</* callout type="tip" */>}}
逐跳检查 LAN 口的协商速率，不要只盯着交换机。

扩展器和廉价路由器常常把有线网口限制在 100 Mbps，即使 Wi-Fi 更快。
{{</* /callout */>}}

{{</* callout type="warning" */>}}
手动设置端口速率前，先确认链路两端都支持相同的配置。

只改一端可能让链路断开，而不是变得更快。
{{</* /callout */>}}

{{</* callout type="note" */>}}
这次故障只在拉取大镜像时出现，访问其他内网服务一直正常。
{{</* /callout */>}}
```

### 代码块

在代码围栏的开头标注语言，代码块就会启用语法高亮，并在顶部显示语言标签和复制按钮。下面这段 YAML 延续了前面的镜像拉取场景：

```yaml
# 延续前面的镜像拉取场景
apiVersion: v1
kind: Pod
metadata:
  name: "image-puller"
spec:
  nodeName: homelab
  containers:
    - name: worker
      image: "registry.example.com/build:latest"
```

不标注语言时，代码块仍保留等宽排版和复制按钮，但顶部标签会回退为“代码”。

### 行内元素与列表

常见的行内格式包括[归档页链接]({{< relref "/archives" >}})、`inline code`、**粗体文字**和*斜体文字*。

- 每一段以太网链路的两端必须运行在相同的速率和双工模式，线缆也要支持该速率。
- 整条路径上的各段链路可以运行在不同速率，因此要逐跳核对。
- 扩展器和廉价路由器的有线网口，是最容易被忽略的低速环节。

1. 从最可疑的环节开始，逐跳核对链路速率。
2. 每修好一处就复测整条链路，并记录结果。

逐项核对后，问题落在几个只有 100 Mbps 的环节上：

| 组件 | 标称速率 | 实际速率 |
|---|---|---|
| 交换机 | 1 Gbps | 1 Gbps |
| 扩展器网口 | 1 Gbps | 100 Mbps |
| 网卡 | 1 Gbps | 100 Mbps |

## 我学到了什么

先测清楚那些不起眼的基础项。

## 数学公式

行内公式可以直接写进正文，例如 $E = mc^2$；块级公式则单独成段：

$$
\int_{-\infty}^{\infty} e^{-x^2}\,\dd x = \sqrt{\pi}
$$

也可以使用 `\(...\)` 写行内公式，或用 `\[...\]` 写块级公式。行内公式如 \(e^{i\pi} + 1 = 0\)，块级公式如下：

\[
\RR^n \text{ is a vector space for } n \ge 1.
\]

示例站在 `data/katex.yaml` 中定义了 `\RR` 和 `\dd` 两个自定义宏。

## 媒体嵌入

maxos 为 YouTube、Bilibili 和 QQ 音乐提供了专用短代码，其他支持 iframe 的平台可以使用通用的 `iframe` 短代码。三个专用短代码用 `id` 指定视频或歌曲，`title` 提供无障碍名称；YouTube、Bilibili 和通用 iframe 的占位卡也会显示它，QQ 音乐的占位条则不显示可见标题。`iframe` 通过 `src` 接收 HTTPS 地址。

媒体嵌入默认先显示为占位卡片，读者点击其中的按钮后才加载对应平台的播放器，因此打开本页不会向视频或音乐平台发起请求。设置 `direct="true"` 可以跳过占位层，直接输出 iframe，但仍采用懒加载。

Markdown 写法如下：

```markdown
{{</* youtube id="M7lc1UVf-VE" title="YouTube IFrame 播放器 API 简介" */>}}
{{</* bilibili id="BV1GJ411x7h7" title="一个 Bilibili 视频" */>}}
{{</* qqmusic id="127570280" title="一首 QQ 音乐单曲" */>}}
{{</* iframe src="https://example.com/embed" title="嵌入页面" ratio="16 / 9" */>}}
```

前三个嵌入的渲染效果如下；`iframe` 那一行仅演示通用写法，实际使用时请换成可嵌入的 HTTPS 地址：

{{< youtube id="M7lc1UVf-VE" title="YouTube IFrame 播放器 API 简介" >}}

{{< bilibili id="BV1GJ411x7h7" title="一个 Bilibili 视频" >}}

{{< qqmusic id="127570280" title="一首 QQ 音乐单曲" >}}

## 脚注

[Goldmark](https://github.com/yuin/goldmark) 负责渲染脚注，主题也为其配好了样式：正文里的引用标记是强调色上标[^1]，注释则集中排在文章末尾的分隔线后。点击引用标记跳转到对应注释时，目标会高亮显示，方便定位[^2]。

[^1]: 引用标记和注释可以互相跳转，读者不必滚动就能回到原来的位置。
[^2]: 第二条注释，用来展示编号和条目间距。
