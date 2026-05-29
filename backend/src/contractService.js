const fs = require("fs/promises");
const path = require("path");

const deploymentPath = path.join(__dirname, "..", "..", "contracts", "deployments.json");

async function getDeployment() {
  try {
    const raw = await fs.readFile(deploymentPath, "utf8");
    return JSON.parse(raw);
  } catch {
    return {
      network: "localhost",
      registryAddress: null,
      message: "Run `npm run deploy` in the contracts folder to deploy AgriculturalRegistry.sol",
    };
  }
}

module.exports = { getDeployment };
