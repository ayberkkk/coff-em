# Coff'em

**Your personal home barista.** Coff'em answers "what should I drink today?", shows you how to make it at home, and keeps a journal of the coffees you brew and rate. *By wutify.*

Live: **https://coffem.wutify.com** (the interface is in Turkish)

| Part | Path | Stack |
|---|---|---|
| Landing page | `/` | Static HTML/CSS + vanilla TypeScript (`index.html`, `landing/`) |
| Brewing guide | `/rehber/` | 38 recipes, pre-rendered to static pages at build time (`rehber/`, `landing/guide*.ts`) |
| Web app (PWA) | `/app/` | React + Vite, installable, offline-first (`app/index.html`, `src/`) |
| API | `/api/` | Node + Hono (`server/`) → PostgreSQL 17 |

## Features

- **"Bugün ne içsem?" suggestions:** a short tap-through quiz covering equipment, coffee at hand, mood, milk, pantry and time. The rule-based engine (`src/engine/`) scores drinks by these answers, the time of day and your taste profile.
- **Kitchen awareness:** the app asks what brewers (cezve, French press, moka pot, V60, AeroPress, espresso) and ingredients you have, then only suggests recipes you can actually make.
- **38 home recipes** with grams, water temperature, grind size, servings scaling and step timers. Each recipe has its own crawlable page with schema.org `Recipe` markup.
- **Coffee origins:** an interactive world map and taste profiles for 24 growing regions.
- **Journal:** log, rate and share what you brew, with stats, caffeine tracking and badges.
- **Accounts:** email + password, synced across devices. A device can also join an account with a short pairing code.

## Architecture

```
Browser / installed PWA                 Server (docker compose)
┌──────────────────────┐   /api   ┌───────┐   ┌──────┐   ┌──────────┐
│ React + Dexie        │ ───────▶ │ nginx │──▶│ api  │──▶│ postgres │
│ (local copy, offline)│ ◀─────── │  web  │   │ Hono │   │    17    │
└──────────────────────┘   sync   └───────┘   └──────┘   └──────────┘
```

- **Offline-first:** writes go to IndexedDB (Dexie) first, then sync to Postgres through `/api/sync`. Sync runs on launch, on reconnect, on tab focus, shortly after a write, and every 5 minutes. Conflicts are resolved last-write-wins on `updatedAt`, and deletes are soft.
- **Content** (recipes, drinks, glossary, regions, pantry needs) lives as typed data in `src/content/`.
- **Client ↔ API contract:** `shared/sync.ts`.
- **Password reset:** sends a single-use link valid for 30 minutes. The server stores only token hashes.

## Project layout

| Path | Contents |
|---|---|
| `src/features/` | App screens: `home`, `suggest`, `kitchen`, `guide`, `journal`, `me`, `beans`, `auth` |
| `src/engine/` | Suggestion engine, taste profile, caffeine, stats (+ tests) |
| `src/db/` | Dexie schema, data access, sync engine (+ tests) |
| `src/content/` | Recipe / drink / glossary / region / pantry data |
| `landing/` | Landing page, web guide, pre-render script (`prerender.ts`) |
| `server/` | API, SQL migrations, integration tests |
| `deploy/` | nginx config, web Dockerfile, Caddyfile, host-nginx example |

## Development

Requirements: Node 22+, Docker.

```bash
npm install
cp .env.example .env          # set POSTGRES_PASSWORD
docker compose up -d db api   # Postgres + API (migrations run on start)
npm run dev                   # http://localhost:5173/app/  (/api is proxied to 127.0.0.1:8787)
```

Tests:

```bash
npm test                               # client: engine, Dexie, sync, screen logic
cd server && npm install && npm test   # API integration tests (against the compose Postgres)
npm run typecheck
```

To run the full stack locally as in production:

```bash
npm run build                 # → dist/ (also writes the static recipe pages and sitemap.xml)
docker compose up -d --build  # http://localhost:8080
```

The local compose also starts **Mailpit**. Every email the API sends shows up at http://localhost:8025, and nothing leaves your machine.

## Deployment

`docker-compose.prod.yml` builds and runs everything on the server; the server does not need Node. It starts:

- `db`: Postgres;
- `api`: the API;
- `web`: nginx serving the built site, bound to `127.0.0.1:8090`;
- Caddy for HTTPS, optional (`--profile caddy`).

```sh
git clone https://github.com/ayberkkk/coff-em.git && cd coff-em
cat > .env <<EOF
POSTGRES_PASSWORD=$(openssl rand -hex 24)
APP_URL=https://your-domain
SMTP_URL=            # e.g. smtps://user:pass@smtp.provider.com:465, empty = no emails
EOF
docker compose -f docker-compose.prod.yml up -d --build
```

Then point a reverse proxy at `127.0.0.1:8090`:

- **The server already runs nginx:** use `deploy/host-nginx.conf`, then `certbot --nginx -d your-domain`. It also restores real client IPs behind Cloudflare.
- **Ports 80/443 are free:** let Caddy handle TLS instead. Add `DOMAIN=your-domain` to `.env` and run with `--profile caddy`.

To update: `git pull && docker compose -f docker-compose.prod.yml up -d --build`.

Backups: `sh deploy/backup.sh` writes a gzipped dump to `backups/` and keeps 14 days. To run it nightly, add it to cron (`crontab -e`):

```
30 3 * * * cd /path/to/coff-em && sh deploy/backup.sh >> backups/backup.log 2>&1
```

Restore instructions are at the top of `deploy/backup.sh`.

## License

The source code is released under the [MIT License](LICENSE).

Photos in `public/photos/` are **not** covered by the MIT License. They come from Unsplash, Pexels and Freepik under their own licenses; per-image credits are in `src/content/photos.ts` and `src/content/images.ts`.
