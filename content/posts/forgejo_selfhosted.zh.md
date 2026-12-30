---
title: "在 2GB 的服务器上搭一个 Forgejo"
description: "从空服务器到能用的 Git 服务：SSH 加固、WireGuard、Docker 部署、NPM 证书、GPG 签名与备份。"
date: 2026-12-30T15:45:00+08:00
lastmod: 2026-12-30T15:45:00+08:00
draft: false
categories: ["Tutorials"]
tags: ["Forgejo", "Self-Hosting", "Docker", "WireGuard", "Nginx Proxy Manager", "SSH", "GPG"]
summary: "一台 2 核 CPU、2 GB 内存的服务器能跑起一个像样的 Git 服务吗？最后用的是 Forgejo 的 rootless Docker 镜像、SQLite 数据库，再加一台 Nginx Proxy Manager 管 HTTPS。文章从创建 ops 账号、WireGuard 私网、防火墙，一直讲到 Forgejo 上线、Git SSH、GPG 签名、备份和验收，每条命令的执行身份也都标清楚了。"
---

一直想给代码找个自己的落脚处。GitHub 用着省心，但手里既然有一台 2 核 CPU、2 GB 内存的小服务器，不如拿它试试 Forgejo。

配置不高，要求却不少：HTTPS 要正常，Git 推拉要顺手，提交最好还能显示 Verified。至于 Actions、软件包仓库和 CI Runner 这类吃内存的东西，这次一概不上。最后的组合是：Forgejo 用 rootless Docker 镜像，数据放 SQLite；另一台服务器上的 Nginx Proxy Manager（下称 NPM）提供 HTTPS 和反向代理，两台机器之间拿 WireGuard 连起来。

这篇从创建管理账号一直写到备份和升级。命令按我部署时走的顺序放，每一步的最后会说明该看到什么。域名和 IP 全是示例值，动手时先换成你自己的。

## 开始之前

Forgejo 这端用的是一台 2 核 CPU、2 GB 内存的服务器；NPM 在另一台上，两边都是 Ubuntu 22.04／24.04。如果你用 Debian，安装 Docker 那一步把仓库地址里的 `ubuntu` 换成 `debian` 就行。

需要提前准备好的东西：

- 两台能 SSH 登录的服务器，以及云厂商控制台的操作权限；
- 两个域名：`git.example.com` 给 Web，`ssh-git.example.com` 给 Git SSH，A 记录都先解析好；
- 本地一把 SSH 密钥，没有的话下一步生成；
- NPM 这台机器的 `80/tcp` 和 `443/tcp` 能对公网访问——证书申请需要；
- 一小段不被打断的时间。中途换人、换窗口或者跳步骤，最容易在权限和网络上卡住。

### 最终会跑成什么样

```text
浏览器 / Git HTTPS
        │
        ▼
https://git.example.com
另一台服务器：Nginx Proxy Manager
        │ HTTP，经 WireGuard 私网
        ▼
Forgejo 服务器：10.66.0.2:3000

Git SSH
        │
        ▼
ssh://git@ssh-git.example.com:2222
Forgejo 容器内置 SSH

服务器管理
        │
        ▼
ops@Forgejo服务器公网IP:22
宿主机 OpenSSH，仅密钥登录
```

这个方案里：

- Forgejo 用官方的 `17-rootless` Docker 镜像，由 Docker Compose 管理；
- 数据库用 SQLite，不另外部署 PostgreSQL、Redis 或 CI Runner；
- NPM 放在另一台服务器上，负责 HTTPS 和 Web 反向代理；
- WireGuard 连接 NPM 和 Forgejo 两台服务器；
- 宿主机管理走 `22/tcp`，Forgejo 的 Git SSH 走 `2222/tcp`；
- SSH 密钥负责 Git 身份认证，GPG 密钥负责提交签名验证；
- 关闭公开注册，强制所有用户启用两步验证，仓库默认私有。

### 示例参数

先把下面这些示例值全部换成自己的：

| 项目 | 示例值 |
| --- | --- |
| Forgejo Web 域名 | `git.example.com` |
| Git SSH 域名 | `ssh-git.example.com` |
| NPM 公网 IP | `203.0.113.10` |
| Forgejo 公网 IP | `203.0.113.20` |
| 管理员本地固定公网 IP | `198.51.100.5` |
| NPM WireGuard IP | `10.66.0.1` |
| Forgejo WireGuard IP | `10.66.0.2` |
| Forgejo 服务器管理账号 | `ops` |
| Forgejo Web 管理员 | `forgeadmin` |

DNS 里先加两条 A 记录：

```text
git.example.com       A  203.0.113.10
ssh-git.example.com   A  203.0.113.20
```

如果两台服务器本来就有可直通的 VPC 私网地址，可以跳过 WireGuard 那一节，把下文所有 `10.66.0.x` 换成现有私网地址。

### 命令的执行身份

文中每条操作都会尽量带上执行身份，对照表如下：

| 标识 | 含义 |
| --- | --- |
| `本地电脑` | 在你自己的电脑上执行，不使用 root |
| `root@Forgejo` | 直接以 root 登录 Forgejo 服务器，仅用于初始化 `ops` |
| `ops@Forgejo` | 以新建的 `ops` 登录，通过 `sudo` 执行管理命令 |
| `root@NPM` | 在 NPM 服务器上以 root 或具有 sudo 权限的管理员执行 |
| `Forgejo 网页` | 在 Forgejo Web 管理界面操作 |
| `NPM 网页` | 在 Nginx Proxy Manager 管理界面操作 |

权限切换原则只有四条：

1. root 只负责创建 `ops` 并配置初始登录公钥；
2. 确认 `ops` 能登录并能使用 `sudo` 后，后续 Forgejo 服务器操作全部使用 `ops`；
3. 配置 SSH 加固后，root 将不能直接通过 SSH 登录；
4. 不把 `ops` 加入 `docker` 用户组。Docker 命令统一通过 `sudo` 执行，免得无意间留下一个等价于 root 的常驻权限。

### 推荐顺序与检查点

按下面的顺序来，不要跳步：

