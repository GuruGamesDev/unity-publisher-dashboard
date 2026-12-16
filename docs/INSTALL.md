# Installation & configuration

[← Back to README](../README.md)

Two pieces work together:

1. a **Google Sheet** with an Apps Script backend, which stores the data and draws the dashboard;
2. the **Chrome extension**, which reads your analytics from the Publisher Portal and sends them to the sheet.

## 1. Google Sheet + Apps Script

1. **[Make a copy of the template sheet](https://docs.google.com/spreadsheets/d/1UZ2yYVaRSru8PzYcQBMd_aPcCUiepKdxN62LwoDemlk/copy)**
   — it already contains the Apps Script and the (empty) dashboard.
2. In your copy: *Unity Dashboard → Setup sync token* — authorize the script (Google shows an "unverified app"
   warning for personal scripts: *Advanced → Go to Unity Publisher Dashboard*) and copy the token shown.
3. *Extensions → Apps Script → Deploy → New deployment → Web app*,
   **Execute as: Me**, **Who has access: Anyone**. Copy the Web App URL (ends with `/exec`).
   ("Anyone" is required so the extension can call it without a Google login; every request is protected by the token.)

<details><summary>Manual install in an existing sheet</summary>

Paste [`apps-script/Code.gs`](../apps-script/Code.gs) into *Extensions → Apps Script*, reload the sheet, then follow
steps 2–3 and run *Unity Dashboard → Rebuild dashboard* once.
</details>

## 2. Chrome extension

1. Download this repository (*Code → Download ZIP*) and unzip it.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select the `extension/` folder.
3. Open the extension options, paste the **Web App URL** and the **token**, click **Save & test connection**.
4. Log in to [publisher.unity.com](https://publisher.unity.com) in the same Chrome profile and click **Sync now**.

From now on the sync runs by itself, at most once a day.

## Packages: names and colors

The rebuild creates a **`Packages`** sheet with one row per product (`Package` | `Color` | `Unity name`):

- **Package** — the name shown in the dashboard. Give several products the same Package to merge them
  (e.g. a renamed product); leave the default to keep the Unity name.
- **Color** — `#rrggbb`; every chart series whose name matches a Package gets that color
  (the cell is painted with it). Colors are re-applied on rebuild, when the sheet is opened,
  when `Packages` is edited and from *Unity Dashboard → Apply package colors*.
- **Unity name** — `product_name` as stored in the data sheet. New products are appended at the next rebuild.

## Sheet menu: *Unity Dashboard*

| Item | When to use it |
|---|---|
| Rebuild dashboard | After a manual install, or to restore the dashboard layout |
| Migrate legacy sheets → data | Once, if you come from the old CSV workflow (see below) |
| Setup sync token / show token | First setup, or to read the token again |
| Web app deploy info | Reminder of the deployment settings |
| Apply package colors | Force re-coloring of chart series |

## Customization

- The `_dash` helper sheet stays visible (`SHOW_HELPER` in `Code.gs`).
- To add your own menu from another `.gs` file, define `onOpenExtensions()`: it is called at the end of `onOpen`.
- All dashboard labels live in the `LABELS` object in `Code.gs`, for easy translation.

## Coming from the legacy CSV workflow

Have yearly sheets (`2025_data`, …)? Run *Unity Dashboard → Migrate legacy sheets → data*:
rows are copied and de-duplicated into `data`; legacy sheets are left untouched for you to check and delete.

The original one-shot console script is still available in [`legacy/csv_downloader`](../legacy/csv_downloader):
paste it in the DevTools console on publisher.unity.com after editing `START`/`END`; it downloads a CSV
(`;` separator, `,` decimals).

## Troubleshooting

The toolbar badge shows the sync status:

| Badge | Meaning | Fix |
|---|---|---|
| `SET` | Extension not configured | Open the options, paste Web App URL and token |
| `…` | Sync in progress | Wait |
| `!` | Last sync failed | Open the popup/options to read the error. Most often you are not logged in to publisher.unity.com: log in and click **Sync now** |
| *(none)* | Everything is fine | — |

- **`BAD_TOKEN` error** — the token in the extension doesn't match the sheet: *Unity Dashboard → Setup sync token / show token* and paste it again.
- **Changes to `Code.gs` have no effect** — a Web App runs the deployed version: *Deploy → Manage deployments → Edit → Version: New version*.
