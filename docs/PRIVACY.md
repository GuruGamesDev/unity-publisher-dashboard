# Privacy policy — Unity Publisher Dashboard

[← Back to README](../README.md)

*Last updated: 2026-12-16*

Unity Publisher Dashboard is a Chrome extension that copies your Unity Asset Store publisher analytics
into a Google Sheet that **you** own. It has no server of its own.

## Data accessed

- **Publisher analytics** (sales, revenue, page views, wishlists, refunds, downloads and similar metrics,
  per day and per product), read from `publisher.unity.com` using the session you are already logged in with.
- **Public product names**, read from public pages on `assetstore.unity.com`.

## Where data goes

- Analytics are sent **only** to the Google Apps Script Web App URL that you configure, which runs under
  your Google account and writes into your spreadsheet.
- No data is sent to the developer or to any third party. No analytics, tracking or advertising.
- Your Unity credentials and cookies are never read in full, stored or transmitted: only the portal's
  `_csrf` cookie value is read and sent back to `publisher.unity.com`, as its API requires.

## Data stored locally

In `chrome.storage.local`, on your device only: the Web App URL, its access token, the sync status
(last sync date, last error) and a cache of product names. Removing the extension deletes them.

## Contact

Questions: open an issue on [GitHub](https://github.com/GuruGamesDev/unity-publisher-dashboard/issues).
