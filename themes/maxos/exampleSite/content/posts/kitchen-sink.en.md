---
title: "Kitchen Sink: A Tour of Prose Elements"
description: "A one-page tour of prose styles maxos provides: callouts, blockquotes, code, tables, lists, math and media embeds."
date: 2026-01-15T09:00:00.000Z
categories: ["Homelab"]
tags: ["Homelab", "Kubernetes", "Networking"]
summary: "This sample post reads like an ordinary article and brings together a range of prose styles maxos provides: callouts, blockquotes, code, tables, lists, footnotes, math and click-to-load media embeds. The pipeline failure is invented, but the Markdown and shortcode examples are ready to use in your own posts."
---

Just past midnight, the automation pipeline went down again. For several days it
had failed at the same hour: as soon as network load rose, the pipeline stopped
in its tracks. This time, the diagnosis finally pointed to the root cause.

## The symptom

Whenever the pipeline pulled a large image, the node went straight to `NotReady`
instead of slowing down gradually.

```bash
kubectl get nodes
NAME       STATUS     ROLES           AGE   VERSION
homelab    NotReady   control-plane   212d  v1.31.2
```

> The bottleneck rarely appears where you expect it. It is usually the least
> conspicuous and cheapest link in the chain.
>
> — a note to future me

## Finding the bottleneck

I started with the most obvious suspects — CPU, memory and disk — and found
nothing wrong. Then I checked the network, and the numbers stopped adding up.

The three callouts below demonstrate the `note`, `tip` and `warning` types in
turn:

{{< callout type="tip" >}}
Check the negotiated LAN link speed at every hop, not just at the switch.

Range extenders and cheap routers often cap their wired ports at 100 Mbps, even
when Wi-Fi is faster.
{{< /callout >}}

{{< callout type="warning" >}}
Before setting a port's speed manually, make sure both ends of the link support
the same configuration.

Forcing the setting on only one end can take the link down instead of making
it faster.
{{< /callout >}}

{{< callout type="note" >}}
The failure appeared only when pulling a large image; other traffic on the LAN
was unaffected.
{{< /callout >}}

### Callout syntax

The `callout` shortcode supports `note`, `tip` and `warning` for neutral asides,
advice and warnings respectively. Here is the Markdown behind the three callouts
above:

```markdown
{{</* callout type="tip" */>}}
Check the negotiated LAN link speed at every hop, not just at the switch.

Range extenders and cheap routers often cap their wired ports at 100 Mbps,
even when Wi-Fi is faster.
{{</* /callout */>}}

{{</* callout type="warning" */>}}
Before setting a port's speed manually, make sure both ends of the link support
the same configuration.

Forcing the setting on only one end can take the link down instead of making
it faster.
{{</* /callout */>}}

{{</* callout type="note" */>}}
The failure appeared only when pulling a large image; other traffic on the LAN
was unaffected.
{{</* /callout */>}}
```

### Code blocks

Label a code fence with a language to enable syntax highlighting, a language label and a copy button. This YAML continues the image-pull scenario:

```yaml
# Continuing the image-pull scenario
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

Without a language, the block keeps its monospace layout and copy button, but the label falls back to “code”.

### Inline elements and lists

Inline formatting includes a [link to the archive]({{< relref "/archives" >}}),
`inline code`, **bold text** and *italic text*.

- Both ends of each Ethernet link must use the same speed and duplex mode, and
  the cable has to support that speed.
- Each link along a path can run at a different speed, so check every hop.
- Wired ports on extenders and cheap routers are the easiest weak link to
  overlook.

1. Start with the most suspicious link and check the negotiated speed at every
   hop.
2. After fixing a link, retest the whole path and write down the result.

A link-by-link check showed where the 100 Mbps bottlenecks were:

| Component | Rated | Actual |
|---|---|---|
| Switch | 1 Gbps | 1 Gbps |
| Extender LAN port | 1 Gbps | 100 Mbps |
| NIC | 1 Gbps | 100 Mbps |

## What I learned

Start by measuring the unglamorous parts.

## Math

Inline math such as $E = mc^2$ can sit directly in the text; display math gets a
paragraph of its own:

$$
\int_{-\infty}^{\infty} e^{-x^2}\,\dd x = \sqrt{\pi}
$$

You can also use `\(...\)` for inline math and `\[...\]` for display math.
Here is an inline example: \(e^{i\pi} + 1 = 0\). Display math looks like this:

\[
\RR^n \text{ is a vector space for } n \ge 1.
\]

The `\RR` and `\dd` macros used here are defined in the site's `data/katex.yaml`.

## Media embeds

maxos provides dedicated shortcodes for YouTube, Bilibili and QQ Music, plus a
generic `iframe` shortcode for other embeddable platforms. The three dedicated
shortcodes use `id` to identify the video or song, and `title` supplies the
accessible name. YouTube, Bilibili and generic iframe placeholders also display
it, while the QQ Music bar hides the visible title. The `iframe` shortcode takes
an HTTPS URL in `src`.

An embed starts as a placeholder card and loads its player only after a reader
clicks the button, so opening this page sends no request to the video or music
platforms. Setting `direct="true"` skips the placeholder and renders the iframe
directly, although it still uses lazy loading.

Here is the Markdown:

```markdown
{{</* youtube id="M7lc1UVf-VE" title="Inside the YouTube IFrame Player API" */>}}
{{</* bilibili id="BV1GJ411x7h7" title="A Bilibili video" */>}}
{{</* qqmusic id="127570280" title="A QQ Music track" */>}}
{{</* iframe src="https://example.com/embed" title="Embedded page" ratio="16 / 9" */>}}
```

The first three embeds render below; the `iframe` line only shows the generic
syntax, so replace its URL with an HTTPS address that can actually be embedded:

{{< youtube id="M7lc1UVf-VE" title="Inside the YouTube IFrame Player API" >}}

{{< bilibili id="BV1GJ411x7h7" title="A Bilibili video" >}}

{{< qqmusic id="127570280" title="A QQ Music track" >}}

## Footnotes

[Goldmark](https://github.com/yuin/goldmark) renders footnotes, and the theme
styles them: references appear as accent-coloured superscripts[^1], and notes
are collected below a rule at the end of the post. Jumping to a note highlights
it, so you can tell which one you have reached[^2].

[^1]: The reference and the note link to each other, so readers can return
    without scrolling.
[^2]: A second note, to show the list numbering and spacing between items.
