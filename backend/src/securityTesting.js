const crypto = require("crypto");

function tamperProof(proof) {
  const copy = JSON.parse(JSON.stringify(proof));
  if (copy.pi_a) {
    copy.pi_a[0] = (BigInt(copy.pi_a[0]) + 1n).toString();
  }
  return copy;
}

function tamperPublicSignals(publicSignals) {
  if (!publicSignals?.length) return publicSignals;
  const copy = [...publicSignals];
  copy[0] = (BigInt(copy[0]) + 1n).toString();
  return copy;
}

function runSecurityScenario(scenario, proof, publicSignals) {
  const results = [];

  if (scenario === "valid" || scenario === "all") {
    results.push({
      test: "baseline_valid_proof",
      description: "Original proof and public signals (control)",
      tampered: false,
      expectValid: true,
    });
  }

  if (scenario === "tamper_proof" || scenario === "all") {
    results.push({
      test: "tamper_proof_pi_a",
      description: "Modified Groth16 proof element pi_a[0]",
      tampered: true,
      tamperedProof: tamperProof(proof),
      tamperedPublicSignals: publicSignals,
      expectValid: false,
    });
  }

  if (scenario === "tamper_signals" || scenario === "all") {
    results.push({
      test: "tamper_public_signals",
      description: "Modified first public signal",
      tampered: true,
      tamperedProof: proof,
      tamperedPublicSignals: tamperPublicSignals(publicSignals),
      expectValid: false,
    });
  }

  if (scenario === "wrong_hash" || scenario === "all") {
    results.push({
      test: "wrong_data_hash",
      description: "Simulated off-chain payload hash mismatch",
      tampered: true,
      dataHashValid: false,
      storedHash: crypto.randomBytes(32).toString("hex"),
      recomputedHash: crypto.randomBytes(32).toString("hex"),
      expectValid: false,
    });
  }

  return results;
}

module.exports = { runSecurityScenario, tamperProof, tamperPublicSignals };
