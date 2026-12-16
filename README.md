# Unity Publisher Sync

**Your Unity Asset Store sales, in your own Google Sheet, every day — without lifting a finger.**

The Publisher Portal shows you numbers; it doesn't let you *own* them. Unity Publisher Sync copies your
daily analytics (sales, revenue, page views, wishlists, refunds, free downloads…) into a Google Sheet
you control, and builds a dashboard on top of it.

## What you get

- **Zero-effort daily sync** — runs by itself when Chrome starts or when you open your sheet. No CSV exports, no copy-paste.
- **Your full history** — the first run finds your earliest package and imports everything since then.
- **A ready-made dashboard** — all-time and year-to-date revenue, last 30 days vs the previous 30,
  monthly revenue per product, traffic and conversion, top products.
- **Data you own** — plain rows in a sheet: build your own charts, pivots, forecasts, or export them anywhere.
- **Accurate over time** — recent days are re-checked automatically, so late refunds and revisions are picked up.
- **Your packages, your way** — rename, merge (e.g. a re-released product) and color your packages across all charts.
- **Private by design** — no servers in between: your Unity session stays in your browser, your data goes only to your sheet.
- **Free and open source** — [MIT](LICENSE).

## Get started

Setup takes about 5 minutes: copy the template sheet, deploy it as a web app, install the extension.

➡️ **[Installation guide](docs/INSTALL.md)**

## Learn more

| Document | For |
|---|---|
| [Installation & configuration](docs/INSTALL.md) | Setup, package names and colors, migration from the old CSV workflow, troubleshooting |
| [How it works](docs/HOW-IT-WORKS.md) | Sync algorithm, data model, permissions, repository layout |
| [Privacy policy](docs/PRIVACY.md) | What data is accessed, where it goes, what is stored |
| [Technical spec](docs/SPEC.md) | Contract between the extension and the Apps Script Web App |

## Disclaimer

Unofficial tool, not affiliated with or endorsed by Unity Technologies. It relies on the Publisher Portal's
internal API, which may change without notice.

## License

[MIT](LICENSE)
