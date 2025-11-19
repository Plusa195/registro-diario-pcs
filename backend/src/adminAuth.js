const crypto = require("crypto");

const adminTokens = new Set();

function adminLoginHandler(req, res) {
    const { username, password } = req.body || {};

    const expectedUser = process.env.ADMIN_USER || "admin";
    const expectedPass = process.env.ADMIN_PASS || "admin";

    if (!username || !password) {
        return res
            .status(400)
            .json({ message: "Usuario y contraseña son obligatorios" });
    }

    if (username !== expectedUser || password !== expectedPass) {
        return res
            .status(401)
            .json({ message: "Credenciales de administrador inválidas" });
    }

    const token = crypto.randomBytes(32).toString("hex");
    adminTokens.add(token);

    res.json({ token });
}

function requireAdmin(req, res, next) {
    const authHeader = req.headers.authorization || "";
    const parts = authHeader.split(" ");

    if (parts.length !== 2 || parts[0] !== "Bearer") {
        return res.status(401).json({
            message: "No autorizado. Inicie sesión como administrador.",
        });
    }

    const token = parts[1];

    if (!adminTokens.has(token)) {
        return res.status(401).json({
            message: "Sesión de administrador no válida o expirada.",
        });
    }

    return next();
}

module.exports = {
    adminLoginHandler,
    requireAdmin,
};

