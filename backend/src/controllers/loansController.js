const pool = require("../db");

function buildLoansFilterQuery(queryParams) {
    const filters = [];
    const values = [];

    const includeDeleted =
        queryParams.incluir_eliminados === "1" ||
        queryParams.incluir_eliminados === "true";

    if (queryParams.usuario) {
        filters.push("LOWER(usuario) LIKE ?");
        values.push(`%${queryParams.usuario.toLowerCase()}%`);
    }

    if (queryParams.curso) {
        filters.push("LOWER(curso) LIKE ?");
        values.push(`%${queryParams.curso.toLowerCase()}%`);
    }

    if (queryParams.estado_prestamo) {
        filters.push("estado_prestamo = ?");
        values.push(queryParams.estado_prestamo);
    }

    if (queryParams.equipo) {
        filters.push(
            "LOWER(CONCAT_WS(' ', numero_equipo, tipo_equipo)) LIKE ?",
        );
        values.push(`%${queryParams.equipo.toLowerCase()}%`);
    }

    if (queryParams.fecha) {
        filters.push("DATE(fecha_hora_prestamo) = ?");
        values.push(queryParams.fecha);
    }

    if (!includeDeleted) {
        filters.push("estado_prestamo <> 'Eliminado'");
    }

    const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
    return { whereClause, values };
}

async function getAllLoans(req, res) {
    try {
        const { whereClause, values } = buildLoansFilterQuery(req.query);

        const [rows] = await pool.query(
            `
            SELECT
                id,
                usuario,
                curso,
                ubicacion,
                numero_equipo,
                tipo_equipo,
                estado_equipo,
                fecha_hora_prestamo,
                devuelto,
                estado_prestamo,
                created_at,
                updated_at
            FROM loans
            ${whereClause}
            ORDER BY fecha_hora_prestamo DESC, id DESC
            `,
            values,
        );

        res.json(rows);
    } catch (error) {
        console.error("Error al obtener préstamos:", error);
        res.status(500).json({ message: "Error al obtener préstamos" });
    }
}

async function getLoanById(req, res) {
    try {
        const { id } = req.params;
        const [rows] = await pool.query(
            `
            SELECT
                id,
                usuario,
                curso,
                ubicacion,
                numero_equipo,
                tipo_equipo,
                estado_equipo,
                fecha_hora_prestamo,
                devuelto,
                estado_prestamo,
                created_at,
                updated_at
            FROM loans
            WHERE id = ?
            `,
            [id],
        );

        if (!rows.length) {
            return res.status(404).json({ message: "Préstamo no encontrado" });
        }

        res.json(rows[0]);
    } catch (error) {
        console.error("Error al obtener préstamo:", error);
        res.status(500).json({ message: "Error al obtener préstamo" });
    }
}

async function createLoan(req, res) {
    try {
        const {
            usuario,
            curso,
            ubicacion,
            numero_equipo,
            tipo_equipo,
            estado_equipo,
            fecha_hora_prestamo,
        } = req.body;

        if (
            !usuario ||
            !curso ||
            !ubicacion ||
            !numero_equipo ||
            !tipo_equipo ||
            !estado_equipo
        ) {
            return res.status(400).json({
                message:
                    "usuario, curso, ubicación, número_equipo, tipo_equipo y estado_equipo son obligatorios",
            });
        }

        const [activeLoans] = await pool.query(
            `
            SELECT id
            FROM loans
            WHERE numero_equipo = ?
              AND devuelto = 0
            LIMIT 1
            `,
            [numero_equipo],
        );

        if (activeLoans.length > 0) {
            return res.status(400).json({
                message: "El equipo ya tiene un préstamo activo",
            });
        }

        const fechaPrestamo =
            fecha_hora_prestamo ||
            new Date().toISOString().slice(0, 19).replace("T", " ");

        const [result] = await pool.query(
            `
            INSERT INTO loans (
                usuario,
                curso,
                ubicacion,
                numero_equipo,
                tipo_equipo,
                estado_equipo,
                fecha_hora_prestamo,
                devuelto,
                estado_prestamo
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'Pendiente')
            `,
            [
                usuario,
                curso,
                ubicacion,
                numero_equipo,
                tipo_equipo,
                estado_equipo,
                fechaPrestamo,
            ],
        );

        res.status(201).json({
            id: result.insertId,
            usuario,
            curso,
            ubicacion,
            numero_equipo,
            tipo_equipo,
            estado_equipo,
            fecha_hora_prestamo: fechaPrestamo,
            devuelto: 0,
            estado_prestamo: "Pendiente",
        });
    } catch (error) {
        console.error("Error al crear préstamo:", error);
        res.status(500).json({ message: "Error al crear préstamo" });
    }
}

async function markAsReturned(req, res) {
    try {
        const { id } = req.params;

        const [result] = await pool.query(
            `
            UPDATE loans
            SET devuelto = 1,
                estado_prestamo = 'Devuelto',
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            `,
            [id],
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Préstamo no encontrado" });
        }

        res.json({ id: Number(id), devuelto: 1, estado_prestamo: "Devuelto" });
    } catch (error) {
        console.error("Error al marcar préstamo como devuelto:", error);
        res
            .status(500)
            .json({ message: "Error al marcar préstamo como devuelto" });
    }
}

async function deleteLoan(req, res) {
    try {
        const { id } = req.params;
        const [result] = await pool.query(
            `
            UPDATE loans
            SET estado_prestamo = 'Eliminado',
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            `,
            [id],
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Préstamo no encontrado" });
        }

        res.status(204).send();
    } catch (error) {
        console.error("Error al eliminar préstamo:", error);
        res.status(500).json({ message: "Error al eliminar préstamo" });
    }
}

module.exports = {
    getAllLoans,
    getLoanById,
    createLoan,
    markAsReturned,
    deleteLoan,
};

