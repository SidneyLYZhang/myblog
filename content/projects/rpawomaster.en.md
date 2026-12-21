---
title: "RPaWoMaster"
description: "A command-line password manager hand-rolled in Rust."
date: 2025-07-12
projectMeta:
  status: "Active"
  stack: ["Rust", "CLI", "Security"]
  coverImage: "images/posts/passwords_manager/chris-abney-ugQb6PFLPWI-unsplash.jpg"
  links:
    - label: "GitHub"
      url: "https://github.com/SidneyLYZhang/rpawomaster"
    - label: "Write-up"
      url: "https://lyzhang.me/en/passwords_manager/"
---

In a workplace with strict confidentiality rules and no room for network-connected password managers, I wrote this command-line tool in Rust so that my colleagues and I could still manage passwords safely.

It brings password generation, local encrypted storage, and separation of the master password from one-time codes into a single executable. The trade-offs and implementation are documented in “Hand-Rolled Password Manager”.
