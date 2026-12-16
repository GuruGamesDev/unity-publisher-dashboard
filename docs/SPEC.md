# Technical spec

[← Back to README](../README.md) · [How it works](HOW-IT-WORKS.md)

Contract between the Chrome extension and the Apps Script Web App, and the sync algorithm.
Constants are named as in the code, so they can be found with a search.

## Unity internal API (unofficial, reverse engineered — may change)

- Host: `https://publisher.unity.com` (the user must be logged in, in the same Chrome profile).
- `POST /publisher-v2-api/dashboard/package`
  - headers: `Content-Type: application/json`, `Accept: application/json`, `x-csrf-token: <value of the _csrf cookie>`
  - body: `{ "start_date": "YYYY-MM-DDT00:00:00Z", "end_date": "<next day>T00:00:00Z", "package_ids": [] }`
  - credentials: include.
  - response: object keyed by `package_id` → metrics object with
    `sales, revenue, gross, page_views, downloads, wishlisted, refunds, carted, quick_looks, chargebacks, free_obtained`
    (numbers; a missing field means 0).
  - A month range returns per-package aggregates equal to the sum of the daily calls; months before the first package return `{}`.
- Not logged in: 401/403, or a redirect/HTML page. 401/403 → `NOT_LOGGED_IN`; any other non-2xx or non-JSON → `API_ERROR`.
- Product names are not returned by the metrics endpoint. They are resolved from the public page
  `https://assetstore.unity.com/packages/slug/{id}` (redirects to the canonical page; `og:title`/`<title>`,
  without the ` | … | Unity Asset Store` suffix). Order: names already in the sheet (`status.products`),
  local cache (`nameCache`), public page. Fallback: `#<id>`.

## Data model (Google Sheet)

Sheet `data`, header in row 1, exactly these 14 columns:

`date, product_id, product_name, sales, revenue, gross, page_views, downloads, wishlisted, refunds, carted, quick_looks, chargebacks, free_obtained`

- `date` is a real date (`yyyy-mm-dd` format, written as a serial number to be independent from the
  spreadsheet time zone); metrics are numbers, never locale strings; `product_id` is compared as a string.
- Key `date|product_id`; rows sorted by date, then product_id, after each write.
- Only (day, product) pairs with some activity are inserted; an existing row that later becomes all-zero
  (e.g. revised) is updated to zeros, not deleted.
- Legacy yearly sheets (`NNNN_data`, same columns) are copied into `data` by the migration, de-duplicated
  by key; the legacy sheets are not deleted.

## Web App contract

Apps Script `doGet` / `doPost`, deployed with *Execute as: Me*, *Who has access: Anyone*.

- **Auth**: shared secret in Script Properties `SYNC_TOKEN`, created by *Unity Dashboard → Setup sync token*.
  Every request carries `token`. The spreadsheet id is stored in `SPREADSHEET_ID` by the same menu item
  (a copied sheet discards the inherited token).
- Apps Script redirects (302 → `script.googleusercontent.com`): the extension uses `redirect: 'follow'`
  and sends POST bodies as `text/plain` JSON, to avoid a CORS preflight.
- Always HTTP 200 (Apps Script cannot set status codes); errors are
  `{ ok:false, error:"BAD_TOKEN"|"BAD_REQUEST"|…, message }`.

### `GET <webAppUrl>?token=…&action=status`

```json
{ "ok": true, "lastDate": "YYYY-MM-DD" | null, "rowCount": 0,
  "products": { "<id>": "<name>" }, "spreadsheetId": "…",
  "spreadsheetUrl": "https://docs.google.com/spreadsheets/d/<id>/edit", "apiVersion": 1 }
```

### `POST <webAppUrl>` — upsert

Body: `{ "token": "…", "action": "upsert", "rows": [ [date, product_id, product_name, …11 numbers], … ] }`

```json
{ "ok": true, "inserted": 0, "updated": 0, "skipped": 0, "unchanged": 0, "lastDate": "YYYY-MM-DD", "rowCount": 0 }
```

