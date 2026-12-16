# How it works

[← Back to README](../README.md)

## Architecture

- **Chrome extension (MV3)** — reads your data from the Publisher Portal using your own logged-in session.
- **Google Sheet + Apps Script** — a token-protected Web App stores daily rows in a single `data` sheet;
  a formula-driven dashboard reads from it (no rebuild needed when new data arrives).

```mermaid
flowchart LR
  A[Chrome starts<br/>or you open the sheet] --> B{Synced today?}
  B -- yes --> Z[skip]
  B -- no --> C[GET status from Web App<br/>last date in sheet]
  C --> D[Fetch daily metrics from<br/>publisher.unity.com]
  D --> E[POST rows to Web App<br/>upsert into data]
  E --> F[Dashboard updates by itself]
```

## Sync

- **Triggers**: Chrome startup, extension install/update, and opening your sheet in a tab. Manual **Sync now** is always available and bypasses the daily limit.
- **At most once a day**: automatic triggers are skipped if a sync already succeeded today. The day is marked only after a fully successful sync.
- **Incremental**: only the missing days are downloaded, plus the last 14 days, to pick up late revisions such as refunds.
- **First run**: the start date is discovered automatically, probing month by month back to your first package.
- **Product names**: the metrics API returns only IDs; names come from the sheet, a local cache, or the public Asset Store page.
- **Session fallback**: if the background fetch is rejected while you are logged in, the same calls run inside an inactive publisher.unity.com tab, which is closed right after.
- **Passive status**: no notifications, only the toolbar badge (see [Troubleshooting](INSTALL.md#troubleshooting)).

The full algorithm and the Web App contract are in the [technical spec](SPEC.md).

## Data model

Sheet `data`, one row per day and product with any activity, key `date|product_id`, sorted by date:

`date, product_id, product_name, sales, revenue, gross, page_views, downloads, wishlisted, refunds, carted, quick_looks, chargebacks, free_obtained`

Rows are upserted: re-sent days update existing rows instead of duplicating them.

## Permissions

| Permission | Why |
|---|---|
| `storage` | Web App URL, token, sync status, product-name cache |
| `cookies` | Read the portal's `_csrf` cookie, required by its API |
| `scripting` | Session fallback: run the API calls inside a publisher.unity.com tab |
| `publisher.unity.com` | Read your analytics |
| `assetstore.unity.com` | Resolve product names from public pages |
| `script.google.com`, `script.googleusercontent.com` | Talk to **your** Apps Script Web App |
| `docs.google.com/spreadsheets` | Detect when you open your sheet, to trigger the daily sync |

## Repository layout

| Path | Content |
|---|---|
| `extension/` | Chrome MV3 extension |
| `apps-script/` | Apps Script backend (Web App + migration + dashboard) |
| `docs/` | Documentation |
| `tools/DemoData.gs` | Fills an empty copy of the template with fictional data, for screenshots and demos |
| `legacy/csv_downloader` | Original console script (manual CSV export), kept for reference |
