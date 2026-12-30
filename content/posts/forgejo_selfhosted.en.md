---
title: "Setting Up Forgejo on a 2 GB Server"
description: "From a bare server to a working Git service: SSH hardening, WireGuard, Docker, NPM certificates, GPG signing, and backups."
date: 2026-12-30T15:45:00+08:00
lastmod: 2026-12-30T15:45:00+08:00
draft: false
categories: ["Tutorials"]
tags: ["Forgejo", "Self-Hosting", "Docker", "WireGuard", "Nginx Proxy Manager", "SSH", "GPG"]
summary: "Can a 2-core, 2 GB server run a respectable Git service? The setup that worked for me was Forgejo's rootless Docker image with SQLite, plus Nginx Proxy Manager on another machine for HTTPS. This walkthrough covers the ops account, a WireGuard private network, firewalls, the Forgejo deployment, Git over SSH, GPG signing, backups, and a final checklist, with the user for each command marked throughout."
---

I've long wanted a place of my own for my code. GitHub is easy enough, but with a little 2-core, 2 GB server sitting around, why not try Forgejo?

The budget is small but the wish list is not: working HTTPS, smooth Git over SSH, and ideally a Verified badge on signed commits. Everything memory-hungry — Actions, the package registry, and a CI runner — is out. The setup that stuck: Forgejo on the rootless Docker image with SQLite, and Nginx Proxy Manager (NPM for short) on another server to handle HTTPS and reverse proxying. WireGuard connects the two machines.

This is the walkthrough from creating the admin account all the way to backups and upgrades. Commands follow the order I deployed things, and each step ends with what you should see. Domains and IPs here are examples; swap in yours before you start.

## Before You Start

Forgejo runs on a 2-core, 2 GB server; NPM runs on another one. Both use Ubuntu 22.04 or 24.04. If you're on Debian, replace `ubuntu` with `debian` in the Docker repository URL when you get to that step.

Here is what you need beforehand:

- Two servers you can reach over SSH, and access to your cloud provider's console;
- Two domain names: `git.example.com` for the web UI and `ssh-git.example.com` for Git over SSH, with their A records already in place;
- An SSH key on your local machine — or generate one in the next step;
- Public access to ports `80/tcp` and `443/tcp` on the NPM server, which the certificate request needs;
- An uninterrupted stretch of time. Switching machines, closing windows, or skipping steps is the quickest way to get stuck on permissions or networking.

### What You End Up With

```text
Browser / Git HTTPS
        │
        ▼
https://git.example.com
Another server: Nginx Proxy Manager
        │ HTTP, over the WireGuard private network
        ▼
Forgejo server: 10.66.0.2:3000

Git SSH
        │
        ▼
ssh://git@ssh-git.example.com:2222
Forgejo's built-in SSH server

Server administration
        │
        ▼
ops@Forgejo-server-public-IP:22
Host OpenSSH, key-only login
```

The setup includes:

- Forgejo from the official `17-rootless` Docker image, managed by Docker Compose;
- SQLite as the database; no separate PostgreSQL, Redis, or CI runner;
- NPM on another server, handling HTTPS and the web reverse proxy;
- WireGuard linking the NPM server and the Forgejo server;
- `22/tcp` for host administration and `2222/tcp` for Forgejo's Git SSH;
- SSH keys for Git authentication and GPG keys for verifying commit signatures;
- public registration disabled, two-factor authentication enforced for every user, and new repositories private by default.

### Example Values

Replace every example below with your own values first:

| Item | Example |
| --- | --- |
| Forgejo web domain | `git.example.com` |
| Git SSH domain | `ssh-git.example.com` |
| NPM public IP | `203.0.113.10` |
| Forgejo public IP | `203.0.113.20` |
| Fixed public IP of the admin's local machine | `198.51.100.5` |
| NPM WireGuard IP | `10.66.0.1` |
| Forgejo WireGuard IP | `10.66.0.2` |
| Forgejo host admin account | `ops` |
| Forgejo web admin | `forgeadmin` |

Add two A records in DNS first:

```text
git.example.com       A  203.0.113.10
ssh-git.example.com   A  203.0.113.20
```

If the two servers can already talk over a VPC private network, skip the WireGuard section and replace every `10.66.0.x` below with the existing private addresses.

### Who Runs Each Command

Most operations in this post come with the user that should run them. For reference:

| Marker | Meaning |
| --- | --- |
| `Local machine` | Run on your own computer, not as root |
| `root@Forgejo` | Logged in directly as root on the Forgejo server; only for setting up `ops` |
| `ops@Forgejo` | Logged in as `ops`, using `sudo` for administrative commands |
| `root@NPM` | Run as root or a sudo-capable admin on the NPM server |
| `Forgejo web UI` | Work in Forgejo's web administration interface |
| `NPM web UI` | Work in Nginx Proxy Manager's web interface |

The rules for switching users are short:

1. root only creates `ops` and installs its initial login public key.
2. Once `ops` can log in and use `sudo`, all further work on the Forgejo server uses `ops`.
3. After the SSH configuration is hardened, root can no longer log in over SSH.
4. Don't add `ops` to the `docker` group. Run Docker commands with `sudo` so you don't quietly leave a permanent root-equivalent privilege lying around.

### Suggested Order and Checkpoints

Work through this in order and don't skip ahead:

