# Live weather board

A Cloudflare Worker in one file, `weather.js`, with its settings in `wrangler.json`. It shows Kalshi's daily-high temperature markets for 23 cities next to the Weather Service's forecast.

## Working with me
- I use this board on my phone. Keep explanations in plain English, and check pages at 390 and 320 pixels wide.
- Goal: paper testing. I'm finding out whether ideas work before risking money. The board only reads public data and never places orders.
- Don't call something an edge unless it holds up on past results, after fees, and in both halves of the period. Say how many results it rests on.

## Pushing
- Ask me before every push to `main`. Pushing to a working branch is fine.
- `main` deploys to Cloudflare automatically, so a push there goes live.
- Run `node test/run.mjs` before every push. If a check fails, say so.

## How the code works
- The whole page is one JSON string, the `const PAGE = "…"` line in `weather.js`. To edit it: decode that string, make replacements that each match exactly once, and encode it again the way Python's `json.dumps` does. Don't edit the encoded line by hand.
- The forecast math between `//<model>` and `//</model>` appears twice, in the page and in the server code. Keep the two identical; a test compares them.
- `Recorder` (a Durable Object) runs on its own timer. It saves prices every 5 minutes, places paper offers at 7:17 PM New York time, and saves the forecast's chances at 7 PM, 9 AM, 1 PM and 5 PM to score later.
- Its saved records can't be rebuilt. Only add tables or columns; never drop or rename them, and don't change the class name or migrations.
- Cloudflare's free plan allows 50 outside requests per run, so spread work over several runs.
- Kalshi's day runs from midnight to midnight in the city's standard time, all year. Tomorrow's markets open at 10 AM New York time.
- `CITIES` holds each city's usual forecast miss (bias, then spread), used by the bell curve.

## Tests
- `node test/run.mjs` takes about a minute and needs no internet. Page tests use Playwright, which Claude's cloud workspace already has.
- `node test/run.mjs --live` also checks the real sources (`api.weather.gov`, `mesonet.agron.iastate.edu`, `external-api.kalshi.com`). Kalshi often answers "429" (too many requests) in cloud sessions: that is not a bug in the board, so wait and try again.
- When you change behavior, add or update a check for it.