1. 创建并验证 `ops`，完成 SSH 加固。
2. 准备 Swap、Docker 和基础组件。
3. 规划 WireGuard 地址，确认两端握手成功。
4. 配置云防火墙和 UFW，保留管理通道。
5. 创建 Forgejo 目录并启动容器。
6. 确认 NPM 宿主机和 NPM 容器都能访问 Forgejo。
7. 配置 Proxy Host，再申请证书。
8. 配置 Git SSH、GPG、分支保护和异机备份。

如果服务器上已经有一部分配置，别盲目重创建密钥、Swap、用户或者数据目录。先看现状，再执行对应章节的修复步骤。

{{< callout type="warning" title="部署期间留一条已经登录的 SSH 会话" >}}
每次修改 SSH 或防火墙后，都要另开一个窗口测试新连接。确认成功之前，不要关掉旧会话。万一把自己锁在外面，就只能找云厂商控制台或者救援模式了。
{{< /callout >}}

## 第一步：准备 ops 账号与 SSH

### 在本机生成管理密钥

> 执行身份：`本地电脑`

如果已经有专门管理服务器的 Ed25519 密钥，跳过生成步骤。没有的话，在本地来一把：

```bash
ssh-keygen -t ed25519 -a 100 \
  -f ~/.ssh/id_ed25519_server_admin \
  -C "forgejo-server-admin"
```

查看公钥：

```bash
cat ~/.ssh/id_ed25519_server_admin.pub
```

后面只把 `.pub` 公钥放到服务器上。私钥不要上传，也不要复制到 Forgejo。

用云厂商给的初始方式登录 Forgejo 服务器：

```bash
ssh root@203.0.113.20
```

### root 创建 ops

> 执行身份：`root@Forgejo`

这是整篇里唯一需要直接以 root 在 Forgejo 服务器上执行的部分。

```bash
apt update
apt install -y sudo
adduser ops
usermod -aG sudo ops
```

创建 SSH 目录，把本地 `id_ed25519_server_admin.pub` 的完整内容贴进 `authorized_keys`：

```bash
install -d -m 700 -o ops -g ops /home/ops/.ssh
nano /home/ops/.ssh/authorized_keys
```

保存后收紧权限：

```bash
chmod 600 /home/ops/.ssh/authorized_keys
chown ops:ops /home/ops/.ssh/authorized_keys
```

### 测试 ops 登录

> 执行身份：`本地电脑`。原来的 root 会话先留着，不要退出。

```bash
ssh -i ~/.ssh/id_ed25519_server_admin ops@203.0.113.20
```

登录后检查：

```bash
whoami
sudo -v
sudo whoami
```

预期分别显示 `ops` 和 `root`。

从这里开始，Forgejo 服务器上的后续操作都用 `ops@Forgejo`，不要继续拿 root 会话做日常部署。

### 加固宿主机 SSH

> 执行身份：`ops@Forgejo`

创建一个优先级较高的 SSH 配置文件：

```bash
sudo nano /etc/ssh/sshd_config.d/00-hardening.conf
```

写入：

```sshconfig
PubkeyAuthentication yes
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitEmptyPasswords no
PermitRootLogin no
AllowUsers ops

MaxAuthTries 3
LoginGraceTime 30

X11Forwarding no
AllowAgentForwarding no
AllowTcpForwarding no
PermitTunnel no

ClientAliveInterval 300
ClientAliveCountMax 2
```

检查语法和最终配置：

```bash
sudo sshd -t
sudo sshd -T | grep -E 'permitrootlogin|passwordauthentication|kbdinteractiveauthentication|allowusers'
```

确认输出符合预期，再重新加载：

```bash
sudo systemctl reload ssh
```

然后回到本地电脑，**另开一个新窗口**再测一次：

```bash
ssh -i ~/.ssh/id_ed25519_server_admin ops@203.0.113.20
```

新连接成功，这一步才算做完。旧会话可以先留一会儿。

### 遇到 `REMOTE HOST IDENTIFICATION HAS CHANGED`

这条警告表示，服务器当前提供的 SSH 主机密钥和本地 `known_hosts` 里的旧记录对不上。服务器重装后很常见；但如果服务器并没有重装，得先按安全事件排查。

先在云厂商控制台或者一条还保留着的可信会话里查看当前指纹：

```bash
sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

确认它和 SSH 警告里显示的新指纹一致，再在本地删除旧记录：

```bash
ssh-keygen -R 203.0.113.20
```

Windows 的 `known_hosts` 通常在 `C:\Users\你的用户名\.ssh\known_hosts`。不建议只手工删掉警告里的某一行，因为同一台主机可能还有别的旧记录。

重新连接并再次核对指纹：

```bash
ssh -i ~/.ssh/id_ed25519_server_admin ops@203.0.113.20
```

非标准端口要连端口一起删，比如 Git SSH：

```bash
ssh-keygen -R "[203.0.113.20]:2222"
```

如果没法通过另一个可信渠道确认指纹，就别继续连接，也别为了省事永久设置 `StrictHostKeyChecking=no` 绕过检查。

## 第二步：Swap 与 Docker

### 没有 Swap 就加 2GB

> 执行身份：`ops@Forgejo`

2 GB 内存能跑 Forgejo，但升级或者操作大仓库时难免碰到峰值。加 2 GB Swap 可以降低 OOM 的概率，当然，Swap 不能代替物理内存。

先看现状：

```bash
free -h
swapon --show
```

如果已经有 Swap，跳过创建步骤。没有的话：

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

写入持久化配置，并把主动换页的倾向调低一点：

```bash
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/90-forgejo.conf
sudo sysctl --system
```

再看一眼：

```bash
free -h
swapon --show
```

### 安装 Docker

> 执行身份：`ops@Forgejo`

```bash
sudo apt update
sudo apt install -y ca-certificates curl gnupg ufw wireguard
```

配置 Docker 官方仓库：

```bash
sudo install -m 0755 -d /etc/apt/keyrings

curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  | sudo gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg

sudo chmod a+r /etc/apt/keyrings/docker.gpg
```

添加仓库：

```bash
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
  https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
```

安装 Docker：

```bash
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io \
  docker-buildx-plugin docker-compose-plugin