1. Create and verify `ops`, then harden SSH.
2. Prepare Swap, Docker, and the base packages.
3. Plan the WireGuard addresses and confirm the two sides complete a handshake.
4. Configure the cloud firewall and UFW while keeping your admin path open.
5. Create the Forgejo directories and start the container.
6. Confirm both the NPM host and the NPM container can reach Forgejo.
7. Configure the Proxy Host, then request the certificate.
8. Configure Git over SSH, GPG, branch protection, and off-machine backups.

If the server is already partly configured, don't blindly recreate keys, Swap, users, or data directories. Check the current state first, then apply the relevant fix from this guide.

{{< callout type="warning" title="Keep an SSH session open while you deploy" >}}
Every time you change SSH or the firewall, test a new connection in a separate window. Don't close the old session until the new one works. If you lock yourself out, your only way back is the cloud console or rescue mode.
{{< /callout >}}

## Step 1: Prepare the ops Account and SSH

### Generate an Admin Key Locally

> Run as: `Local machine`

If you already have an Ed25519 key dedicated to server administration, skip the key-generation step. Otherwise:

```bash
ssh-keygen -t ed25519 -a 100 \
  -f ~/.ssh/id_ed25519_server_admin \
  -C "forgejo-server-admin"
```

Show the public key:

```bash
cat ~/.ssh/id_ed25519_server_admin.pub
```

Only the `.pub` file goes to the server. Never upload or copy the private key to Forgejo.

Log in to the Forgejo server the way your cloud provider gave you:

```bash
ssh root@203.0.113.20
```

### Create ops as root

> Run as: `root@Forgejo`

This is the only part of the whole guide that runs directly as root on the Forgejo server.

```bash
apt update
apt install -y sudo
adduser ops
usermod -aG sudo ops
```

Create the SSH directory and paste the full contents of your local `id_ed25519_server_admin.pub` into `authorized_keys`:

```bash
install -d -m 700 -o ops -g ops /home/ops/.ssh
nano /home/ops/.ssh/authorized_keys
```

After saving, lock down the permissions:

```bash
chmod 600 /home/ops/.ssh/authorized_keys
chown ops:ops /home/ops/.ssh/authorized_keys
```

### Test the ops Login

> Run as: `Local machine`. Keep the original root session open; don't exit it yet.

```bash
ssh -i ~/.ssh/id_ed25519_server_admin ops@203.0.113.20
```

Once logged in, check:

```bash
whoami
sudo -v
sudo whoami
```

The expected outputs are `ops` and `root`.

From here on, every later Forgejo server command is run as `ops@Forgejo`. Don't keep using the root session for day-to-day deployment.

### Harden the Host's SSH

> Run as: `ops@Forgejo`

Create a drop-in SSH configuration file with high precedence:

```bash
sudo nano /etc/ssh/sshd_config.d/00-hardening.conf
```

Add:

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

Check the syntax and the effective configuration:

```bash
sudo sshd -t
sudo sshd -T | grep -E 'permitrootlogin|passwordauthentication|kbdinteractiveauthentication|allowusers'
```

When the output looks right, reload:

```bash
sudo systemctl reload ssh
```

Then go back to your local machine and test again **in a new window**:

```bash
ssh -i ~/.ssh/id_ed25519_server_admin ops@203.0.113.20
```

Only after the new connection succeeds is this step done. You can keep the old session open for a little while longer.

### When SSH Says `REMOTE HOST IDENTIFICATION HAS CHANGED`

That warning means the host key the server now presents differs from the old entry in your local `known_hosts`. It is common after a reinstall. If the server was not reinstalled, treat it as a security incident first.

Look up the current fingerprint in the cloud console or in a still-trusted session:

```bash
sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

Once it matches the new fingerprint in the SSH warning, remove the old local entry:

```bash
ssh-keygen -R 203.0.113.20
```

On Windows, `known_hosts` is usually at `C:\Users\your-username\.ssh\known_hosts`. Manually deleting just the line named in the warning is not a great idea; the same host can have other stale entries.

Reconnect and verify the fingerprint again:

```bash
ssh -i ~/.ssh/id_ed25519_server_admin ops@203.0.113.20
```

For a non-standard port, include the port when removing the entry, for example for Git SSH:

```bash
ssh-keygen -R "[203.0.113.20]:2222"
```

If you cannot confirm the fingerprint over a separate trusted channel, don't connect and don't permanently set `StrictHostKeyChecking=no` to bypass the check.

## Step 2: Swap and Docker

### Add 2 GB of Swap If There Isn't Any

> Run as: `ops@Forgejo`

2 GB is enough to run Forgejo, but upgrades and large Git operations can spike memory. Adding 2 GB of Swap lowers the odds of an OOM kill. Swap is not a substitute for physical memory, of course.

Check the current state first:

```bash
free -h
swapon --show
```

If Swap already exists, skip the creation step. Otherwise:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

Make it persistent and lower the tendency to swap actively:

```bash
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/90-forgejo.conf
sudo sysctl --system
```

Check once more:

```bash
free -h
swapon --show
```

### Install Docker

> Run as: `ops@Forgejo`

```bash
sudo apt update
sudo apt install -y ca-certificates curl gnupg ufw wireguard
```

Add Docker's official repository:

```bash
sudo install -m 0755 -d /etc/apt/keyrings

curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  | sudo gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg

sudo chmod a+r /etc/apt/keyrings/docker.gpg
```

Add the repository:

```bash
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
  https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
