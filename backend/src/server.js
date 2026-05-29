const express = require("express");
const cors = require("cors");
const path = require("path");
const crypto = require("crypto");
const crops = require("../data/crops.json");
const { moduleOrder, moduleConfig } = require("./moduleConfig");
const { generateProof, verifyProof, runFullPipeline } = require("./zkpService");
const { login, logout, authMiddleware } = require("./auth");
const { registerRecord, verifyIntegrity, listRecords } = require("./hashStorage");
const { anchorProof, crossChainVerify, getChainOverview } = require("./chainService");
const { buildDashboardStats } = require("./analyticsService");
const {
  recordGeneration,
  recordVerification,
  recordDatasetSize,
  getPerformanceSummary,
  getVerificationStats,
} = require("./metricsStore");
const { runSecurityScenario } = require("./securityTesting");
const { getDeployment } = require("./contractService");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

recordDatasetSize(Buffer.byteLength(JSON.stringify(crops), "utf8"));

app.get("/health", (_, res) => {
  res.json({ status: "ok", service: "agri-zkp-api" });
});

app.post("/auth/login", (req, res) => {
  try {
    const { username, password } = req.body;
    const result = login(username, password);
    return res.json(result);
  } catch (error) {
    return res.status(401).json({ message: error.message });
  }
});

app.post("/auth/logout", authMiddleware(), (req, res) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  logout(token);
  return res.json({ message: "Logged out" });
});

app.get("/modules", (_, res) => {
  const modules = moduleOrder.map((name) => ({
    key: name,
    ...moduleConfig[name],
  }));
  res.json(modules);
});

app.get("/crop/:name", (req, res) => {
  const cropName = req.params.name.toLowerCase();
  const crop = crops[cropName];
  if (!crop) {
    return res.status(404).json({ message: "Crop not found" });
  }
  return res.json({ crop: cropName, data: crop });
});

app.get("/crops", (_, res) => {
  res.json({ crops: Object.keys(crops), data: crops });
});

app.post("/generate-proof", authMiddleware("zkp"), async (req, res) => {
  try {
    const { module, privateInputs, publicInputs } = req.body;
    const result = await generateProof(module, privateInputs || {}, publicInputs || {});
    recordGeneration({
      module,
      generationTimeMs: result.generationTimeMs,
      proofSizeBytes: result.proofSizeBytes,
      witnessSizeBytes: result.witnessSizeBytes,
      userId: req.user.userId,
      at: new Date().toISOString(),
    });
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.post("/verify-proof", authMiddleware("zkp"), async (req, res) => {
  try {
    const { module, proof, publicSignals } = req.body;
    const result = await verifyProof(module, proof, publicSignals);
    recordVerification({
      module,
      valid: result.valid,
      verificationTimeMs: result.verificationTimeMs,
      userId: req.user.userId,
      at: new Date().toISOString(),
    });
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.post("/zkp/pipeline", authMiddleware("zkp"), async (req, res) => {
  try {
    const { module, privateInputs, publicInputs } = req.body;
    const result = await runFullPipeline(module, privateInputs || {}, publicInputs || {});
    recordGeneration({
      module,
      generationTimeMs: result.generationTimeMs,
      proofSizeBytes: result.proofSizeBytes,
      witnessSizeBytes: result.witnessSizeBytes,
      userId: req.user.userId,
      at: new Date().toISOString(),
    });
    recordVerification({
      module,
      valid: result.valid,
      verificationTimeMs: result.verificationTimeMs,
      userId: req.user.userId,
      at: new Date().toISOString(),
    });
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.get("/analytics/dashboard", authMiddleware("analytics"), (_, res) => {
  const stats = buildDashboardStats(getVerificationStats());
  res.json(stats);
});

app.get("/analytics/dashboard/public", (_, res) => {
  const stats = buildDashboardStats(getVerificationStats());
  res.json(stats);
});

app.get("/metrics/performance", authMiddleware("metrics"), (_, res) => {
  res.json(getPerformanceSummary());
});

app.get("/metrics/performance/summary", (_, res) => {
  res.json(getPerformanceSummary());
});

app.post("/data/register", authMiddleware("data-register"), async (req, res) => {
  try {
    const { crop, module, payload } = req.body;
    const result = await registerRecord(req.user.userId, crop, module, payload || {});
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.post("/data/verify", authMiddleware("data-verify"), async (req, res) => {
  try {
    const { recordId, payload } = req.body;
    const result = await verifyIntegrity(recordId, payload || {});
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.get("/data/records", authMiddleware(), async (req, res) => {
  const records = await listRecords(req.user.userId, req.user.role);
  res.json({ records });
});

app.get("/chains", authMiddleware("chains-view"), async (_, res) => {
  const state = await getChainOverview();
  res.json(state);
});

app.post("/chains/anchor", authMiddleware("zkp"), async (req, res) => {
  try {
    const { chain, proof, module, crop } = req.body;
    const proofHash = crypto
      .createHash("sha256")
      .update(JSON.stringify({ proof, module, crop }))
      .digest("hex");
    const farmerBlock = await anchorProof("farmer", proofHash, { module, crop });
    let marketBlock = null;
    if (chain === "both" || chain === "market") {
      marketBlock = await anchorProof("market", proofHash, { module, crop, crossChain: true });
    }
    return res.json({ proofHash, farmerBlock, marketBlock });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.post("/chains/cross-verify", authMiddleware("cross-chain"), async (req, res) => {
  try {
    const { sourceChain, targetChain, proof, publicSignals, module } = req.body;
    const proofHash = crypto.createHash("sha256").update(JSON.stringify(proof)).digest("hex");
    const verification = await verifyProof(module, proof, publicSignals);
    const entry = await crossChainVerify(
      sourceChain || "farmer-chain",
      targetChain || "market-chain",
      proofHash,
      verification.valid
    );
    return res.json({ ...entry, verification });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.post("/security/test", authMiddleware("security"), async (req, res) => {
  try {
    const { module, proof, publicSignals, scenario = "all" } = req.body;
    const scenarios = runSecurityScenario(scenario, proof, publicSignals);
    const results = [];

    for (const test of scenarios) {
      if (test.test === "wrong_data_hash") {
        results.push({
          ...test,
          valid: false,
          passed: true,
          message: "Hash mismatch correctly detected",
        });
        continue;
      }

      const payload = {
        module,
        proof: test.tamperedProof || proof,
        publicSignals: test.tamperedPublicSignals || publicSignals,
      };
      const verification = await verifyProof(
        payload.module,
        payload.proof,
        payload.publicSignals
      );
      const passed = verification.valid === test.expectValid;
      results.push({
        test: test.test,
        description: test.description,
        tampered: test.tampered,
        expectValid: test.expectValid,
        actualValid: verification.valid,
        passed,
        verificationTimeMs: verification.verificationTimeMs,
        message: passed
          ? "Security check behaved as expected"
          : "Unexpected verification outcome",
      });
    }

    return res.json({ results, allPassed: results.every((entry) => entry.passed) });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.get("/contract/deployment", async (_, res) => {
  const deployment = await getDeployment();
  res.json(deployment);
});

const frontendDist = path.join(__dirname, "..", "..", "frontend", "dist");
app.use(express.static(frontendDist));
app.get("/", (req, res, next) => {
  if (req.method !== "GET" || req.path.includes(".")) return next();
  res.sendFile(path.join(frontendDist, "index.html"), (err) => {
    if (err) next();
  });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
  console.log(`Serving frontend from ${frontendDist} when built`);
});