```

验证：

```bash
sudo docker version
sudo docker compose version
```

能看到版本号，就可以继续了。

## 第三步：用 WireGuard 连起两台服务器

如果两台服务器已经通过 VPC 私网互通，这一节可以整段跳过。WireGuard 装在两台服务器的宿主机上，不要装进 NPM 容器。

### 先规划地址

`Interface Address` 是人为规划的隧道虚拟 IP，不需要 DHCP 分配，也不是公网 IP、Docker 容器 IP 或 `127.0.0.1`。这里用：

| 节点 | 隧道地址 |
| --- | --- |
| NPM | `10.66.0.1/24` |
| Forgejo | `10.66.0.2/24` |
| 隧道网段 | `10.66.0.0/24` |

先在两端检查已有地址和路由：

```bash
ip -4 addr show
ip route
```

如果 NPM 使用 Docker，还要检查 Docker 网段：

> 执行身份：`root@NPM`

```bash
docker network inspect $(docker network ls -q) \
  --format '{{.Name}} {{range .IPAM.Config}}{{.Subnet}} {{end}}'
```

确保 `10.66.0.0/24` 不和现有 LAN、VPC、VPN 或 Docker 网络重叠。撞了的话，可以整体换一个空闲网段，比如 `10.77.88.0/24`，但后面所有地址、端口绑定、可信代理和防火墙规则都要一起改。

### 配置 Forgejo 端

> 执行身份：`ops@Forgejo`

生成密钥（已有密钥就不要覆盖）：

```bash
sudo install -d -m 700 /etc/wireguard
sudo sh -c 'umask 077; wg genkey > /etc/wireguard/private.key'
sudo sh -c 'cat /etc/wireguard/private.key | wg pubkey > /etc/wireguard/public.key'
sudo cat /etc/wireguard/public.key
```

记下公钥。创建配置：

```bash
sudo nano /etc/wireguard/wg0.conf
```

写入：

```ini
[Interface]
Address = 10.66.0.2/24
ListenPort = 51820
PrivateKey = Forgejo服务器的private.key内容

[Peer]
PublicKey = NPM服务器的public.key内容
AllowedIPs = 10.66.0.1/32
PersistentKeepalive = 25
```

### 配置 NPM 端

> 执行身份：`root@NPM`。如果用的是普通管理员账号，请在命令前自行补上 `sudo`。

`/etc/wireguard` 不存在，通常只表示还没装 WireGuard，不是故障：

```bash
apt update
apt install -y wireguard
install -d -m 700 /etc/wireguard
sh -c 'umask 077; wg genkey > /etc/wireguard/private.key'
sh -c 'cat /etc/wireguard/private.key | wg pubkey > /etc/wireguard/public.key'
cat /etc/wireguard/public.key
```

创建 `/etc/wireguard/wg0.conf`：

```ini
[Interface]
Address = 10.66.0.1/24
PrivateKey = NPM服务器的private.key内容

[Peer]
PublicKey = Forgejo服务器的public.key内容
Endpoint = 203.0.113.20:51820
AllowedIPs = 10.66.0.2/32
PersistentKeepalive = 25
```

NPM 是主动连接的一端，不需要写 `ListenPort`。两端的密钥关系必须是：

```text
NPM：     Interface PrivateKey = NPM 私钥；Peer PublicKey = Forgejo 公钥
Forgejo： Interface PrivateKey = Forgejo 私钥；Peer PublicKey = NPM 公钥
```

任何一端重新生成过密钥，都要把新的公钥更新到对端。

### 启动，确认真的握手了

先在云厂商防火墙中允许 Forgejo 的 `51820/udp` 接收来自 NPM 实际公网出口 IP 的流量。

> 执行身份：`ops@Forgejo`

```bash
sudo chmod 600 /etc/wireguard/wg0.conf
sudo systemctl enable --now wg-quick@wg0
sudo wg show wg0
```

> 执行身份：`root@NPM`

```bash
chmod 600 /etc/wireguard/wg0.conf
systemctl enable --now wg-quick@wg0
wg show wg0
ip addr show dev wg0
ip route get 10.66.0.2
```

`ip route get` 应显示经过 `wg0`，源地址为 `10.66.0.1`。`wg show` 中最终要出现：

```text
latest handshake: ...
transfer: ... received, ... sent
```

**有握手，而且确实收到了数据，才说明隧道已经建立。** `ping` 可能被 ICMP 防火墙规则挡住，不能拿它当唯一的验收条件：

```bash
ping -c 3 10.66.0.2
```

这时 Forgejo 还没启动，访问 `10.66.0.2:3000` 被拒绝是正常的。等完成 Forgejo 部署以后，再用下面的命令确认应用连通性：

```bash
curl -I --connect-timeout 5 http://10.66.0.2:3000
```

如果一直没有握手，按顺序检查：

1. 两端 `wg-quick@wg0` 是否为 `active`；
2. NPM 的 `Endpoint` 是不是 Forgejo 当前的公网 IP 和 `51820`；
3. 两端的公私钥是否按上面的关系填写；
4. 云防火墙和 UFW 是否允许 NPM 的实际出口 IP 访问 Forgejo 的 `51820/udp`；
5. 两端 `AllowedIPs` 是否分别为对端隧道 IP 的 `/32`；
6. Forgejo 是否监听 UDP `51820`：`sudo ss -lunp | grep 51820`。

### 改了 Endpoint 之后

> 执行身份：`root@NPM`

改完 `/etc/wireguard/wg0.conf` 后重启：

```bash
systemctl restart wg-quick@wg0
systemctl status wg-quick@wg0 --no-pager
wg show wg0
```

失败就看日志：

```bash
journalctl -u wg-quick@wg0 -n 100 --no-pager
```

重启只会短暂中断隧道流量，不会重启 NPM 或 Forgejo 容器。

## 第四步：把防火墙收紧

> 执行身份：`ops@Forgejo`

先把示例 IP 换成自己的，再照着执行：

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing

# 仅允许管理员 IP 管理宿主机
sudo ufw allow from 198.51.100.5 to any port 22 proto tcp

# 仅允许 NPM 建立 WireGuard
sudo ufw allow from 203.0.113.10 to any port 51820 proto udp

# Forgejo Git SSH；用户有固定 IP 时，建议在云防火墙中进一步限制来源
sudo ufw allow 2222/tcp

# 仅允许 NPM 通过 WireGuard 访问 Forgejo HTTP
sudo ufw allow in on wg0 from 10.66.0.1 to 10.66.0.2 port 3000 proto tcp
```

