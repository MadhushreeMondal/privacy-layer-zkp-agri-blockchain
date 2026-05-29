export const CROPS = ["potato", "wheat", "rice"];

export const MODULES = [
  { key: "price", title: "Fair Price Verification" },
  { key: "organic", title: "Organic Compliance" },
  { key: "yield", title: "Yield Verification" },
  { key: "inventory", title: "Inventory Proof" },
  { key: "storage", title: "Storage Compliance" },
];

export function getInputSchema(moduleKey) {
  if (moduleKey === "price") return { private: ["selling_price"], public: ["min_price", "max_price"] };
  if (moduleKey === "organic") return { private: ["pesticide_amount"], public: ["organic_limit"] };
  if (moduleKey === "yield") return { private: ["yield"], public: ["minimum_threshold"] };
  if (moduleKey === "inventory") return { private: ["inventory"], public: ["required_quantity"] };
  return { private: ["min_temp", "max_temp"], public: ["lower_limit", "upper_limit"] };
}

export function mapPublicInputs(moduleKey, cropData) {
  if (moduleKey === "price") return { min_price: cropData.min_price, max_price: cropData.max_price };
  if (moduleKey === "organic") return { organic_limit: cropData.pesticide_limit };
  if (moduleKey === "yield") return { minimum_threshold: cropData.min_yield };
  if (moduleKey === "inventory") return { required_quantity: cropData.required_inventory };
  return { lower_limit: cropData.temp_min, upper_limit: cropData.temp_max };
}

export function parseNumericInputs(inputs) {
  return Object.fromEntries(
    Object.entries(inputs).map(([field, value]) => [field, Number(value)])
  );
}
