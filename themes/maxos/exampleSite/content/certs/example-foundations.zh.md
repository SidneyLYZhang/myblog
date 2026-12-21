---
# 列表与详情页显示的全称。
title: "示例基础级认证"
# 手机端列表使用的短名称；可省略。
shortTitle: "示例基础"
# 内容日期；证书本身的获得日期见下方 certMeta.earnedDate。
date: 2024-06-11
# 证书结构化信息。除 issuer 外均可省略。
certMeta:
  # 颁发机构：列表页按它分组，详情页显示为小标题和事实行；必填。
  issuer: "另一家颁发机构"
  # 徽章图片：assets/ 下的路径或远程 URL；可省略。
  badgeImage: "images/badges/example-foundations.png"
  # 获得日期（YYYY-MM-DD）；可省略，省略时回退到页面 date。
  earnedDate: "2024-06-11"
  # 到期日期（YYYY-MM-DD）；可省略。本例已设置，因此会显示“有效期至”行。
  expiryDate: "2027-06-11"
  # 状态：Active 会高亮；Active / Expired 会按界面语言显示，其他值原样显示；
  # 省略时显示本地化的 Active 文案（不高亮）。建议保留 Active / Expired 等英文规范值。
  status: "Expired"
  # 等级：自由文本，显示在详情页标题下方的元信息行；可省略。
  level: "基础级"
  # 凭证编号：显示在详情页事实列表中；可省略。
  credentialId: "ANOTHER-FND-1138"
  # 验证链接：可省略。本例未设置，因此不显示验证按钮和“全部认证”按钮。
  # 技能列表：详情页以逗号连接显示；可省略。
  skills: ["基础知识"]
---

第二家颁发机构，让列表页有两组内容可以排序。颁发机构按各自最新的凭证排序，
因此你正在考取的认证会排在已经走过的认证之上。

这项凭证还标记为 `Expired`，并且没有 `credentialUrl`，所以它没有强调色的
状态标签，也不显示验证按钮。
