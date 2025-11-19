require("dotenv").config();

const express = require("express");
const cors = require("cors");

const devicesRoutes = require("./routes/devices");
const loansRoutes = require("./routes/loans");
const { adminLoginHandler } = require("./adminAuth");

const app = express();

app.use(cors());
app.use(express.json());

// Endpoint simple para verificar que la API está viva
app.get("/api/health", (req, res) => {
    res.json({ ok: true, message: "API de Registro PCs funcionando" });
});

// Login simple de administrador (basado en variables de entorno)
app.post("/api/admin/login", adminLoginHandler);

app.use("/api/devices", devicesRoutes);
app.use("/api/loans", loansRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`API escuchando en puerto ${PORT}`);
});

