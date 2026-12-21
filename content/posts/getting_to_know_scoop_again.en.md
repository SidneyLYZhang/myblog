---
title: "Rediscovering Scoop"
description: "Over time, Scoop has become more and more useful. Programs like gh and git are hard to update when installed the traditional way, but Scoop makes it much easier."
date: 2021-07-15T16:59:21+08:00
lastmod: 2021-07-15T16:59:21+08:00
draft: false
categories: ["Notes"]
tags: ["Scoop", "Windows", "CLI", "Package Manager"]
summary: "While reorganizing the computer again, the author returns to Scoop, the package manager for Windows. The post covers installation, switching sources, updating, and everyday use, and briefly compares tools such as Chocolatey."
cover:
  image: "images/posts/getting_to_know_scoop_again/featured-image.png"
---

### Getting to Know Scoop Again

Recently, while reorganizing my computer, I found that many programs were already out of date... Seeing one reminder after another to update to the latest software made me really uncomfortable... I just can't stand not updating... It really bothers me...

Thankfully, Rust can update itself, which is pretty decent of it.

So how should I manage these essential Windows programs? How about installing and managing them with choco? But these days choco often throws errors even when installing itself... I don't really feel like using it... That leaves only Scoop, with its slow downloads and updates...

At first I found Scoop unpleasant to use because downloads were slow. That's still the case now, but after I got around the Great Firewall, it stopped being much of a problem. There are other solutions, of course, but for a lazy person like me, a proxy or something similar is always an easy option.

These days, a lot of Windows software updates itself, or updates through the Windows Store. But for software without those update channels, keeping it up to date is rather difficult. GitHub CLI especially—if I don't update it, it reminds me of a new version every time I use it... Just looking at it makes me uncomfortable...

Software that updates frequently is especially frustrating to manage on Windows.

### Installation and Usage, Revisited

According to the official instructions, first make sure the major version of your current PowerShell is greater than 5—in other words, PowerShell shouldn't be too old. I remember Windows 10 comes with PowerShell 5.x, so in theory, unless you need features from newer PowerShell versions, you don't need to install another version.

You can use this command to quickly check your PowerShell major version:

```powershell
> $psversiontable.psversion.major
7
```

An important next point is enabling PowerShell to run scripts with more permissions. I recommend running the following in a PowerShell window with administrator privileges to grant the necessary permissions:

```powershell
> set-executionpolicy remotesigned -scope currentuser
```

Installation itself isn't complicated either. Again, run this in a PowerShell window with administrator privileges:

```powershell
> Invoke-Expression (New-Object System.Net.WebClient).DownloadString('https://get.scoop.sh')
```

For me, it was really just an update to Scoop. That's even simpler—just run `scoop update`. It's only when updating source information that it gets much slower; even with a proxy enabled, the update speed still wasn't satisfactory.

### The Software I Install with Scoop

At the moment, these are the main everyday programs I install and manage with Scoop:

1. 7zip: `scoop install 7zip`: A reliable compression and extraction tool—much better than WinRAR.
2. github cli: `scoop install gh`: GitHub's command-line tool—really great, a joy to use...
3. git: `scoop install git`: Git itself, and an essential for version control.
4. julia: `scoop install julia`: The installer for the Julia language...
5. gnupg: `scoop install gnupg`: An essential for password management... It's very useful for Git verification, signing files you share, and more.
6. aria2: `scoop install aria2`: A multithreaded download powerhouse...

Sadly, I'd also wanted to install Haskell with Scoop, but it only has Haskell version 8.6.5, which is a bit behind—it's already at 8.10.x now... So Scoop still can't handle all of my installation and management needs, but it solves 90%+ of them. At that level, I'm still very satisfied.

Once installed, you can use `scoop list` to see what's installed. To update, use `scoop update packagename`.

### References

1. [scoop wiki](https://github.com/lukesampson/scoop/wiki)
2. [Windows .NET](https://dotnet.microsoft.com/download)
3. [Scoop official website](https://scoop.sh/)
4. [Scoop repository](https://github.com/lukesampson/scoop)
