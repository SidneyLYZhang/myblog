---
# 页面标题。
title: "关于"
# 使用 About 布局：左栏为正文与摘要行，右栏为肖像和社交图标。
layout: about
# 标题按 HTML 渲染：用多个 about__title-part span 分段（accent 类突出其中一段），
# 宽屏时分行堆叠、手机端重排成一句话，不要用 <br>；未设置时回退到 params.aboutHeading。
heading: '<span class="about__title-part">极简。</span> <span class="about__title-part">快速。</span> <span class="about__title-part accent">属于你。</span>'
# 可选：在本页设置 portrait 覆盖站点 params.portrait；先按页面资源查找，再到
# assets/ 中查找，两者都未设置时显示空相框。
---

这是 About 布局。左栏放置正文和几行摘要条目，右栏放置肖像和一排社交图标。

示例站故意没有设置 `params.portrait`，所以右侧看到的是空相框。可以把它指向
`assets/` 下的图片（页面资源同样可用），也可以在本页 front matter 中设置
`portrait` 来覆盖站点值。主题会把图片缩放为 800px 宽、转换为 WebP，并输出真实的
宽度和高度，避免加载时页面跳动。

上方标题来自本页 front matter 的 `heading`；未设置时依次回退到站点参数
`params.aboutHeading` 和带强调色句点的页面标题。各部分使用独立的 span，而不是在
一行里写 `<br>`：在宽屏上它们分行堆叠，在手机端重排成一句话。`<br>` 做不到这
两点。

下方条目链接到认证栏目和简历页面。只有对应页面存在时条目才会出现，因此没有认证
栏目页的站点不会显示空的“认证”行。

肖像下方的社交图标来自站点配置里的 `params.socialIcons`（例如 `hugo.toml`）。
RSS 会自动追加，不要在列表中重复填写。