```

Install Docker:

```bash
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io \
  docker-buildx-plugin docker-compose-plugin
```

Verify:

```bash
sudo docker version
sudo docker compose version
```

If both print a version, you can move on.

## Step 3: Connect the Two Servers with WireGuard

If the two servers can already talk over a VPC private network, skip this whole section. Install WireGuard on the hosts — not inside the NPM container.

### Plan the Addresses First

An `Interface Address` is a tunnel IP you choose yourself. It is not assigned by DHCP, and it isn't a public IP, a Docker container IP, or `127.0.0.1`. This guide uses:

| Node | Tunnel address |
| --- | --- |
| NPM | `10.66.0.1/24` |
| Forgejo | `10.66.0.2/24` |
| Tunnel subnet | `10.66.0.0/24` |

Check the existing addresses and routes on both ends:

```bash
ip -4 addr show
ip route
```

If NPM runs Docker, also check the Docker subnets:

> Run as: `root@NPM`

```bash
docker network inspect $(docker network ls -q) \
  --format '{{.Name}} {{range .IPAM.Config}}{{.Subnet}} {{end}}'
```

Make sure `10.66.0.0/24` doesn't overlap any existing LAN, VPC, VPN, or Docker network. If it does, switch everything to another free subnet, such as `10.77.88.0/24`; remember to update every address, port binding, trusted proxy, and firewall rule along the way.

### Configure the Forgejo Side

> Run as: `ops@Forgejo`

Generate the keys (don't overwrite existing ones):

```bash
sudo install -d -m 700 /etc/wireguard
sudo sh -c 'umask 077; wg genkey > /etc/wireguard/private.key'
sudo sh -c 'cat /etc/wireguard/private.key | wg pubkey > /etc/wireguard/public.key'
sudo cat /etc/wireguard/public.key
```

Note the public key. Create the configuration:

```bash
sudo nano /etc/wireguard/wg0.conf
```

Add:

```ini
[Interface]
Address = 10.66.0.2/24
ListenPort = 51820
PrivateKey = contents of the Forgejo server's private.key

[Peer]
PublicKey = contents of the NPM server's public.key
AllowedIPs = 10.66.0.1/32
PersistentKeepalive = 25
```

### Configure the NPM Side

> Run as: `root@NPM`. If you're using an ordinary admin account, add `sudo` to the commands yourself.

If `/etc/wireguard` doesn't exist, that usually just means WireGuard isn't installed yet, not that something is broken:

```bash
apt update
apt install -y wireguard
install -d -m 700 /etc/wireguard
sh -c 'umask 077; wg genkey > /etc/wireguard/private.key'
sh -c 'cat /etc/wireguard/private.key | wg pubkey > /etc/wireguard/public.key'
cat /etc/wireguard/public.key
```

Create `/etc/wireguard/wg0.conf`:

```ini
[Interface]
Address = 10.66.0.1/24
PrivateKey = contents of the NPM server's private.key

[Peer]
PublicKey = contents of the Forgejo server's public.key
Endpoint = 203.0.113.20:51820
AllowedIPs = 10.66.0.2/32
PersistentKeepalive = 25
```

NPM is the side that initiates the connection, so it doesn't need `ListenPort`. The key pairing must be:

```text
NPM:     Interface PrivateKey = NPM private key; Peer PublicKey = Forgejo public key
Forgejo: Interface PrivateKey = Forgejo private key; Peer PublicKey = NPM public key
```

If either side regenerates its key, copy the new public key to the other side.

### Start It and Confirm a Real Handshake

First allow `51820/udp` on the Forgejo server in the cloud firewall, restricted to NPM's actual public egress IP.

> Run as: `ops@Forgejo`

```bash
sudo chmod 600 /etc/wireguard/wg0.conf
sudo systemctl enable --now wg-quick@wg0
sudo wg show wg0
```

> Run as: `root@NPM`

```bash
chmod 600 /etc/wireguard/wg0.conf
systemctl enable --now wg-quick@wg0
wg show wg0
ip addr show dev wg0
ip route get 10.66.0.2
```

`ip route get` should show the route going through `wg0` with source `10.66.0.1`. Eventually `wg show` should include:

```text
latest handshake: ...
transfer: ... received, ... sent
```

**A handshake with data actually received means the tunnel is up.** ICMP rules may block `ping`, so it isn't the only test:

```bash
ping -c 3 10.66.0.2
```

At this point Forgejo isn't running yet, so a refused connection to `10.66.0.2:3000` is expected. Once Forgejo is deployed, check application connectivity with:

```bash
curl -I --connect-timeout 5 http://10.66.0.2:3000
```

If there is no handshake, check these in order:

1. Whether `wg-quick@wg0` is `active` on both ends;
2. Whether NPM's `Endpoint` uses Forgejo's current public IP and `51820`;
3. Whether both sides' public and private keys follow the pairing above;
4. Whether the cloud firewall and UFW let NPM's real egress IP reach `51820/udp` on Forgejo;
5. Whether each side's `AllowedIPs` is the other tunnel IP with a `/32`;
6. Whether Forgejo is listening on UDP `51820`: `sudo ss -lunp | grep 51820`.

### After You Change the Endpoint

> Run as: `root@NPM`

After editing `/etc/wireguard/wg0.conf`, restart:

```bash
systemctl restart wg-quick@wg0
systemctl status wg-quick@wg0 --no-pager
wg show wg0
```

If it fails, read the logs:

```bash
journalctl -u wg-quick@wg0 -n 100 --no-pager
```

Restarting the tunnel briefly interrupts tunnel traffic, but does not restart the NPM or Forgejo containers.

## Step 4: Tighten the Firewall

> Run as: `ops@Forgejo`

Replace the example IPs with your own, then run:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow only the admin IP to manage the host
sudo ufw allow from 198.51.100.5 to any port 22 proto tcp

# Allow only NPM to establish WireGuard
sudo ufw allow from 203.0.113.10 to any port 51820 proto udp

# Forgejo Git SSH; restrict the source further in the cloud firewall if users have fixed IPs
sudo ufw allow 2222/tcp

# Allow only NPM to reach Forgejo HTTP over WireGuard
sudo ufw allow in on wg0 from 10.66.0.1 to 10.66.0.2 port 3000 proto tcp
```