检查规则，再启用：

```bash
sudo ufw status verbose
sudo ufw enable
sudo ufw status verbose
```

### 云厂商防火墙也别忘了填

| 端口 | 来源 | 用途 |
| --- | --- | --- |
| `22/tcp` | 仅管理员 IP | 宿主机管理 |
| `51820/udp` | 仅 NPM 公网 IP | WireGuard |
| `2222/tcp` | Git 用户 IP，或按需要开放 | Forgejo Git SSH |
| `3000/tcp` | 不开放公网 | 仅 WireGuard 私网使用 |

{{< callout type="warning" title="别只靠 UFW 挡 Docker 端口" >}}
Docker 发布端口会操作 iptables，有些情况下会绕过 UFW。这个方案里会进一步把 HTTP 的 `3000` 只绑定到 WireGuard 地址，不要让它出现在 `0.0.0.0`。要限制 `2222` 的来源，也尽量在云厂商防火墙里同时设置。
{{< /callout >}}

### NPM 那台服务器

> 执行身份：`root@NPM`

通常只需要：

- `22/tcp`：仅管理员 IP；
- `80/tcp`、`443/tcp`：公网访问与证书申请。HTTP-01 验证期间不能只允许管理 IP，也不要按地区拦截验证请求；
- NPM 管理端口，比如 `81/tcp`：仅管理员 IP；
- 不要在 NPM 防火墙中全量开放 Forgejo 的 `3000` 或 `2222` 端口。

## 第五步：部署 Forgejo

### 目录权限先设对

> 执行身份：`ops@Forgejo`

顶层目录设为 `root:ops`、`0750`，这样 `ops` 能进入和读取，但仍需通过 `sudo` 修改配置。数据目录必须属于容器 UID/GID `1000:1000`：

```bash
sudo install -d -m 0750 -o root -g ops /opt/forgejo
sudo install -d -m 0750 -o 1000 -g 1000 /opt/forgejo/data

id
ls -ld /opt/forgejo /opt/forgejo/data
cd /opt/forgejo
```

`id` 输出应包含 `ops` 组。如果旧目录已经是 `root:root`，只修复顶层目录：

```bash
sudo chown root:ops /opt/forgejo
sudo chmod 0750 /opt/forgejo
```

{{< callout type="warning" title="别图省事 chmod -R 777" >}}
不要执行 `chmod -R 777 /opt/forgejo`，也不要 `chown -R ops:ops /opt/forgejo`。后者会改坏容器数据目录的 UID/GID。`ops` 进不去 `data` 是正常现象，要查看就用 `sudo ls -la /opt/forgejo/data`。
{{< /callout >}}

### 写一份 compose.yaml

> 执行身份：`ops@Forgejo`

```bash
sudo nano /opt/forgejo/compose.yaml
```

写入：

```yaml
services:
  forgejo:
    image: data.forgejo.org/forgejo/forgejo:17-rootless
    container_name: forgejo
    user: "1000:1000"
    restart: unless-stopped

    environment:
      USER_UID: "1000"
      USER_GID: "1000"

      # 限制 Go 应用自身内存；Git 子进程仍可能额外使用内存
      GOMEMLIMIT: "900MiB"

      FORGEJO__database__DB_TYPE: "sqlite3"

      FORGEJO__server__PROTOCOL: "http"
      FORGEJO__server__DOMAIN: "git.example.com"
      FORGEJO__server__ROOT_URL: "https://git.example.com/"
      FORGEJO__server__HTTP_ADDR: "0.0.0.0"
      FORGEJO__server__HTTP_PORT: "3000"

      # Forgejo 内置 Git SSH
      FORGEJO__server__DISABLE_SSH: "false"
      FORGEJO__server__START_SSH_SERVER: "true"
      FORGEJO__server__BUILTIN_SSH_SERVER_USER: "git"
      FORGEJO__server__SSH_DOMAIN: "ssh-git.example.com"
      FORGEJO__server__SSH_PORT: "2222"
      FORGEJO__server__SSH_LISTEN_PORT: "2222"

      # 只信任 NPM 的真实私网地址，禁止设置为 *
      FORGEJO__security__REVERSE_PROXY_TRUSTED_PROXIES: "10.66.0.1"
      FORGEJO__security__INSTALL_LOCK: "true"
      FORGEJO__security__GLOBAL_TWO_FACTOR_REQUIREMENT: "all"
      FORGEJO__security__DISABLE_GIT_HOOKS: "true"

      # 私有实例
      FORGEJO__service__DISABLE_REGISTRATION: "true"
      FORGEJO__service__REQUIRE_SIGNIN_VIEW: "true"

      # 禁止账户密码用于 HTTP Basic；访问令牌和 OAuth Basic 不受影响
      FORGEJO__service__ENABLE_BASIC_AUTHENTICATION: "false"

      FORGEJO__repository__DEFAULT_PRIVATE: "private"
      FORGEJO__repository__FORCE_PRIVATE: "true"
      FORGEJO__repository__MAX_CREATION_LIMIT: "50"
      FORGEJO__repository__ENABLE_PUSH_CREATE_USER: "false"
      FORGEJO__admin__DISABLE_REGULAR_ORG_CREATION: "true"

      # 严格签名信任：仓库协作者的密钥，并且匹配提交者
      FORGEJO__repository.signing__DEFAULT_TRUST_MODEL: "collaboratorcommitter"

      # 小内存优化，关闭非必要服务
      FORGEJO__cache__ADAPTER: "twoqueue"
      FORGEJO__cache__HOST: '{"size":100,"recent_ratio":0.25,"ghost_ratio":0.5}'
      FORGEJO__actions__ENABLED: "false"
      FORGEJO__packages__ENABLED: "false"
      FORGEJO__metrics__ENABLED: "false"
      FORGEJO__server__ENABLE_PPROF: "false"
      FORGEJO__migrations__ALLOW_LOCALNETWORKS: "false"
      FORGEJO__other__SHOW_FOOTER_VERSION: "false"

    volumes:
      - /opt/forgejo/data:/var/lib/gitea
      - /etc/localtime:/etc/localtime:ro

    ports:
      # HTTP 仅监听 WireGuard 私网地址
      - "10.66.0.2:3000:3000"

      # Git SSH 提供给 Git 用户访问
      - "2222:2222"

    mem_limit: 1400m
    cpus: 1.75
    pids_limit: 512

    security_opt:
      - no-new-privileges:true

    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
```

