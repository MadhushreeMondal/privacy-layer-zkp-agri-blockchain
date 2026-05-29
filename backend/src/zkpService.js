const fs = require("fs/promises");
const path = require("path");
const snarkjs = require("snarkjs");
const { moduleConfig } = require("./moduleConfig");

const artifactsDir = path.join(__dirname, "..", "zkp", "artifacts");

function toBigIntObject(values) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, BigInt(value).toString()])
  );
}

function ensureFields(values, requiredFields) {
  for (const field of requiredFields) {
    if (values[field] === undefined || values[field] === null || values[field] === "") {
      throw new Error(`Missing required field: ${field}`);
    }
  }
}

function getArtifactPaths(circuit) {
  return {
    wasmPath: path.join(artifactsDir, `${circuit}_js`, `${circuit}.wasm`),
    zkeyPath: path.join(artifactsDir, `${circuit}_final.zkey`),
    verificationKeyPath: path.join(artifactsDir, `${circuit}_verification_key.json`),
  };
}

async function generateWitness(moduleName, privateInputs, publicInputs) {
  const config = moduleConfig[moduleName];
  if (!config) throw new Error(`Unsupported module: ${moduleName}`);

  ensureFields(privateInputs, config.privateInputs);
  ensureFields(publicInputs, config.publicInputs);

  const input = toBigIntObject({ ...privateInputs, ...publicInputs });
  const { wasmPath } = getArtifactPaths(config.circuit);

  const witnessStart = performance.now();
  const witness = await snarkjs.wtns.calculate(input, wasmPath);
  const witnessTimeMs = Number((performance.now() - witnessStart).toFixed(2));
  const witnessSizeBytes = Buffer.isBuffer(witness)
    ? witness.length
    : Buffer.byteLength(JSON.stringify(witness), "utf8");

  return { input, witness, witnessTimeMs, witnessSizeBytes, config };
}

async function generateProof(moduleName, privateInputs, publicInputs) {
  const { witness, witnessTimeMs, witnessSizeBytes, config } = await generateWitness(
    moduleName,
    privateInputs,
    publicInputs
  );
  const { zkeyPath } = getArtifactPaths(config.circuit);

  const generateStart = performance.now();
  const { proof, publicSignals } = await snarkjs.groth16.prove(zkeyPath, witness);
  const generationTimeMs = Number((performance.now() - generateStart).toFixed(2));

  const proofSizeBytes = Buffer.byteLength(JSON.stringify(proof), "utf8");
  return {
    proof,
    publicSignals,
    generationTimeMs,
    proofSizeBytes,
    witnessTimeMs,
    witnessSizeBytes,
  };
}

async function verifyProof(moduleName, proof, publicSignals) {
  const config = moduleConfig[moduleName];
  if (!config) throw new Error(`Unsupported module: ${moduleName}`);

  const { verificationKeyPath } = getArtifactPaths(config.circuit);
  const vKey = JSON.parse(await fs.readFile(verificationKeyPath, "utf8"));
  const verifyStart = performance.now();
  const valid = await snarkjs.groth16.verify(vKey, publicSignals, proof);
  const verificationTimeMs = Number((performance.now() - verifyStart).toFixed(2));
  return { valid, verificationTimeMs };
}

async function runFullPipeline(moduleName, privateInputs, publicInputs) {
  const logs = [];
  const push = (step, message, data = {}) => {
    logs.push({ step, message, timestamp: new Date().toISOString(), ...data });
  };

  push("input", "Received private and public inputs", {
    privateFields: Object.keys(privateInputs || {}),
    publicFields: Object.keys(publicInputs || {}),
  });

  push("witness", "Generating witness from circuit WASM");
  const witnessResult = await generateWitness(moduleName, privateInputs, publicInputs);
  push("witness", "Witness generated successfully", {
    witnessTimeMs: witnessResult.witnessTimeMs,
    witnessSizeBytes: witnessResult.witnessSizeBytes,
  });

  push("prove", "Generating Groth16 proof");
  const { zkeyPath } = getArtifactPaths(witnessResult.config.circuit);
  const proveStart = performance.now();
  const { proof, publicSignals } = await snarkjs.groth16.prove(zkeyPath, witnessResult.witness);
  const generationTimeMs = Number((performance.now() - proveStart).toFixed(2));
  const proofSizeBytes = Buffer.byteLength(JSON.stringify(proof), "utf8");
  push("prove", "Proof generated", { generationTimeMs, proofSizeBytes });

  push("verify", "Verifying proof locally");
  const verification = await verifyProof(moduleName, proof, publicSignals);
  push("verify", verification.valid ? "Verification passed" : "Verification failed", {
    valid: verification.valid,
    verificationTimeMs: verification.verificationTimeMs,
  });

  return {
    proof,
    publicSignals,
    valid: verification.valid,
    generationTimeMs,
    verificationTimeMs: verification.verificationTimeMs,
    witnessTimeMs: witnessResult.witnessTimeMs,
    proofSizeBytes,
    witnessSizeBytes: witnessResult.witnessSizeBytes,
    logs,
  };
}

module.exports = { generateWitness, generateProof, verifyProof, runFullPipeline };
