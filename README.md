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

## Onchain (Base Sepolia, honest state)

- **Contract:** `contracts/MemeStonksBoard.sol` (Solidity ^0.8.20) — `createMeme`,
  `upvote` (one vote per address), `memeCount`, `getMeme`, events `MemeCreated`/`Voted`.
  Compiles clean with forge 1.9.0 (solc 0.8.38).
- **Deployer wallet:** new project-only wallet `0x001c19F57c6915418557976efBF8Fa1A5E431bfE`,
  key only in `hidden/deployer-key.json` (0600, never committed). Not givi's wallet,
  not the StockPilot wallet.
- **Status: NOT DEPLOYED YET — deployer has 0 Base Sepolia ETH.** Every no-login API
  faucet path was tried from this VM and is gated: QuickNode faucet (the official one
  on docs.base.org) needs Connect Wallet + Twitter/captcha in a browser; Alchemy needs
  account sign-up/login; Chainlink, Coinbase CDP, Google Cloud and Paradigm need
  account/social login; Thirdweb needs wallet connect; sepoliafaucet.com is browser PoW
  mining; the pk910 PoW faucet is Ethereum Sepolia only (no Base Sepolia instance).
  To finish: fund the deployer address from any of those faucets via a browser, then run
  `node scripts/deploy.mjs` and `node scripts/anchor-seeds.mjs` (4 real `createMeme` txs
  for the seed memes). Both scripts are ready and tested up to the balance guard.
- **App panel:** the sidebar "Onchain" card shows the contract address + Basescan link,
  live `memeCount` read via the public RPC (`sepolia.base.org`, fallback "unavailable"),
  and the seed tx hashes. Until deployment it honestly says "Not deployed yet" and
  shows no fake numbers. User memes and votes in the app stay **simulated** (localStorage,
  no wallet) and are labeled as such.
- **Snapshot:** `record/onchain-snapshot.json` — contract address, deploy tx, memeCount
  and seed tx hashes once live (currently `pending_faucet`, for the video recorder's
  route interception, same pattern as `record/cg-markets.json`).

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

Static site served by GitHub Pages from `main` branch, root path (`/`).
