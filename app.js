/* MemeStonks — community hub for tokenized stocks on Base Sepolia (simulation only).
   Prices come ONLY from the CoinGecko public API. There are NO hardcoded prices
   anywhere in this file: when the API is down or times out, prices show "unavailable". */

const API_URL =
  "https://api.coingecko.com/api/v3/simple/price" +
  "?ids=nvidia-xstock,tesla-xstock,apple-xstock,microstrategy-xstock,sp500-xstock" +
  "&vs_currencies=usd&include_24hr_change=true";

const TICKERS = [
  { symbol: "NVDAx", id: "nvidia-xstock", name: "Nvidia" },
  { symbol: "TSLAx", id: "tesla-xstock", name: "Tesla" },
  { symbol: "AAPLx", id: "apple-xstock", name: "Apple" },
  { symbol: "MSTRx", id: "microstrategy-xstock", name: "MicroStrategy" },
  { symbol: "SPYx", id: "sp500-xstock", name: "S&P 500" },
];

const LS_MEMES = "memestonks:memes:v1";
const LS_VOTED = "memestonks:voted:v1";
const REFRESH_MS = 60_000;

/* ---------- Onchain (Base Sepolia — honest state only) ----------
   CONTRACT_ADDRESS is null until the contract is really deployed
   (`node scripts/deploy.mjs`). SEED_TXS is filled from
   record/onchain-snapshot.json after `node scripts/anchor-seeds.mjs`.
   Nothing here is faked: no address, no count, no tx hash is shown
   until it exists onchain. */
const CONTRACT_ADDRESS = "0xa4c4df5ddcfe178a6a6f72f166ff219cae37049a";
const SEED_TXS = [
  { creator: "DiamondHands", ticker: "NVDAx", txHash: "0x9f2360e5ae0d0e77df1a83093f47b42816a026153c065d332871419b029bb44c" },
  { creator: "StonkLord", ticker: "TSLAx", txHash: "0xdf6d632120145ad09133884193708d746402255c451d396e15ae5180d5280380" },
  { creator: "BaseDegen", ticker: "MSTRx", txHash: "0xd858e45cc0e886993c3d344f04e6ad543e2546fc1a3542ebcdbe81237321a8ae" },
  { creator: "PaperHands", ticker: "SPYx", txHash: "0x9b43c8ee1230221fa9e8accb4c5dbcc5ac6b16e18bd675146c7bd9b2ed28e90a" },
];
const BASE_SEPOLIA_RPC = "https://sepolia.base.org";
const MEME_COUNT_SELECTOR = "0x7b2124d2"; // memeCount()

let prices = {}; // symbol -> { price, change } | null when unavailable
let memes = [];
let votedIds = new Set();
let sortMode = "top";

/* ---------- Seed data (first load only) ---------- */
function seedMemes() {
  const now = Date.now();
  const day = 86_400_000;
  return [
    { id: "seed-1", ticker: "NVDAx", top: "WHEN NVDA PUMPS AGAIN", bottom: "DIAMOND HANDS NEVER SELL",
      creator: "DiamondHands", votes: 42, createdAt: now - 3 * day },
    { id: "seed-2", ticker: "TSLAx", top: "ELON TWEETS ONE WORD", bottom: "TSLAx TO THE MOON",
      creator: "StonkLord", votes: 27, createdAt: now - 2 * day },
    { id: "seed-3", ticker: "MSTRx", top: "MICHAEL SAYLOR BUYS MORE", bottom: "BITCOIN GOES BRRR",
      creator: "BaseDegen", votes: 18, createdAt: now - 1 * day },
    { id: "seed-4", ticker: "SPYx", top: "ME CHECKING MY PORTFOLIO", bottom: "IT IS JUST SPYx ALL THE WAY DOWN",
      creator: "PaperHands", votes: 9, createdAt: now - 6 * 3_600_000 },
  ];
}

/* ---------- Persistence ---------- */
function loadState() {
  try {
    const raw = localStorage.getItem(LS_MEMES);
    memes = raw ? JSON.parse(raw) : seedMemes();
    if (!Array.isArray(memes) || memes.length === 0) memes = seedMemes();
  } catch (_) {
    memes = seedMemes();
  }
  try {
    const rawVoted = localStorage.getItem(LS_VOTED);
    votedIds = new Set(rawVoted ? JSON.parse(rawVoted) : []);
  } catch (_) {
    votedIds = new Set();
  }
  saveState();
}
function saveState() {
  try {
    localStorage.setItem(LS_MEMES, JSON.stringify(memes));
    localStorage.setItem(LS_VOTED, JSON.stringify([...votedIds]));
  } catch (_) { /* storage full/blocked: app still works in-memory */ }
}

