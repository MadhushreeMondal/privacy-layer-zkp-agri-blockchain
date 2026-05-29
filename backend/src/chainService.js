const fs = require("fs/promises");
const path = require("path");

const chainsPath = path.join(__dirname, "..", "data", "chains-state.json");

const DEFAULT_STATE = {
  farmerChain: { name: "Farmer Chain", networkId: 1337, blocks: [] },
  marketChain: { name: "Market Chain", networkId: 1338, blocks: [] },
  crossChainProofs: [],
};

async function loadState() {
  try {
    const raw = await fs.readFile(chainsPath, "utf8");
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

async function saveState(state) {
  await fs.writeFile(chainsPath, JSON.stringify(state, null, 2), "utf8");
}

async function anchorProof(chainKey, proofHash, metadata) {
  const state = await loadState();
  const chain = chainKey === "market" ? state.marketChain : state.farmerChain;
  const block = {
    height: chain.blocks.length + 1,
    proofHash,
    metadata,
    timestamp: new Date().toISOString(),
  };
  chain.blocks.push(block);
  await saveState(state);
  return { chain: chain.name, block };
}

async function crossChainVerify(sourceChain, targetChain, proofHash, zkpValid) {
  const state = await loadState();
  const entry = {
    id: `xc-${Date.now()}`,
    sourceChain,
    targetChain,
    proofHash,
    zkpValid,
    status: zkpValid ? "verified" : "rejected",
    timestamp: new Date().toISOString(),
  };
  state.crossChainProofs.unshift(entry);
  if (state.crossChainProofs.length > 100) {
    state.crossChainProofs = state.crossChainProofs.slice(0, 100);
  }
  await saveState(state);
  return entry;
}

async function getChainOverview() {
  return loadState();
}

module.exports = { anchorProof, crossChainVerify, getChainOverview };