有几处可以按需求调整：

- 如果允许公开仓库，把 `FORGEJO__repository__FORCE_PRIVATE` 和 `FORGEJO__service__REQUIRE_SIGNIN_VIEW` 改为 `false`。
- 如果跨仓库 Pull Request 很多，而且希望非仓库协作者也显示签名验证，可把 `collaboratorcommitter` 改为 `committer`。当前设置更严格。
- 如果确实需要软件包仓库或 Actions，要单独评估内存和磁盘。不建议在这台 2 GB 服务器上直接开启 Runner。

检查配置。默认使用 Forgejo 官方镜像站 `data.forgejo.org`，可以避开 Codeberg 公共仓库入口的临时限流：

```bash
cd /opt/forgejo
sudo docker compose config --quiet
```

没有输出就是通过。

### 拉镜像并启动

> 执行身份：`ops@Forgejo`

先单独拉镜像，这样镜像仓库的错误和容器启动的错误不会混在一起：

```bash
cd /opt/forgejo
sudo docker compose pull
sudo docker compose up -d
sudo docker compose ps
sudo docker compose logs --tail=100 forgejo
```

#### 镜像仓库返回 `429 Too Many Requests`

这说明仓库在限流，不是 YAML、目录权限或者 Forgejo 配置的错误。保持镜像地址为：

```yaml
image: data.forgejo.org/forgejo/forgejo:17-rootless
```

如果原地址 `codeberg.org` 返回 429，可以切到上面这个官方镜像站：

```bash
sudo sed -i \
  's#codeberg.org/forgejo/forgejo#data.forgejo.org/forgejo/forgejo#' \
  /opt/forgejo/compose.yaml
sudo docker compose pull
sudo docker compose up -d
```

如果镜像站也返回 429，就别连续重试了，等 30～60 分钟再执行一次 `pull`。公开镜像通常不需要登录；`docker login codeberg.org` 不能保证绕过按 IP 或入口节点执行的限流，对 `data.forgejo.org` 的拉取也不生效。不要为了排错删掉 `/opt/forgejo/data` 或重设它的所有者。

检查监听：

```bash
sudo ss -lntup | grep -E ':(22|2222|3000|51820)'
```

重点看三件事：

- `22` 是宿主机管理 SSH；
- `2222` 是 Forgejo Git SSH；
- `3000` 只能绑定到 `10.66.0.2`，不能是 `0.0.0.0:3000`。

### 创建 Forgejo Web 管理员

> 执行身份：`ops@Forgejo`

用 CLI 创建管理员，省得把安装页面暴露出来：

```bash
cd /opt/forgejo

read -rsp '请输入 Forgejo 管理员密码：' ADMIN_PASSWORD
echo

sudo docker exec -u 1000:1000 forgejo \
  forgejo \
  --work-path /var/lib/gitea \
  --config /var/lib/gitea/custom/conf/app.ini \
  admin user create \
  --username forgeadmin \
  --password "$ADMIN_PASSWORD" \
  --email admin@example.com \
  --admin

unset ADMIN_PASSWORD
```

把 `admin@example.com` 换成真实邮箱。如需创建普通用户，重复类似命令，去掉 `--admin`，再换一下用户名、邮箱和密码。

> 执行身份：`Forgejo 网页`

首次登录后立刻进入“用户设置 → 安全”，启用 TOTP 两步验证，并保存好恢复代码。后续创建的普通用户也会被要求启用 2FA。

### 管理员邮箱填错了怎么办

不用删掉或重建管理员，直接用用户名 `forgeadmin` 登录，不依赖那个错误邮箱。

> 执行身份：`Forgejo 网页`

已经配好 SMTP，能收验证邮件时：

1. 进入“用户设置 → 邮箱／Emails”；
2. 添加正确邮箱并收到验证邮件；
3. 验证通过后，把正确邮箱设为主要邮箱；
4. 确认没问题后删除旧邮箱。

还没配 SMTP、收不到验证邮件时，进入“站点管理 → 用户账号／Users”，编辑 `forgeadmin` 直接改邮箱。只有确认邮箱确实归本人所有，才把它标记为已验证。

如果这个邮箱也用于 Git 和 GPG，本地电脑还要执行：

```bash
git config --global user.email "你的正确邮箱"
```

这只影响以后的新提交，不会改历史提交。GPG 密钥 UID 里的邮箱也应与 Forgejo 已验证邮箱一致。

## 第六步：用 Nginx Proxy Manager 接上 HTTPS

这里的 NPM 是 **Nginx Proxy Manager**，不是 Node.js 的 `npm`。它只装在另一台反向代理服务器上，Forgejo 那台不用装。

### 从宿主机和容器里各测一次

> 执行身份：`root@NPM`

```bash
curl -I http://10.66.0.2:3000
```

如果 NPM 运行在 Docker 容器里，还必须从容器里面再测一次：

```bash
docker ps
docker exec -it <NPM容器名> curl -I http://10.66.0.2:3000
```

容器里没有 `curl` 的话，可以根据镜像环境改用 `wget`，或者先 `docker exec -it <NPM容器名> sh` 进去看看。只有容器里也能访问 `10.66.0.2:3000`，NPM 才能正常反向代理。

宿主机能访问、容器却超时，就检查转发：

```bash
sysctl net.ipv4.ip_forward
```

正常应为 `1`。如果是 `0`：