Check the rules, then enable UFW:

```bash
sudo ufw status verbose
sudo ufw enable
sudo ufw status verbose
```

### Don't Forget the Cloud Firewall

| Port | Source | Purpose |
| --- | --- | --- |
| `22/tcp` | Admin IP only | Host administration |
| `51820/udp` | NPM public IP only | WireGuard |
| `2222/tcp` | Git users' IPs, or as needed | Forgejo Git SSH |
| `3000/tcp` | Not exposed publicly | WireGuard private network only |

{{< callout type="warning" title="Don't rely on UFW alone to block Docker ports" >}}
Publishing a Docker port manipulates iptables and can bypass UFW in some setups. This plan also binds HTTP's `3000` to the WireGuard address only, so it never appears on `0.0.0.0`. To restrict who can reach `2222`, set that in the cloud firewall as well.
{{< /callout >}}

### On the NPM Server

> Run as: `root@NPM`

Usually you only need:

- `22/tcp`: admin IP only;
- `80/tcp` and `443/tcp`: public access and certificate issuance. During HTTP-01 validation you cannot limit these to the admin IP or block validation requests by region;
- The NPM admin port, for example `81/tcp`: admin IP only;
- Don't open Forgejo's `3000` or `2222` ports to the whole internet on the NPM server.

## Step 5: Deploy Forgejo

### Get the Directory Permissions Right

> Run as: `ops@Forgejo`

Set the top-level directory to `root:ops` with mode `0750`, so `ops` can enter and read it but still needs `sudo` to change configuration. The data directory must belong to the container's UID/GID `1000:1000`:

```bash
sudo install -d -m 0750 -o root -g ops /opt/forgejo
sudo install -d -m 0750 -o 1000 -g 1000 /opt/forgejo/data

id
ls -ld /opt/forgejo /opt/forgejo/data
cd /opt/forgejo
```

The `id` output should include the `ops` group. If an existing directory is owned by `root:root`, fix only the top level:

```bash
sudo chown root:ops /opt/forgejo
sudo chmod 0750 /opt/forgejo
```

{{< callout type="warning" title="Don't reach for chmod -R 777" >}}
Don't run `chmod -R 777 /opt/forgejo`, and don't run `chown -R ops:ops /opt/forgejo` either. The latter breaks the UID/GID ownership the container's data directory expects. It is normal that `ops` cannot enter `data`; inspect it with `sudo ls -la /opt/forgejo/data`.
{{< /callout >}}

### Write compose.yaml

> Run as: `ops@Forgejo`

```bash
sudo nano /opt/forgejo/compose.yaml
```

Add:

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

      # Limit the Go application's own memory; Git child processes can use more
      GOMEMLIMIT: "900MiB"

      FORGEJO__database__DB_TYPE: "sqlite3"

      FORGEJO__server__PROTOCOL: "http"
      FORGEJO__server__DOMAIN: "git.example.com"
      FORGEJO__server__ROOT_URL: "https://git.example.com/"
      FORGEJO__server__HTTP_ADDR: "0.0.0.0"
      FORGEJO__server__HTTP_PORT: "3000"

      # Forgejo's built-in Git SSH
      FORGEJO__server__DISABLE_SSH: "false"
      FORGEJO__server__START_SSH_SERVER: "true"
      FORGEJO__server__BUILTIN_SSH_SERVER_USER: "git"
      FORGEJO__server__SSH_DOMAIN: "ssh-git.example.com"
      FORGEJO__server__SSH_PORT: "2222"
      FORGEJO__server__SSH_LISTEN_PORT: "2222"

      # Trust only NPM's actual private address; never set this to *
      FORGEJO__security__REVERSE_PROXY_TRUSTED_PROXIES: "10.66.0.1"
      FORGEJO__security__INSTALL_LOCK: "true"
      FORGEJO__security__GLOBAL_TWO_FACTOR_REQUIREMENT: "all"
      FORGEJO__security__DISABLE_GIT_HOOKS: "true"

      # Private instance
      FORGEJO__service__DISABLE_REGISTRATION: "true"
      FORGEJO__service__REQUIRE_SIGNIN_VIEW: "true"

      # Disallow account passwords for HTTP Basic; access tokens and OAuth Basic still work
      FORGEJO__service__ENABLE_BASIC_AUTHENTICATION: "false"

      FORGEJO__repository__DEFAULT_PRIVATE: "private"
      FORGEJO__repository__FORCE_PRIVATE: "true"
      FORGEJO__repository__MAX_CREATION_LIMIT: "50"
      FORGEJO__repository__ENABLE_PUSH_CREATE_USER: "false"
      FORGEJO__admin__DISABLE_REGULAR_ORG_CREATION: "true"

      # Strict signing trust: repository collaborators' keys, matching the committer
      FORGEJO__repository.signing__DEFAULT_TRUST_MODEL: "collaboratorcommitter"

      # Small-memory optimizations: turn off non-essential services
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
      # HTTP listens only on the WireGuard private address
      - "10.66.0.2:3000:3000"

      # Git SSH for Git users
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