/* ---------- Prices (CoinGecko only) ---------- */
function fmtUsd(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmtChange(n) {
  const sign = n >= 0 ? "+" : "";
  return sign + n.toFixed(2) + "%";
}

async function fetchPrices() {
  const statusEl = document.getElementById("api-status");
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10_000);
    const res = await fetch(API_URL, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    for (const t of TICKERS) {
      const row = data[t.id];
      prices[t.symbol] =
        row && typeof row.usd === "number"
          ? { price: row.usd, change: typeof row.usd_24h_change === "number" ? row.usd_24h_change : null }
          : null;
    }
    statusEl.textContent = "● prices live";
    statusEl.classList.add("ok");
    statusEl.classList.remove("bad");
  } catch (_) {
    for (const t of TICKERS) prices[t.symbol] = null;
    statusEl.textContent = "● prices unavailable";
    statusEl.classList.add("bad");
    statusEl.classList.remove("ok");
  }
  renderTickers();
}

function renderTickers() {
  const bar = document.getElementById("ticker-bar");
  bar.innerHTML = TICKERS.map((t) => {
    const p = prices[t.symbol];
    const priceHtml = p
      ? `<span class="price">${fmtUsd(p.price)}</span>` +
        (p.change === null
          ? `<span class="chg na">—</span>`
          : `<span class="chg ${p.change >= 0 ? "up" : "down"}">${p.change >= 0 ? "▲" : "▼"} ${fmtChange(p.change)}</span>`)
      : `<span class="price unavail">unavailable</span>`;
    return `<div class="ticker"><span class="sym">${t.symbol}</span><span class="name">${t.name}</span><div>${priceHtml}</div></div>`;
  }).join("");
}

/* ---------- Meme feed ---------- */
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  return Math.floor(s / 86400) + "d ago";
}
function priceAtCreation(meme) {
  if (meme.priceUsd != null && typeof meme.priceUsd === "number") return fmtUsd(meme.priceUsd);
  return "price n/a";
}
function sortedMemes() {
  const list = [...memes];
  if (sortMode === "top") list.sort((a, b) => b.votes - a.votes || b.createdAt - a.createdAt);
  else list.sort((a, b) => b.createdAt - a.createdAt);
  return list;
}
function renderFeed() {
  const feed = document.getElementById("meme-feed");
  const list = sortedMemes();
  if (list.length === 0) {
    feed.innerHTML = `<p class="empty-feed">No memes yet. Be the first to post one.</p>`;
    return;
  }
  feed.innerHTML = list.map((m) => {
    const voted = votedIds.has(m.id);
    return `
    <article class="meme-card" data-id="${m.id}">
      <div class="meme-visual grad-${m.ticker}">
        <span class="meme-badge">${m.ticker}</span>
        <span class="meme-price-tag">${m.ticker} ${priceAtCreation(m)}</span>
        <div class="meme-text top">${escapeHtml(m.top)}</div>
        <div class="meme-text bottom">${escapeHtml(m.bottom)}</div>
      </div>
      <div class="meme-meta">
        <div>
          <span class="meme-author">by <strong>${escapeHtml(m.creator)}</strong></span>
          <span class="meme-time"> · ${timeAgo(m.createdAt)}</span>
        </div>
        <div class="vote-box">
          <span class="vote-count" aria-label="votes">▲ ${m.votes}</span>
          <button class="vote-btn" data-vote="${m.id}" ${voted ? "disabled" : ""}>
            ${voted ? "✓ Voted" : "▲ Upvote"}
          </button>
        </div>
      </div>
    </article>`;
  }).join("");
  feed.querySelectorAll("[data-vote]").forEach((btn) => {
    btn.addEventListener("click", () => upvote(btn.getAttribute("data-vote")));
  });
}
function upvote(id) {
  if (votedIds.has(id)) return; // one vote per browser per meme
  const meme = memes.find((m) => m.id === id);
  if (!meme) return;
  meme.votes += 1;
  votedIds.add(id);
  saveState();
  renderAll();
}