```bash
echo 'net.ipv4.ip_forward = 1' > /etc/sysctl.d/99-wireguard-docker.conf
sysctl --system
```

然后重新测试。还不行，就查 NPM 宿主机的 Docker FORWARD 链和防火墙，先别去改 Forgejo 的数据或者容器权限。

### 新建 Proxy Host

> 执行身份：`NPM 网页`

进入 **Proxy Hosts → Add Proxy Host**，照这个填：

| 配置项 | 值 |
| --- | --- |
| Domain Names | `git.example.com` |
| Scheme | `http` |
| Forward Hostname/IP | `10.66.0.2` |
| Forward Port | `3000` |
| Cache Assets | 关闭 |
| Block Common Exploits | 开启 |
| Websockets Support | 开启 |

在 **Advanced** 页面加入：

```nginx
merge_slashes off;

client_max_body_size 512m;

proxy_read_timeout 300s;
proxy_send_timeout 300s;

# 大仓库推送时减少代理缓冲
proxy_request_buffering off;
```

NPM 通常会自己生成 `Host`、`X-Forwarded-For`、`X-Forwarded-Proto` 等标准代理请求头，不要盲目添加重复配置覆盖它们。

先保存，确认 HTTP 代理正常。申请证书之前，确认这几件事：

- `git.example.com` 的 A 记录指向 NPM 当前公网 IP；如果有 AAAA 记录，也要正确指向并可用，否则删掉错误的 AAAA；
- NPM 的 `80/tcp` 对所有公网验证来源开放；
- Proxy Host 暂时关闭 **Force SSL**，不设置会拦截验证请求的 Access List；
- 没有地区封锁、上游 WAF 或自定义 Nginx 规则阻断 `/.well-known/acme-challenge/`。

然后进入 **SSL Certificates → Add SSL Certificate → Let’s Encrypt**：

1. Domain Names 只填 `git.example.com`，不要同时填无关域名或通配符；
2. 填写真实邮箱，同意服务条款；
3. 使用 HTTP-01 时关闭 **Use DNS Challenge**；
4. 保存并创建一次全新订单；
5. 签发成功后，回到 Proxy Host 选择证书，开启 **Force SSL** 和 **HTTP/2 Support**；
6. 等网站、克隆和推送全部验证正常后，再考虑开启 HSTS。

> 执行身份：`本地电脑`

访问 `https://git.example.com`，确认：

- 证书有效；
- 不会跳转到内网 IP、`http` 或 `:3000`；
- 能用 `forgeadmin` 登录；
- 页面中的 SSH 克隆地址使用 `ssh-git.example.com:2222`。

### Let’s Encrypt 申请失败时看哪里

先别被 `CryptographyDeprecationWarning: DSA is deprecated` 这种日志带跑偏。它只是依赖库警告，不是失败原因，真正要看的是日志最后的 ACME 错误。

先在外部检查域名解析和 HTTP 验证路径：

```bash
curl -I --connect-timeout 10 \
  http://git.example.com/.well-known/acme-challenge/connectivity-check
```

对不存在的测试令牌返回 OpenResty 的 `404` 是正常的，说明公网请求已经到 NPM 了。不过，这并不能证明真实令牌一定可用。证书还没配置好时，HTTPS 的 SNI 或证书错误暂时也不是 HTTP-01 的根因。

如果出现：

```text
Error finalizing order :: authorizations for these identifiers not found
```

先按上一节确认 DNS、80 端口、Force SSL 和访问控制，再通过 **Add SSL Certificate** 创建一次全新订单。不要连续重复申请，以免撞上失败验证限制。还不行，就查看完整日志：

> 执行身份：`root@NPM`

```bash
docker ps
docker exec -it <NPM容器名> \
  sh -c 'tail -n 200 /data/logs/letsencrypt.log'
```

| 日志关键词 | 处理方式 |
| --- | --- |
| `Timeout during connect` | 检查云防火墙、公网 80、地区封锁和多节点验证可达性 |
| `Invalid response ... 404` | 检查真实 ACME 令牌路径、Proxy Host 和自定义 Nginx 规则 |
| `DNS problem` | 检查 A／AAAA、权威 DNS 和 DNSSEC |
| `Some challenges have failed` | 看它前面的具体挑战错误 |
| 授权为 `valid`，finalize 仍提示找不到授权 | 暂停重试，稍后创建新订单；同时检查 Let’s Encrypt 状态页 |

不要手工删除 `/etc/letsencrypt` 或 `/data/letsencrypt-acme-challenge`，也不用去修 DSA 警告。如果 HTTP-01 反复失败，可以在 NPM 里改用 **DNS Challenge**，配置域名 DNS 服务商的最小权限 API Token。DNS-01 不依赖公网 80 端口。

