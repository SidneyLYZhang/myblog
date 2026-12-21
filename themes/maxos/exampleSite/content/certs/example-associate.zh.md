---
# 列表与详情页显示的全称。
title: "示例助理级认证"
# 手机端列表使用的短名称；可省略。省略时主题会从标题末尾的括号缩写推导，
# 或去掉厂商标识后取标题。
shortTitle: "示例助理"
# 内容日期；证书本身的获得日期见下方 certMeta.earnedDate。
date: 2025-09-08
# 证书结构化信息。除 issuer 外均可省略；省略后对应内容一般不会渲染
#（earnedDate 与 status 有回退值）。
certMeta:
  # 颁发机构：列表页按它分组，详情页显示为小标题和事实行；必填。
  issuer: "示例基金会"
  # 徽章图片：assets/ 下的路径或远程 URL；可省略，省略或解析失败时显示占位方块。
  badgeImage: "images/badges/example-associate.png"
  # 获得日期（YYYY-MM-DD）；可省略，省略时回退到页面 date。
  earnedDate: "2025-09-08"
  # 到期日期（YYYY-MM-DD）；可省略。本例未设置，因此不显示“有效期至”行。
  # 状态：Active 会高亮；Active / Expired 会按界面语言显示，其他值原样显示；
  # 省略时显示本地化的 Active 文案（不高亮）。建议保留 Active / Expired 等英文规范值。
  status: "Active"
  # 等级：自由文本，显示在详情页标题下方的元信息行；可省略。
  level: "助理级"
  # 凭证编号：显示在详情页事实列表中；可省略。
  credentialId: "EXAMPLE-ASC-0042"
  # 验证链接：可省略；设置后会同时显示验证按钮和“全部认证”按钮。
  credentialUrl: "https://example.com/credentials/EXAMPLE-ASC-0042"
  # 技能列表：详情页以逗号连接显示；可省略。
  skills: ["部署", "监控", "故障排查"]
---

这项认证没有 `expiryDate`，所以“有效期至”一行直接不显示。事实清单中的大部分
字段都是可选的：省略某个字段，对应的行就会消失。