- `skipped`: all-zero rows whose key does not exist yet (not inserted).
- `unchanged`: existing rows re-sent with identical values (not rewritten).
- Uses `LockService`; reads the data range once, maps key → row, writes with batched `setValues`.
- The extension sends chunks of `CHUNK_SIZE` = 2000 rows; the server rejects more than `MAX_ROWS_PER_REQUEST` = 5000.
- No dashboard rebuild is needed after an upsert (formulas + open-ended chart ranges).

## Sync algorithm (extension)

**Triggers**: `runtime.onStartup`, `runtime.onInstalled`, a tab that finishes loading the configured
spreadsheet (`tabs.onUpdated`, URL contains `/spreadsheets/d/<spreadsheetId>`, id cached from the last
status call), and manual *Sync now*.

**Daily gate**: automatic triggers are skipped when `lastSyncDay` (local date) is today. It is set only
after a fully successful sync; *Sync now* ignores it.

**Single flight**: no concurrent syncs. The MV3 service worker can be killed, so the lock is a persisted
`syncInProgressSince` timestamp, considered stale after `STALE_LOCK_MS` (10 min).

Steps:

1. Load config (`webAppUrl`, `token`). Missing → badge `SET`, stop.
2. `GET status` → `lastDate`, `products`, `spreadsheetId`.
3. Range, ending yesterday (UTC):
   - with `lastDate`: re-fetch the last `REFETCH_DAYS` (14) days up to `lastDate`, then continue to yesterday;
   - first run: probe month aggregates backwards from the current month; stop after `EMPTY_MONTHS_STOP`
     (3) consecutive empty months or at `FLOOR_MONTH` (2010-01-01); start = first day of the earliest active month.
4. Fetch day by day (`DEFAULT_CONCURRENCY` = 4, up to 3 retries with backoff on 429/5xx). 401/403 → abort,
   badge `!`, "Log in to publisher.unity.com".
5. Resolve unknown product names (see above).
6. POST rows in chunks. Store `lastSyncDay`, `lastSyncAt`, `lastResult`, clear `lastError` and the badge.
7. On error: store `lastError {code, message, at}`, badge `!` (red). No notifications by design.

**CSRF**: `_csrf` cookie read with `chrome.cookies.get`; fetches run in the service worker with `credentials: "include"`.

**Tab fallback**: if the service-worker fetch is rejected as unauthenticated while the `_csrf` cookie
exists, the same fetch loop runs inside an inactive `publisher.unity.com` tab (`chrome.scripting.executeScript`,
same-origin), which is closed afterwards.

## Permissions

`storage`, `cookies`, `scripting`; host permissions: `publisher.unity.com`, `assetstore.unity.com`,
`script.google.com`, `script.googleusercontent.com`, `docs.google.com/spreadsheets`.
The reason for each one is in [How it works](HOW-IT-WORKS.md#permissions).

## Dashboard (Apps Script `buildDashboard`)

Everything is formulas: the `Dashboard` sheet reads from the `_dash` helper sheet, which reads from `data`.
Charts use open-ended ranges, so new days, months and products appear without a rebuild.

Sections, top to bottom (row offsets computed in `layout()`, no magic numbers):

1. KPI cards: net revenue all time, net revenue year-to-date vs same period last year, sales all time
   with conversion, free products obtained.
2. **Last 30 days**, anchored on the last data date: KPIs with % delta vs the previous 30 days,
   daily combo chart (net revenue bars + visits line), top products table (up to `TOP_N_MAX` = 10).
3. Monthly net revenue per product (stacked columns, up to 20 paid products: `PIVOT_COLS`).
4. Monthly traffic: visits of paid and free products, free obtained, sales (right axis).
5. Products all time; by year; notes.

Rules:

- **Free product**: total revenue 0 and total `free_obtained` > 0 (computed, never hard-coded).
- **Packages** sheet (`Package | Color | Unity name`): display name and chart color per product;
  products sharing a Package are merged.
- **Labels**: all UI text is in the `LABELS` object (English), for easy translation.
- **Locale**: in `;`-separator locales formulas are converted after being written
  (`needsSemicolons` / `toLocaleFormula` / `fixLocale`); formulas must not contain decimal literals.
- Menu *Unity Dashboard*: Rebuild dashboard, Migrate legacy sheets → data, Setup sync token / show token,
  Web app deploy info, Apply package colors. Another `.gs` file can add items by defining `onOpenExtensions()`.
