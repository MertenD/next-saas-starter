# Deployment

## Docker (self-hosted)

The template ships with a production multi-stage `Dockerfile` (Bun-based: `deps` → `builder` → `runner`) and a `docker-compose.prod.yml` that includes the app, Postgres, Redis, and Inngest. Setting up a new server from scratch (server script, Traefik, backups): [deploy-fresh-vps.md](./deploy-fresh-vps.md).

**1. Fill in your production `.env`:**

```bash
cp .env.example .env
# Edit .env - set POSTGRES_PASSWORD (see "Database password"), POLAR_SERVER=production,
# real secrets, your domain as BETTER_AUTH_URL, etc.
```

**Optional - Sentry:** `NEXT_PUBLIC_SENTRY_DSN` is baked into the browser bundle during `next build`, so it can't be provided at container runtime only. `docker-compose.prod.yml` forwards `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` from your shell or `.env` as build args. See [Error tracking (Sentry) build args](#error-tracking-sentry-build-args).

**2. Start the full stack:**

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

`docker-entrypoint.sh` runs `prisma migrate deploy` automatically before starting the server, so migrations apply on every deploy.

The container runs as the unprivileged `bun` user (not root) and has a `HEALTHCHECK` against Better Auth's `/api/auth/ok` (it answers without touching the database, so it only reports whether the server process is up). `docker ps` shows `healthy`/`unhealthy`. The Inngest image in both compose files is pinned to the same version as the `inngest-cli` dev dependency in `package.json` - bump them together.

**3. Check logs:**

```bash
docker compose -f docker-compose.prod.yml logs -f app
```

### Ports

Docker publishes ports past host firewalls such as `ufw`, so `docker-compose.prod.yml` publishes nothing to the internet: the app is on `127.0.0.1:3000` and Inngest on `127.0.0.1:8288` (change the host port with `INNGEST_PORT`). Postgres and Redis publish no port.

The app is bound to localhost on purpose: `3000:3000` would serve it over plain HTTP to everyone, next to your reverse proxy. A reverse proxy on the host (nginx, Caddy) can use `127.0.0.1:3000`, and `docker-compose.traefik.yml` removes the port because Traefik uses the Docker network. A proxy in another container or on another machine cannot reach the localhost port: connect it through a shared Docker network (as the Traefik override does) or change the binding to a private address in your copy of the file.

**Upgrading from an earlier version** of this file, which published `3000:3000`: if something reached the app through the server's address and port 3000, move it to one of the options above before you deploy.

### Database password

The app, Inngest and Postgres read `POSTGRES_PASSWORD` from `.env`. Without it the password is `saas`, which keeps existing installations working. For a new one, set it **before the first start**, for example with `openssl rand -hex 24`. Use letters and digits only: it is inserted into connection URLs.

Postgres reads the variable only while its volume is empty. Changing `.env` later does **not** change the password of an existing database, and the app and Inngest then fail with `password authentication failed`. To change it, update the database first (the command asks for the new password twice, so it stays out of your shell history):

```bash
docker compose -f docker-compose.prod.yml exec postgres psql -U saas -d saas_db -c '\password saas'
```

Then set the same value as `POSTGRES_PASSWORD` in `.env` and recreate the containers (add `-f docker-compose.traefik.yml` if you use it):

```bash
docker compose -f docker-compose.prod.yml up -d
```

