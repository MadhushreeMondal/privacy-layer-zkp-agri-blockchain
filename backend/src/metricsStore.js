const metrics = {
  proofGenerations: [],
  proofVerifications: [],
  datasetSizes: [],
};

const MAX_ENTRIES = 200;

function recordGeneration(entry) {
  metrics.proofGenerations.unshift(entry);
  if (metrics.proofGenerations.length > MAX_ENTRIES) {
    metrics.proofGenerations.length = MAX_ENTRIES;
  }
}

function recordVerification(entry) {
  metrics.proofVerifications.unshift(entry);
  if (metrics.proofVerifications.length > MAX_ENTRIES) {
    metrics.proofVerifications.length = MAX_ENTRIES;
  }
}

function recordDatasetSize(bytes) {
  metrics.datasetSizes.unshift({ bytes, at: new Date().toISOString() });
  if (metrics.datasetSizes.length > MAX_ENTRIES) {
    metrics.datasetSizes.length = MAX_ENTRIES;
  }
}

function getVerificationStats() {
  const byModule = {};
  let valid = 0;
  for (const entry of metrics.proofVerifications) {
    byModule[entry.module] = (byModule[entry.module] || 0) + 1;
    if (entry.valid) valid += 1;
  }
  return {
    total: metrics.proofVerifications.length,
    valid,
    byModule,
  };
}

function getPerformanceSummary() {
  const avg = (arr, key) => {
    if (!arr.length) return 0;
    const sum = arr.reduce((acc, item) => acc + (item[key] || 0), 0);
    return Number((sum / arr.length).toFixed(2));
  };

  const lastGen = metrics.proofGenerations[0];
  const lastVer = metrics.proofVerifications[0];
  const lastSize = metrics.datasetSizes[0];

  return {
    avgGenerationTimeMs: avg(metrics.proofGenerations, "generationTimeMs"),
    avgVerificationTimeMs: avg(metrics.proofVerifications, "verificationTimeMs"),
    lastGenerationTimeMs: lastGen?.generationTimeMs ?? null,
    lastVerificationTimeMs: lastVer?.verificationTimeMs ?? null,
    lastProofSizeBytes: lastGen?.proofSizeBytes ?? null,
    lastWitnessSizeBytes: lastGen?.witnessSizeBytes ?? null,
    lastDatasetSizeBytes: lastSize?.bytes ?? null,
    totalProofsGenerated: metrics.proofGenerations.length,
    totalProofsVerified: metrics.proofVerifications.length,
    recentGenerations: metrics.proofGenerations.slice(0, 10),
    recentVerifications: metrics.proofVerifications.slice(0, 10),
  };
}

module.exports = {
  recordGeneration,
  recordVerification,
  recordDatasetSize,
  getPerformanceSummary,
  getVerificationStats,
};