A few things you may want to change:

- To allow public repositories, set `FORGEJO__repository__FORCE_PRIVATE` and `FORGEJO__service__REQUIRE_SIGNIN_VIEW` to `false`.
- If there are many cross-repository pull requests and non-collaborators should show a verified signature too, change `collaboratorcommitter` to `committer`. The current setting is stricter.
- If you really need packages or Actions, assess memory and disk separately. Don't start a runner directly on this 2 GB server.

Check the configuration. The default here uses Forgejo's official mirror, `data.forgejo.org`, which avoids temporary rate limits at the Codeberg public entry point:

```bash
cd /opt/forgejo
sudo docker compose config --quiet
```

No output means it passed.

### Pull the Image and Start Up

> Run as: `ops@Forgejo`

Pull the image on its own first, so a registry error doesn't get mixed up with a container startup error:

```bash
cd /opt/forgejo
sudo docker compose pull
sudo docker compose up -d
sudo docker compose ps
sudo docker compose logs --tail=100 forgejo
```

#### If the Registry Returns `429 Too Many Requests`

That is the registry rate-limiting you, not a YAML, directory-permission, or Forgejo configuration error. Keep the image address as:

```yaml
image: data.forgejo.org/forgejo/forgejo:17-rootless
```

If the original `codeberg.org` address returns 429, switch to the official mirror above:

```bash
sudo sed -i \
  's#codeberg.org/forgejo/forgejo#data.forgejo.org/forgejo/forgejo#' \
  /opt/forgejo/compose.yaml
sudo docker compose pull
sudo docker compose up -d
```

If the mirror returns 429 too, stop retrying and wait 30–60 minutes before pulling again. Public images normally need no login; `docker login codeberg.org` is not guaranteed to bypass IP- or entry-node-based rate limits and won't affect pulls from `data.forgejo.org`. Don't delete `/opt/forgejo/data` or reset its ownership to troubleshoot.

Check the listening sockets:

```bash
sudo ss -lntup | grep -E ':(22|2222|3000|51820)'
```

Focus on three things:

- `22` is host administration SSH;
- `2222` is Forgejo Git SSH;
- `3000` must bind to `10.66.0.2` only, never `0.0.0.0:3000`.

### Create the Forgejo Web Admin

> Run as: `ops@Forgejo`

Create the admin from the CLI instead of exposing the installation page:

```bash
cd /opt/forgejo

read -rsp 'Forgejo admin password: ' ADMIN_PASSWORD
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

Replace `admin@example.com` with a real address. To add a normal user, repeat the same kind of command without `--admin` and with a different username, email, and password.

> Run as: `Forgejo web UI`

Right after your first login, go to User Settings → Security, enable TOTP two-factor authentication, and save the recovery codes. Normal users you create later will also be required to use 2FA.

### If You Entered the Wrong Admin Email

You don't need to delete or recreate the admin. Log in with the username `forgeadmin`, which doesn't depend on the mistyped address.

> Run as: `Forgejo web UI`

With SMTP already configured and verification mail working:

1. Go to User Settings → Emails.
2. Add the correct address and verify the email you receive.
3. After verification, set the correct address as primary.
4. Once it's right, delete the old address.

Without SMTP, or when no verification mail arrives, go to Site Administration → User Accounts, edit `forgeadmin`, and fix the address directly. Mark it verified only if you are certain the address belongs to you.

If that email is also used for Git and GPG, run this on your local machine:

```bash
git config --global user.email "your-correct-email"
```

This only affects new commits, not existing history. The email in the GPG key's UID should also match Forgejo's verified email.

## Step 6: Put HTTPS in Front with Nginx Proxy Manager

NPM here is **Nginx Proxy Manager**, not Node.js's `npm`. It runs only on the separate reverse-proxy server; the Forgejo server does not need it.

### Test It from the Host and from the Container

> Run as: `root@NPM`

```bash
curl -I http://10.66.0.2:3000
```

If NPM runs in a Docker container, test again from inside the container:

```bash
docker ps
docker exec -it <NPM-container-name> curl -I http://10.66.0.2:3000
```

If the container has no `curl`, try `wget` depending on its base image, or open a shell first with `docker exec -it <NPM-container-name> sh`. NPM can only reverse-proxy successfully if the container itself can reach `10.66.0.2:3000`.

If the host can reach it but the container times out, check forwarding:

```bash
sysctl net.ipv4.ip_forward
```

The normal value is `1`. If it is `0`:

```bash
echo 'net.ipv4.ip_forward = 1' > /etc/sysctl.d/99-wireguard-docker.conf
sysctl --system
```

Then test again. If it still fails, inspect the NPM host's Docker FORWARD chain and firewall before touching Forgejo's data or container permissions.

### Create the Proxy Host

> Run as: `NPM web UI`

Go to **Proxy Hosts → Add Proxy Host** and fill it in as follows:

| Field | Value |
| --- | --- |
| Domain Names | `git.example.com` |
| Scheme | `http` |
| Forward Hostname/IP | `10.66.0.2` |
| Forward Port | `3000` |
| Cache Assets | Off |
| Block Common Exploits | On |
| Websockets Support | On |

On the **Advanced** page, add:

```nginx
merge_slashes off;

