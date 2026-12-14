<p align="center">
  <img src="assets/icons/bolt/hyprfeed-bolt-256.png" width="120" alt="Hyprfeed logo">
</p>

<h1 align="center">Hyprfeed</h1>

<p align="center">
  A self-hosted RSS reader that can also follow sites without a feed.
</p>

<p align="center">
  <a href="https://hyprlab.co">Website</a> ·
  <a href="docs/FEATURES.md">Features</a> ·
  <a href="docs/DOCUMENTATION.md">Documentation</a> ·
  <a href="https://github.com/hyprlab/hyprfeed/releases">Releases</a> ·
  <a href="https://hub.docker.com/r/hyprlab/hyprfeed">Docker Hub</a>
  <br>
  <img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-blue">
</p>

<p align="center">
  <img src="assets/screenshot.jpg" width="900" alt="Hyprfeed's magazine view: a sidebar of feeds with unread counts, a lead story with a large photo, and a grid of story cards">
</p>

---

Hyprfeed is a self-hosted, multi-user RSS reader that shows the sites you
follow as a magazine, a grid of cards or a list. Paste a website address and
it finds the feed; if the site publishes none, it can watch the page and turn
new articles into stories. It runs in one Docker container, keeps everything
in one volume, and sends no telemetry or analytics.

## Features

- Three views, magazine, cards and a compact list, switched from the top bar
  and remembered for each user.
- Paste a website address and Hyprfeed finds its RSS or Atom feed.
- Sites with no feed at all can be followed too: Hyprfeed watches the page for
  new articles and fills in each story's title, image, description and date.
- YouTube channels can be followed by pasting a channel, @handle or video
  address, and their videos play in the reader.
- A built-in reader shows a clean copy of the article with a reading-time
  estimate and `j` / `k` keyboard navigation.
- Unread, Saved, Skipped and History, a filter for each feed, and live search
  with Ctrl K.
- Feed groups, drag-and-drop ordering, and OPML import and export.
- Several users, each with their own feeds and read state. The admin manages
  users and opens or closes registration in Settings.
- Swipe gestures and pull-to-refresh on phones, and it can be installed as an
  app from the browser.
- An optional Cloudflare Turnstile check on sign-in and sign-up.
- Light and dark themes that follow the system or your choice, with the Inter
  typeface bundled and no CDNs.

**[All features →](docs/FEATURES.md)**

## Installing

Hyprfeed needs Docker with Docker Compose. Download the compose file and start
it:

```sh
mkdir hyprfeed && cd hyprfeed
curl -O https://raw.githubusercontent.com/hyprlab/hyprfeed/main/docker-compose.yml
docker compose up -d
```

Open `http://localhost:8098`. On a fresh install a setup wizard creates the
admin account and suggests a few sites to follow. Settings such as the
Turnstile keys go in an optional `.env` file next to the compose file
([`.env.example`](.env.example)).

To update:

```sh
docker compose pull && docker compose up -d
```

The full compose file, configuration, backups and running from source are in
[docs/DOCUMENTATION.md](docs/DOCUMENTATION.md#installing).

## Documentation

| | |
| --- | --- |
| [Features](docs/FEATURES.md) | The full feature list |
| [Documentation](docs/DOCUMENTATION.md) | Installing, configuration, Turnstile, the page watcher, updating, backups, running from source |
| [Contributing](docs/CONTRIBUTING.md) · [Releasing](docs/RELEASING.md) | How to contribute, and how a release is made |
| [Security](docs/SECURITY.md) · [Credits](docs/CREDITS.md) | Reporting a vulnerability, and who made what |
| [Changelog](CHANGELOG.md) | What changed in each release |

## Privacy

Everything Hyprfeed stores, the database and its secret key, stays in its
Docker volume on your server. The server fetches the feeds and pages you
follow, asks GitHub for the latest version only when an admin presses Check
for updates, and contacts Cloudflare only when Turnstile is turned on. Your
browser loads story images from the sites that publish them, feed icons from
DuckDuckGo's icon service, and YouTube videos from youtube-nocookie.com.

## AI notice

Hyprfeed is built by a human maintainer who uses generative AI as a
development tool. The maintainer decides what gets built, reviews the results,
tests every release and signs off on everything that ships. The app itself
contains no AI and makes no requests to AI services.

Bug reports and pull requests are welcome whether or not AI tools were
involved, and everything merged is reviewed by a person.

## Contributing

Hyprfeed is maintained by Hyprlab with the help of the open source community.
Bug reports, feature requests, design feedback and code are all welcome, and a
clear bug report is often as useful as a patch.
**[How to contribute →](docs/CONTRIBUTING.md)**

## Contact & support

- Website: [hyprlab.co](https://hyprlab.co)
- Issues: [github.com/hyprlab/hyprfeed/issues](https://github.com/hyprlab/hyprfeed/issues)
- Email: [hyprlab@proton.me](mailto:hyprlab@proton.me)
- Security issues: see [SECURITY.md](docs/SECURITY.md)
- [Buy me a coffee](https://buymeacoffee.com/hyprlab)

## License

Hyprfeed is free software, licensed under the **GNU Affero General Public
License v3.0** ([AGPL-3.0](LICENSE)). If you run a modified version as a
network service, the AGPL requires you to offer its source to your users, and
the Source code link in Settings → About makes that easy; the bundled font is
listed in [docs/CREDITS.md](docs/CREDITS.md).

© 2026 Hyprlab
