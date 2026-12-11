// Generate a NEW project-only Base Sepolia testnet wallet for MemeStonks.
// Prints ONLY the public address. The private key is written to
// hidden/deployer-key.json (mode 600) and never printed or committed.
import { writeFile, chmod } from "node:fs/promises";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";

const key = generatePrivateKey();
const account = privateKeyToAccount(key);
const out = new URL("../hidden/deployer-key.json", import.meta.url);
await writeFile(out, JSON.stringify({
  network: "Base Sepolia",
  chainId: 84532,
  address: account.address,
  privateKey: key,
  note: "MemeStonks project testnet wallet ONLY. Never holds real funds. Do not commit.",
}, null, 2));
await chmod(out, 0o600);
console.log("new MemeStonks deployer address:", account.address);
console.log("key saved to hidden/deployer-key.json (0600)");