client_max_body_size 512m;

proxy_read_timeout 300s;
proxy_send_timeout 300s;

# Reduce proxy buffering for large repository pushes
proxy_request_buffering off;
```

NPM normally generates the standard `Host`, `X-Forwarded-For`, `X-Forwarded-Proto`, and other proxy headers. Don't add duplicates that override them.

Save and confirm the plain HTTP proxy works. Before requesting the certificate, confirm:

- `git.example.com`'s A record points to NPM's current public IP; if an AAAA record exists, it must also point somewhere right and work — otherwise delete the bad AAAA;
- NPM's `80/tcp` is open to all public validation sources;
- **Force SSL** is off for now, and no Access List blocks validation requests;
- no regional block, upstream WAF, or custom Nginx rule blocks `/.well-known/acme-challenge/`.

Then go to **SSL Certificates → Add SSL Certificate → Let's Encrypt**:

1. Put only `git.example.com` in Domain Names. Don't add unrelated domains or a wildcard.
2. Enter a real email address and accept the terms.
3. For HTTP-01, turn **Use DNS Challenge** off.
4. Save and create a brand-new order.
5. After it is issued, return to the Proxy Host, select the certificate, and turn on **Force SSL** and **HTTP/2 Support**.
6. Only consider HSTS after the site, clones, and pushes have all been verified.

> Run as: `Local machine`

Visit `https://git.example.com` and confirm:

- the certificate is valid;
- you aren't redirected to an internal IP, `http`, or `:3000`;
- you can log in as `forgeadmin`;
- the SSH clone URL in the UI uses `ssh-git.example.com:2222`.

### When Let's Encrypt Fails

Don't be distracted by `CryptographyDeprecationWarning: DSA is deprecated`. It's only a dependency warning; the real cause is the ACME error at the end of the log.

First check DNS resolution and the HTTP validation path from outside:

```bash
curl -I --connect-timeout 10 \
  http://git.example.com/.well-known/acme-challenge/connectivity-check
```

A `404` from OpenResty for a nonexistent test token is normal. It shows the public request reached NPM, but it doesn't prove a real token will work. While the certificate is not configured yet, HTTPS SNI or certificate errors are not the root cause of HTTP-01 either.

If you see:

```text
Error finalizing order :: authorizations for these identifiers not found
```

Confirm DNS, port 80, Force SSL, and access controls from the previous section, then create a brand-new order through **Add SSL Certificate**. Don't submit repeatedly, or you may hit the failed-validation limit. If it still fails, read the full log:

> Run as: `root@NPM`

```bash
docker ps
docker exec -it <NPM-container-name> \
  sh -c 'tail -n 200 /data/logs/letsencrypt.log'
```

| Log keyword | What to do |
| --- | --- |
| `Timeout during connect` | Check the cloud firewall, public port 80, regional blocks, and reachability from multiple validation nodes |
| `Invalid response ... 404` | Check the actual ACME token path, the Proxy Host, and custom Nginx rules |
| `DNS problem` | Check A/AAAA, authoritative DNS, and DNSSEC |
| `Some challenges have failed` | Read the specific challenge error above it |
| Authorization is `valid` but finalize still says the authorization is missing | Pause and retry later with a new order; also check Let's Encrypt's status page |

Don't manually delete `/etc/letsencrypt` or `/data/letsencrypt-acme-challenge`, and don't try to fix the DSA warning. If HTTP-01 keeps failing, switch to **DNS Challenge** in NPM and configure a least-privilege API token from your DNS provider. DNS-01 does not depend on public port 80.

