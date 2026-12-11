// Check the MemeStonks deployer balance on Base Sepolia (faucet status).
// Run: node scripts/check-faucet.mjs
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createPublicClient, http, formatEther } from "viem";
import { baseSepolia } from "viem/chains";

const key = JSON.parse(await readFile(new URL("../hidden/deployer-key.json", import.meta.url), "utf8"));
const pub = createPublicClient({ chain: baseSepolia, transport: http("https://sepolia.base.org") });
const balance = await pub.getBalance({ address: key.address });
console.log(`deployer ${key.address}`);
console.log(`balance ${formatEther(balance)} ETH (Base Sepolia)`);
console.log(balance === 0n
  ? "UNFUNDED — claim from a faucet (see README, Onchain section), then run deploy."
  : "FUNDED — ready to run: node scripts/deploy.mjs");
