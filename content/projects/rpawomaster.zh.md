---
title: "RPaWoMaster"
description: "用 Rust 手搓的命令行密码管理器。"
date: 2025-07-12
projectMeta:
  status: "Active"
  stack: ["Rust", "CLI", "Security"]
  coverImage: "images/posts/passwords_manager/chris-abney-ugQb6PFLPWI-unsplash.jpg"
  links:
    - label: "GitHub"
      url: "https://github.com/SidneyLYZhang/rpawomaster"
    - label: "实现笔记"
      url: "https://lyzhang.me/passwords_manager/"
---

在保密要求严格、不能使用联网密码管理器的环境里，为了让自己和同事能安全地管理密码，我用 Rust 写了这个命令行工具。

它把密码生成、本地加密存储、主密码与一次性验证码隔离等能力集中在一个可执行文件里。设计取舍和实现过程记录在《手搓密码管理器》一文中。