Let’s Encrypt 的服务状态可以在[官方状态页](https://letsencrypt.status.io/)查。单次历史报错不能直接证明当前存在服务端故障。

## 第七步：Git SSH 与 GPG 签名

SSH 和 GPG 管的是两件事：

- SSH 密钥验证“谁正在拉取或推送”；
- GPG 密钥验证“某个提交是否由持有对应私钥的人签署”；
- 页面显示 Verified 徽章不等于强制签名。必须在分支保护中启用“要求签名提交”，才能拒绝未签名提交。

### Git SSH：本地另生成一把

> 执行身份：`本地电脑`

不要把服务器管理私钥拿来当 Forgejo Git 密钥：

```bash
ssh-keygen -t ed25519 -a 100 \
  -f ~/.ssh/id_ed25519_forgejo \
  -C "forgejo-user"
```

查看公钥：

```bash
cat ~/.ssh/id_ed25519_forgejo.pub
```

### 上传公钥并测试

> 执行身份：`Forgejo 网页`

进入 `用户设置 → SSH / GPG 密钥 → 添加 SSH 密钥`，只上传 `id_ed25519_forgejo.pub` 的内容，私钥不要上传。

> 执行身份：`本地电脑`

```bash
ssh -T \
  -i ~/.ssh/id_ed25519_forgejo \
  -o IdentitiesOnly=yes \
  -p 2222 git@ssh-git.example.com
```

成功时会显示 Forgejo 用户认证成功的信息。Forgejo 不提供普通 Shell，所以不会进入交互式终端。第一次连接时应该核对 SSH 主机密钥指纹，别盲目接受未知主机密钥。

### 配好 SSH config，然后克隆

> 执行身份：`本地电脑`

编辑 `~/.ssh/config`，顺手把权限收紧：

```bash
nano ~/.ssh/config
chmod 600 ~/.ssh/config
```

加入：

```sshconfig
Host ssh-git.example.com
    HostName ssh-git.example.com
    User git
    Port 2222
    IdentityFile ~/.ssh/id_ed25519_forgejo
    IdentitiesOnly yes
```

克隆仓库：

```bash
git clone ssh://git@ssh-git.example.com:2222/所有者/仓库.git
```

例如：

```bash
git clone ssh://git@ssh-git.example.com:2222/sz/dotfiles.git
```

测试拉取和查看状态：

```bash
cd dotfiles
git pull
git status
```

### 可选：让 Git SSH 也经过 NPM

直接连 Forgejo 的方案更简单，性能更好，也便于按真实客户端 IP 审计，所以是首选。只有必须统一入口时才用这一节。

> 执行身份：`NPM 网页`

在 **Streams** 中添加：

```text
Incoming Port: 2222
Forward Host: 10.66.0.2
Forward Port: 2222
Type: TCP
```

> 执行身份：`ops@Forgejo`

把 Compose 中的 SSH 端口绑定从 `"2222:2222"` 改为：

```yaml
- "10.66.0.2:2222:2222"
```

再把：

```yaml
FORGEJO__server__SSH_DOMAIN: "ssh-git.example.com"
```

改为：

```yaml
FORGEJO__server__SSH_DOMAIN: "git.example.com"
```

然后应用：

```bash
cd /opt/forgejo
sudo docker compose up -d
```

这个模式下应取消 Forgejo 公网 `2222` 的开放，只允许 NPM 经 WireGuard 访问；Git SSH 域名也要指向 NPM。

### GPG：给提交签名

> 执行身份：`本地电脑`

生成 GPG 密钥。邮箱用 Forgejo 账户里已经验证的那个：

```bash
gpg --quick-generate-key \
  "SZ <you@example.com>" ed25519 sign 2y
```

查看长格式 Key ID：

```bash
gpg --list-secret-keys --keyid-format=long you@example.com
```

输出里 `sec   ed25519/ABCDEF1234567890 ...` 的 `ABCDEF1234567890` 就是 Key ID。导出公钥：

```bash
gpg --armor --export ABCDEF1234567890 > forgejo-public.asc
cat forgejo-public.asc
```

> 执行身份：`Forgejo 网页`

进入 `用户设置 → SSH / GPG 密钥 → 添加 GPG 密钥`，粘贴 `forgejo-public.asc` 的完整内容。

GPG 私钥和吊销证书要离线备份，不要上传到 Forgejo，也不要提交到 Git 仓库。

> 执行身份：`本地电脑`

```bash
git config --global user.name "SZ"
git config --global user.email "you@example.com"
git config --global user.signingkey "ABCDEF1234567890"
git config --global commit.gpgsign true
git config --global tag.gpgsign true
```

检查最近一次本地提交：

```bash
git log --show-signature -1
```

在测试仓库里做一个签名空提交并推送：

```bash
git commit --allow-empty -S -m "test: verify signed commit"
git push
```

然后去 Forgejo 的提交页面，看有没有显示 **Verified／已验证**。

### 让受保护分支必须使用签名提交

> 执行身份：`Forgejo 网页`

进入 `仓库设置 → 分支 → 保护 main 分支`，按团队需要启用：

- 要求签名提交；
- 禁止强制推送；
- 禁止删除分支；
- 要求 Pull Request；
- 至少一个审批；
- 限制可以直接推送的用户或团队。

如果签名显示未验证，按这个顺序查：

1. 本地 `user.email` 是否和 Forgejo 已验证邮箱一致；
2. Git 使用的 `user.signingkey` 是否正确；
3. 上传的是否为同一把密钥的公钥；
4. 提交者是否属于当前 `collaboratorcommitter` 信任模型允许的范围；
5. 本地 `git log --show-signature -1` 是否显示签名有效。

## 第八步：备份、升级和日常维护

`/opt/forgejo/data` 包含 Git 仓库、SQLite 数据库、Forgejo 配置和重要密钥。小实例最稳妥的备份方式是短暂停止服务后做冷备份，数据库还在写的时候不要只复制 SQLite 文件。

### 冷备份

> 执行身份：`ops@Forgejo`

```bash
cd /opt/forgejo

install -d -m 700 /home/ops/backups
BACKUP_FILE="/home/ops/backups/forgejo-$(date +%F-%H%M).tar.gz"

sudo docker compose stop

sudo nice -n 19 ionice -c3 tar \
  --numeric-owner --xattrs --acls \
  -C /opt/forgejo \
  -czf "$BACKUP_FILE" \
  data compose.yaml

sudo docker compose start

sudo chown ops:ops "$BACKUP_FILE"
chmod 600 "$BACKUP_FILE"

echo "$BACKUP_FILE"
tar -tzf "$BACKUP_FILE" > /dev/null
```

如果备份中途被中断，先把服务拉回来：

```bash
cd /opt/forgejo
sudo docker compose start
```

### 复制到另一台机器

> 执行身份：`本地电脑`

把备份复制到本地或其他备份机。文件名换成上一条命令实际输出的那个：

```bash
scp -i ~/.ssh/id_ed25519_server_admin \
  ops@203.0.113.20:/home/ops/backups/forgejo-YYYY-MM-DD-HHMM.tar.gz \
  ./
```

备份包含敏感配置和密钥，必须当机密文件处理。建议至少保留一份异机或离线副本，并定期验证它能不能正常解压和恢复。

### 升级 Forgejo

> 执行身份：`ops@Forgejo`

每次升级前先完成备份，并确认备份已经复制到其他机器。

```bash
cd /opt/forgejo
sudo docker compose pull
sudo docker compose up -d
sudo docker compose ps
sudo docker compose logs --tail=100 forgejo
```

`17-rootless` 标签用于跟进 Forgejo 17 系列更新。升级到 Forgejo 18 或更高的大版本前，必须先读对应版本的发行说明和升级要求，不要只改标签就盲目升级。

如果升级后需要回滚，也不能只恢复旧镜像；应根据备份、数据库迁移情况和官方升级说明制定恢复步骤。

### 日常维护命令

> 执行身份：`ops@Forgejo`

```bash
# 查看容器状态
sudo docker compose -f /opt/forgejo/compose.yaml ps

# 查看最近日志
sudo docker compose -f /opt/forgejo/compose.yaml logs --tail=100 forgejo

# 持续查看日志
sudo docker compose -f /opt/forgejo/compose.yaml logs -f forgejo

# 查看资源占用
sudo docker stats forgejo

# 查看内存、Swap 和磁盘
free -h
df -h
sudo docker system df

# 检查是否发生 OOM
sudo dmesg -T | grep -iE 'oom|out of memory|killed process'

# 查看监听端口
sudo ss -lntup
```

修改 `compose.yaml` 后：

```bash
cd /opt/forgejo
sudo docker compose config
sudo docker compose up -d
```

不要为了方便长期开启 debug 日志，也不要随意执行 `docker system prune -a`，以免删掉仍需使用的镜像和构建缓存。

## 最后过一遍验收清单

### 服务器与网络安全

- [ ] root 已不能通过 SSH 直接登录；
- [ ] 密码 SSH 登录已关闭，`ops` 密钥登录正常；
- [ ] 非管理员 IP 无法连接宿主机 `22`；
- [ ] 公网无法直接访问 Forgejo 服务器的 `3000`；
- [ ] NPM 可以通过 `10.66.0.2:3000` 访问 Forgejo；
- [ ] WireGuard 的 `51820/udp` 只允许 NPM 公网 IP；
- [ ] NPM 管理界面没有暴露给公网；
- [ ] Docker 容器以 UID/GID `1000:1000` 运行。

### Forgejo 功能

- [ ] `https://git.example.com` 可访问且证书正常；
- [ ] 页面不跳转到内网地址或 `:3000`；
- [ ] 公开注册已关闭；
- [ ] Forgejo 管理员和普通用户均启用 2FA；
- [ ] 新建仓库默认为私有；
- [ ] Git SSH 克隆、拉取和推送均正常；
- [ ] Git SSH 不提供交互式 Shell；
- [ ] GPG 签名提交显示已验证；
- [ ] 未签名提交不能推送到受保护分支；
- [ ] 备份已复制到另一台机器，并通过压缩包完整性检查。

### 资源检查

- [ ] 常态下没有持续大量使用 Swap；
- [ ] `dmesg` 没有新的 OOM 记录；
- [ ] 磁盘空间充足，日志没有无限增长；
- [ ] 没有在这台 2 GB 服务器上额外部署 Runner、独立数据库或大型索引服务。

如果出现持续 Swap、频繁 OOM 或大型仓库克隆明显卡顿，优先把内存升到 4 GB，而不是继续加 Swap。

## 常见故障速查

| 现象 | 优先检查 |
| --- | --- |
| `cd /opt/forgejo` 权限不足 | 顶层目录应为 `root:ops`、`0750`；不要递归修改 `data` 的所有者 |
| 镜像拉取返回 `429` | 使用 `data.forgejo.org` 官方镜像站；停止连续重试 |
| `REMOTE HOST IDENTIFICATION HAS CHANGED` | 先独立核对新指纹，再用 `ssh-keygen -R` 清除旧记录 |
| NPM 的 `/etc/wireguard` 不存在 | 通常只是尚未安装 WireGuard，装好并创建目录 |
| `ping 10.66.0.2` 全部丢包 | 先看 `wg show` 有没有握手，再测 HTTP；ping 不是唯一判据 |
| WireGuard 没有握手 | 检查 Endpoint、两端公私钥、UDP 51820 云防火墙／UFW 和 AllowedIPs |
| NPM 宿主机能访问 Forgejo，容器不能 | 检查 `net.ipv4.ip_forward`、Docker FORWARD 链和防火墙 |
| NPM 返回 `502 Bad Gateway` | WireGuard 是否握手；Forgejo 是否绑定 `10.66.0.2:3000`；NPM 容器内能否访问该地址 |
| 网页跳转到错误域名或端口 | `DOMAIN`、`ROOT_URL`、NPM Forward 配置是否一致 |
| Forgejo 中客户端 IP 显示异常 | `REVERSE_PROXY_TRUSTED_PROXIES` 是否为 NPM 的真实私网地址，不能设为 `*` |
| 证书日志只有 DSA 警告 | 这是弃用警告，继续找真正的 ACME 错误 |
| 证书提示 `authorizations ... not found` | 创建全新订单并检查日志中此前的挑战结果，不要反复提交 |
| SSH 显示 `Permission denied` | 是否使用 `git` 用户、端口 `2222`、正确私钥；公钥是否已添加到正确用户 |
| SSH 登录后没有 Shell | 正常现象，Forgejo Git SSH 只提供 Git 操作 |
| 管理员邮箱填错且收不到验证邮件 | 通过站点管理的用户编辑功能修正 |
| GPG 提交未验证 | 邮箱、Key ID、公钥、提交者身份和信任模型是否匹配 |
| 容器反复重启或 Git 操作被杀 | 查看 `docker logs`、`docker stats` 和内核 OOM 日志；降低并发或升级内存 |
| 修改防火墙后无法管理服务器 | 使用保留的旧会话恢复规则；如果旧会话也断开，只能走云厂商控制台或救援模式 |

## 官方资料

- [Forgejo：使用 Docker 安装](https://forgejo.org/docs/latest/admin/installation/docker/)
- [Forgejo：反向代理配置](https://forgejo.org/docs/latest/admin/setup/reverse-proxy/)
- [Forgejo：推荐设置与性能建议](https://forgejo.org/docs/latest/admin/setup/recommendations/)
- [Forgejo：完整配置项说明](https://forgejo.org/docs/latest/admin/config-cheat-sheet/)
- [Nginx Proxy Manager](https://nginxproxymanager.com/)
