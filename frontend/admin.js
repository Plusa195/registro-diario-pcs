const API_BASE_URL = "http://localhost:3000/api";

let adminAuthToken = null;

document.addEventListener("DOMContentLoaded", () => {
    inicializarLoginAdmin();
});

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

function adminFetch(url, options = {}) {
    const finalOptions = { ...options };
    finalOptions.headers = {
        ...(options.headers || {}),
    };

    if (adminAuthToken) {
        finalOptions.headers.Authorization = `Bearer ${adminAuthToken}`;
    }

    return fetch(url, finalOptions);
}

function inicializarLoginAdmin() {
    const loginContainer = document.getElementById("adminLogin");
    const appContainer = document.getElementById("adminApp");
    const userInput = document.getElementById("adminLoginUser");
    const passInput = document.getElementById("adminLoginPass");
    const loginBtn = document.getElementById("adminLoginBtn");
    const errorLabel = document.getElementById("adminLoginError");

    async function realizarLogin() {
        if (!userInput || !passInput || !loginContainer || !appContainer) {
            return;
        }

        const username = userInput.value.trim();
        const password = passInput.value.trim();

        if (!username || !password) {
            if (errorLabel) {
                errorLabel.textContent =
                    "Debe ingresar usuario y contraseña.";
                errorLabel.classList.remove("hidden");
            }
            return;
        }

        try {
            if (loginBtn) {
                loginBtn.disabled = true;
                loginBtn.textContent = "Iniciando sesión...";
            }
            if (errorLabel) {
                errorLabel.classList.add("hidden");
            }

            const response = await fetch(`${API_BASE_URL}/admin/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ username, password }),
            });

            if (!response.ok) {
                let errorMessage = "Credenciales inválidas.";
                try {
                    const body = await response.json();
                    if (body && body.message) errorMessage = body.message;
                } catch {
                }
                if (errorLabel) {
                    errorLabel.textContent = errorMessage;
                    errorLabel.classList.remove("hidden");
                }
                return;
            }

            const body = await response.json();
            adminAuthToken = body.token;

            loginContainer.classList.add("hidden");
            appContainer.classList.remove("hidden");

            inicializarNavegacionAdmin();
            inicializarPrestamosAdmin();
            inicializarDispositivosAdmin();
        } catch (error) {
            console.error("Error al iniciar sesión como admin:", error);
            if (errorLabel) {
                errorLabel.textContent =
                    "Ocurrió un error de conexión con el servidor.";
                errorLabel.classList.remove("hidden");
            }
        } finally {
            if (loginBtn) {
                loginBtn.disabled = false;
                loginBtn.textContent = "Iniciar sesión";
            }
        }
    }

    if (loginBtn) {
        loginBtn.addEventListener("click", () => {
            realizarLogin();
        });
    }

    if (passInput) {
        passInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                realizarLogin();
            }
        });
    }
}

function inicializarNavegacionAdmin() {
    const buttons = document.querySelectorAll(".admin-nav-btn");

    function activarSeccion(id) {
        const sections = document.querySelectorAll("main section");
        sections.forEach((section) => {
            if (section.id === id) {
                section.classList.remove("hidden");
            } else {
                section.classList.add("hidden");
            }
        });

        buttons.forEach((btn) => {
            if (btn.dataset.target === id) {
                btn.classList.add("bg-white/90", "text-blue-700");
                btn.classList.remove("bg-white/10", "text-white/90");
            } else {
                btn.classList.remove("bg-white/90", "text-blue-700");
                btn.classList.add("bg-white/10");
            }
        });
    }

    buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const target = btn.dataset.target;
            if (target) {
                activarSeccion(target);
                if (target === "admin-section-users") {
                    actualizarResumenUsuarios();
                }
            }
        });
    });

    activarSeccion("admin-section-loans");
}

function inicializarPrestamosAdmin() {
    const filtros = {
        fecha: document.getElementById("adminFiltroFecha"),
        usuario: document.getElementById("adminFiltroUsuario"),
        equipo: document.getElementById("adminFiltroEquipo"),
        estado_prestamo: document.getElementById("adminFiltroEstadoPrestamo"),
    };

    const btnLimpiar = document.getElementById(
        "adminBtnLimpiarFiltrosPrestamos",
    );
    const btnExportCSV = document.getElementById("adminExportCSVBtn");

    Object.values(filtros).forEach((input) => {
        if (!input) return;
        const handler =
            input.tagName === "INPUT" && input.type === "date"
                ? "change"
                : "input";
        input.addEventListener(handler, cargarPrestamosAdmin);
    });

    if (btnLimpiar) {
        btnLimpiar.addEventListener("click", () => {
            if (filtros.fecha) filtros.fecha.value = "";
            if (filtros.usuario) filtros.usuario.value = "";
            if (filtros.equipo) filtros.equipo.value = "";
            if (filtros.estado_prestamo) filtros.estado_prestamo.value = "";
            cargarPrestamosAdmin();
        });
    }

    if (btnExportCSV) {
        btnExportCSV.addEventListener("click", () => {
            adminExportarCSV();
        });
    }

    cargarPrestamosAdmin();
}

async function cargarPrestamosAdmin() {
    const tbody = document.getElementById("adminTablaPrestamos");
    if (!tbody) return;

    const fecha = document.getElementById("adminFiltroFecha")?.value || "";
    const usuario =
        document
            .getElementById("adminFiltroUsuario")
            ?.value.trim()
            .toLowerCase() || "";
    const equipo =
        document
            .getElementById("adminFiltroEquipo")
            ?.value.trim()
            .toLowerCase() || "";
    const estadoPrestamo =
        document.getElementById("adminFiltroEstadoPrestamo")?.value || "";

    const params = new URLSearchParams();
    params.append("incluir_eliminados", "1");
    if (fecha) params.append("fecha", fecha);
    if (usuario) params.append("usuario", usuario);
    if (equipo) params.append("equipo", equipo);
    if (estadoPrestamo) params.append("estado_prestamo", estadoPrestamo);

    try {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="border border-gray-300 px-4 py-6 text-center text-gray-500">
                    Cargando préstamos...
                </td>
            </tr>
        `;

        const response = await adminFetch(
            `${API_BASE_URL}/loans${params.toString() ? `?${params.toString()}` : ""}`,
        );

        if (!response.ok) {
            throw new Error(`Error HTTP ${response.status}`);
        }

        const loans = await response.json();

        if (!Array.isArray(loans) || !loans.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10" class="border border-gray-300 px-4 py-6 text-center text-gray-500">
                        No se encontraron préstamos con los filtros actuales.
                    </td>
                </tr>
            `;
            window.__adminLoansCache = [];
            return;
        }

        window.__adminLoansCache = loans;

        tbody.innerHTML = loans
            .map((loan) => {
                const fechaFormateada = formatearFechaHora(
                    loan.fecha_hora_prestamo,
                );
                const esDevuelto = !!loan.devuelto;

                return `
                    <tr class="hover:bg-gray-50">
                        <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${loan.id}</td>
                        <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${loan.usuario}</td>
                        <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${loan.curso || "-"}</td>
                        <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${loan.ubicacion || "-"}</td>
                        <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${loan.numero_equipo || "-"}</td>
                        <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${loan.tipo_equipo || "-"}</td>
                        <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${loan.estado_equipo || "-"}</td>
                        <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">${fechaFormateada || "-"}</td>
                        <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">
                            <span class="px-2 py-1 rounded-full text-xs font-medium ${
                                esDevuelto
                                    ? "bg-green-100 text-green-800"
                                    : loan.estado_prestamo === "Eliminado"
                                      ? "bg-red-100 text-red-700"
                                      : "bg-yellow-100 text-yellow-800"
                            }">
                                ${loan.estado_prestamo}
                            </span>
                        </td>
                        <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm text-center">
                            <div class="flex flex-wrap gap-1 justify-center">
                                <button
                                    type="button"
                                    class="px-2 py-1 rounded text-xs font-semibold ${
                                        esDevuelto
                                            ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                                            : "bg-emerald-500 hover:bg-emerald-600 text-white"
                                    }"
                                    onclick="adminMarcarDevuelto(${loan.id}, ${esDevuelto})"
                                    ${esDevuelto ? "disabled" : ""}
                                >
                                    Devuelto
                                </button>
                                <button
                                    type="button"
                                    class="px-2 py-1 rounded text-xs font-semibold bg-red-600 hover:bg-red-700 text-white"
                                    onclick="adminEliminarPrestamo(${loan.id})"
                                >
                                    Eliminar
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            })
            .join("");
    } catch (error) {
        console.error("Error al cargar préstamos (admin):", error);
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="border border-gray-300 px-4 py-6 text-center text-red-500">
                    Ocurrió un error al cargar los préstamos.
                </td>
            </tr>
        `;
        window.__adminLoansCache = [];
    }
}

async function adminMarcarDevuelto(id, yaDevuelto) {
    if (yaDevuelto) return;

    const confirmar = confirm("¿Marcar este préstamo como devuelto?");
    if (!confirmar) return;

    try {
        const response = await adminFetch(`${API_BASE_URL}/loans/${id}/return`, {
            method: "PATCH",
        });

        if (!response.ok) {
            let errorMessage = "No se pudo marcar como devuelto.";
            try {
                const body = await response.json();
                if (body && body.message) errorMessage = body.message;
            } catch {
            }
            alert(errorMessage);
            return;
        }

        await cargarPrestamosAdmin();
        alert("Préstamo marcado como devuelto.");
    } catch (error) {
        console.error("Error al marcar préstamo como devuelto (admin):", error);
        alert("Ocurrió un error de conexión con el servidor.");
    }
}

async function adminEliminarPrestamo(id) {
    const confirmar = confirm("¿Eliminar este préstamo del historial?");
    if (!confirmar) return;

    try {
        const response = await adminFetch(`${API_BASE_URL}/loans/${id}`, {
            method: "DELETE",
        });

        if (!response.ok && response.status !== 404) {
            let errorMessage = "No se pudo eliminar el préstamo.";
            try {
                const body = await response.json();
                if (body && body.message) errorMessage = body.message;
            } catch {
            }
            alert(errorMessage);
            return;
        }

        await cargarPrestamosAdmin();
        alert("Préstamo eliminado (marcado como 'Eliminado').");
    } catch (error) {
        console.error("Error al eliminar préstamo (admin):", error);
        alert("Ocurrió un error de conexión con el servidor.");
    }
}

async function adminExportarCSV() {
    try {
        const fechaInput = document.getElementById("adminExportFecha");
        const rangoSelect = document.getElementById("adminExportRango");

        const rango = rangoSelect?.value || "todo";
        let fechaBase = fechaInput?.value ? new Date(fechaInput.value) : new Date();

        if (Number.isNaN(fechaBase.getTime())) {
            fechaBase = new Date();
        }

        let inicio = null;
        let fin = null;

        const base = new Date(
            fechaBase.getFullYear(),
            fechaBase.getMonth(),
            fechaBase.getDate(),
            0,
            0,
            0,
            0,
        );

        if (rango === "dia") {
            inicio = new Date(base);
            fin = new Date(base);
            fin.setHours(23, 59, 59, 999);
        } else if (rango === "semana") {
            const diaSemana = base.getDay();
            const offset = (diaSemana + 6) % 7;
            inicio = new Date(base);
            inicio.setDate(base.getDate() - offset);
            fin = new Date(inicio);
            fin.setDate(inicio.getDate() + 6);
            fin.setHours(23, 59, 59, 999);
        } else if (rango === "mes") {
            inicio = new Date(base.getFullYear(), base.getMonth(), 1);
            fin = new Date(base.getFullYear(), base.getMonth() + 1, 0, 23, 59, 59, 999);
        } else if (rango === "semestre") {
            if (base.getMonth() <= 5) {
                inicio = new Date(base.getFullYear(), 0, 1);
                fin = new Date(base.getFullYear(), 5, 30, 23, 59, 59, 999);
            } else {
                inicio = new Date(base.getFullYear(), 6, 1);
                fin = new Date(base.getFullYear(), 11, 31, 23, 59, 59, 999);
            }
        }

        const response = await adminFetch(
            `${API_BASE_URL}/loans?incluir_eliminados=1`,
        );

        if (!response.ok) {
            throw new Error(`Error HTTP ${response.status}`);
        }

        const loans = await response.json();
        if (!Array.isArray(loans) || !loans.length) {
            alert("No hay préstamos para exportar en la base de datos.");
            return;
        }

        let filtrados = loans;

        if (inicio && fin) {
            filtrados = loans.filter((loan) => {
                if (!loan.fecha_hora_prestamo) return false;
                const fecha = new Date(
                    typeof loan.fecha_hora_prestamo === "string"
                        ? loan.fecha_hora_prestamo.replace(" ", "T")
                        : loan.fecha_hora_prestamo,
                );
                if (Number.isNaN(fecha.getTime())) return false;
                return fecha >= inicio && fecha <= fin;
            });

            if (!filtrados.length) {
                alert("No hay préstamos en el rango seleccionado.");
                return;
            }
        }

        filtrados.sort((a, b) => {
            const fa = new Date(a.fecha_hora_prestamo || 0).getTime();
            const fb = new Date(b.fecha_hora_prestamo || 0).getTime();
            return fa - fb;
        });

        const encabezado = [
            "ID",
            "Usuario",
            "Curso",
            "Ubicación",
            "Número equipo",
            "Tipo equipo",
            "Estado equipo",
            "Fecha/Hora préstamo",
            "Devuelto",
            "Estado préstamo",
            "Fecha/Hora última acción",
        ];

        const filas = filtrados.map((loan) => [
            loan.id,
            loan.usuario,
            loan.curso || "",
            loan.ubicacion || "",
            loan.numero_equipo || "",
            loan.tipo_equipo || "",
            loan.estado_equipo || "",
            formatearFechaHora(loan.fecha_hora_prestamo) || "",
            loan.devuelto ? "Sí" : "No",
            loan.estado_prestamo || "",
            formatearFechaHora(loan.updated_at) || "",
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

        const ahora = new Date();
        const fechaNombre = ahora.toISOString().split("T")[0];
        const rangoNombre =
            rango === "todo" ? "todo" : `${rango}_${(fechaInput?.value || fechaNombre)}`;

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `prestamos_${rangoNombre}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error("Error al exportar préstamos (admin):", error);
        alert("Ocurrió un error al generar el archivo CSV.");
    }
}

