# Pickle — session payment checker

Small CLI to check whether bank payments cover your pickleball sessions.

You drop **session records** (who played, when, expected fee) and a **bank export** (CSV) into `data/`, then run:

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
