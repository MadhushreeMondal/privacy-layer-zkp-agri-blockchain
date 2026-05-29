/** Role-based permissions for API routes and frontend features */
const ROLES = ["farmer", "distributor", "retailer", "regulator"];

const PERMISSIONS = {
  farmer: ["dashboard", "zkp", "data-register", "data-view-own", "chains-view"],
  distributor: ["dashboard", "zkp", "data-register", "data-view", "chains-view", "cross-chain"],
  retailer: ["dashboard", "zkp", "data-verify", "chains-view"],
  regulator: [
    "dashboard",
    "zkp",
    "analytics",
    "security",
    "data-verify",
    "data-view",
    "chains-view",
    "cross-chain",
    "metrics",
    "contract",
  ],
};

function hasPermission(role, permission) {
  if (!role || !PERMISSIONS[role]) return false;
  return PERMISSIONS[role].includes(permission);
}

function getPermissions(role) {
  return PERMISSIONS[role] || [];
}

module.exports = { ROLES, PERMISSIONS, hasPermission, getPermissions };
