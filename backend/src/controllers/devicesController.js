const pool = require("../db");

async function getAllDevices(req, res) {
    try {
        const [rows] = await pool.query(
            "SELECT id, nombre, tipo, estado, ubicacion, created_at FROM devices ORDER BY id ASC",
        );
        res.json(rows);
    } catch (error) {
        console.error("Error al obtener dispositivos:", error);
        res.status(500).json({ message: "Error al obtener dispositivos" });
    }
}

async function getDeviceById(req, res) {
    try {
        const { id } = req.params;
        const [rows] = await pool.query(
            "SELECT id, nombre, tipo, estado, ubicacion, created_at FROM devices WHERE id = ?",
            [id],
        );

        if (!rows.length) {
            return res.status(404).json({ message: "Dispositivo no encontrado" });
        }

        res.json(rows[0]);
    } catch (error) {
        console.error("Error al obtener dispositivo:", error);
        res.status(500).json({ message: "Error al obtener dispositivo" });
    }
}

async function createDevice(req, res) {
    try {
        const { nombre, tipo, estado, ubicacion } = req.body;

        if (!nombre || !tipo || !estado) {
            return res
                .status(400)
                .json({ message: "nombre, tipo y estado son obligatorios" });
        }

        const [result] = await pool.query(
            "INSERT INTO devices (nombre, tipo, estado, ubicacion) VALUES (?, ?, ?, ?)",
            [nombre, tipo, estado, ubicacion || null],
        );

        res.status(201).json({
            id: result.insertId,
            nombre,
            tipo,
            estado,
            ubicacion: ubicacion || null,
        });
    } catch (error) {
        console.error("Error al crear dispositivo:", error);
        res.status(500).json({ message: "Error al crear dispositivo" });
    }
}

async function updateDevice(req, res) {
    try {
        const { id } = req.params;
        const { nombre, tipo, estado, ubicacion } = req.body;

        const [result] = await pool.query(
            "UPDATE devices SET nombre = ?, tipo = ?, estado = ?, ubicacion = ? WHERE id = ?",
            [nombre, tipo, estado, ubicacion || null, id],
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Dispositivo no encontrado" });
        }

        res.json({ id: Number(id), nombre, tipo, estado, ubicacion });
    } catch (error) {
        console.error("Error al actualizar dispositivo:", error);
        res.status(500).json({ message: "Error al actualizar dispositivo" });
    }
}

async function updateDeviceStatus(req, res) {
    try {
        const { id } = req.params;
        const { estado, ubicacion } = req.body;

        if (!estado) {
            return res
                .status(400)
                .json({ message: "El campo 'estado' es obligatorio" });
        }

        let query = "UPDATE devices SET estado = ? WHERE id = ?";
        const params = [estado, id];

        if (typeof ubicacion !== "undefined") {
            query = "UPDATE devices SET estado = ?, ubicacion = ? WHERE id = ?";
            params.splice(1, 0, ubicacion || null);
        }

        const [result] = await pool.query(query, params);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Dispositivo no encontrado" });
        }

        const responseBody = {
            id: Number(id),
            estado,
        };

        if (typeof ubicacion !== "undefined") {
            responseBody.ubicacion = ubicacion || null;
        }

        res.json(responseBody);
    } catch (error) {
        console.error("Error al actualizar estado del dispositivo:", error);
        res
            .status(500)
            .json({ message: "Error al actualizar estado del dispositivo" });
    }
}

async function deleteDevice(req, res) {
    try {
        const { id } = req.params;
        const [result] = await pool.query("DELETE FROM devices WHERE id = ?", [
            id,
        ]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Dispositivo no encontrado" });
        }

        res.status(204).send();
    } catch (error) {
        console.error("Error al eliminar dispositivo:", error);
        res.status(500).json({ message: "Error al eliminar dispositivo" });
    }
}

module.exports = {
    getAllDevices,
    getDeviceById,
    createDevice,
    updateDevice,
    updateDeviceStatus,
    deleteDevice,
};
