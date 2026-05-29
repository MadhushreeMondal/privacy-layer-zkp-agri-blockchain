const moduleOrder = [
  "price",
  "organic",
  "yield",
  "inventory",
  "storage",
];

const moduleConfig = {
  price: {
    label: "Fair Price Verification",
    circuit: "price",
    privateInputs: ["selling_price"],
    publicInputs: ["min_price", "max_price"],
  },
  organic: {
    label: "Organic Compliance",
    circuit: "organic",
    privateInputs: ["pesticide_amount"],
    publicInputs: ["organic_limit"],
  },
  yield: {
    label: "Yield Verification",
    circuit: "yield",
    privateInputs: ["yield"],
    publicInputs: ["minimum_threshold"],
  },
  inventory: {
    label: "Inventory Proof",
    circuit: "inventory",
    privateInputs: ["inventory"],
    publicInputs: ["required_quantity"],
  },
  storage: {
    label: "Storage Compliance",
    circuit: "storage",
    privateInputs: ["min_temp", "max_temp"],
    publicInputs: ["lower_limit", "upper_limit"],
  },
};

module.exports = { moduleOrder, moduleConfig };
