---
title: "Arch Linux Installation Notes"
description: "Let's install Arch Linux... That's just how it goes..."
date: 2020-01-16T17:16:21+08:00
lastmod: 2020-01-16T17:16:21+08:00
draft: false
categories: ["Notes"]
tags: ["Arch Linux", "Installation", "Configuration", "Linux"]
summary: "Starting with a failed Manjaro installation, this post records the process of installing Arch Linux on an old computer, along with partitioning and basic configuration steps and the problems encountered along the way."
cover:
  image: "images/posts/archlinux_beginning/featured-image.jpg"
---

Update: 2020-09-24

### A Bit of Rambling First

Life really is too short... but I just can't use Manjaro...

Manjaro really won't install on this old clunker at work... So I had to settle for my second choice and install Arch Linux...

I first encountered Ubuntu back when I was still in school. After feeling how heavy and tractor-like it was, I switched to Fedora. I used it until I got bored; it was very convenient, but I still wanted something that suited me better. So I started using Manjaro.

At my peak, I had even conquered every system... (Windows, Mac, Linux, and [the school's] Unix).

Now, Manjaro simply won't work on my work computer—it refuses to install no matter how hard I try. So I have no choice but to start from scratch with Arch Linux...

This was my first time installing Arch Linux, too. I didn't expect it to be so straightforward. I really didn't...

The basic installation process is:

1. Preparation
2. Partitioning
3. Installation
4. Configuration
5. Extras

These five steps sum up everything that follows. If you spot any mistakes, please <a href="mailto:zly@lyzhang.me">Email</a> me so I can correct them. If you're hoping I'll do the installation for you, please look elsewhere.

### 1 . Preparation

Preparation starts with mental readiness. I really was intimidated at first by everything people say about how hard Arch is to install. But it's no more complicated than writing scripts, so if you think your hands-on and problem-solving skills are up to par, feel free to dig into Arch Linux. Worrying too much about the difficulty just creates a lot of needless anxiety. There's no need to fear installation mistakes either—they're inevitable. Stay calm and work through them carefully.

I downloaded Arch Linux from the [USTC](https://mirrors.ustc.edu.cn/archlinux/iso/2020.01.01/) mirror. Of course, you can use whichever mirror you prefer. What's great about Arch is how comprehensive and convenient its [download page](https://www.archlinux.org/download/) is!

Download the file named something like `archlinux-yyyy.mm.dd-x86_64.iso`; using `archlinux-yyyy.mm.dd-x86_64.iso.torrent` is equally fine. Either way, you need to end up with the ISO image file. You'll also need a USB drive, preferably larger than 4 GB.

Another must-have is a tool for creating the installation drive. I made mine on Windows this time, but you can certainly do it on other systems too.

__Windows__:

At first I used [Rufus](https://rufus.ie/), but it failed—at boot, the BIOS couldn't find a valid boot entry. Another factor was that my USB drive was 32 GB and I didn't want to waste it all, so I tried to use only part of the space for the Arch Linux installer, which led to the error. I then redid the installation drive using the foolproof [USBWriter](https://sourceforge.net/p/usbwriter/wiki/Documentation/), and it worked. So the simpler the tool, the less likely things are to go wrong.

__Linux__:

You can create it with the `dd` command. The basic form is:

```bash
$ dd bs=4M if=path/to/archlinux.iso of=/dev/sdx status=progress oflag=sync
```

It's almost impossible to fail, as long as the ISO path and the USB drive are correct.

I haven't tried creating one on other systems, so please refer to the [official instructions for creating bootable USB media](https://wiki.archlinux.org/index.php/USB_flash_installation_media).

The final part of preparation is readying the disk for installation. If you're installing on a brand-new drive, you don't need any special follow-up steps—just go ahead and install. If, like me, you already have a system on the computer and need a dual-boot setup, you'll also need to prepare some disk space:

The office computer runs Windows 7, which is no longer officially supported, but the basic procedure is the same.

- The simplest approach: empty an entire Windows disk and choose “Delete Volume” in [Disk Management](https://docs.microsoft.com/zh-cn/windows-server/storage/disk-management/overview-of-disk-management).
- A more involved approach requires splitting off part of a disk without losing data. That usually means using the Shrink Volume feature or a more specialized partitioning tool such as [DiskGenius](http://www.diskgenius.cn/) or [diskpart](https://docs.microsoft.com/en-us/windows-server/administration/windows-commands/diskpart), among others.

In the end, you'll have a block of disk space freed up from Windows, and that space will become Arch Linux's storage. My feeling is that it should be larger than 40 GB so you don't find yourself cramped for space later.

### 2 . Partitioning

The partitioning here doesn't mean carving out a slice of Windows for Linux. It's about Linux's own disk management—that is, you need to become familiar with how Linux manages disks. This isn't a primer; it's just a record of the basic operations and my corresponding notes. For more on Linux disk management, see the following documents:

- [Anatomy of the Linux File System](https://www.ibm.com/developerworks/cn/linux/l-linux-filesystem/index.html)
- [Linux Disk Management](https://www.runoob.com/linux/linux-filesystem.html)
- [Partitioning](https://wiki.archlinux.org/index.php/Partitioning)
- [★Disk Devices](https://wiki.archlinux.org/index.php/Device_file#Block_devices)
- [★File Systems (Arch Linux)](https://wiki.archlinux.org/index.php/File_systems)
- [★GRUB](https://wiki.archlinux.org/index.php/GRUB)

In the previous section, we prepared the installation space. Installing essentially means turning that prepared space into a disk Linux can use. This process has two steps:

1. Partitioning the disk
2. Creating a file system

Unlike Windows, Linux lets you handle partitioning and file systems separately, whereas Windows generally requires you to settle both at once. Arch's approach is more granular, which in turn helps us understand the relationship between partitions and file systems.

#### Partitioning the Disk

Based on the Linux directory structure, many people recommend something like the following partitioning scheme:

    - `/` : The root directory, where most of the system's files are stored; usually 20 GB or more is recommended
    - `/boot` : Where boot files are kept; generally around 300 MB is recommended
    - `/home` : Where personal files live; reinstalling the system lets you get back to your own configuration faster and keeps personal files safer, so 20 GB or more is usually recommended
    - `swap` : The swap partition; generally recommended to be about the same size as your RAM

Still, if your drive doesn't have many partitions, a detailed partition layout like this can be quite helpful. Normally you can keep it simpler; I think two partitions, `/` and `/home`, are enough. A single root partition is also completely fine—there's nothing wrong with that in practice.

One special point is swap space. Linux supports two types of swap space: swap partitions and swap files. A swap partition is a disk space set aside specifically for swapping; a swap file is a special file that sits somewhere between a system file and a data file ([more](https://www.linux.com/news/all-about-linux-swap-space/)). From my experience, swap files are far better than swap partitions when it comes to disk usage efficiency.

The basic partitioning tool is the `fdisk` command-line utility.

The office computer really is a piece of junk. Its previous owner had piled up a bunch of logical partitions rather than primary ones. Although I had already consolidated some partitions and reduced the number of logical disks, I couldn't get rid of them entirely because the disk held so much data (and the partition numbering was bizarre, too). This was also the main reason the Manjaro installer couldn't complete the installation. When I installed Arch Linux, I kept it simpler and used just one partition, avoiding an overly complicated partition table.

First, take a quick look at the current disk state (the output below shows what it looks like once partitioning is done):

```bash
# fdisk -l

Disk /dev/sda: 931.53 GiB, 1000204886016 bytes, 1953525168 sectors
Disk model: ST31000524AS
Units: sectors of 1 * 512 = 512 bytes
Sector size (logical/physical): 512 bytes / 512 bytes
I/O size (minimum/optimal): 512 bytes / 512 bytes
Disklabel type: dos
Disk identifier: 0x05ce400c

Device     Boot      Start        End   Sectors   Size Id Type
/dev/sda1  *          2048     206847    204800   100M ef EFI (FAT-12/16/32)
/dev/sda2           206848  490706943 490500096 233.9G  7 HPFS/NTFS/exFAT
/dev/sda3       1104619457 1953521071 848901615 404.8G  f W95 Ext'd (LBA)
/dev/sda4        490706944 1104619400 613912457 292.8G 83 Linux
/dev/sda5       1104619520 1526505471 421885952 201.2G  7 HPFS/NTFS/exFAT
/dev/sda6       1526507520 1953521071 427013552 203.6G  7 HPFS/NTFS/exFAT

Partition table entries are not in disk order.

```

When looking at the actual disk layout, the main thing to watch is the gaps between partitions—that is, the difference between each partition's “End” and the next partition's “Start.” If that gap is large, that's the area available for the new partition.

Enter the partitioning program:

```bash
# fdisk /dev/sda
```

Once you're in the partitioning program, follow the prompts to create partitions. One thing to be careful about: when choosing the partition range, pick the intended “start-end” values carefully. This is especially important when the free space lies between existing partitions—if you get the end position wrong, you can overwrite an existing partition and accidentally delete it. For detailed partitioning guidance, see [Viseator](https://www.viseator.com/2017/05/17/arch_install/)'s walkthrough.

Here is the [basic help](https://wiki.archlinux.org/index.php/Fdisk#Create_a_partition_table_and_partitions) for fdisk (this is what it looks like after Arch has been installed):

```bash
# fdisk /dev/sda

Welcome to fdisk (util-linux 2.34).
Changes will remain in memory only, until you decide to write them.
Be careful before using the write command.

Command (m for help): m

Help:

  DOS (MBR)
   a   toggle a bootable flag
   b   edit nested BSD disklabel
   c   toggle the dos compatibility flag

  Generic
   d   delete a partition
   F   list free unpartitioned space
   l   list known partition types
   n   add a new partition
   p   print the partition table
   t   change a partition type
   v   verify the partition table
   i   print information about a partition

  Misc
   m   print this menu
   u   change display/entry units
   x   extra functionality (experts only)

  Script
   I   load disk layout from sfdisk script file
   O   dump disk layout to sfdisk script file

  Save & Exit
   w   write table to disk and exit
   q   quit without saving changes

  Create a new label
   g   create a new empty GPT partition table
   G   create a new empty SGI (IRIX) partition table
   o   create a new empty DOS partition table
   s   create a new empty Sun partition table

```

So the usual installation sequence is: “fdisk \dev\sdX => n => p => start position => End position => y => w”. To create multiple partitions, just repeat the new-partition command, “n”.

#### Creating a File System

After partitioning, it's time to create a file system. At work I chose the common ext4 file system because the office drive is an ordinary mechanical hard disk. For an SSD, I'd be more inclined to recommend the tailored [F2FS](https://wiki.archlinux.org/index.php/F2FS) file system.

Initialize the file system on the newly created partition, “sda4” (everyone's sda4 will be different; use your own setup and refer to the disk device article mentioned above):

```bash
# mkfs.ext4 /dev/sda4
```

Using mkfs requires a manual confirmation along the way, and the operation isn't complicated (for details, see the [official mkfs documentation](https://jlk.fjfi.cvut.cz/arch/manpages/man/mkfs.8)). Use `lsblk -f` to check the partition's file system.

```bash
$ lsblk -f
NAME   FSTYPE LABEL  UUID                                 FSAVAIL FSUSE% MOUNTPOINT
sda
├─sda1 ntfs   SYSTEM F2B83324B832E6AF
├─sda2 ntfs          44F8C695F8C68520
├─sda3
├─sda4 ext4          5aa92175-db0a-4144-a747-3011df03ebce    260G     4% /boot
├─sda5 ntfs   新加卷 2412E73312E7091E
└─sda6 ntfs   新加卷 866ACC646ACC531B
sr0
```

In short, partitioning consists of two parts: defining the regions and choosing the file system. Neither part is complicated; with care, you can handle them just fine.

### 3 . Installation

#### Some Basic Preparations

Since Arch Linux is installed online, the first step is to get connected to the network.

**Connecting via a wired network**

```bash
$ dhcpcd
```

**Connecting via Wi-Fi**

```bash
$ wifi-menu
```

Once connected, you can use `ping www.baidu.com` to check the network connection (press `CTRL+C` to stop the test).

After connecting to the network, mount the disk where you'll install the system; otherwise, you won't be able to operate on it.

First, mount the root partition—mine is “/dev/sda4”—so:

```bash
$ mount /dev/sda4 /mnt
```

This computer boots in MBR mode and uses a DOS partition table, so there's no need to mount a boot partition. With EFI/GPT, you'll also need to mount the boot partition (usually “/dev/sda1”):

```bash
$ mkdir /mnt/boot
$ mount /dev/sda1 /mnt/boot
```

If you have other partitions, mount them now as well (mount /mnt first, then boot, then the rest). One thing to note: if you chose to use a swap partition, there's one more step—format and mount the swap partition (X is the drive identifier and y is the partition number):

```bash
$ mkswap /dev/sdXy
$ swapon /dev/sdXy
```

Don't forget to update the system time once you're online:

```bash
$ timedatectl set-ntp true
```

#### Installing Arch Linux

Once you've done all that, you can basically get started with the installation for real! You can allow yourself a little excitement! Because next comes your first challenge: Vim. Many people find Vim hard to use, partly because its controls aren't intuitive—you operate it through different commands. It's convenient for keyboard-driven work, but memorizing the command set takes some time. Still, this challenge isn't complicated; it's fairly simple, and you only need to remember four main commands (for a more detailed tutorial, see [A Concise Vim Leveling Guide](https://coolshell.cn/articles/5426.html)):

- `dd` : Cut a line of text
- `gg` : Go to the beginning of the text
- `P` : Paste the line at the very beginning of the file
- `:wq` : Save and quit

Open “/etc/pacman.d/mirrorlist” with `vim`, find the China mirrors, and move them to the top of the file. I recommend the Tsinghua and Zhejiang University mirrors (the ZJU mirror is around the 64% mark; the Tsinghua mirror is near the end):

```
Server = http://mirrors.tuna.tsinghua.edu.cn/archlinux/$repo/os/$arch
Server = http://mirrors.zju.edu.cn/archlinux/$repo/os/$arch
```

After saving, it's time to install:

```bash
$ pacstrap /mnt base base-devel linux linux-firmware dhcpcd netctl dialog wpa_supplicant ppp
```

The command will automatically download and install the base system to `/mnt`. You can leave the mirror order unchanged; it'll still work, though downloads may not be as fast (on my computer, it took roughly 60.89s user and 18.62s system time). If you need to connect via Wi-Fi, make sure all three packages—netctl, dialog, and wpa_supplicant—are installed so you don't lose Wi-Fi support in the command-line environment.

In theory, the core Linux system is installed by this point. Now we can generate an [fstab file](https://wiki.archlinux.org/index.php/Fstab) for automatic mounting so the system starts properly every time:

```bash
$ genfstab -U /mnt >> /mnt/etc/fstab
```

Viseator shares a great way to check whether the mounts and entries are correct ([source: Installing Arch Linux the Official Wiki Way](https://www.viseator.com/2017/05/17/arch_install/#%E9%85%8D%E7%BD%AEFstab)):

```bash
$ cat /mnt/etc/fstab
```

If there's a mounting problem, fix it and run the genfstab command again to refresh the file, then use vim to delete any duplicate or incorrect entries. After that, you can switch into the newly installed system:

```bash
$ arch-chroot /mnt
```

### 4 . Configuration

Entering the new system with chroot means the vast majority of the installation is done. Now we just need to set the system information and complete the basic configuration.

#### Basic Settings

Start with the time zone:

```bash
$ ln -sf /usr/share/zoneinfo/Asia/Shanghai /etc/localtime
$ hwclock --systohc
```

This sets the time zone for Shanghai, which is what we generally choose in China. If you really don't know which time zone to pick, you can check with the `curl https://ipapi.co/timezone` command.

```bash
$ curl https://ipapi.co/timezone
Asia/Shanghai
```

According to the official instructions, you'd set the language now, but the new system doesn't have vim yet, so let's first install a few necessary packages (for using pacman, see the [official introduction](https://wiki.archlinux.org/index.php/Pacman#Usage)):

```bash
$ pacman -S vim vi sudo ntfs-3g networkmanager intel-ucode os-prober grub openssh
```

openssh is optional; I installed it because I need to connect to my computer remotely to work. Then we can edit the locale information:

```bash
vim /etc/locale.gen
```

You need to remove the leading comment symbol, “#”, from four lines: “zh_CN.UTF-8 UTF-8”, “zh_HK.UTF-8 UTF-8”, “zh_TW.UTF-8 UTF-8”, and “en_US.UTF-8 UTF-8”. Use `x` to delete the character, then type “:wq” to save and exit. If you need support for other languages, just uncomment the corresponding lines. Then you can initialize the locale:

```bash
$ locale-gen
Generating locales...
  en_US.UTF-8... done
  zh_CN.UTF-8... done
  zh_HK.UTF-8... done
  zh_TW.UTF-8... done
Generation complete.
```

Then use vim to edit the locale configuration file “/etc/locale.conf”. On the first line, press `i` to enter insert mode, type `LANG=en_US.UTF-8`, then use “:wq” to save and exit. At this point, the time zone and basic language settings are done.

Next, use vim to set the hostname: create a new file, “/etc/hostname”, write the hostname directly, and save it. For example, my work computer's hostname is `DMAComputer`.

For keyboard layout settings, you can refer to the official [configuration documentation](https://jlk.fjfi.cvut.cz/arch/manpages/man/vconsole.conf.5). I suppose you'd usually only need this for a German keyboard? In any case, you only need to change it if you require a special keyboard layout.

You also need to configure the hosts file to define some local details:

```bash
$ vim /etc/hosts
```

At the end of the file, use the `o` command to add a new line, insert the following, and save (remember to replace “DMAComputer” with your own hostname according to your setup):

```
127.0.0.1 localhost
::1 localhost
127.0.1.1 DMAComputer.localdomain DMAComputer
```

Once these basic settings are done, you can set the root password, mainly to protect your computer and reduce security risks.

```bash
$ passwd
New password:
Retype new password:
passwd: password updated successfully
```

Enter it twice as prompted, and the password is set. For everyday use, you also need to create a new user.

```bash
$ useradd -m -G wheel sidney
```

“sidney” is my username; just replace it with your own when typing the command. Your own account needs a password too, for better security:

```bash
$ passwd sidney
New password:
Retype new password:
passwd: password updated successfully
```

Next, there's a very important task: create a swap file. I didn't use a swap partition; if you did, you already took care of it in the mounting step earlier.

For a swap file, first allocate the disk space it will use, then change its permissions as needed, format it, and enable it:

```bash
$ fallocate -l 8G /swapfile
$ chmod 600 /swapfile
$ mkswap /swapfile
$ swapon /swapfile
```

Here, if you initialized fstab with the `-U` option, entries are recorded by UUID, so you'll need to note the swap file's UUID for the next step—setting it to be enabled at boot by editing the `fstab` file:

```bash
$ vim /etc/fstab
```

Add the line `/swapfile none  swap  defaults  0 0`. Regardless of whether `fstab` stores entries by label, this is required for a swap file—the official documentation says so too—so although it looks a little unusual, it's no obstacle. If you need more comprehensive swap file setup or more advanced usage patterns, you'll need to install `systemd-swap` and follow the [official instructions](https://github.com/Nefelim4ag/systemd-swap) to configure it. I won't go into further detail here.

Next, configure the sudo we installed earlier using `visudo`. This is another vim operation: find the line “# %wheel ALL=(ALL)ALL”, remove the comment, save, and exit.

#### Boot Settings

Finally, configure booting. If you use EFI to boot, you'll need to install `efibootmgr`. Otherwise, we already installed the necessary packages earlier. The boot setup only differs slightly in how it's deployed:

- BIOS/MBR (partition table is usually DOS): `grub-install --target=i386-pc /dev/sda`
- EFI/GPT (partition table is GPT): `grub-install --target=x86_64-efi --efi-directory=/boot --bootloader-id=GRUB`

Then generate the configuration file:

```bash
$ grub-mkconfig -o /boot/grub/grub.cfg
```

During a USB installation, generating the boot entries usually produces some errors mentioning the USB drive; those can be ignored. Also, if, like me, the other operating system in your dual-boot setup is Windows 7, then installing “os-prober” and “ntfs-3g” probably won't be enough to automatically add a Windows boot entry.

Then you'll need to handle it manually: open “/boot/grub/grub.cfg” with vim and add the following at the end:

```
menuentry 'Windows 7'{
        insmod part_msdos
        insmod ntfs
        insmod ntldr
        set root=(hd0,1)
        chainloader +1
        boot
}
```

You can add this content in `40_custom`. Here, `(hd0,1)` refers to the disk and partition where Windows 7 is installed.

Once all of the above is done, you can basically leave the current environment, unmount the drives, and reboot into the new system. The basic sequence is:

```bash
$ exit
$ umount /mnt
$ reboot
```

If you used additional partitions, such as a boot partition, unmount them first: `umount /mnt/root`. Then unmount the root at /mnt.

Reboot, remove the USB drive, and you can enter the new system. The new system is still command-line only—we didn't download or install a graphical interface earlier. After rebooting, we'll set up the graphical interface. If you don't have any special requirements, you can generally skip installing a graphical interface.

At the login prompt, enter the user you want to log in as. I recommend logging in as the new user rather than root. Unless there's a special reason, don't log in as root—it's safer.

```bash
Arch Linux 5.4.15-arch1-1 (tty1)

DMAComputer login: sidney
Password: 
[sidney@DMAComputer]$ 
```

The output above shows what logging in on my work computer looked like. Don't forget to connect to the network first (dhcpcd/wifi-menu), and then we can start installing the graphical interface.

#### Graphical Interface

The office computer is fairly simple: it has Intel integrated graphics, so you only need to install the single open-source driver: `sudo pacman -S xf86-video-intel`. If you don't know what graphics card you have, you can check like this:

```bash
$ lspci | grep -e VGA -e 3D
01:00.0 VGA complatible controller : NVIDIA Corporation GT216M [GeForce GT 240M] (rev a2)
        Subsystem: Lenovo GT216M [GeForce GT 240M]
        Kernel driver is use: nouveau
```

The output above is from my computer at home. If your graphics card is very old—like the Lenovo laptop at home—you may need to install a driver package from the AUR. You can install AUR packages with the `yay` tool. Let's install that tool first. yay itself is in the AUR, so if you're not used to using yay, you can also install other AUR packages by following the method below:

```bash
$ mkdir ~/workplace
$ mkdir ~/workplace/tools
$ cd ~/workplace/tools
$ git clone https://aur.archlinux.org/yay.git
$ cd yay
$ makepkg -si
```

It's essential to choose your driver carefully, following the [official Arch Linux instructions](https://wiki.archlinux.org/index.php/Xorg#Driver_installation). Otherwise, you'll have to boot back into the command-line system from the installation USB drive to rescue it and uninstall the driver.

Once you've chosen and installed the graphics driver, you can install the basic desktop component, Xorg:

```bash
$ sudo pacman -S xorg
```

We're two steps away from a desktop now. For the office desktop, I chose Xfce without hesitation because it uses very few resources, which suits this old clunker's memory...

```bash
$ sudo pacman -S xfce4 xfce4-goodies sddm
```

For a display manager, you can use sddm as shown here or choose another display manager; see the [official documentation](https://wiki.archlinux.org/index.php/Display_manager#List_of_display_mana) for options.

Now you just need to add sddm to the startup services:

```bash
$ sudo systemctl enable sddm
```

To learn more about managing and using system services, see the [official documentation](https://wiki.archlinux.org/index.php/Systemd#Using_units).

At this point, Arch is actually fully installed. Some things may still not suit your habits, though—for example, you may still need to open a terminal to connect to the network. These qualify as convenience extensions to the system, so I'll cover them in the next section.

#### Booting with an EFI System Partition

Finally, a few more notes about things to watch out for when first creating an EFI partition.

Installing on a new disk is actually much simpler. After weighing the options, I chose EFI/GPT for partitioning and booting the system. It still basically uses `fdisk` to partition the disk (the basic sequence is: “g => n => p => 1 => enter => +512M => t => 1”).

To change a partition's type, you must use a supported partition type code; otherwise, the change won't take effect. Many tutorials don't make this clear. In fdisk, after entering the `t` command, use `L` to list all supported partition type codes.

After partitioning, format the EFI partition:

```bash
$ mkfs.fat -F32 /dev/sda1
```

And with that, the boot partition is ready.

### 5 . Extras

For convenience, first switch the AUR source to a mirror in China ([Tsinghua mirror](https://mirror.tuna.tsinghua.edu.cn/help/AUR/)) so it's easier to install with yay:

```bash
$ yay --aururl "https://aur.tuna.tsinghua.edu.cn" --save
```

#### Convenience Extensions

First, let's make networking more convenient. If you use a wired connection, you only need to enable the wired network manager as a service:

```bash
$ sudo systemctl enable dhcpcd
```

Wi-Fi is a little more involved:

```bash
$ sudo systemctl disable netctl
$ sudo systemctl enable NetworkManager
```

If you don't want to check network status from the command line, you'll also need a small utility. Desktop environments usually include one, but if Xfce4 is going to use NetworkManager for automatic network management, it still needs this program:

```bash
$ sudo pacman -S network-manager-applet
```

As for fonts, I prefer installing the “adobe source han fonts” (Source Han fonts); “noto fonts” are also very good, of course. You can download the font files you need, and they're easy to install with pacman. There are plenty of good fonts in the AUR as well; you can look through the [official font guide](https://wiki.archlinux.org/index.php/Fonts#Chinese,_Japanese,_Korean,_Vietnamese).

There are also other convenience tweaks, like enabling the SSH service or automatically getting past the Great Firewall. They aren't complicated either—just use systemctl to start them as services. These kinds of tweaks aren't needed by most people, so I won't go into them specifically here.
