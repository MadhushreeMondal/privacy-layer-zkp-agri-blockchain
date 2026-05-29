const crops = require("../data/crops.json");

function buildDashboardStats(verificationStats = {}) {
  const cropNames = Object.keys(crops);
  const productionTrends = cropNames.map((name) => ({
    crop: name,
    minYield: crops[name].min_yield,
    inventory: crops[name].required_inventory,
  }));

  const priceAnalysis = cropNames.map((name) => ({
    crop: name,
    minPrice: crops[name].min_price,
    maxPrice: crops[name].max_price,
    spread: crops[name].max_price - crops[name].min_price,
  }));

  const storageInfo = cropNames.map((name) => ({
    crop: name,
    tempMin: crops[name].temp_min,
    tempMax: crops[name].temp_max,
    range: crops[name].temp_max - crops[name].temp_min,
  }));

  const totalVerifications = verificationStats.total || 0;
  const validVerifications = verificationStats.valid || 0;

  return {
    summary: {
      cropCount: cropNames.length,
      moduleCount: 5,
      totalVerifications,
      validRate:
        totalVerifications > 0
          ? Number(((validVerifications / totalVerifications) * 100).toFixed(1))
          : 0,
    },
    productionTrends,
    priceAnalysis,
    storageInfo,
    verificationStats: {
      total: totalVerifications,
      valid: validVerifications,
      invalid: totalVerifications - validVerifications,
      byModule: verificationStats.byModule || {},
    },
  };
}

module.exports = { buildDashboardStats };
