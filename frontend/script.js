const API_BASE_URL = "http://localhost:3000/api";

const ubicacionesMap = {
    "1": "1°",
    "2": "2°",
    "3": "3°",
    "4": "4°",
    "5": "5°",
    "6": "6°",
    "7": "7°",
    "8": "8°",
    preKinderA: "Pre Kinder A",
    preKinderB: "Pre Kinder B",
    ninosA: "Niños A",
    ninosB: "Niños B",
    hablando: "Hablando",
};

let registros = [];

window.addEventListener("DOMContentLoaded", () => {
    inicializarFiltros();
    cargarRegistrosDesdeAPI();
    cargarListaComputadorasDesdeAPI();
});

function inicializarFiltros() {
    const fecha = document.getElementById("filtroFecha");
    const usuario = document.getElementById("filtroUsuario");
    const equipo = document.getElementById("filtroEquipo");
    const btnLimpiar = document.getElementById("btnLimpiarFiltros");

    if (fecha) fecha.addEventListener("change", renderizarTabla);
    if (usuario) usuario.addEventListener("input", renderizarTabla);
    if (equipo) equipo.addEventListener("input", renderizarTabla);
    if (btnLimpiar) {
        btnLimpiar.addEventListener("click", () => {
            if (fecha) fecha.value = "";
            if (usuario) usuario.value = "";
            if (equipo) equipo.value = "";
            renderizarTabla();
        });
    }
}

function obtenerFiltros() {
    const fecha = document.getElementById("filtroFecha")?.value || "";
    const usuario =
        document.getElementById("filtroUsuario")?.value.trim().toLowerCase() || "";
    const equipo =
        document.getElementById("filtroEquipo")?.value.trim().toLowerCase() || "";

    return { fecha, usuario, equipo };
}

function aplicarFiltros(lista) {
    const { fecha, usuario, equipo } = obtenerFiltros();

    return lista.filter((reg) => {
        let coincide = true;

        if (usuario) {
            coincide =
                coincide &&
                reg.nombre.toLowerCase().includes(usuario);
        }

        if (equipo) {
            const textoEquipo = `${reg.numeroPc || ""} ${reg.tipoEquipo || ""}`.toLowerCase();
            coincide = coincide && textoEquipo.includes(equipo);
        }

        if (fecha) {
            const fechaFiltro = new Date(fecha).toLocaleDateString("es-ES", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
            });
            coincide =
                coincide &&
                typeof reg.fechaHora === "string" &&
                reg.fechaHora.startsWith(fechaFiltro);
        }

        return coincide;
    });
}

