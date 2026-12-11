// Deploy contracts/MemeStonksBoard.sol to Base Sepolia (chain 84532).
// Uses the MemeStonks project testnet wallet in hidden/deployer-key.json
// (NEVER givi's wallet, NEVER the StockPilot wallet). Requires Base Sepolia
// ETH from a faucet first — run `node scripts/check-faucet.mjs` to see balance.
//
// Run: node scripts/deploy.mjs
// On success writes record/onchain-snapshot.json (contract + deploy tx).
import { execFileSync } from "node:child_process";
import { mkdtemp, writeFile, readFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createWalletClient, createPublicClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";

const RPC = "https://sepolia.base.org";
const ROOT = new URL("..", import.meta.url).pathname;

async function main() {
  const key = JSON.parse(await readFile(join(ROOT, "hidden", "deployer-key.json"), "utf8"));
  const account = privateKeyToAccount(key.privateKey);
  const pub = createPublicClient({ chain: baseSepolia, transport: http(RPC) });
  const balance = await pub.getBalance({ address: account.address });
  console.log(`deployer ${account.address} balance ${Number(balance) / 1e18} ETH (Base Sepolia)`);
  if (balance === 0n) {
    throw new Error("deployer has 0 Base Sepolia ETH — fund it from a faucet first (see README, Onchain section).");
  }

  const sol = await readFile(join(ROOT, "contracts", "MemeStonksBoard.sol"), "utf8");
  const dir = await mkdtemp(join(tmpdir(), "memestonks-"));
  await mkdir(join(dir, "src"), { recursive: true });
  await writeFile(join(dir, "foundry.toml"), '[profile.default]\nsrc = "src"\nout = "out"\n');
  await writeFile(join(dir, "src", "MemeStonksBoard.sol"), sol);
  execFileSync("forge", ["build", "--root", dir], {
    stdio: "inherit",
    env: { ...process.env, PATH: `${process.env.HOME}/.foundry/bin:${process.env.PATH}` },
  });
  const artifact = JSON.parse(await readFile(join(dir, "out", "MemeStonksBoard.sol", "MemeStonksBoard.json"), "utf8"));

  const wallet = createWalletClient({ account, chain: baseSepolia, transport: http(RPC) });
  const hash = await wallet.deployContract({
    abi: artifact.abi,
    bytecode: artifact.bytecode.object,
  });
  console.log(`deploy tx: ${hash}`);
  const receipt = await pub.waitForTransactionReceipt({ hash });
  console.log(`MemeStonksBoard deployed at: ${receipt.contractAddress}`);

  const snapshot = {
    status: "deployed",
    network: "Base Sepolia",
    chainId: 84532,
    contractAddress: receipt.contractAddress,
    deployTxHash: hash,
    deployBlock: Number(receipt.blockNumber),
    memeCount: 0,
    seeds: [],
    updatedAt: new Date().toISOString(),
  };
  await writeFile(join(ROOT, "record", "onchain-snapshot.json"), JSON.stringify(snapshot, null, 2));
  console.log("snapshot written to record/onchain-snapshot.json");
  console.log("Next: set CONTRACT_ADDRESS in app.js, then run: node scripts/anchor-seeds.mjs");
}

main().catch((err) => { console.error(err.message || err); process.exit(1); });
