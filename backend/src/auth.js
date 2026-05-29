const crypto = require("crypto");
const users = require("../data/users.json");
const { getPermissions } = require("./rbac");

const sessions = new Map();

function createToken(user) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, {
    userId: user.id,
    username: user.username,
    role: user.role,
    name: user.name,
    createdAt: Date.now(),
  });
  return token;
}

function getSession(token) {
  if (!token) return null;
  return sessions.get(token) || null;
}

function login(username, password) {
  const user = users.find(
    (entry) => entry.username === username && entry.password === password
  );
  if (!user) {
    throw new Error("Invalid username or password");
  }
  const token = createToken(user);
  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      name: user.name,
      permissions: getPermissions(user.role),
    },
  };
}

function logout(token) {
  sessions.delete(token);
}

function authMiddleware(requiredPermission) {
  return (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : req.headers["x-auth-token"];
    const session = getSession(token);
    if (!session) {
      return res.status(401).json({ message: "Authentication required" });
    }
    req.user = session;
    if (requiredPermission) {
      const { hasPermission } = require("./rbac");
      if (!hasPermission(session.role, requiredPermission)) {
        return res.status(403).json({ message: "Insufficient permissions for this action" });
      }
    }
    return next();
  };
}

module.exports = { login, logout, getSession, authMiddleware, users };