/* ---------- Leaderboards & stats ---------- */
function renderBoards() {
  const topMemes = [...memes].sort((a, b) => b.votes - a.votes).slice(0, 5);
  document.querySelector("#board-memes tbody").innerHTML = topMemes.length
    ? topMemes.map((m, i) => `<tr><td class="${i === 0 ? "rank-1" : ""}">${i + 1}</td><td>${escapeHtml(m.top)} <span style="color:var(--muted)">(${m.ticker})</span></td><td>${m.votes}</td></tr>`).join("")
    : `<tr class="empty-row"><td colspan="3">No memes yet</td></tr>`;

  const byCreator = {};
  for (const m of memes) byCreator[m.creator] = (byCreator[m.creator] || 0) + m.votes;
  const topCreators = Object.entries(byCreator).sort((a, b) => b[1] - a[1]).slice(0, 5);
  document.querySelector("#board-creators tbody").innerHTML = topCreators.length
    ? topCreators.map(([name, votes], i) => `<tr><td class="${i === 0 ? "rank-1" : ""}">${i + 1}</td><td>${escapeHtml(name)}</td><td>${votes}</td></tr>`).join("")
    : `<tr class="empty-row"><td colspan="3">No creators yet</td></tr>`;
}
function renderStats() {
  document.getElementById("stat-memes").textContent = memes.length;
  document.getElementById("stat-votes").textContent = memes.reduce((s, m) => s + m.votes, 0);
  document.getElementById("stat-creators").textContent = new Set(memes.map((m) => m.creator)).size;
}

/* ---------- Onchain panel (reads memeCount via public RPC) ---------- */
async function fetchOnchain() {
  const addrEl = document.getElementById("onchain-address");
  const countEl = document.getElementById("onchain-count");
  const seedsEl = document.getElementById("onchain-seeds");
  if (!CONTRACT_ADDRESS) {
    addrEl.textContent = "Not deployed yet — deploy pending faucet funding.";
    countEl.textContent = "—";
    seedsEl.innerHTML = `<p class="onchain-note">No seed memes anchored yet.</p>`;
    return;
  }
  addrEl.innerHTML = `<a href="https://sepolia.basescan.org/address/${CONTRACT_ADDRESS}" target="_blank" rel="noopener">${CONTRACT_ADDRESS}</a>`;
  seedsEl.innerHTML = SEED_TXS.length
    ? SEED_TXS.map((s) => `<p class="seed-tx"><strong>${escapeHtml(s.creator)}</strong> · ${s.ticker} — <a href="https://sepolia.basescan.org/tx/${s.txHash}" target="_blank" rel="noopener">${s.txHash.slice(0, 10)}…${s.txHash.slice(-8)}</a></p>`).join("")
    : `<p class="onchain-note">No seed memes anchored yet.</p>`;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10_000);
    const res = await fetch(BASE_SEPOLIA_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call",
        params: [{ to: CONTRACT_ADDRESS, data: MEME_COUNT_SELECTOR }, "latest"] }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (!data.result) throw new Error("no result");
    countEl.textContent = String(parseInt(data.result, 16));
  } catch (_) {
    countEl.textContent = "unavailable";
  }
}
function renderAll() {
  renderFeed();
  renderBoards();
  renderStats();
}

/* ---------- Create meme ---------- */
function setupForm() {
  document.getElementById("meme-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const ticker = document.getElementById("meme-ticker").value;
    const creator = document.getElementById("meme-creator").value.trim();
    const top = document.getElementById("meme-top").value.trim();
    const bottom = document.getElementById("meme-bottom").value.trim();
    if (!ticker || !creator || !top || !bottom) return;
    const live = prices[ticker];
    memes.unshift({
      id: "m-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7),
      ticker,
      top,
      bottom,
      creator,
      votes: 0,
      createdAt: Date.now(),
      priceUsd: live ? live.price : null, // live snapshot; null -> "price n/a"
    });
    saveState();
    e.target.reset();
    document.getElementById("meme-ticker").value = ticker;
    sortMode = "new";
    setSortButtons();
    renderAll();
    document.getElementById("meme-feed").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
function setSortButtons() {
  document.getElementById("sort-top").classList.toggle("active", sortMode === "top");
  document.getElementById("sort-new").classList.toggle("active", sortMode === "new");
  document.getElementById("sort-top").setAttribute("aria-selected", String(sortMode === "top"));
  document.getElementById("sort-new").setAttribute("aria-selected", String(sortMode === "new"));
}
function setupSort() {
  document.getElementById("sort-top").addEventListener("click", () => { sortMode = "top"; setSortButtons(); renderAll(); });
  document.getElementById("sort-new").addEventListener("click", () => { sortMode = "new"; setSortButtons(); renderAll(); });
}

/* ---------- Boot ---------- */
loadState();
setupForm();
setupSort();
renderAll();
renderTickers(); // shows "unavailable" until the first fetch resolves
fetchPrices();
fetchOnchain();
setInterval(fetchPrices, REFRESH_MS);
