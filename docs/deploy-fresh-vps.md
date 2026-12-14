# Deploy on a fresh VPS

From an empty Ubuntu server to your app running on `https://yourdomain.com`. The server setup is a script and the reverse proxy a Compose stack, both in `deploy/`. Background on the production stack is in [deployment.md](./deployment.md).

```
Internet ──80/443──▶ Traefik ──(network "web")──▶ app ──(project network)──▶ Postgres, Redis, Inngest
```

Replace these placeholders everywhere: `yourdomain.com` (your domain), `deploy` (the user you log in with, any name works), `<server-ip>`, `your-name/your-app` (your GitHub repository) and `my-app` (the folder on the server).

## What you need

- A VPS with **Ubuntu 24.04** or 22.04. Plan for at least **2 vCPU and 4 GB RAM**: the image is built on the server, building Next.js needs memory (the script adds 4 GB swap), and Postgres, Redis and Inngest run there too.
- A domain with access to its DNS.
- Your SSH key pair on your computer. No key yet: `ssh-keygen -t ed25519`. The public key is the `.pub` file.
- The values for the app's `.env` (see step 5).

## 1. Order the server and point the domain at it

1. Order the VPS with Ubuntu. If the provider offers "user data" or "cloud-init", see [Without logging in](#without-logging-in-cloud-init).
2. Create a DNS `A` record for `yourdomain.com` (often named `@`) with the server's IPv4 address, and an `AAAA` record with its IPv6 address if it has one.

   Let's Encrypt only issues certificates once the domain resolves to the new server. Check with `nslookup yourdomain.com`.

## 2. Set up the server

Copy the script to the server and run it as root. `ADMIN_USER` is the user you log in with from now on, `SSH_PUBLIC_KEY` the content of your `.pub` file:

```bash
scp deploy/server/setup-server.sh root@<server-ip>:
```

```bash
ssh root@<server-ip>
```

```bash
ADMIN_USER=deploy SSH_PUBLIC_KEY="ssh-ed25519 AAAA... you@laptop" bash setup-server.sh
```

It asks for a password for the new user once: you need it for `sudo`, not for SSH. Optional settings: `SWAP_SIZE` (default `4G`) and `TIMEZONE` (default `Europe/Berlin`).

What the script does. You can run it again, it checks what is already there (it also installs package updates and rewrites its own config files each time):

| Step | Why |
|---|---|
| Updates, timezone | Current packages |
| Admin user with your key, in `sudo` and `docker` | Never work as root |
| SSH: keys only, no root login | Passwords cannot be guessed if there are none |
| `ufw`: only SSH (22), 80 and 443 open | Nothing else is reachable from outside |
| Automatic security updates, `fail2ban` | Patches and fewer brute force attempts |
| Swap | The build does not run out of memory |
| Docker with Compose, log rotation | Runs the apps, logs cannot fill the disk |
| Docker network `web` | Shared by Traefik and the public container of each app |

**Before you close the root session**, check in a new terminal that the new login works:

```bash
ssh deploy@<server-ip>
```

If not, fix it from the still open root session. The script disables root and password logins. It assumes SSH on port 22: if your server uses another port, allow it in `ufw` before running the script.

Docker publishes ports past `ufw`, so the firewall does not protect a port you publish in a Compose file. In this setup only Traefik publishes ports to the internet (80, 443). `docker-compose.prod.yml` binds the app and Inngest to `127.0.0.1`, and the Traefik override removes the app's port entirely.

## 3. Start Traefik

Traefik terminates HTTPS for every app on the server. It runs as its own stack, independent of the apps. On the server, as your user:

```bash
mkdir -p ~/traefik
```

From your computer, copy the two files:

```bash
scp deploy/traefik/docker-compose.yaml deploy/traefik/.env.example deploy@<server-ip>:traefik/
```

On the server:

```bash
cd ~/traefik && cp .env.example .env && nano .env
```

Set `ACME_EMAIL` (Let's Encrypt sends expiry warnings there), then:

```bash
docker compose up -d
```

Traefik reads Docker through a socket proxy that only allows read requests about containers (plus basics such as version and events), it never gets the Docker socket itself. Its dashboard is off.

The certificate resolver is called `le`. A server has **one** Traefik, so every app on it must use that Traefik's resolver name. If you need another name (for example because apps on the server already use one), set `TRAEFIK_CERT_RESOLVER` to the same value in `~/traefik/.env` and in each app's `.env`.

## 4. Get the code

For a private repository, the server gets a read-only deploy key:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N ""
```

```bash
cat ~/.ssh/github_deploy.pub
```

Add this key on GitHub under the repository's **Settings → Deploy keys** (without write access). Then:

```bash
printf 'Host github.com\n  IdentityFile ~/.ssh/github_deploy\n  IdentitiesOnly yes\n' >> ~/.ssh/config
```

```bash
git clone git@github.com:your-name/your-app.git ~/my-app
```

A deploy key works for one repository only. A second private repository needs its own key and its own `Host` alias in `~/.ssh/config`.

## 5. Configure the app

```bash
cd ~/my-app && cp .env.example .env && chmod 600 .env && nano .env
```

| Variable | Value |
|---|---|
| `COMPOSE_FILE` | `docker-compose.prod.yml:docker-compose.traefik.yml`, so that every `docker compose` command in this folder uses both files. Only on the server, not on your computer |
| `APP_DOMAIN` | `yourdomain.com` (without `https://`) |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24`. **Set it before the first start**, see [Database password](./deployment.md#database-password). Letters and digits only, it is part of a URL |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32`. Reuse the old value when moving servers, a new one signs everyone out |
| `BETTER_AUTH_URL` | `https://yourdomain.com` |
| `INNGEST_APP_ID` | a name for your app |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` | `openssl rand -hex 32`, one value for each |
| `OWNER_EMAILS` | your address, for the admin area |
| `SUPPORT_EMAIL` | optional, support address shown on error screens |
| `RESEND_API_KEY`, `EMAIL_FROM` | for emails. Without them no password reset, verification or account deletion emails are sent |
| `OPENROUTER_API_KEY` | for the AI features |
| `POLAR_*` | billing, see [Auth & Billing](./auth-and-billing.md). With `POLAR_SERVER=production`, `POLAR_SUCCESS_URL` uses your domain. Without Polar, `BILLING_MOCK_PLAN` decides the plan everyone has: **it defaults to `pro`**, set `free` if premium features must stay locked |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_*` | optional, read at build time |

Remove the example values you do not use, such as the `OPENROUTER_API_KEY`, `EMAIL_FROM` and `NEXT_PUBLIC_PLAUSIBLE_SRC` placeholders. `DATABASE_URL`, `REDIS_URL` and `INNGEST_BASE_URL` do not matter here: `docker-compose.prod.yml` overrides them for the containers (leave `DATABASE_URL` as it is). All variables: [environment-variables.md](./environment-variables.md).

Optional: `TRAEFIK_NAME` names the Traefik router and service. It defaults to the Compose project name, which is the folder name, so it is already unique as long as your app folders have different names.

Before going live, `src/config/legal.ts` needs your real imprint and privacy details (see "Before you go live" in [gdpr.md](./gdpr.md)). Change it in your repository, not on the server.

## 6. Start the app

```bash
docker compose up -d --build
```

With `COMPOSE_FILE` set this is the same as `docker compose -f docker-compose.prod.yml -f docker-compose.traefik.yml up -d --build`. The first build takes a few minutes. Migrations run when the container starts.

## 7. Check

```bash
docker compose ps
```

```bash
docker compose logs -f app
```

- The logs show the migrations, then `Starting Next.js...`, and no "Invalid environment variables".
- `app` turns `healthy` after about 40 seconds. In `docker compose ps` it has no published port.
- `https://yourdomain.com` opens with a valid certificate. If not: `docker compose logs traefik` in `~/traefik`. Usually DNS does not point to the server yet.
- In the proxy network there are only Traefik and the public container of each app, no Postgres, Redis or Inngest:

  ```bash
  docker network inspect web --format '{{range .Containers}}{{.Name}} {{end}}'
  ```

- Inngest: open a tunnel from your computer and look at `http://localhost:8288`. Your app should be synced.

  ```bash
  ssh -L 8288:127.0.0.1:8288 deploy@<server-ip>
  ```

The Inngest Realtime endpoint that the browser needs for `/demo/inngest` is not exposed by this setup, see [Inngest in production](./deployment.md#inngest-in-production).

Now set up [backups](#backups).

## Updating

```bash
cd ~/my-app && git pull
```

```bash
docker compose up -d --build
```

Check `.env.example` for new variables first, and take a [backup](#backups) before updates with migrations. Old images pile up: `docker image prune -f` now and then.

## Backups

Your user data is in the Postgres container, in the `postgres_data` volume on this one server. **Nothing backs it up for you.** The volume holds two databases:

| Database | Content |
|---|---|
| `saas_db` | the app: users, sessions, your data |
| `inngest_db` | Inngest: functions and job history |

The other volumes: `redis_data` (resumable AI chat streams and Inngest's queue and run state, so queued or running jobs are not part of these backups) and, in the Traefik stack, `letsencrypt` (certificates are issued again). Also keep a copy of `.env` in your password manager: `BETTER_AUTH_SECRET` and the keys are not in any database.

`docker compose down` keeps volumes. `docker compose down -v` **deletes them, including all user data**. The volume names start with the project name (the folder name), so renaming the folder starts with empty volumes.

### Back up

Create `~/backup-db.sh` (adjust the folder in `cd`):

```bash
cat > ~/backup-db.sh <<'EOF'
#!/bin/sh
set -eu
umask 077
cd "$HOME/my-app"
dir="$HOME/backups"
mkdir -p "$dir"
stamp=$(date +%F-%H%M)
for db in saas_db inngest_db; do
  # Written under another name first: a failed dump never looks like a backup
  docker compose exec -T postgres pg_dump -U saas -Fc "$db" >"$dir/$db-$stamp.part"
  mv "$dir/$db-$stamp.part" "$dir/$db-$stamp.dump"
done
# Keep 14 days
find "$dir" -name '*.dump' -mtime +14 -delete
EOF
```

Run it once and check that two files appear:

```bash
sh ~/backup-db.sh && ls -lh ~/backups
```

Then run it every night: open `crontab -e` and add

```
15 3 * * * sh $HOME/backup-db.sh >>$HOME/backup-db.log 2>&1
```

The script uses `COMPOSE_FILE` from the app's `.env`. Without it, put `-f docker-compose.prod.yml` after `docker compose`.

**A backup on the same server is not enough**: it is gone with the server. Copy the dumps somewhere else regularly, for example to object storage from the server, or from your computer:

```bash
scp "deploy@<server-ip>:backups/*.dump" ./backups/
```

The dumps contain personal data: store them encrypted, keep them only as long as you need, and mention the retention period in your records (see [gdpr.md](./gdpr.md)). After restoring one, delete the users who deleted their account since it was taken.

### Restore

A restore **replaces** the database with the state of the dump, everything newer is lost. Take a fresh backup first if the current database still works. Use the two files with the same timestamp, and replace `<stamp>` below.

On a new server, first do steps 1 to 5, copy the dumps to it, and start only Postgres (on the first start it creates both databases, empty):

```bash
docker compose up -d --wait postgres
```

On a running server, stop everything that uses the database:

```bash
docker compose stop app inngest
```

Then recreate and fill each database:

```bash
docker compose exec -T postgres dropdb -U saas --force saas_db
```

```bash
docker compose exec -T postgres createdb -U saas saas_db
```

```bash
docker compose exec -T postgres pg_restore -U saas -d saas_db --exit-on-error < ~/backups/saas_db-<stamp>.dump
```

```bash
docker compose exec -T postgres dropdb -U saas --force inngest_db
```

```bash
docker compose exec -T postgres createdb -U saas inngest_db
```

```bash
docker compose exec -T postgres pg_restore -U saas -d inngest_db --exit-on-error < ~/backups/inngest_db-<stamp>.dump
```

Start everything again:

```bash
docker compose up -d --build
```

A dump does not contain the database password: the new server uses the `POSTGRES_PASSWORD` from its `.env`. Practise a restore once (for example on a second, temporary server) before you need it.

## Another app on the same server

Give it its own folder and `.env` and skip steps 1 to 3 (it only needs its own DNS record). For another app from this template:

- Use a different folder name. It becomes the Compose project name, which keeps containers, volumes and the Traefik router apart.
- Set `INNGEST_PORT` (for example `8289`): both apps publish Inngest on `127.0.0.1`, and `8288` is taken.
- Use the same `TRAEFIK_CERT_RESOLVER` as the server's Traefik.

For any other app: only its public container joins `web`, with `traefik.enable=true`, `traefik.docker.network=web`, the same resolver name and router and service names of its own. Databases, Redis and workers stay in the app's own Compose network: every container in `web` can reach every other one there.

## Without logging in (cloud-init)

If the provider lets you pass "user data" when ordering, `setup-server.sh` works as that: paste the whole file and fill in the values in the settings block at the top, for example `ADMIN_USER="${ADMIN_USER:-deploy}"` and `SSH_PUBLIC_KEY="${SSH_PUBLIC_KEY:-ssh-ed25519 AAAA...}"`. It then runs on the first boot (log: `/var/log/cloud-init-output.log`). It cannot ask for the `sudo` password there: log in once through the provider's web console as root (only SSH logins as root are blocked; the console may need a root password from the provider) and run `passwd deploy`. Steps 3 to 7 stay manual.

## Troubleshooting

| Problem | Cause |
|---|---|
| `Permission denied (publickey)` | Wrong key or user. The open root session still works for fixing `~/.ssh/authorized_keys` |
| `permission denied` on the Docker socket | Group membership needs a new login: log out and in again |
| Build stops with "Killed" | Not enough memory: check `free -h`, the swap should be there |
| Certificate missing, browser warns | DNS not on the server yet, ports 80/443 blocked by the provider's firewall, or the app's `TRAEFIK_CERT_RESOLVER` differs from Traefik's |
| `network web declared as external, but could not be found` | Create it: `docker network create web` |
| App not reachable, Traefik shows 404 | The app was started without `docker-compose.traefik.yml` (check `COMPOSE_FILE`), or `APP_DOMAIN` does not match the address |
| `password authentication failed for user "saas"` | `POSTGRES_PASSWORD` changed after the volume was created, see [Database password](./deployment.md#database-password) |
| `port is already allocated` for 8288 | Another app uses it: set `INNGEST_PORT` |
