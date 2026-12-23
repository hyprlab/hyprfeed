# Documentation

Installing, configuring and running Hyprfeed. The full feature list is in
[FEATURES.md](FEATURES.md).

## Installing

1. Create a directory with this `docker-compose.yml` (or download it:
   `curl -O https://raw.githubusercontent.com/hyprlab/hyprfeed/main/docker-compose.yml`):

   ```yaml
   services:
     hyprfeed:
       image: hyprlab/hyprfeed:latest
       container_name: hyprfeed
       ports:
         # host:container. Change the left side if 8098 is taken on your host
         - "8098:8000"
       environment:
         # Session signing key. If unset, one is generated and kept in the data volume.
         - SECRET_KEY=${SECRET_KEY:-}
         # Cloudflare Turnstile (optional; leave empty to disable the challenge)
         - TURNSTILE_SITE_KEY=${TURNSTILE_SITE_KEY:-}
         - TURNSTILE_SECRET_KEY=${TURNSTILE_SECRET_KEY:-}
         # Set to 0 to close sign-ups (the admin panel can also toggle this at runtime)
         - ALLOW_REGISTRATION=${ALLOW_REGISTRATION:-1}
         # Set to 1 to allow feeds on this server, the LAN and other private addresses
         - ALLOW_PRIVATE_FEEDS=${ALLOW_PRIVATE_FEEDS:-0}
         # How often feeds refresh in the background, in minutes
         - REFRESH_MINUTES=${REFRESH_MINUTES:-15}
         # How many stories each feed keeps; older ones are pruned
         - MAX_ENTRIES_PER_FEED=${MAX_ENTRIES_PER_FEED:-300}
       volumes:
         - hyprfeed-data:/data
       restart: unless-stopped

   volumes:
     hyprfeed-data:
   ```

2. (Optional) add a `.env` file next to it to set any of the variables above
   ([`.env.example`](../.env.example), and [Configuration](#configuration)
   below). Everything works with the defaults for a first run.

3. Start it:

   ```sh
   docker compose up -d
   ```

4. Open `http://localhost:8098`. On a fresh install every page leads to the
   setup wizard, which creates the admin account, sets registration, the
   refresh interval and story retention, and offers sites to follow. Others
   can register while sign-ups are open: close them in the wizard, in
   Settings → Admin, or with `ALLOW_REGISTRATION=0` if the instance should
   stay private.

The downloaded compose file pulls the published image `hyprlab/hyprfeed`. If
you `git clone` the repository instead, the included
`docker-compose.override.yml` makes `docker compose up -d --build` build the
image from your local source.

## Configuration

Most day-to-day settings (registration, refresh cadence, story retention) are
managed in the app under Settings → Admin; the setup wizard seeds them on
first run. Environment variables provide secrets and fresh-install defaults.
Put them in a `.env` file next to `docker-compose.yml`
([`.env.example`](../.env.example) lists them all), then `docker compose up -d`
to apply.

| Variable | Default | What it does |
| --- | --- | --- |
| `SECRET_KEY` | generated in `/data` | Signs sessions. Set one explicitly if you run replicas. The sign-in cookies are named after it so that other apps at the same address don't sign this one out |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | empty (off) | Cloudflare Turnstile on sign-in and sign-up; see [Turnstile](#cloudflare-turnstile) |
| `ALLOW_REGISTRATION` | `1` | Fresh-install default; the Settings → Admin toggle overrides it |
| `REFRESH_MINUTES` | `15` | Fresh-install default; Settings → Admin overrides it (`0` pauses) |
| `ALLOW_PRIVATE_FEEDS` | `0` | Fresh-install default; Settings → Admin overrides it. `1` lets feeds come from this server, the LAN and other non-public addresses |
| `MAX_ENTRIES_PER_FEED` | `300` | Fresh-install default; Settings → Admin overrides it. Stories in someone's History are kept beyond it |
| `DATA_DIR` | `/data` | Where SQLite and the secret key live |

## Cloudflare Turnstile

1. Create a widget in the [Cloudflare dashboard](https://dash.cloudflare.com/?to=/:account/turnstile)
   for the domain you serve Hyprfeed on.
2. Add both keys to `.env`:
   ```
   TURNSTILE_SITE_KEY=0x...
   TURNSTILE_SECRET_KEY=0x...
   ```
3. `docker compose up -d`

With the keys unset the challenge is skipped entirely, which suits LAN-only
or development use.

## How the page watcher works

When you add a site and no RSS or Atom feed can be discovered, Hyprfeed offers
**"Follow without a feed."** It then:

1. scans the page for article-looking links (same site, wordy slugs,
   headline-length link text; navigation, tag, and author pages are filtered out),
2. fetches each *new* article once (at most 8 per refresh cycle) and reads its
   Open Graph metadata for the title, lead image, description, and publish date,
3. serves those stories like any other feed: unread counts, saving, and the
   reader all work the same.

Watched feeds are labeled with a "watcher" chip in Settings → Reading & Feeds.
The reader shows the article's summary with a link out to the site, out of
respect for publishers.

## Updating

```sh
docker compose pull && docker compose up -d
```

Admins can see whether there is a newer version with Check for updates in
Settings → About. Hyprfeed asks GitHub only when the button is pressed, never
in the background.

Schema migrations run automatically on startup. A MAJOR version (`2.0.0`)
means an existing install needs something done by hand; the changelog says
what.

## Backups

Everything (the database and the generated secret key) is in the `/data`
volume:

```sh
docker run --rm -v hyprfeed_hyprfeed-data:/data -v "$PWD":/backup alpine \
  tar czf /backup/hyprfeed-backup.tgz -C /data .
```

Stop the container first (`docker compose stop`) for a copy SQLite can't have
been writing to mid-way.

## Stack

Flask, SQLAlchemy, Flask-Login, feedparser, SQLite and gunicorn. No frontend
framework and no CDN dependencies: the [Inter](https://rsms.me/inter/)
variable font (SIL Open Font License) is bundled in the image.

The look comes from the Hyprlab UI kit, synced from
[Hyprapp](https://github.com/hyprlab/hyprapp) into `hyprfeed/static/ui/` and
`hyprfeed/templates/ui/`. Those files are never edited here; a change to the
kit is made in Hyprapp and synced into every app. Hyprfeed's own styles, in
`hyprfeed/static/css/hyprfeed.css`, load after the kit's and add only what
the kit has none of: the story views, the reader, the feed list and the
filter menu.

## Running from source

```sh
git clone https://github.com/hyprlab/hyprfeed.git && cd hyprfeed
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python run.py            # http://localhost:8000
```

Or build the container yourself: `docker compose up -d --build` picks up the
included `docker-compose.override.yml`, which builds from your checkout.
Contributing conventions are in [CONTRIBUTING.md](CONTRIBUTING.md).
