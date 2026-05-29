const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");

const storePath = path.join(__dirname, "..", "data", "offchain-records.json");
const chainPath = path.join(__dirname, "..", "data", "onchain-hashes.json");

async function readJson(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function writeJson(filePath, data) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

function hashPayload(payload) {
  const normalized = JSON.stringify(payload, Object.keys(payload).sort());
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

async function registerRecord(userId, crop, module, payload) {
  const records = await readJson(storePath, []);
  const onchain = await readJson(chainPath, []);

  const dataHash = hashPayload({ crop, module, payload, userId });
  const record = {
    id: `rec-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
    userId,
    crop,
    module,
    dataHash,
    payload,
    createdAt: new Date().toISOString(),
  };

  records.push(record);
  onchain.push({
    recordId: record.id,
    dataHash,
    chain: "farmer-chain",
    blockNumber: onchain.length + 1,
    timestamp: record.createdAt,
  });

  await writeJson(storePath, records);
  await writeJson(chainPath, onchain);

  return {
    record,
    onChainEntry: onchain[onchain.length - 1],
    storageEfficiency: {
      offChainBytes: Buffer.byteLength(JSON.stringify(payload)),
      onChainBytes: 64,
    },
  };
}

async function verifyIntegrity(recordId, payload) {
  const records = await readJson(storePath, []);
  const onchain = await readJson(chainPath, []);
  const record = records.find((entry) => entry.id === recordId);
  if (!record) {
    return { valid: false, message: "Record not found" };
  }

  const recomputed = hashPayload({
    crop: record.crop,
    module: record.module,
    payload,
    userId: record.userId,
  });
  const chainEntry = onchain.find((entry) => entry.recordId === recordId);
  const hashMatch = recomputed === record.dataHash && chainEntry?.dataHash === record.dataHash;

  return {
    valid: hashMatch,
    storedHash: record.dataHash,
    recomputedHash: recomputed,
    onChainHash: chainEntry?.dataHash || null,
    message: hashMatch ? "Data integrity verified" : "Hash mismatch — possible tampering",
  };
}

async function listRecords(userId, role) {
  const records = await readJson(storePath, []);
  if (role === "regulator" || role === "distributor") return records;
  return records.filter((entry) => entry.userId === userId);
}

module.exports = { registerRecord, verifyIntegrity, listRecords, hashPayload };
