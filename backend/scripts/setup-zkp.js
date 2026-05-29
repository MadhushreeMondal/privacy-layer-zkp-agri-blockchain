const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const circuits = ["price", "organic", "yield", "inventory", "storage"];
const circuitsDir = path.join(__dirname, "..", "zkp", "circuits");
const artifactsDir = path.join(__dirname, "..", "zkp", "artifacts");
const ptauPath = path.join(artifactsDir, "powersOfTau28_hez_final_10.ptau");

function run(command, cwd = path.join(__dirname, "..")) {
  console.log(`\n> ${command}`);
  execSync(command, { cwd, stdio: "inherit" });
}

if (!fs.existsSync(artifactsDir)) {
  fs.mkdirSync(artifactsDir, { recursive: true });
}

if (!fs.existsSync(ptauPath)) {
  run(`snarkjs powersoftau new bn128 10 "${path.join(artifactsDir, "pot10_0000.ptau")}" -v`);
  run(
    `snarkjs powersoftau contribute "${path.join(
      artifactsDir,
      "pot10_0000.ptau"
    )}" "${path.join(artifactsDir, "pot10_0001.ptau")}" --name="First contribution" -v -e="zkp-demo"`
  );
  run(
    `snarkjs powersoftau prepare phase2 "${path.join(
      artifactsDir,
      "pot10_0001.ptau"
    )}" "${ptauPath}" -v`
  );
}

for (const name of circuits) {
  const circuitPath = path.join(circuitsDir, `${name}.circom`);
  run(`circom "${circuitPath}" --r1cs --wasm --sym -o "${artifactsDir}"`);
  run(
    `snarkjs groth16 setup "${path.join(
      artifactsDir,
      `${name}.r1cs`
    )}" "${ptauPath}" "${path.join(artifactsDir, `${name}_0000.zkey`)}"`
  );
  run(
    `snarkjs zkey contribute "${path.join(
      artifactsDir,
      `${name}_0000.zkey`
    )}" "${path.join(artifactsDir, `${name}_final.zkey`)}" --name="Final Beacon" -e="zkp-final"`
  );
  run(
    `snarkjs zkey export verificationkey "${path.join(
      artifactsDir,
      `${name}_final.zkey`
    )}" "${path.join(artifactsDir, `${name}_verification_key.json`)}"`
  );
}

console.log("\nZKP setup completed for all modules.");
