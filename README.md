# Pickle — session payment checker

Check that Halifax payments to **Frome Indoor Pickleball** cover every day you played.

## Quick use (your files)

1. **`played.txt`** — one line per session: `wed 25 nov` (Mon/Wed £6, Fri £8) or an outing like `wells 2 dec 8` (label, date, amount in pounds).
2. **`Statements*.txt`** — Halifax statement export in the project root (already gitignored).

```sh
npm install
npm run check
```

The tool pulls lines containing `FROME INDOOR PICKLEBALL`, ignores rows before **`cutoffDateIso` in `src/config.ts`** (default **04/09/2026**), matches each payment to a session only **on or after** that session day, splits bulk payments (e.g. £20 = £8+£8+£6), and reports unpaid sessions or leftover balance.

---

Legacy CSV layout (optional): drop session and bank CSVs into `data/` and use the older matchers in `src/parseSessions.ts` / `src/parseBank.ts`. The default `npm run check` uses `played.txt` + Halifax export above.

```sh
npm install
npm run check
```

The tool reports sessions that look unpaid, payments that do not match any session, and a simple balance summary.

## Data layout

| Path | Purpose |
|------|---------|
| `data/sessions/` | Session lists (CSV). See [data/sessions/README.md](data/sessions/README.md). |
| `data/bank/` | Bank transaction exports (CSV). Keep real exports local only — they are gitignored. |

## Session CSV format

One row per session you care about for payment:

```csv
date,description,amount_pence,reference
2025-11-25,Friday 2pm league,800,Elia Ian Issie
```

- `date`: `YYYY-MM-DD`
- `amount_pence`: expected payment in pence (or whole currency units if you use `amount` instead — see code)
- `reference`: free text used to fuzzy-match bank descriptions

## Bank CSV format

Configure column names in `src/config.ts` to match your bank’s export. Defaults assume:

```csv
date,description,amount
2025-11-24,PAYMENT TO PICKLE CLUB,-8.00
```

Amounts are negative for money leaving your account.

## Development

```sh
npm run typecheck
```

## Privacy

Never commit real bank exports or `.env` files. This repo’s `.gitignore` excludes `data/bank/` and `data/sessions/*` except the README and `.gitkeep`.
