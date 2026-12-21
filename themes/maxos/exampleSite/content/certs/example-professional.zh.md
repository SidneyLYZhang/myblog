---
# 列表与详情页显示的全称。
title: "示例专业级认证"
# 手机端列表使用的短名称；可省略。
shortTitle: "示例专业"
# 内容日期；证书本身的获得日期见下方 certMeta.earnedDate。
date: 2026-02-20
# 证书结构化信息。除 issuer 外均可省略。
certMeta:
  # 颁发机构：列表页按它分组，详情页显示为小标题和事实行；必填。
  issuer: "示例基金会"
  # 徽章图片：assets/ 下的路径或远程 URL；可省略。
  badgeImage: "images/badges/example-professional.png"
  # 获得日期（YYYY-MM-DD）；可省略，省略时回退到页面 date。
  earnedDate: "2026-02-20"
  # 到期日期（YYYY-MM-DD）；可省略。本例已设置，因此会显示“有效期至”行。
  expiryDate: "2029-02-20"
  # 状态：Active 会高亮；Active / Expired 会按界面语言显示，其他值原样显示；
  # 省略时显示本地化的 Active 文案（不高亮）。建议保留 Active / Expired 等英文规范值。
  status: "Active"
  # 等级：自由文本，显示在详情页标题下方的元信息行；可省略。
  level: "专业级"
  # 凭证编号：显示在详情页事实列表中；可省略。
  credentialId: "EXAMPLE-PRO-0001"
  # 验证链接：可省略；设置后会同时显示验证按钮和“全部认证”按钮。
  credentialUrl: "https://example.com/credentials/EXAMPLE-PRO-0001"
  # 技能列表：详情页以逗号连接显示；可省略。
  skills: ["架构", "运维", "成本管理"]
---

认证页面的正文就是普通 Markdown，这里适合写这项认证对你意味着什么，而不是
复述考试大纲。

本页其余内容——颁发机构小标题、徽章、日期、事实列表和验证按钮——都来自
front matter 中的 `certMeta` 块。