Check [Let's Encrypt's status page](https://letsencrypt.status.io/) for current service status. One old error does not prove there is an outage right now.

## Step 7: Git over SSH and GPG Signing

SSH and GPG do different jobs:

- An SSH key proves who is pulling or pushing.
- A GPG key proves a commit was signed by someone holding the corresponding private key.
- The Verified badge does not enforce signing. You have to enable “require signed commits” in branch protection to reject unsigned commits.

### Git over SSH: a Separate Key

> Run as: `Local machine`

Don't reuse your server admin private key as a Forgejo Git key:

```bash
ssh-keygen -t ed25519 -a 100 \
  -f ~/.ssh/id_ed25519_forgejo \
  -C "forgejo-user"
```

Show the public key:

```bash
cat ~/.ssh/id_ed25519_forgejo.pub
```

### Upload the Key and Test It

> Run as: `Forgejo web UI`

Go to User Settings → SSH / GPG Keys → Add SSH Key and upload only the contents of `id_ed25519_forgejo.pub`. Never upload the private key.

> Run as: `Local machine`

```bash
ssh -T \
  -i ~/.ssh/id_ed25519_forgejo \
  -o IdentitiesOnly=yes \
  -p 2222 git@ssh-git.example.com
```

On success it prints a Forgejo user authentication message. Forgejo doesn't provide a normal shell, so you won't get an interactive terminal. The first time you connect, check the SSH host-key fingerprint instead of blindly accepting an unknown key.

### Set Up SSH config, Then Clone

> Run as: `Local machine`

Edit `~/.ssh/config` and tighten its permissions:

```bash
nano ~/.ssh/config
chmod 600 ~/.ssh/config
```

Add:

```sshconfig
Host ssh-git.example.com
    HostName ssh-git.example.com
    User git
    Port 2222
    IdentityFile ~/.ssh/id_ed25519_forgejo
    IdentitiesOnly yes
```

Clone a repository:

```bash
git clone ssh://git@ssh-git.example.com:2222/owner/repository.git
```

For example:

```bash
git clone ssh://git@ssh-git.example.com:2222/sz/dotfiles.git
```

Test a pull and check the status:

```bash
cd dotfiles
git pull
git status
```

### Optional: Send Git over SSH Through NPM

Connecting straight to Forgejo is simpler, faster, and gives cleaner auditing by real client IP, so it's the preferred setup. Use this section only if you must have a single entry point.

> Run as: `NPM web UI`

Add a stream under **Streams**:

```text
Incoming Port: 2222
Forward Host: 10.66.0.2
Forward Port: 2222
Type: TCP
```

> Run as: `ops@Forgejo`

Change the Compose SSH port binding from `"2222:2222"` to:

```yaml
- "10.66.0.2:2222:2222"
```

Then change:

```yaml
FORGEJO__server__SSH_DOMAIN: "ssh-git.example.com"
```

to:

```yaml
FORGEJO__server__SSH_DOMAIN: "git.example.com"
```

And apply it:

```bash
cd /opt/forgejo
sudo docker compose up -d
```

In this mode, stop exposing `2222` publicly on Forgejo and allow only NPM to reach it over WireGuard. Point the Git SSH domain at NPM as well.

### GPG: Sign Your Commits

> Run as: `Local machine`

Generate a GPG key. Use an email already verified on your Forgejo account:

```bash
gpg --quick-generate-key \
  "SZ <you@example.com>" ed25519 sign 2y
```

Look up the long Key ID:

```bash
gpg --list-secret-keys --keyid-format=long you@example.com
```

In output like `sec   ed25519/ABCDEF1234567890 ...`, the Key ID is `ABCDEF1234567890`. Export the public key:

```bash
gpg --armor --export ABCDEF1234567890 > forgejo-public.asc
cat forgejo-public.asc
```

> Run as: `Forgejo web UI`

Go to User Settings → SSH / GPG Keys → Add GPG Key and paste the full contents of `forgejo-public.asc`.

Back up your GPG private key and revocation certificate offline. Never upload them to Forgejo or commit them to a Git repository.

> Run as: `Local machine`

```bash
git config --global user.name "SZ"
git config --global user.email "you@example.com"
git config --global user.signingkey "ABCDEF1234567890"
git config --global commit.gpgsign true
git config --global tag.gpgsign true
```

Check the most recent local commit:

```bash
git log --show-signature -1
```

Make a signed empty commit in a test repository and push it:

```bash
git commit --allow-empty -S -m "test: verify signed commit"
git push
```

Then check the commit page in Forgejo for the **Verified** badge.

### Require Signed Commits on Protected Branches

> Run as: `Forgejo web UI`

Go to Repository Settings → Branches → Protect the `main` branch and enable what your team needs:

- require signed commits;
- block force pushes;
- block branch deletion;
- require a pull request;
- require at least one approval;
- restrict who can push directly.

If a signature still shows as unverified, check in this order:

1. Does local `user.email` match the verified email in Forgejo?
2. Is Git using the right `user.signingkey`?
3. Did you upload the public key of that same key?
4. Is the committer within the scope allowed by the `collaboratorcommitter` trust model?
5. Does `git log --show-signature -1` show a valid signature locally?

## Step 8: Backups, Upgrades, and Daily Maintenance

`/opt/forgejo/data` holds Git repositories, the SQLite database, Forgejo configuration, and important keys. For a small instance, the safest backup is a cold backup taken after a brief stop. Don't just copy the SQLite file while the database is still being written to.

### Cold Backup

> Run as: `ops@Forgejo`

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

If the backup is interrupted, bring the service back first:

```bash
cd /opt/forgejo
sudo docker compose start
```

### Copy It to Another Machine

> Run as: `Local machine`

Copy the backup to your local machine or another backup host. Replace the filename with the one the previous command printed:

```bash
scp -i ~/.ssh/id_ed25519_server_admin \
  ops@203.0.113.20:/home/ops/backups/forgejo-YYYY-MM-DD-HHMM.tar.gz \
  ./
```

The backup contains sensitive configuration and keys, so treat it as confidential. Keep at least one off-machine or offline copy, and regularly verify that it extracts and restores properly.

### Upgrade Forgejo

> Run as: `ops@Forgejo`

Take a backup before every upgrade, and make sure it has been copied to another machine.

```bash
cd /opt/forgejo
sudo docker compose pull
sudo docker compose up -d
sudo docker compose ps
sudo docker compose logs --tail=100 forgejo
```

The `17-rootless` tag follows Forgejo 17 updates. Before moving to Forgejo 18 or another major version, read that release's notes and upgrade requirements first. Don't just change the tag and hope for the best.

If you need to roll back after an upgrade, restoring the old image alone is not enough. Work out the recovery steps from your backup, the database migration state, and the official upgrade notes.

### Everyday Commands

> Run as: `ops@Forgejo`

```bash
# Check container status
sudo docker compose -f /opt/forgejo/compose.yaml ps

# Recent logs
sudo docker compose -f /opt/forgejo/compose.yaml logs --tail=100 forgejo

# Follow the logs
sudo docker compose -f /opt/forgejo/compose.yaml logs -f forgejo

# Resource usage
sudo docker stats forgejo

# Memory, Swap, and disk
free -h
df -h
sudo docker system df

# Check for OOM kills
sudo dmesg -T | grep -iE 'oom|out of memory|killed process'

# Listening ports
sudo ss -lntup
```

After editing `compose.yaml`:

```bash
cd /opt/forgejo
sudo docker compose config
sudo docker compose up -d
```

Don't leave debug logging on longer than necessary, and don't casually run `docker system prune -a`; it can delete images and build caches you still need.

## Final Acceptance Checklist

### Server and Network Security

- [ ] root can no longer log in directly over SSH;
- [ ] password SSH login is disabled and `ops` key login works;
- [ ] a non-admin IP cannot connect to host port `22`;
- [ ] the public internet cannot reach the Forgejo server's `3000` directly;
- [ ] NPM can reach Forgejo at `10.66.0.2:3000`;
- [ ] `51820/udp` for WireGuard allows only NPM's public IP;
- [ ] NPM's admin interface is not exposed to the public internet;
- [ ] Docker containers run as UID/GID `1000:1000`.

### Forgejo Features

- [ ] `https://git.example.com` loads with a valid certificate;
- [ ] pages don't redirect to an internal address or `:3000`;
- [ ] public registration is disabled;
- [ ] both the Forgejo admin and normal users have 2FA enabled;
- [ ] new repositories are private by default;
- [ ] Git clone, pull, and push over SSH all work;
- [ ] Git over SSH does not provide an interactive shell;
- [ ] signed commits show as verified;
- [ ] unsigned commits cannot be pushed to protected branches;
- [ ] a backup has been copied to another machine and passes an archive integrity check.

### Resources

- [ ] Swap usage is not continuously heavy in normal operation;
- [ ] `dmesg` shows no new OOM records;
- [ ] disk space is sufficient and logs aren't growing without bound;
- [ ] no extra runner, separate database, or large index service was added to this 2 GB server.

If you see sustained Swap use, frequent OOM kills, or obviously sluggish clones of large repositories, upgrade to 4 GB of memory rather than adding more Swap.

## Quick Troubleshooting

| Symptom | Check first |
| --- | --- |
| `cd /opt/forgejo` gives a permission error | The top-level directory should be `root:ops` with mode `0750`; don't recursively change the owner of `data` |
| Image pull returns `429` | Use the official `data.forgejo.org` mirror; stop retrying for a while |
| `REMOTE HOST IDENTIFICATION HAS CHANGED` | Verify the new fingerprint independently, then clear the old entry with `ssh-keygen -R` |
| `/etc/wireguard` doesn't exist on NPM | Usually WireGuard just isn't installed; install it and create the directory |
| `ping 10.66.0.2` drops all packets | Check `wg show` for a handshake, then test HTTP; ping is not the only criterion |
| WireGuard has no handshake | Check Endpoint, both sides' keys, UDP 51820 in the cloud firewall/UFW, and AllowedIPs |
| NPM host can reach Forgejo but the container cannot | Check `net.ipv4.ip_forward`, the Docker FORWARD chain, and the firewall |
| NPM returns `502 Bad Gateway` | Is WireGuard handshaking; is Forgejo bound to `10.66.0.2:3000`; can the NPM container reach that address |
| The site redirects to the wrong domain or port | Do `DOMAIN`, `ROOT_URL`, and the NPM Forward settings agree |
| Forgejo shows the wrong client IP | Is `REVERSE_PROXY_TRUSTED_PROXIES` set to NPM's actual private address rather than `*` |
| The certificate log only has the DSA warning | That's a deprecation warning; keep looking for the real ACME error |
| The certificate error says `authorizations ... not found` | Create a new order and read the earlier challenge results; don't submit repeatedly |
| SSH says `Permission denied` | Are you using the `git` user, port `2222`, and the right private key; is the public key added to the right user |
| SSH login gives no shell | That's normal; Forgejo's Git SSH only serves Git operations |
| The admin email is wrong and no verification mail arrives | Fix it through Site Administration's user editor |
| GPG commits are unverified | Do the email, Key ID, public key, committer identity, and trust model match |
| Containers keep restarting or Git operations get killed | Check `docker logs`, `docker stats`, and the kernel OOM log; lower concurrency or add memory |
| You can't administer the server after a firewall change | Use the preserved old session to restore the rules; if that's gone too, use the cloud console or rescue mode |

## Official Documentation

- [Forgejo: Install with Docker](https://forgejo.org/docs/latest/admin/installation/docker/)
- [Forgejo: Reverse proxy configuration](https://forgejo.org/docs/latest/admin/setup/reverse-proxy/)
- [Forgejo: Recommended settings and performance](https://forgejo.org/docs/latest/admin/setup/recommendations/)
- [Forgejo: Full config cheat sheet](https://forgejo.org/docs/latest/admin/config-cheat-sheet/)
- [Nginx Proxy Manager](https://nginxproxymanager.com/)