function formatearFechaHora(fechaHora) {
    if (!fechaHora) return "";

    try {
        const fecha = new Date(
            typeof fechaHora === "string"
                ? fechaHora.replace(" ", "T")
                : fechaHora,
        );

        if (Number.isNaN(fecha.getTime())) {
            return String(fechaHora);
        }

        return fecha.toLocaleString("es-ES", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return String(fechaHora);
    }
}

function mapLoanToRegistro(loan) {
    return {
        id: loan.id,
        nombre: loan.usuario,
        curso: loan.curso,
        ubicacion: loan.ubicacion,
        numeroPc: loan.numero_equipo,
        tipoEquipo: loan.tipo_equipo,
        estadoEquipo: loan.estado_equipo,
        fechaHora: formatearFechaHora(loan.fecha_hora_prestamo),
        devuelto: !!loan.devuelto,
        estado: loan.estado_prestamo,
    };
}

async function cargarRegistrosDesdeAPI() {
    try {
        const response = await fetch(`${API_BASE_URL}/loans`);

        if (!response.ok) {
            throw new Error(`Error HTTP ${response.status}`);
        }

        const loans = await response.json();
        registros = Array.isArray(loans) ? loans.map(mapLoanToRegistro) : [];

        renderizarTabla();
    } catch (error) {
        console.error("Error al cargar préstamos desde la API:", error);
        alert("No se pudo cargar el historial de préstamos desde el servidor.");
    }
}

async function registrarPrestamo() {
    const nombreInput = document.getElementById("nombre");
    const cursoInput = document.getElementById("curso");
    const ubicacionSelect = document.getElementById("ubicacion");
    const tipoEquipoSelect = document.getElementById("tipoEquipo");
    const estadoEquipoSelect = document.getElementById("estadoEquipo");
    const numeroPcInput = document.getElementById("numeroPc");

    const nombre = nombreInput.value.trim();
    const curso = cursoInput.value.trim();
    const ubicacion = ubicacionSelect.value;
    const tipoEquipo = tipoEquipoSelect.value;
    const estadoEquipo = estadoEquipoSelect.value;
    const numeroPc = numeroPcInput.value.trim();

    if (!nombre || !curso || !ubicacion || !tipoEquipo || !estadoEquipo || !numeroPc) {
        alert("Por favor complete todos los campos.");
        return;
    }

    const payload = {
        usuario: nombre,
        curso,
        ubicacion: ubicacionesMap[ubicacion] || ubicacion,
        numero_equipo: numeroPc,
        tipo_equipo: tipoEquipo,
        estado_equipo: estadoEquipo,
    };

    try {
        const response = await fetch(`${API_BASE_URL}/loans`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            let errorMessage = "No se pudo registrar el préstamo.";

            try {
                const errorBody = await response.json();
                if (errorBody && errorBody.message) {
                    errorMessage = errorBody.message;
                }
            } catch {
                // Ignorar error al parsear el cuerpo
            }

            alert(errorMessage);
            return;
        }

        await cargarRegistrosDesdeAPI();

        nombreInput.value = "";
        cursoInput.value = "";
        ubicacionSelect.value = "";
        tipoEquipoSelect.value = "";
        estadoEquipoSelect.value = "";
        numeroPcInput.value = "";

        alert("Préstamo registrado exitosamente.");
    } catch (error) {
        console.error("Error al registrar préstamo:", error);
        alert("Ocurrió un error de conexión con el servidor.");
    }
}

function renderizarTabla() {
    const tbody = document.getElementById("tablaRegistros");

    if (!tbody) return;

    if (!registros.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="11" class="border border-gray-300 px-4 py-8 text-center text-gray-500">
                    No hay registros aún. Registre un préstamo para comenzar.
                </td>
            </tr>
        `;
        actualizarResumenPrestamos();
        return;
    }

    const listaFiltrada = aplicarFiltros(registros);

    if (!listaFiltrada.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="11" class="border border-gray-300 px-4 py-8 text-center text-gray-500">
                    No se encontraron registros con los filtros seleccionados.
                </td>
            </tr>
        `;
        actualizarResumenPrestamos();
        return;
    }

    tbody.innerHTML = listaFiltrada
        .map(
            (reg, index) => `
            <tr class="hover:bg-gray-50">
                <td class="border border-gray-300 px-4 py-3">${index + 1}</td>
                <td class="border border-gray-300 px-4 py-3">${reg.nombre}</td>
                <td class="border border-gray-300 px-4 py-3">${reg.curso || "-"}</td>
                <td class="border border-gray-300 px-4 py-3">${reg.ubicacion || "-"}</td>
                <td class="border border-gray-300 px-4 py-3">${reg.numeroPc || "-"}</td>
                <td class="border border-gray-300 px-4 py-3">${reg.tipoEquipo || "-"}</td>
                <td class="border border-gray-300 px-4 py-3">${reg.estadoEquipo || "-"}</td>
                <td class="border border-gray-300 px-4 py-3">${reg.fechaHora || "-"}</td>
                <td class="border border-gray-300 px-4 py-3 text-center">
                    <input
                        type="checkbox"
                        ${reg.devuelto ? "checked disabled" : ""}
                        onchange="toggleDevuelto(${reg.id})"
                        class="w-5 h-5 cursor-pointer"
                    />
                </td>
                <td class="border border-gray-300 px-4 py-3">
                    <span class="px-3 py-1 rounded-full text-sm font-medium ${
                        reg.estado === "Devuelto"
                            ? "bg-green-100 text-green-800"
                            : "bg-yellow-100 text-yellow-800"
                    }">
                        ${reg.estado}
                    </span>
                </td>
                <td class="border border-gray-300 px-4 py-3 text-center">
                    <button
                        type="button"
                        onclick="eliminarRegistro(${reg.id})"
                        class="text-red-600 hover:text-red-800 transition duration-200 text-xl leading-none cursor-pointer"
                    >
                        ✕
                    </button>
                </td>
            </tr>
        `,
        )
        .join("");

    actualizarResumenPrestamos();
}

function actualizarResumenPrestamos() {
    const totalRegistros = registros.length;
    const devueltos = registros.filter((reg) => reg.devuelto).length;
    const prestados = totalRegistros - devueltos;

    const totalSpan = document.getElementById("totalRegistros");
    const devueltosSpan = document.getElementById("totalDevueltos");
    const prestadosSpan = document.getElementById("totalPrestados");

    if (totalSpan) totalSpan.textContent = totalRegistros.toString();
    if (devueltosSpan) devueltosSpan.textContent = devueltos.toString();
    if (prestadosSpan) prestadosSpan.textContent = prestados.toString();
}

async function toggleDevuelto(id) {
    const registro = registros.find((reg) => reg.id === id);
    if (!registro) return;

    if (registro.devuelto) {
        renderizarTabla();
        return;
    }

    const confirmar = confirm("¿Marcar este préstamo como devuelto?");
    if (!confirmar) {
        renderizarTabla();
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/loans/${id}/return`, {
            method: "PATCH",
        });

        if (!response.ok) {
            let errorMessage = "No se pudo marcar el préstamo como devuelto.";

            try {
                const errorBody = await response.json();
                if (errorBody && errorBody.message) {
                    errorMessage = errorBody.message;
                }
            } catch {
            }

            alert(errorMessage);
            renderizarTabla();
            return;
        }

        await cargarRegistrosDesdeAPI();
    } catch (error) {
        console.error("Error al marcar préstamo como devuelto:", error);
        alert("Ocurrió un error de conexión con el servidor.");
        renderizarTabla();
    }
}

async function eliminarRegistro(id) {
    const confirmar = confirm("¿Eliminar este registro?");
    if (!confirmar) return;

    try {
        const response = await fetch(`${API_BASE_URL}/loans/${id}`, {
            method: "DELETE",
        });

        if (!response.ok && response.status !== 404) {
            let errorMessage = "No se pudo eliminar el registro.";

            try {
                const errorBody = await response.json();
                if (errorBody && errorBody.message) {
                    errorMessage = errorBody.message;
                }
            } catch {
            }

            alert(errorMessage);
            return;
        }

        await cargarRegistrosDesdeAPI();
    } catch (error) {
        console.error("Error al eliminar registro:", error);
        alert("Ocurrió un error de conexión con el servidor.");
    }
}

async function eliminarHistorial() {
    if (!registros.length) {
        alert("No hay registros para eliminar.");
        return;
    }

    const confirmar = confirm(
        "¿Está seguro que desea eliminar todo el historial?",
    );

    if (!confirmar) {
        return;
    }

    try {
        for (const reg of registros) {
            try {
                await fetch(`${API_BASE_URL}/loans/${reg.id}`, {
                    method: "DELETE",
                });
            } catch {
            }
        }

        await cargarRegistrosDesdeAPI();
        alert("Historial eliminado.");
    } catch (error) {
        console.error("Error al eliminar historial:", error);
        alert("Ocurrió un error al eliminar el historial.");
    }
}

function exportarCSV() {
    if (!registros.length) {
        alert("No hay registros para exportar.");
        return;
    }

    const encabezado = [
        "Número",
        "Nombre",
        "Curso / Asignatura",
        "Ubicación",
        "Número del equipo",
        "Tipo de equipo",
        "Estado del equipo",
        "Fecha/Hora Préstamo",
        "Devuelto",
        "Estado préstamo",
    ];

    const filas = registros.map((reg, idx) => [
        idx + 1,
        reg.nombre,
        reg.curso || "",
        reg.ubicacion || "",
        reg.numeroPc || "",
        reg.tipoEquipo || "",
        reg.estadoEquipo || "",
        reg.fechaHora || "",
        reg.devuelto ? "Sí" : "No",
        reg.estado,
    ]);

    const csv = [encabezado, ...filas]
        .map((fila) =>
            fila
                .map((valor) => {
                    const v = String(valor ?? "").replace(/"/g, '""');
                    return `"${v}"`;
                })
                .join(","),
        )
        .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `registro_pcs_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

async function cargarListaComputadorasDesdeAPI() {
    const contenedor = document.querySelector(
        ".grid.grid-cols-2.md\\:grid-cols-4.gap-4",
    );

    if (!contenedor) return;

    try {
        const response = await fetch(`${API_BASE_URL}/devices`);

        if (!response.ok) {
            throw new Error(`Error HTTP ${response.status}`);
        }

        const devices = await response.json();

        if (!Array.isArray(devices) || !devices.length) {
            contenedor.innerHTML = `
                <div class="col-span-2 md:col-span-4 text-center text-gray-500">
                    No hay dispositivos cargados en el sistema.
                </div>
            `;
            return;
        }

        contenedor.innerHTML = devices
            .map((device) => {
                const label = device.nombre || "Equipo";
                const valueBase =
                    device.ubicacion ||
                    device.tipo ||
                    device.estado ||
                    "";
                const value = valueBase ? `= ${valueBase}` : "";

                return `
                    <div class="pc-tag">
                        <span class="pc-label">${label}</span>
                        <span class="pc-value">${value}</span>
                    </div>
                `;
            })
            .join("");
    } catch (error) {
        console.error("Error al cargar dispositivos desde la API:", error);
    }
}

