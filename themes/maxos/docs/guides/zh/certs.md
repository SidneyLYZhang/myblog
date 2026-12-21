# Certs（认证）配置

Certs 页面由 `content/certs/` 这个 section 驱动：列表页按颁发机构分组，
每个认证页展示徽章、日期、事实列表、正文和可选的验证按钮。所有字段都是普通
front matter，不需要改模板。

## 最小示例

```yaml
---
title: "Example Professional Certification"
# 手机列表使用的短名称；省略时主题会从标题推导。
shortTitle: "Example Pro"
date: 2026-02-20

certMeta:
  issuer: "Example Foundation"
  badgeImage: "images/badges/example-professional.png"
  earnedDate: "2026-02-20"
  expiryDate: "2029-02-20"
  status: "Active"
  level: "Professional"
  credentialId: "EXAMPLE-PRO-0001"
  credentialUrl: "https://example.com/credentials/EXAMPLE-PRO-0001"
  skills: ["Architecture", "Operations", "Cost management"]
---

这里是认证页正文，可以使用普通 Markdown。
```

中文与英文各写一份：`content/certs/example-professional.zh.md` 和
`content/certs/example-professional.en.md`。`content/certs/_index.zh.md` /
`_index.en.md` 放栏目标题（例如“认证” / “Certifications”）。

## 字段说明

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 列表和详情页显示的全称。 |
| `shortTitle` | 否 | 手机列表的短名称；不写时会从标题末尾的括号缩写或标题本身推导。 |
| `date` | 建议 | 内容日期，也是页面日期。`earnedDate` 省略时，列表和详情页的日期显示回退到它；但分组排序仍读取 `earnedDate`，建议每项都写明。 |
| `certMeta.issuer` | 是（用于分组） | 颁发机构。列表按它分组，详情页同时用作 kicker 和事实行。 |
| `certMeta.badgeImage` | 否 | 徽章图片。写 `assets/` 下的路径或远程 URL；找不到时显示占位方块。 |
| `certMeta.earnedDate` | 否 | 获得日期（`YYYY-MM-DD`）。省略时，显示的日期回退到页面 `date`，但排序不会使用该回退值。 |
| `certMeta.expiryDate` | 否 | 到期日期（`YYYY-MM-DD`）；省略时不显示“有效期至”。 |
| `certMeta.status` | 否 | 建议保留规范英文值 `Active` / `Expired`。`Active` 会高亮；`Active` / `Expired` 会按界面语言显示，其他值原样显示；省略时显示本地化的“Active”且不高亮。 |
| `certMeta.level` | 否 | 等级/级别，自由文本，显示在详情页标题下方的元信息行。 |
| `certMeta.credentialId` | 否 | 凭证编号，显示在事实列表中。 |
| `certMeta.credentialUrl` | 否 | 验证链接。设置后详情页会同时显示“验证凭证”和“全部认证”按钮。 |
| `certMeta.skills` | 否 | 技能列表，事实列表中以逗号连接显示。 |

正文（`---` 之后的部分）就是 Markdown，可以写课程内容、准备过程、收获等。
事实列表、徽章和按钮均由 `certMeta` 自动生成。

## 列表、排序与 About

- 列表页按 `issuer` 分组；组与组之间按该组最新 `earnedDate` 倒序排列，
  组内按 `earnedDate` 倒序。排序始终只读取 `certMeta.earnedDate`，不会使用
  `date` 的回退值。
- About 页在存在 Certs 页面时会自动生成认证行，显示认证数量与
  `params.certHighlights` 中的关键词。相关站点参数：
  - `params.certsSection`：Certs section 名，默认 `certs`；About 页用它查找栏目
    并统计认证数量。改名时同步修改这个参数，并在 section 的 `_index` 写
    `type: certs` 和 `cascade: { type: certs }`（或给每个认证子页单独写
    `type: certs`），让列表和详情继续使用认证布局。
  - `params.certsKicker`：列表页 kicker 后面的说明文字。
  - `params.certHighlights`：About 行里显示的关键词列表。
- 如果不想在 About 显示认证行，删除/改名 Certs 页面即可。

## 界面文案

Certs 页面的“颁发机构”“获得日期”“有效期至”“凭证编号”“状态”“技能”等标签来自
`i18n/en.toml` 与 `i18n/zh.toml`（键名 `certIssuer`、`certEarned` 等）。新增语言时
复制一份 `i18n/en.toml` 并保持键名一致。

## 可复制的注释模板

示例站中的三个认证页在 front matter 里逐字段写了注释，中英文版本都可直接作为模板：

- `exampleSite/content/certs/example-associate.zh.md`
- `exampleSite/content/certs/example-foundations.zh.md`
- `exampleSite/content/certs/example-professional.zh.md`

对应的 `.en.md` 文件带有同一组注释的英文版本。

## 双语建议

- 证书的 `title`、`shortTitle`、`issuer`、`level`、`skills` 可以按语言翻译；
  `status` 保持 `Active` / `Expired` 这类规范值，主题据此判断高亮。
- 徽章图片、凭证编号和验证链接通常两种语言共用。
- 日期字段保持 `YYYY-MM-DD` 字符串，避免不同解析格式。
