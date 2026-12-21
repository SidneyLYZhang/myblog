---
title: "Combining Arch Linux with Suckless"
description: "Getting Arch Linux to use Suckless software..."
date: 2020-09-24T10:35:21+08:00
lastmod: 2020-09-24T17:35:21+08:00
draft: false
categories: ["Notes"]
tags: ["Arch Linux", "Suckless", "dwm", "Linux"]
summary: "Because the old machine's memory and CPU are extremely limited, the author decided to switch to dwm and other Suckless tools on Arch Linux. The post records the workflow for these tools, from obtaining the source code to compiling and configuring them, as well as the trade-offs of a minimalist desktop."
---

### Motivation

[Suckless.org](http://Suckless.org) offers a product I never quite dared to try before. But under all sorts of pressure, I really had no choice but to give it a try (for example, a desktop with 2G of memory and a 1.8G dual-core CPU… and I rolled-update my way to a system crash…).

I've said before that life is short, so use Arch Linux… Therefore, even if I reinstall, it's still Arch… This time I just have to not roll-update it to death… Of course, further reducing system requirements is also very necessary, so I'll use dwm, which consumes the least resources.

In my home folder, I added an apps folder (`mkdir ~/apps`) to centrally manage software that doesn't come from yay or pacman.

That way I could begin downloading and installing the Suckless software.

The basic steps are the same for all Suckless software, and I wouldn't really recommend downloading a packaged source archive for the following steps; instead, use git to clone the code, which also lets you pull newer versions more quickly whenever needed for later processing:

1. Clone the git repository (`git clone repository`)
2. Apply patches (`patch *.diff`)
3. Resolve patch conflicts (`vim -O * *.rej`)
4. Compile and install (`sudo make clean install`)

### DWM

For [DWM](https://dwm.suckless.org/), the repository to clone is this:

```bash
$ git clone https://git.suckless.org/dwm
```

Then you have to choose the patches you need. DWM really has quite a few patches: [patches](https://dwm.suckless.org/patches/). As for my

******

#### Appendix 1: My Arch Linux Software List

**Basic Software**

- dwm: window manager. Very, very lightweight—really great!
- dmenu: command-driven menu, lightweight and handy.
- sddm: login manager, widely adaptable, and lightweight and very pleasant to use~
- st: a great terminal emulator. You can tailor it well to your own needs and eventually get it looking just the way that suits you.
- yay: an installer/manager for AUR software; very handy.
- python: an essential work tool.
- zsh & oh-my-zsh: the terminal and its appearance. I like zsh far more than the others.
- speedcruch: a super-powerful calculator.

**Editing Software**

- wps-office: fairly usable; much prettier than other open-source office suites, and much better at supporting Microsoft files.
- vim: a text and code editor. With some configurations I consider good, it's quite pleasant to use. Remember to install gvim to support more features.

**Documentation Tools**

- texlive: the LaTeX compiler.
- pandoc: a converter for all sorts of document formats—very important, I must say.

**Input Methods**

- fcitx5: so much better to use than the old version of fcitx!

**Screenshot Software**

- scrot: screenshot software; works fairly well in dwm.
- maim: a more feature-rich command-line screenshot tool, https://github.com/naelstrof/maim.

**Monitoring Software**

- bashtop
- conky

**Browsers**

- firefox:
- surf:

**File Management**

- ranger:
- git:
- lazygit:

**Odds and Ends**

- neofetch
- lolcat
- figlet
- translate-shell
- tldr
- tree
- p7zip
- feh

#### Appendix 2: Reference Files You May Need
