# Features

Everything Hyprfeed does. The [README](../README.md) has the short version,
and [DOCUMENTATION.md](DOCUMENTATION.md) covers installing and configuring it.

## Reading

- Three views, switched from the top bar and remembered for each user:
  magazine, with a lead story and a mixed grid that a full-width feature card
  breaks up every few rows; cards, an image-forward grid; and list, compact
  rows with unread markers.
- A built-in reader shows a clean, sanitized copy of the article with a
  reading-time estimate, previous and next buttons, and `j` / `k` and
  arrow-key navigation.
- YouTube videos play inside the reader, in the privacy-enhanced
  youtube-nocookie player.
- The sidebar has Unread, Saved, Skipped and History. History keeps everything
  you have read, newest first, and can be cleared in Settings → Reading &
  Feeds, with an Undo.
- Skipping a story takes it out of every view and puts it in Skipped, where it
  can be restored. Mark all as read and Mark all as skipped act on the current
  feed or on every feed, after a confirmation.
- A filter menu beside the view switcher narrows any feed to its Unread,
  Saved, Skipped or History stories, shown as a chip beside the feed's name.
- In Unread, a story you have read can be cleared off the page with the X on
  its card. It stays read and in History, and is not put in Skipped.
- Live search: Ctrl K or ⌘ K, or the magnifier in the top bar, searches your
  stories and feeds as you type, and Enter opens the story in the reader.
- Older stories load on their own as you scroll. With that turned off in
  Settings → Reading & Feeds, a Load older stories button takes its place.
- Marking a story read when it is opened can be turned off; the reader then
  has a button to mark it read by hand.
- A copy-link button in the reader toolbar.
- Saving, skipping and clearing a story can be undone from the message that
  follows.

## Phones and tablets

- The layout works down to phone size, with a sidebar that slides in.
- Swipe a story left to skip it, or right to save it and mark it read.
- Pull down from the top of the list to refresh the feeds.
- Hyprfeed can be installed as an app from the browser, with its own window
  and icon, and added to the home screen on an iPhone or iPad.

## Feeds

- Paste a website address, such as `example.com`, and Hyprfeed finds its RSS
  or Atom feed from the page's feed links or common feed paths.
- Sites that publish no feed at all can be followed with the page watcher. It
  detects new article links on the page and fills in each story from the
  article's own title, image, description and publish date
  ([how it works](DOCUMENTATION.md#how-the-page-watcher-works)).
- YouTube channels: paste a channel, @handle or video address and the
  channel's videos arrive with thumbnails, in their own YouTube group in the
  sidebar.
- When a site blocks automated readers, Hyprfeed explains what happened and
  offers Google News' public feed for that site instead, as an explicit
  choice.
- Feed groups: create named groups in Settings → Reading & Feeds and arrange
  feeds and groups by drag and drop. Groups collapse in the sidebar and show a
  combined unread count, and deleting a group keeps its feeds. Feeds can also
  be sorted A to Z or Z to A.
- Each feed shows its site's icon and unread count, and can be renamed.
- OPML import and export. Export keeps your sidebar order and marks
  page-watcher feeds so they survive the round trip; import takes up to 500
  feeds, skips duplicates, and fetches the new feeds in the background.
- Feeds refresh in the background on an interval the admin sets, with
  conditional requests (ETag and Last-Modified) to go easy on servers, and on
  demand with the refresh button.
- Each feed keeps a set number of stories, 300 by default, and prunes the
  oldest. Stories in someone's History are kept.
- Feeds on the server itself, the local network or other private addresses
  are refused unless an admin allows them.

## Accounts and administration

- Several users, each with their own subscriptions, read state, saved stories
  and preferences: theme, default view and mark-read-on-open.
- A profile picture, chosen in Settings → Account. It is cropped and scaled
  down in the browser and kept in the database; only you and admins see it.
- Sign-in is by email address, matched without regard to case, and each user
  can set a display name.
- On a fresh install a setup wizard creates the admin account, sets
  registration, the refresh interval and story retention, and offers
  suggested sites to follow.
- In Settings → Admin, admins create users with a temporary password, reset
  passwords, promote and demote admins, delete accounts, open or close
  registration, and change the refresh interval and story retention without a
  restart.
- An optional Cloudflare Turnstile check on sign-in and sign-up, turned on by
  setting two environment variables.
- Admins can check for a newer version with Check for updates in Settings →
  About. Hyprfeed asks GitHub only when the button is pressed.

## Look and running it

- Light and dark themes that follow the system or stay as chosen, with a
  switch in the top bar and another in the sidebar.
- Self-contained: the Inter typeface is bundled, with no CDNs and no external
  services required.
- One Docker container with SQLite in a single volume. Schema migrations run
  automatically on startup.
- CSRF protection on every change, and an allowlist HTML sanitizer for feed
  content.