function inicializarDispositivosAdmin() {
    const form = document.getElementById("adminDeviceForm");
    const btnCancelar = document.getElementById("adminDeviceBtnCancelar");

    if (form) {
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            await guardarDispositivoAdmin();
        });
    }

    if (btnCancelar) {
        btnCancelar.addEventListener("click", (event) => {
            event.preventDefault();
            limpiarFormularioDispositivo();
        });
    }

    cargarDispositivosAdmin();
}

async function cargarDispositivosAdmin() {
    const tbody = document.getElementById("adminTablaDispositivos");
    if (!tbody) return;

    try {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="border border-gray-300 px-4 py-6 text-center text-gray-500">
                    Cargando dispositivos...
                </td>
            </tr>
        `;

        const response = await adminFetch(`${API_BASE_URL}/devices`);
        if (!response.ok) {
            throw new Error(`Error HTTP ${response.status}`);
        }

        const devices = await response.json();

        if (!Array.isArray(devices) || !devices.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="border border-gray-300 px-4 py-6 text-center text-gray-500">
                        No hay dispositivos registrados aún.
                    </td>
                </tr>
            `;
            window.__adminDevicesCache = [];
            return;
        }

        window.__adminDevicesCache = devices;

        tbody.innerHTML = devices
            .map(
                (device) => `
                <tr class="hover:bg-gray-50">
                    <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${device.id}</td>
                    <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${device.nombre}</td>
                    <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${device.tipo}</td>
                    <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${device.estado}</td>
                    <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${device.ubicacion || "-"}</td>
                    <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm text-center">
                        <div class="flex flex-wrap gap-1 justify-center">
                            <button
                                type="button"
                                class="px-2 py-1 rounded text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white"
                                onclick="adminEditarDispositivo(${device.id})"
                            >
                                Editar
                            </button>
                            <button
                                type="button"
                                class="px-2 py-1 rounded text-xs font-semibold bg-red-600 hover:bg-red-700 text-white"
                                onclick="adminEliminarDispositivo(${device.id})"
                            >
                                Eliminar
                            </button>
                        </div>
                    </td>
                </tr>
            `,
            )
            .join("");
    } catch (error) {
        console.error("Error al cargar dispositivos (admin):", error);
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="border border-gray-300 px-4 py-6 text-center text-red-500">
                    Ocurrió un error al cargar los dispositivos.
                </td>
            </tr>
        `;
        window.__adminDevicesCache = [];
    }
}

function limpiarFormularioDispositivo() {
    const idInput = document.getElementById("adminDeviceId");
    const nombreInput = document.getElementById("adminDeviceNombre");
    const tipoSelect = document.getElementById("adminDeviceTipo");
    const estadoSelect = document.getElementById("adminDeviceEstado");
    const ubicacionInput = document.getElementById("adminDeviceUbicacion");

    if (idInput) idInput.value = "";
    if (nombreInput) nombreInput.value = "";
    if (tipoSelect) tipoSelect.value = "";
    if (estadoSelect) estadoSelect.value = "";
    if (ubicacionInput) ubicacionInput.value = "";
}

async function guardarDispositivoAdmin() {
    const idInput = document.getElementById("adminDeviceId");
    const nombreInput = document.getElementById("adminDeviceNombre");
    const tipoSelect = document.getElementById("adminDeviceTipo");
    const estadoSelect = document.getElementById("adminDeviceEstado");
    const ubicacionInput = document.getElementById("adminDeviceUbicacion");

    const id = idInput?.value || "";
    const nombre = nombreInput?.value.trim() || "";
    const tipo = tipoSelect?.value || "";
    const estado = estadoSelect?.value || "";
    const ubicacion = ubicacionInput?.value.trim() || "";

    if (!nombre || !tipo || !estado) {
        alert("Nombre, tipo y estado son obligatorios.");
        return;
    }

    const payload = {
        nombre,
        tipo,
        estado,
        ubicacion: ubicacion || null,
    };

    try {
        let url = `${API_BASE_URL}/devices`;
        let method = "POST";

        if (id) {
            url = `${API_BASE_URL}/devices/${id}`;
            method = "PUT";
        }

        const response = await adminFetch(url, {
            method,
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            let errorMessage = "No se pudo guardar el dispositivo.";
            try {
                const body = await response.json();
                if (body && body.message) errorMessage = body.message;
            } catch {
            }
            alert(errorMessage);
            return;
        }

        limpiarFormularioDispositivo();
        await cargarDispositivosAdmin();
        alert("Dispositivo guardado correctamente.");
    } catch (error) {
        console.error("Error al guardar dispositivo (admin):", error);
        alert("Ocurrió un error de conexión con el servidor.");
    }
}

function adminEditarDispositivo(id) {
    const devices = window.__adminDevicesCache || [];
    const device = devices.find((d) => d.id === id);
    if (!device) return;

    const idInput = document.getElementById("adminDeviceId");
    const nombreInput = document.getElementById("adminDeviceNombre");
    const tipoSelect = document.getElementById("adminDeviceTipo");
    const estadoSelect = document.getElementById("adminDeviceEstado");
    const ubicacionInput = document.getElementById("adminDeviceUbicacion");

    if (idInput) idInput.value = device.id;
    if (nombreInput) nombreInput.value = device.nombre || "";
    if (tipoSelect) tipoSelect.value = device.tipo || "";
    if (estadoSelect) estadoSelect.value = device.estado || "";
    if (ubicacionInput) ubicacionInput.value = device.ubicacion || "";
}

async function adminEliminarDispositivo(id) {
    const confirmar = confirm(
        "¿Eliminar este dispositivo? Esta acción no se puede deshacer.",
    );
    if (!confirmar) return;

    try {
        const response = await adminFetch(`${API_BASE_URL}/devices/${id}`, {
            method: "DELETE",
        });

        if (!response.ok && response.status !== 404) {
            let errorMessage = "No se pudo eliminar el dispositivo.";
            try {
                const body = await response.json();
                if (body && body.message) errorMessage = body.message;
            } catch {
            }
            alert(errorMessage);
            return;
        }

        await cargarDispositivosAdmin();
        alert("Dispositivo eliminado.");
    } catch (error) {
        console.error("Error al eliminar dispositivo (admin):", error);
        alert("Ocurrió un error de conexión con el servidor.");
    }
}

function actualizarResumenUsuarios() {
    const tbody = document.getElementById("adminTablaUsuarios");
    if (!tbody) return;

    const loans = window.__adminLoansCache || [];
    if (!loans.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="border border-gray-300 px-4 py-6 text-center text-gray-500">
                    No hay préstamos registrados para generar el resumen de usuarios.
                </td>
            </tr>
        `;
        return;
    }

    const mapaUsuarios = new Map();

    loans.forEach((loan) => {
        const usuario = (loan.usuario || "").trim();
        if (!usuario) return;

        const clave = usuario.toLowerCase();
        const existente = mapaUsuarios.get(clave) || {
            nombre: usuario,
            total: 0,
            ultimoPrestamo: null,
            equipos: new Set(),
        };

        existente.total += 1;

        if (
            loan.fecha_hora_prestamo &&
            (!existente.ultimoPrestamo ||
                new Date(loan.fecha_hora_prestamo) >
                    new Date(existente.ultimoPrestamo))
        ) {
            existente.ultimoPrestamo = loan.fecha_hora_prestamo;
        }

        if (loan.numero_equipo) {
            existente.equipos.add(loan.numero_equipo);
        }

        mapaUsuarios.set(clave, existente);
    });

    const resumen = Array.from(mapaUsuarios.values()).sort((a, b) =>
        a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }),
    );

    if (!resumen.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="border border-gray-300 px-4 py-6 text-center text-gray-500">
                    No se pudo generar información de usuarios.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = resumen
        .map((u) => {
            const fechaUltimo = u.ultimoPrestamo
                ? formatearFechaHora(u.ultimoPrestamo)
                : "-";
            const equiposDistintos = u.equipos.size;

            return `
                <tr class="hover:bg-gray-50">
                    <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${u.nombre}</td>
                    <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${u.total}</td>
                    <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">${fechaUltimo}</td>
                    <td class="border border-gray-300 px-3 py-2 text-xs sm:text-sm">${equiposDistintos}</td>
                </tr>
            `;
        })
        .join("");
}