Backups of the database: [deploy-fresh-vps.md](./deploy-fresh-vps.md#backups).

### Logs

The app writes one JSON object per line to stdout (see [`logging.md`](./logging.md)). Docker's default `json-file` driver never deletes anything, so limit it, either globally in the Docker daemon settings or per service:

```yaml
# docker-compose.logging.yml (add with a second -f)
services:
  app:
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "5"
```

This caps the size, not the age. Logs contain user ids and your reverse proxy logs IP addresses, so set a retention period too (see [`gdpr.md`](./gdpr.md)).

> **Note:** `DATABASE_URL` (built with `POSTGRES_PASSWORD`), `REDIS_URL`, and `INNGEST_BASE_URL` are overridden inside `docker-compose.prod.yml` to Docker-internal hostnames (`postgres`, `redis`, `inngest`). Every other variable is read from your `.env` file. During the image build, `SKIP_ENV_VALIDATION=1` bypasses Zod env validation (there's no real `.env` at build time) - validation runs for real when the container starts.

### Error tracking (Sentry) build args

The `Dockerfile` declares `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` (optional, default `0.1` in production), `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` as build args in the `builder` stage, and `docker-compose.prod.yml` fills them from your environment (empty by default, which leaves Sentry off). The auth token only exists in the builder stage and does not end up in the final runner image. If you build without compose:

```bash
docker build \
  --build-arg NEXT_PUBLIC_SENTRY_DSN=https://...@o0.ingest.sentry.io/0 \
  --build-arg SENTRY_ORG=my-org --build-arg SENTRY_PROJECT=my-project \
  --build-arg SENTRY_AUTH_TOKEN=sntrys_... -t my-app .
```

Any other `NEXT_PUBLIC_*` variable that the *client* bundle reads needs the same treatment (build arg + `ENV` in the builder stage).

## Inngest in production

`docker-compose.prod.yml` runs Inngest in production mode (`inngest start`), not as the dev server:

- **Signed requests.** The `inngest` container and the app share two secrets. `INNGEST_EVENT_KEY` signs the events the app sends, `INNGEST_SIGNING_KEY` lets `/api/inngest` verify that calls come from your Inngest server, so nobody else can trigger your functions. Generate both once and put them in `.env` (compose reads them from there for the `inngest` service, the app gets them through `env_file`):

  ```bash
  openssl rand -hex 32   # run twice: INNGEST_EVENT_KEY, INNGEST_SIGNING_KEY
  ```

  The app refuses to start in production without both, and `docker compose` refuses to start the `inngest` service without them.
- **Durable storage.** Queued and running jobs survive restarts: Inngest uses its own Postgres database `inngest_db` (created by `docker/inngest-init.sql` on the first start of an empty Postgres volume) and Redis database `1`. If your Postgres volume already has data, create the database once by hand: `docker compose -f docker-compose.prod.yml exec postgres psql -U saas -d saas_db -c "CREATE DATABASE inngest_db"`.
- **Not public by default.** Port `8288` is published on `127.0.0.1` only. The dashboard has no login, so never expose it unprotected. The browser only needs the Realtime endpoint (`NEXT_PUBLIC_INNGEST_BASE_URL`, used by `/demo/inngest`): expose just that through your reverse proxy, or put the whole thing behind basic auth or a VPN.
- **Local development is unchanged.** `docker-compose.yml` still runs the unauthenticated dev server and needs no keys (`NODE_ENV` is not `production`, so the SDK runs in dev mode).

Running `bun run build && bun run start` locally uses `NODE_ENV=production` and therefore needs both keys and a reachable signed Inngest server. For a quick local check use `bun run dev`.

> The flags of `inngest start` (`--event-key`, `--signing-key`, `--postgres-uri`, `--redis-uri`) belong to the pinned image version. After bumping the image, check `docker run --rm inngest/inngest:<version> inngest start --help`.

## Reverse proxy (Traefik / nginx)

Point your reverse proxy at the app (port `3000`, see [Ports](#ports)) and terminate TLS there.

### Traefik

`docker-compose.traefik.yml` is a ready override for a Traefik that runs as its own stack on the server (`deploy/traefik`, setup in [deploy-fresh-vps.md](./deploy-fresh-vps.md)). It adds the router labels, connects `app` to the external network `web` and removes the app's host port. It needs Docker Compose 2.24.4 or newer. Set in `.env`:

| Variable | Required | Meaning |
|---|---|---|
| `APP_DOMAIN` | yes | Host name without `https://`. For several hosts (such as `www`), edit the router rule in the file |
| `TRAEFIK_NAME` | no | Router and service name, must be unique on the server. Default: the Compose project name (the folder name) |
| `TRAEFIK_CERT_RESOLVER` | no | Default `le`. One server has one Traefik, so every app on it must use that Traefik's resolver name |

```bash
docker compose -f docker-compose.prod.yml -f docker-compose.traefik.yml up -d --build
```

On the server you can set `COMPOSE_FILE=docker-compose.prod.yml:docker-compose.traefik.yml` in `.env` instead of repeating the `-f` options.

Only `app` joins `web`. Postgres, Redis and Inngest stay in the project's own network: every container in `web` can reach every other one there, past Traefik. Keep that rule for other apps on the same server.

If you expose the Inngest container's Realtime endpoint through the same proxy, point `NEXT_PUBLIC_INNGEST_BASE_URL` at that public URL - see [`environment-variables.md`](./environment-variables.md).

## Pre-deploy checklist

- [ ] All environment variables set in `.env` - see [`environment-variables.md`](./environment-variables.md)
- [ ] `POLAR_SERVER=production`
- [ ] Log rotation and retention configured, `LOG_LEVEL` not left at `debug` (see [Logs](#logs))
- [ ] `BETTER_AUTH_URL` set to your production domain
- [ ] OAuth redirect URIs updated in Google / GitHub developer consoles
- [ ] `POLAR_PRODUCT_ID` set to the production product, the price in `src/config/plans.ts` matches it
- [ ] `NEXT_PUBLIC_INNGEST_BASE_URL` points at a URL the browser can actually reach (not a Docker-internal hostname)
- [ ] If using Sentry: `NEXT_PUBLIC_SENTRY_DSN` (and the source map vars) passed as build args, not just runtime env
- [ ] Security headers (`next.config.ts`) are conservative on purpose (no `script-src`). If you need a full Content-Security-Policy, add per-request nonces through a proxy - a static `script-src` breaks Next.js' inline scripts
- [ ] PWA: replaced the placeholder icons and checked `public/sw.js` caching rules (see [Integrations](./integrations.md#pwa-installable-app))
- [ ] `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` generated and set (`openssl rand -hex 32`, see [Inngest in production](#inngest-in-production)); port `8288` is not reachable from the internet except the Realtime path

## Optional additions

Intentionally omitted to keep the template lean:

- **Framer Motion** - animations: `bun add framer-motion`
