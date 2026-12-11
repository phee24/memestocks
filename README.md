# MemeStonks — Base Stocks Maxxing

Community hub for tokenized stocks on **Base Sepolia** (simulation only). Part of the
Base Stocks Maxxing hackathon — **Meme and Community Economies** track.

Live demo: https://phee24.github.io/memestocks/

## What it does

- **Live xStock prices** — ticker bar for NVDAx, TSLAx, AAPLx, MSTRx, SPYx, fetched from
  the CoinGecko public API (`/simple/price`, `include_24hr_change=true`), refreshed every
  60 seconds. If the API is down or times out, prices show as **unavailable** — never faked.
  There are no hardcoded prices anywhere in `app.js`.
- **Meme feed** — create a meme: pick a ticker, top text, bottom text, creator name.
  Memes render as visual cards (per-ticker CSS gradient, big Impact text with black outline,
  ticker badge, and the ticker's live price snapshot at creation time). No images from the
  internet; everything is drawn with CSS.
- **Community votes** — upvote any meme. One vote per browser per meme, tracked by meme ID
  in localStorage; the button becomes "Voted" and cannot be voted twice. Sort by Top (most
  votes) or New (most recent).
- **Leaderboards** — Top Memes by votes and Top Creators by total votes across all their memes.
- **Community stats** — total memes, total votes, unique creators.
- **Persistence** — memes, votes, and voted IDs live in localStorage and survive reloads.
  First load seeds 4 memes (DiamondHands 42, StonkLord 27, BaseDegen 18, PaperHands 9 votes).

## Tech

Pure static HTML + CSS + vanilla JS. No build step, no wallet, no real money.
Badge: "Base Sepolia testnet, simulation only".

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

Static site served by GitHub Pages from `main` branch, root path (`/`).
