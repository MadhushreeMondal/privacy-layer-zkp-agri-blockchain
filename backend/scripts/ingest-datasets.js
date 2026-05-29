const fs = require("fs/promises");
const path = require("path");
const { execSync } = require("child_process");
const axios = require("axios");
const { parse } = require("csv-parse/sync");

const dataDir = path.join(__dirname, "..", "data");
const rawDir = path.join(dataDir, "raw");
const processedDir = path.join(dataDir, "processed");
const finalOutputPath = path.join(dataDir, "crops.json");
const configPath = path.join(dataDir, "source-config.json");

function normalizeCropName(input) {
  return String(input || "").trim().toLowerCase();
}

function mean(numbers) {
  if (!numbers.length) return null;
  return Math.round(numbers.reduce((sum, value) => sum + value, 0) / numbers.length);
}

function percentile(numbers, pct) {
  if (!numbers.length) return null;
  const sorted = [...numbers].sort((a, b) => a - b);
  const index = Math.floor((pct / 100) * (sorted.length - 1));
  return sorted[index];
}

function toNumber(value) {
  const cleaned = String(value ?? "").replace(/[^\d.-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === "." || cleaned === "-.") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function pick(record, keys) {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== "") return record[key];
  }
  return null;
}

async function maybeDownloadCsv(url, outputFile) {
  if (!url) return false;
  const response = await axios.get(url, { responseType: "text" });
  await fs.writeFile(outputFile, response.data, "utf8");
  return true;
}

async function ensureKaggleDownload(cfg) {
  if (!cfg.dataset || !cfg.file) return false;
  const cwd = rawDir;
  execSync(`kaggle datasets download -d ${cfg.dataset} -p "${cwd}" --unzip`, { stdio: "inherit" });
  return true;
}

async function readCsvRecords(filePath) {
  const csv = await fs.readFile(filePath, "utf8");
  return parse(csv, { columns: true, skip_empty_lines: true, relax_column_count: true });
}

function aggregate(records, targets, config) {
  const targetSet = new Set(targets);
  const perCrop = {};

  for (const record of records) {
    const crop = normalizeCropName(pick(record, ["crop", "item", "commodity", "Crop", "Item", "Commodity"]));
    if (!crop || !targetSet.has(crop)) continue;

    if (!perCrop[crop]) {
      perCrop[crop] = { prices: [], yields: [], pesticide: [], tempMin: [], tempMax: [], inventory: [] };
    }

    const price = toNumber(pick(record, ["price", "modal_price", "Price", "Modal Price (Rs./Quintal)"]));
    const minPrice = toNumber(pick(record, ["min_price", "Min Price", "Min_x0020_Price"]));
    const maxPrice = toNumber(pick(record, ["max_price", "Max Price", "Max_x0020_Price"]));
    const yld = toNumber(pick(record, ["yield", "value", "Yield", "Value"]));
    const pesticide = toNumber(pick(record, ["pesticide_limit", "pesticide_amount", "Pesticide"]));
    const tMin = toNumber(pick(record, ["temp_min", "lower_limit", "min_temp"]));
    const tMax = toNumber(pick(record, ["temp_max", "upper_limit", "max_temp"]));
    const inv = toNumber(pick(record, ["required_inventory", "inventory", "stock"]));

    if (price !== null) perCrop[crop].prices.push(price);
    if (minPrice !== null) perCrop[crop].prices.push(minPrice);
    if (maxPrice !== null) perCrop[crop].prices.push(maxPrice);
    if (yld !== null) perCrop[crop].yields.push(yld);
    if (pesticide !== null) perCrop[crop].pesticide.push(pesticide);
    if (tMin !== null) perCrop[crop].tempMin.push(tMin);
    if (tMax !== null) perCrop[crop].tempMax.push(tMax);
    if (inv !== null) perCrop[crop].inventory.push(inv);
  }

  const output = {};
  for (const crop of targets) {
    const bucket = perCrop[crop] || { prices: [], yields: [], pesticide: [], tempMin: [], tempMax: [], inventory: [] };
    const min_price = percentile(bucket.prices, 25) ?? config.defaults.pesticide_limit + 10;
    const max_price = percentile(bucket.prices, 75) ?? min_price + 7;

    output[crop] = {
      min_price,
      max_price,
      min_yield: percentile(bucket.yields, 40) ?? 1500,
      pesticide_limit: mean(bucket.pesticide) ?? config.defaults.pesticide_limit,
      temp_min: percentile(bucket.tempMin, 25) ?? config.defaults.temp_min,
      temp_max: percentile(bucket.tempMax, 75) ?? config.defaults.temp_max,
      required_inventory: percentile(bucket.inventory, 50) ?? config.defaults.required_inventory,
    };
  }

  return output;
}

async function main() {
  const config = JSON.parse(await fs.readFile(configPath, "utf8"));
  await fs.mkdir(rawDir, { recursive: true });
  await fs.mkdir(processedDir, { recursive: true });

  const sourceFiles = [];

  if (config.faostat.enabled) {
    const out = path.join(rawDir, "faostat.csv");
    const downloaded = await maybeDownloadCsv(config.faostat.csvUrl, out);
    sourceFiles.push(downloaded ? out : path.join(rawDir, config.faostat.localFallbackFile));
  }

  if (config.agmarknet.enabled) {
    const out = path.join(rawDir, "agmarknet.csv");
    const downloaded = await maybeDownloadCsv(config.agmarknet.csvUrl, out);
    sourceFiles.push(downloaded ? out : path.join(rawDir, config.agmarknet.localFallbackFile));
  }

  if (config.kaggle.enabled) {
    let kaggleFile = path.join(rawDir, config.kaggle.localFallbackFile);
    try {
      const downloaded = await ensureKaggleDownload(config.kaggle);
      if (downloaded) kaggleFile = path.join(rawDir, config.kaggle.file);
    } catch (error) {
      console.warn("Kaggle download failed, using local fallback:", error.message);
    }
    sourceFiles.push(kaggleFile);
  }

  const allRecords = [];
  for (const sourceFile of sourceFiles) {
    const records = await readCsvRecords(sourceFile);
    allRecords.push(...records);
  }

  const result = aggregate(allRecords, config.targetCrops.map(normalizeCropName), config);
  await fs.writeFile(path.join(processedDir, "aggregated-crops.json"), JSON.stringify(result, null, 2), "utf8");
  await fs.writeFile(finalOutputPath, JSON.stringify(result, null, 2), "utf8");
  console.log("Dataset ingestion completed.");
  console.log(`Records processed: ${allRecords.length}`);
  console.log(`Updated file: ${finalOutputPath}`);
}

main().catch((error) => {
  console.error("Dataset ingestion failed:", error);
  process.exit(1);
});
