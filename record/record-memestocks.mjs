// MemeStonks demo recorder — screenshot loop with timestamps.
// Real CoinGecko data (curl-fetched fresh) served via route interception,
// because Chrome on this VM has no direct internet. Onchain memeCount
// (verified = 4 via curl to sepolia.base.org) is also served via
// interception of the RPC eth_call. No numbers are invented.
import { chromium } from 'playwright-core';
import fs from 'fs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = '/home/hatch/workspace/base-stocks-maxxing/meme-community-economies';
const OUT = `${ROOT}/record/frames`;
const CG = JSON.parse(fs.readFileSync(`${ROOT}/record/cg-simple.json`, 'utf8'));
const TOTAL = 100; // seconds of video

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) fs.unlinkSync(`${OUT}/${f}`);

const stateLog = [];
const logState = async (page, label) => {
  const s = await page.evaluate(() => ({
    prices: [...document.querySelectorAll('#ticker-bar .ticker')].map((el) => el.textContent.trim()),
    apiStatus: document.querySelector('#api-status')?.textContent,
    feedCount: document.querySelectorAll('#meme-feed .meme-card').length,
    firstCard: document.querySelector('#meme-feed .meme-card')?.textContent.replace(/\s+/g, ' ').slice(0, 160),
    statMemes: document.querySelector('#stat-memes')?.textContent,
    statVotes: document.querySelector('#stat-votes')?.textContent,
    statCreators: document.querySelector('#stat-creators')?.textContent,
    onchainCount: document.querySelector('#onchain-count')?.textContent,
    onchainAddr: document.querySelector('#onchain-address')?.textContent,
    topBoard: document.querySelector('#board-memes tbody')?.textContent.replace(/\s+/g, ' ').slice(0, 200),
  }));
  stateLog.push({ label, ...s });
  console.log(label, JSON.stringify(s));
};

async function smoothScrollTo(page, y, steps = 14, stepMs = 100) {
  const from = await page.evaluate(() => window.scrollY);
  for (let i = 1; i <= steps; i++) {
    const target = from + ((y - from) * i) / steps;
    await page.evaluate((t) => window.scrollTo(0, t), target);
    await sleep(stepMs);
  }
}

(async () => {
  const browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/puppeteer/chrome/linux-157.0.8103.78/chrome-linux64/chrome',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR:', e.message));

  await page.route('**/api.coingecko.com/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CG) });
  });
  // Onchain memeCount: real value 4, verified via curl before recording.
  await page.route('**/sepolia.base.org/**', async (route) => {
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, result: '0x0000000000000000000000000000000000000000000000000000000000000004' }),
    });
  });

  await page.goto('http://127.0.0.1:8124/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await sleep(2500);

  // Red cursor ring for visible clicks (same as StockPilot).
  await page.evaluate(() => {
    const ring = document.createElement('div');
    ring.id = 'cursor-ring';
    ring.style.cssText = 'position:fixed;width:34px;height:34px;border:3px solid #ff3b30;border-radius:50%;pointer-events:none;z-index:99999;transform:translate(-50%,-50%);transition:width .15s,height .15s,opacity .3s;box-shadow:0 0 0 2px rgba(255,255,255,.6);left:-100px;top:-100px;';
    document.body.appendChild(ring);
    document.addEventListener('mousemove', (e) => { ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; });
    document.addEventListener('mousedown', () => { ring.style.width = '52px'; ring.style.height = '52px'; });
    document.addEventListener('mouseup', () => { ring.style.width = '34px'; ring.style.height = '34px'; });
  });

  const frames = [];
  const t0 = Date.now();
  let capturing = false, stopped = false;
  const elapsed = () => (Date.now() - t0) / 1000;
  const waitUntil = async (sec) => { const ms = Math.max(0, (sec - elapsed()) * 1000); if (ms > 0) await sleep(ms); };

  const captureLoop = (async () => {
    let i = 0;
    while (!stopped) {
      const t = elapsed();
      if (t > TOTAL + 0.5) break;
      if (!capturing) {
        capturing = true;
        try {
          const buf = await page.screenshot({ type: 'jpeg', quality: 78 });
          frames.push({ t: elapsed(), file: `f${String(i).padStart(4, '0')}.jpg`, data: buf });
          i++;
        } catch (e) { console.log('CAPERR', e.message); }
        capturing = false;
      }
      await sleep(80);
    }
  })();

  const clickAt = async (x, y) => {
    await page.mouse.move(x, y, { steps: 8 });
    await sleep(300);
    await page.mouse.click(x, y);
    await sleep(400);
  };
  const elCenter = async (sel) => page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, sel);

  // ---- 0-20s: hero + live ticker bar (holds long enough for the price read)
  await logState(page, 't0-hero');
  await waitUntil(20);

  // ---- 20-36s: scroll to form, fill it, submit
  await smoothScrollTo(page, await page.evaluate(() => document.querySelector('#meme-form').getBoundingClientRect().top + window.scrollY - 80));
  await sleep(1500);
  await page.selectOption('#meme-ticker', 'NVDAx');
  await page.fill('#meme-creator', 'MuseDemo');
  await page.fill('#meme-top', 'NVDA EARNINGS TONIGHT');
  await page.fill('#meme-bottom', 'TO THE MOON OR BUST');
  await sleep(1200);
  await logState(page, 't-form-filled');
  const submitBtn = await elCenter('#meme-form button[type="submit"]');
  if (submitBtn) await clickAt(submitBtn.x, submitBtn.y);
  await sleep(2500);
  await logState(page, 't-after-submit');

  // ---- 36-50s: vote on the new meme (top of feed, sort New)
  const voteBtn = await elCenter('#meme-feed .meme-card .vote-btn');
  if (voteBtn) await clickAt(voteBtn.x, voteBtn.y);
  await sleep(2000);
  await logState(page, 't-after-vote');

  // ---- 50-72s: scroll to side column: stats + onchain + leaderboards
  await smoothScrollTo(page, await page.evaluate(() => document.querySelector('.side-col').getBoundingClientRect().top + window.scrollY - 60));
  await sleep(2000);
  await logState(page, 't-side-col');

  // ---- 72-88s: scroll back to feed top, linger on the new meme
  await smoothScrollTo(page, await page.evaluate(() => document.querySelector('#meme-feed').getBoundingClientRect().top + window.scrollY - 120));
  await sleep(2500);
  await logState(page, 't-feed-again');

  // ---- 88-100s: back to hero for the closing shot
  await smoothScrollTo(page, 0);
  await sleep(1500);
  await logState(page, 't-close');
  await waitUntil(TOTAL);

  stopped = true;
  await captureLoop;
  for (const f of frames) fs.writeFileSync(`${OUT}/${f.file}`, f.data);
  fs.writeFileSync(`${ROOT}/record/frames-state.json`, JSON.stringify({ total: TOTAL, frames: frames.length, log: stateLog }, null, 2));
  console.log(`frames: ${frames.length}, wrote ${OUT}`);
  await browser.close();
})().catch((e) => { console.error('RECORDER FAILED', e); process.exit(1); });
