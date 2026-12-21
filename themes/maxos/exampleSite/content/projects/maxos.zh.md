---
# 项目卡片标题。
title: "maxos 主题"
# 一句话简介，显示在卡片和详情页。
description: "一个极简、深色优先、可自托管的中英双语 Hugo 主题，也是这个站点本身。"
# 列表按日期倒序；卡片会显示这个日期。
date: 2026-05-04
# projectMeta 常用字段：
#   status: Active / WIP / Archived，其他值原样显示
#   stack: 技术栈数组，卡片里用 · 连接
#   coverImage: assets/ 下的封面图路径
#   links: [{label, url}]；没有正文时卡片直接打开第一项
projectMeta:
  status: "Active"
  stack: ["Hugo", "JavaScript", "CSS"]
  coverImage: "images/projects/maxos-theme.jpg"
  links:
    - label: "GitHub"
      url: "https://github.com/SidneyLYZhang/maxos"
    - label: "演示站点"
      url: "https://sidneylzhang.github.io/maxos/"
---

maxos 是我从 nuno fork 后重新整理的个人站点主题。首页保留打字机式报头、
编号文章卡片和一套克制的配色系统，同时补上了中文排版、双语内容、
KaTeX 公式、AI 摘要、点击加载的媒体嵌入、项目展示与照片画廊。

它坚持“自托管优先”：字体、数学渲染、灯箱代码都随站点发布，普通页面不产生
第三方请求；YouTube、Bilibili 和 QQ 音乐要在读者点击之后才会加载。
