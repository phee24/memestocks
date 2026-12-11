// Anchor the 4 seed memes onchain via createMeme() — one real tx per meme.
// Same creators and texts as the app seeds. Reads the contract address from
// record/onchain-snapshot.json (written by scripts/deploy.mjs) and appends
// each tx hash to that snapshot.
//
// Run: node scripts/anchor-seeds.mjs
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createWalletClient, createPublicClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";

const RPC = "https://sepolia.base.org";
const ROOT = new URL("..", import.meta.url).pathname;

const SEEDS = [
  { ticker: "NVDAx", top: "WHEN NVDA PUMPS AGAIN", bottom: "DIAMOND HANDS NEVER SELL", creator: "DiamondHands" },
  { ticker: "TSLAx", top: "ELON TWEETS ONE WORD", bottom: "TSLAx TO THE MOON", creator: "StonkLord" },
  { ticker: "MSTRx", top: "MICHAEL SAYLOR BUYS MORE", bottom: "BITCOIN GOES BRRR", creator: "BaseDegen" },
  { ticker: "SPYx", top: "ME CHECKING MY PORTFOLIO", bottom: "IT IS JUST SPYx ALL THE WAY DOWN", creator: "PaperHands" },
];

async function main() {
  const key = JSON.parse(await readFile(join(ROOT, "hidden", "deployer-key.json"), "utf8"));
  const snapshot = JSON.parse(await readFile(join(ROOT, "record", "onchain-snapshot.json"), "utf8"));
  if (!snapshot.contractAddress) throw new Error("no contract address in snapshot — deploy first.");
  if (snapshot.seeds.length >= 4) {
    console.log("all 4 seed memes already anchored, nothing to do.");
    return;
  }
  const { abi } = JSON.parse(await readFile(join(ROOT, "scripts", "MemeStonksBoard.abi.json"), "utf8"));

  const account = privateKeyToAccount(key.privateKey);
  const pub = createPublicClient({ chain: baseSepolia, transport: http(RPC) });
  const wallet = createWalletClient({ account, chain: baseSepolia, transport: http(RPC) });

  for (const seed of SEEDS.slice(snapshot.seeds.length)) {
    const hash = await wallet.writeContract({
      address: snapshot.contractAddress,
      abi,
      functionName: "createMeme",
      args: [seed.ticker, seed.top, seed.bottom, seed.creator],
    });
    console.log(`createMeme ${seed.ticker} by ${seed.creator}: ${hash}`);
    const receipt = await pub.waitForTransactionReceipt({ hash });
    snapshot.seeds.push({ ...seed, txHash: hash, block: Number(receipt.blockNumber) });
    snapshot.memeCount = snapshot.seeds.length;
    snapshot.updatedAt = new Date().toISOString();
    await writeFile(join(ROOT, "record", "onchain-snapshot.json"), JSON.stringify(snapshot, null, 2));
  }
  console.log(`anchored ${snapshot.seeds.length}/4 seed memes. memeCount onchain: ${snapshot.memeCount}`);
}

main().catch((err) => { console.error(err.message || err); process.exit(1); });
