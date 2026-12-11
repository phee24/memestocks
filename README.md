# MemeStonks — Base Stocks Maxxing

Community hub for tokenized stocks on **Base Sepolia** (simulation only). Part of the
Base Stocks Maxxing hackathon — **Meme and Community Economies** track.

Live demo: https://phee24.github.io/memestocks/
Demo video: `memestocks-demo.mp4` (1:40, 1280x720, live app + English voiceover).
Repo: https://github.com/phee24/memestocks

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

## Onchain (Base Sepolia, honest state)

- **Contract:** `contracts/MemeStonksBoard.sol` (Solidity ^0.8.20) — `createMeme`,
  `upvote` (one vote per address), `memeCount`, `getMeme`, events `MemeCreated`/`Voted`.
  Compiles clean with forge 1.9.0 (solc 0.8.38).
- **Deployer wallet:** new project-only wallet `0x001c19F57c6915418557976efBF8Fa1A5E431bfE`,
  key only in `hidden/deployer-key.json` (0600, never committed). Not givi's wallet,
  not the StockPilot wallet.
- **Status: DEPLOYED 12 Dec 2026.** Contract `0xa4c4df5ddcfe178a6a6f72f166ff219cae37049a`,
  deploy tx `0x25080b44daea5c180d89342a4ee2a4481d09b10d797f1d6345d116f7ad9d5158`,
  block 70532757. The deployer was funded with 0.005 ETH Base Sepolia from the
  StockSentinel project wallet (tx `0x95bb9e606a67cf3d62ddd31060b2d0462d02fe15407e6aca7eb479c97a6e1f99`),
  not from a faucet and not from givi's wallet.
- **Seed memes anchored onchain (4 real `createMeme` txs, `memeCount` = 4):**
  NVDAx/DiamondHands `0x9f2360e5ae0d0e77df1a83093f47b42816a026153c065d332871419b029bb44c`,
  TSLAx/StonkLord `0xdf6d632120145ad09133884193708d746402255c451d396e15ae5180d5280380`,
  MSTRx/BaseDegen `0xd858e45cc0e886993c3d344f04e6ad543e2546fc1a3542ebcdbe81237321a8ae`,
  SPYx/PaperHands `0x9b43c8ee1230221fa9e8accb4c5dbcc5ac6b16e18bd675146c7bd9b2ed28e90a`.
- **App panel:** the sidebar "Onchain" card shows the contract address + Basescan link,
  live `memeCount` read via the public RPC (`sepolia.base.org`, fallback "unavailable"),
  and the seed tx hashes. User memes and votes in the app stay **simulated** (localStorage,
  no wallet) and are labeled as such.
- **Snapshot:** `record/onchain-snapshot.json` — contract address, deploy tx, memeCount
  and seed tx hashes (status `deployed`).

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

Static site served by GitHub Pages from `main` branch, root path (`/`).
