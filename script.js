document.addEventListener("DOMContentLoaded", () => {

    const contenedorCards = document.querySelector(".contenedor-cards-vehiculos");
    const esDetallePage = document.getElementById("btnGuardarCambios");

    // ========================================================================
    // 1. CONTROL DE SESIÓN Y AUTENTICACIÓN DE MECÁNICOS
    // ========================================================================
    let mecanicoSesion = null;
    try {
        mecanicoSesion = JSON.parse(localStorage.getItem("mecanico_activo"));
    } catch (e) {
        mecanicoSesion = null;
    }

    function verificarSesionMecanico() {
        const modal = document.getElementById("modalLogin");
        const txtMec = document.getElementById("txtMecanicoUsuario");

        if (!mecanicoSesion || !mecanicoSesion.id_mecanico) {
            if (modal) {
                modal.style.display = "flex";
                modal.style.pointerEvents = "all";
            }
            if (txtMec) txtMec.textContent = "Iniciar sesión";
        } else {
            if (modal) modal.style.display = "none";
            const nombreCompleto = (mecanicoSesion.nombre && mecanicoSesion.apellido)
                ? `${mecanicoSesion.nombre} ${mecanicoSesion.apellido}`
                : (mecanicoSesion.usuario || "Mecánico");
            if (txtMec) txtMec.textContent = nombreCompleto;
        }
    }

    verificarSesionMecanico();

    document.getElementById("boxMecanicoActivo")?.addEventListener("click", () => {
        if (!mecanicoSesion) {
            verificarSesionMecanico();
            return;
        }
        if (confirm("¿Deseás cerrar o cambiar la sesión del mecánico?")) {
            localStorage.removeItem("mecanico_activo");
            mecanicoSesion = null;
            verificarSesionMecanico();
            if (contenedorCards) contenedorCards.innerHTML = "";
        }
    });

    let modoRegistro = false;
    document.getElementById("linkToggleAuth")?.addEventListener("click", (e) => {
        e.preventDefault();
        modoRegistro = !modoRegistro;
        document.getElementById("modalTitulo").textContent = modoRegistro ? "Registrar Nuevo Mecánico" : "Iniciar Sesión Mecánico";
        document.getElementById("camposRegistro").style.display = modoRegistro ? "block" : "none";
        document.getElementById("btnAuthSubmit").textContent = modoRegistro ? "Registrarse" : "Ingresar";
        e.target.textContent = modoRegistro ? "¿Ya tenés cuenta? Iniciá sesión" : "¿No tenés cuenta? Registrate acá";
    });

    document.getElementById("formAuth")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const payload = {
            accion: modoRegistro ? "registro" : "login",
            usuario: document.getElementById("authUsuario").value,
            password: document.getElementById("authPassword").value,
            nombre: document.getElementById("regNombre")?.value,
            apellido: document.getElementById("regApellido")?.value,
            dni: document.getElementById("regDni")?.value,
            especialidad: document.getElementById("regEspecialidad")?.value,
            telefono: document.getElementById("regTelefono")?.value,
            email: document.getElementById("regEmail")?.value
        };

        fetch("api/login_mecanico.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === "ok") {
                localStorage.setItem("mecanico_activo", JSON.stringify(data.mecanico));
                mecanicoSesion = data.mecanico;
                verificarSesionMecanico();
                if (contenedorCards) cargarOrdenesPrincipal();
                if (esDetallePage) {
                    const idOrden = parseInt(new URLSearchParams(window.location.search).get("id")) || 0;
                    cargarDatosOrden(idOrden);
                }
            } else {
                alert(data.mensaje);
            }
        })
        .catch(err => console.error("Error autenticación:", err));
    });

    // ========================================================================
    // 2. MENÚ PRINCIPAL, CATÁLOGOS (ABM) Y REPORTES (index.html)
    // ========================================================================
    let entidadCatalogoActual = "clientes";
    let datosCatalogoActual = [];
    let registroEditandoCatalogo = null;
    let datosReporteActual = [];

    if (contenedorCards) {
        if (mecanicoSesion) {
            cargarOrdenesPrincipal();
        }

        // Navegación entre Órdenes, Catálogos y Reportes
        document.querySelectorAll(".nav-modulo-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                if (!mecanicoSesion) {
                    verificarSesionMecanico();
                    return;
                }
                const destino = btn.getAttribute("data-vista");
                document.querySelectorAll(".nav-modulo-btn").forEach(b => b.style.background = "#484c52");
                btn.style.background = "#2979ff";

                document.querySelectorAll(".vista-seccion").forEach(sec => {
                    sec.style.display = sec.id === destino ? "block" : "none";
                });

                if (destino === "vista-ordenes") cargarOrdenesPrincipal();
                if (destino === "vista-catalogos") cargarTablaCatalogo(entidadCatalogoActual);
                if (destino === "vista-reportes") ejecutarFiltroReporte();
            });
        });

        // Botón Nueva Orden
        document.querySelector(".btn-nuevo-registro")?.addEventListener("click", () => {
            if (!mecanicoSesion) {
                verificarSesionMecanico();
                return;
            }
            window.location.href = "detalle.html?id=0";
        });

        // Buscador rápido en tarjetas de órdenes
        document.getElementById("inputBuscar")?.addEventListener("keyup", (e) => {
            const texto = e.target.value.toLowerCase().trim();
            document.querySelectorAll(".card-cliente").forEach(card => {
                const patente = card.querySelector(".patente-badge")?.textContent.toLowerCase() || "";
                const cliente = card.querySelector(".card-cliente-body h3")?.textContent.toLowerCase() || "";
                card.style.display = (patente.includes(texto) || cliente.includes(texto)) ? "flex" : "none";
            });
        });

        // Pestañas de Catálogos (Clientes, Vehículos, Servicios, Repuestos, Proveedores, Mecánicos)
        document.querySelectorAll(".tab-catalogo-btn").forEach(tab => {
            tab.addEventListener("click", () => {
                document.querySelectorAll(".tab-catalogo-btn").forEach(t => {
                    t.style.background = "#f8f9fa";
                    t.style.color = "#333";
                    t.style.borderColor = "#ccc";
                });
                tab.style.background = "#2979ff";
                tab.style.color = "white";
                tab.style.borderColor = "#2979ff";

                entidadCatalogoActual = tab.getAttribute("data-entidad");
                cargarTablaCatalogo(entidadCatalogoActual);
            });
        });

        // Botones del Modal Catálogo
        document.getElementById("btnNuevoRegistroCatalogo")?.addEventListener("click", () => {
            abrirModalCatalogo(entidadCatalogoActual, null);
        });

        document.getElementById("btnCerrarModalCatalogo")?.addEventListener("click", () => {
            document.getElementById("modalCatalogo").style.display = "none";
        });

        document.getElementById("formCatalogo")?.addEventListener("submit", (e) => {
            e.preventDefault();
            guardarRegistroCatalogo();
        });

        // Eventos de Reportes
        document.getElementById("btnFiltrarReporte")?.addEventListener("click", ejecutarFiltroReporte);
        document.getElementById("btnLimpiarReporte")?.addEventListener("click", () => {
            document.getElementById("repFechaDesde").value = "";
            document.getElementById("repFechaHasta").value = "";
            document.getElementById("repFiltroEstado").value = "Todos";
            document.getElementById("repFiltroTexto").value = "";
            ejecutarFiltroReporte();
        });
        document.getElementById("btnImprimirReporte")?.addEventListener("click", imprimirReportePDF);
    }

    function cargarOrdenesPrincipal() {
        fetch("api/obtener_ordenes.php")
            .then(res => res.json())
            .then(data => {
                if (data.error) return console.error(data.error);
                contenedorCards.innerHTML = "";

                data.forEach(item => {
                    let claseEstado = "tag-espera";
                    if (item.estado === "En Arreglo" || item.estado === "Ingresado") claseEstado = "tag-pendiente";
                    if (item.estado === "Listo para Entregar" || item.estado === "Entregado") claseEstado = "tag-listo";

                    const card = document.createElement("article");
                    card.className = "card-cliente";
                    card.style.cursor = "pointer";
                    card.innerHTML = `
                        <div class="card-cliente-header">
                            <span class="patente-badge">${item.patente}</span>
                            <div style="display:flex; align-items:center; gap:6px;">
                                <span class="tag-badge ${claseEstado}">${item.estado}</span>
                                <button type="button" class="btn-eliminar-orden" data-id="${item.id_orden}" data-mec="${item.id_mecanico}" title="Eliminar orden" style="background:#fee2e2; color:#dc2626; border:1px solid #fca5a5; border-radius:4px; padding:3px 6px; cursor:pointer;">
                                    <i class="bx bx-trash"></i>
                                </button>
                            </div>
                        </div>
                        <div class="card-cliente-body">
                            <h3><i class="bx bx-user"></i> ${item.nombre_cliente}</h3>
                            <p class="vehiculo-sub"><i class="bx bx-car"></i> ${item.marca} ${item.modelo} - ${item.anio} (${item.color || 'S/D'})</p>
                            <div class="info-meta">
                                <span><strong>Notas:</strong> ${item.notas_mecanico || 'Sin observaciones'}</span>
                                <span><strong>Inicio:</strong> ${item.fecha_inicio ? new Date(item.fecha_inicio).toLocaleDateString('es-AR') : 'Sin fecha'}</span>
                                <span><strong>Pago:</strong> ${item.metodo_pago || 'Efectivo'} (${item.estado_pago || 'Pendiente'})</span>
                            </div>
                        </div>
                        <div class="card-cliente-footer">
                            <span class="mecanico-tag"><i class="bx bx-wrench"></i> Mecánico: ${item.nombre_mecanico}</span>
                            <span class="monto-total">$ ${parseFloat(item.total).toLocaleString('es-AR')}</span>
                        </div>
                    `;

                    // Baja de orden (con restauración de stock en backend)
                    card.querySelector(".btn-eliminar-orden")?.addEventListener("click", (ev) => {
                        ev.stopPropagation();
                        if (!mecanicoSesion) return verificarSesionMecanico();
                        if (parseInt(item.id_mecanico) !== parseInt(mecanicoSesion.id_mecanico)) {
                            alert("Acceso rechazado: solo el mecánico creador puede eliminar esta orden.");
                            return;
                        }
                        if (confirm(`¿Seguro que deseás eliminar la orden #${item.id_orden} (${item.patente})? Se restaurará el stock de los repuestos utilizados.`)) {
                            fetch("api/eliminar_orden.php", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id_orden: item.id_orden })
                            })
                            .then(r => r.json())
                            .then(resp => {
                                if (resp.status === "ok") {
                                    cargarOrdenesPrincipal();
                                } else {
                                    alert(resp.mensaje);
                                }
                            });
                        }
                    });

                    // Apertura de orden para edición
                    card.addEventListener("click", () => {
                        if (!mecanicoSesion) return verificarSesionMecanico();
                        if (parseInt(item.id_mecanico) !== parseInt(mecanicoSesion.id_mecanico)) {
                            alert("Acceso rechazado: solo el creador de la orden puede entrar a modificarla.");
                            return;
                        }
                        window.location.href = `detalle.html?id=${item.id_orden}`;
                    });

                    contenedorCards.appendChild(card);
                });
            })
            .catch(err => console.error("Error al cargar órdenes:", err));
    }

    // ------------------------------------------------------------------------
    // MÓDULO ABM DE CATÁLOGOS
    // ------------------------------------------------------------------------
    function cargarTablaCatalogo(entidad) {
        fetch(`api/catalogos.php?entidad=${entidad}`)
            .then(res => res.json())
            .then(lista => {
                datosCatalogoActual = Array.isArray(lista) ? lista : [];
                const thead = document.getElementById("theadCatalogo");
                const tbody = document.getElementById("tbodyCatalogo");
                if (!thead || !tbody) return;

                let columnas = "";
                let filas = "";

                if (entidad === "clientes") {
                    columnas = `<tr><th style="padding:10px;">ID</th><th>Nombre y Apellido</th><th>DNI</th><th>Teléfono</th><th>Email</th><th style="text-align:center;">Acciones</th></tr>`;
                    filas = datosCatalogoActual.map((c, idx) => `
                        <tr style="border-bottom:1px solid #eee;">
                            <td style="padding:10px;">${c.id_cliente}</td>
                            <td><strong>${c.nombre} ${c.apellido || ''}</strong></td>
                            <td>${c.dni}</td>
                            <td>${c.telefono}</td>
                            <td>${c.email || '-'}</td>
                            <td style="text-align:center;">
                                <button onclick="editarItemCatalogo(${idx})" style="background:#eef4ff; color:#2979ff; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-edit"></i></button>
                                <button onclick="eliminarItemCatalogo('${c.id_cliente}')" style="background:#fee2e2; color:#dc2626; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-trash"></i></button>
                            </td>
                        </tr>`).join("");
                } else if (entidad === "vehiculos") {
                    columnas = `<tr><th style="padding:10px;">Patente</th><th>Dueño</th><th>Marca / Modelo</th><th>Año</th><th>Color</th><th>Kilometraje</th><th style="text-align:center;">Acciones</th></tr>`;
                    filas = datosCatalogoActual.map((v, idx) => `
                        <tr style="border-bottom:1px solid #eee;">
                            <td style="padding:10px;"><strong>${v.patente}</strong></td>
                            <td>${v.nombre_cliente}</td>
                            <td>${v.marca} ${v.modelo}</td>
                            <td>${v.anio}</td>
                            <td>${v.color || '-'}</td>
                            <td>${v.kilometraje}</td>
                            <td style="text-align:center;">
                                <button onclick="editarItemCatalogo(${idx})" style="background:#eef4ff; color:#2979ff; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-edit"></i></button>
                                <button onclick="eliminarItemCatalogo('${v.patente}')" style="background:#fee2e2; color:#dc2626; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-trash"></i></button>
                            </td>
                        </tr>`).join("");
                } else if (entidad === "servicios") {
                    columnas = `<tr><th style="padding:10px;">ID</th><th>Servicio</th><th>Costo Base</th><th>Descripción</th><th style="text-align:center;">Acciones</th></tr>`;
                    filas = datosCatalogoActual.map((s, idx) => `
                        <tr style="border-bottom:1px solid #eee;">
                            <td style="padding:10px;">${s.id_servicio}</td>
                            <td><strong>${s.nombre}</strong></td>
                            <td>$ ${parseFloat(s.costo_base).toLocaleString('es-AR')}</td>
                            <td>${s.descripcion || '-'}</td>
                            <td style="text-align:center;">
                                <button onclick="editarItemCatalogo(${idx})" style="background:#eef4ff; color:#2979ff; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-edit"></i></button>
                                <button onclick="eliminarItemCatalogo('${s.id_servicio}')" style="background:#fee2e2; color:#dc2626; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-trash"></i></button>
                            </td>
                        </tr>`).join("");
                } else if (entidad === "repuestos") {
                    columnas = `<tr><th style="padding:10px;">ID</th><th>Repuesto</th><th>Proveedor</th><th>Precio</th><th>Stock</th><th style="text-align:center;">Acciones</th></tr>`;
                    filas = datosCatalogoActual.map((r, idx) => `
                        <tr style="border-bottom:1px solid #eee;">
                            <td style="padding:10px;">${r.id_repuesto}</td>
                            <td><strong>${r.nombre}</strong></td>
                            <td>${r.nombre_proveedor || 'Sin proveedor'}</td>
                            <td>$ ${parseFloat(r.precio).toLocaleString('es-AR')}</td>
                            <td><span style="font-weight:bold; color:${r.stock <= 3 ? '#dc2626' : '#16a34a'};">${r.stock} un.</span></td>
                            <td style="text-align:center;">
                                <button onclick="editarItemCatalogo(${idx})" style="background:#eef4ff; color:#2979ff; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-edit"></i></button>
                                <button onclick="eliminarItemCatalogo('${r.id_repuesto}')" style="background:#fee2e2; color:#dc2626; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-trash"></i></button>
                            </td>
                        </tr>`).join("");
                } else if (entidad === "proveedores") {
                    columnas = `<tr><th style="padding:10px;">ID</th><th>Empresa</th><th>Teléfono</th><th>Dirección</th><th>Email</th><th style="text-align:center;">Acciones</th></tr>`;
                    filas = datosCatalogoActual.map((p, idx) => `
                        <tr style="border-bottom:1px solid #eee;">
                            <td style="padding:10px;">${p.id_proveedor}</td>
                            <td><strong>${p.nombre_empresa}</strong></td>
                            <td>${p.telefono || '-'}</td>
                            <td>${p.direccion || '-'}</td>
                            <td>${p.email || '-'}</td>
                            <td style="text-align:center;">
                                <button onclick="editarItemCatalogo(${idx})" style="background:#eef4ff; color:#2979ff; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-edit"></i></button>
                                <button onclick="eliminarItemCatalogo('${p.id_proveedor}')" style="background:#fee2e2; color:#dc2626; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-trash"></i></button>
                            </td>
                        </tr>`).join("");
                } else if (entidad === "mecanicos") {
                    columnas = `<tr><th style="padding:10px;">ID</th><th>Mecánico</th><th>DNI</th><th>Especialidad</th><th>Usuario</th><th>Estado</th><th style="text-align:center;">Acciones</th></tr>`;
                    filas = datosCatalogoActual.map((m, idx) => `
                        <tr style="border-bottom:1px solid #eee;">
                            <td style="padding:10px;">${m.id_mecanico}</td>
                            <td><strong>${m.nombre} ${m.apellido}</strong></td>
                            <td>${m.dni}</td>
                            <td>${m.especialidad}</td>
                            <td>${m.usuario}</td>
                            <td>${parseInt(m.activo) === 1 ? '<span style="color:#16a34a;font-weight:bold;">Activo</span>' : '<span style="color:#dc2626;">Inactivo</span>'}</td>
                            <td style="text-align:center;">
                                <button onclick="editarItemCatalogo(${idx})" style="background:#eef4ff; color:#2979ff; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-edit"></i></button>
                                <button onclick="eliminarItemCatalogo('${m.id_mecanico}')" style="background:#fee2e2; color:#dc2626; border:none; padding:5px 8px; border-radius:4px; cursor:pointer;"><i class="bx bx-trash"></i></button>
                            </td>
                        </tr>`).join("");
                }

                thead.innerHTML = columnas;
                tbody.innerHTML = filas || `<tr><td colspan="7" style="padding:15px; text-align:center; color:#888;">No hay registros cargados.</td></tr>`;
            });
    }

    window.editarItemCatalogo = (idx) => {
        abrirModalCatalogo(entidadCatalogoActual, datosCatalogoActual[idx]);
    };

    window.eliminarItemCatalogo = (id) => {
        if (!confirm("¿Confirmás la eliminación de este registro?")) return;
        fetch(`api/catalogos.php?entidad=${entidadCatalogoActual}`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id })
        })
        .then(r => r.json())
        .then(resp => {
            if (resp.status === "ok") {
                if (resp.mensaje) alert(resp.mensaje);
                cargarTablaCatalogo(entidadCatalogoActual);
            } else {
                alert(resp.mensaje);
            }
        });
    };

    async function abrirModalCatalogo(entidad, item) {
        registroEditandoCatalogo = item;
        const modal = document.getElementById("modalCatalogo");
        const titulo = document.getElementById("modalCatalogoTitulo");
        const cont = document.getElementById("camposDinamicosCatalogo");
        titulo.textContent = (item ? "Editar " : "Nuevo ") + entidad.charAt(0).toUpperCase() + entidad.slice(1);

        const inp = (id, label, val = "", type = "text", readonly = false) => `
            <div style="margin-bottom:10px;">
                <label style="font-size:12px; font-weight:bold; color:#555;">${label}</label>
                <input type="${type}" id="${id}" value="${val ?? ''}" ${readonly ? 'readonly style="background:#eee;width:100%;padding:8px;border:1px solid #ccc;border-radius:4px;margin-top:3px;"' : 'style="width:100%;padding:8px;border:1px solid #ccc;border-radius:4px;margin-top:3px;"'}>
            </div>`;

        if (entidad === "clientes") {
            cont.innerHTML = inp("cat_nombre", "Nombre *", item?.nombre)
                + inp("cat_apellido", "Apellido", item?.apellido)
                + inp("cat_dni", "DNI *", item?.dni)
                + inp("cat_telefono", "Teléfono *", item?.telefono)
                + inp("cat_email", "Email", item?.email, "email");
        } else if (entidad === "vehiculos") {
            const clientes = await fetch("api/catalogos.php?entidad=clientes").then(r => r.json());
            const optsCli = clientes.map(c => `<option value="${c.id_cliente}" ${item?.id_cliente == c.id_cliente ? 'selected' : ''}>${c.nombre} ${c.apellido || ''} (DNI: ${c.dni})</option>`).join("");
            cont.innerHTML = inp("cat_patente", "Patente *", item?.patente, "text", !!item)
                + `<div style="margin-bottom:10px;"><label style="font-size:12px;font-weight:bold;color:#555;">Cliente Propietario *</label><select id="cat_id_cliente" style="width:100%;padding:8px;border:1px solid #ccc;border-radius:4px;margin-top:3px;">${optsCli}</select></div>`
                + inp("cat_marca", "Marca *", item?.marca)
                + inp("cat_modelo", "Modelo *", item?.modelo)
                + inp("cat_anio", "Año *", item?.anio || new Date().getFullYear(), "number")
                + inp("cat_color", "Color", item?.color)
                + inp("cat_km", "Kilometraje", item?.kilometraje || "0 Kms.");
        } else if (entidad === "servicios") {
            cont.innerHTML = inp("cat_nombre", "Nombre del Servicio *", item?.nombre)
                + inp("cat_costo", "Costo Base ($) *", item?.costo_base, "number")
                + inp("cat_desc", "Descripción", item?.descripcion);
        } else if (entidad === "repuestos") {
            const provs = await fetch("api/catalogos.php?entidad=proveedores").then(r => r.json());
            const optsProv = `<option value="0">Sin proveedor</option>` + provs.map(p => `<option value="${p.id_proveedor}" ${item?.id_proveedor == p.id_proveedor ? 'selected' : ''}>${p.nombre_empresa}</option>`).join("");
            cont.innerHTML = `<div style="margin-bottom:10px;"><label style="font-size:12px;font-weight:bold;color:#555;">Proveedor</label><select id="cat_id_prov" style="width:100%;padding:8px;border:1px solid #ccc;border-radius:4px;margin-top:3px;">${optsProv}</select></div>`
                + inp("cat_nombre", "Nombre del Repuesto *", item?.nombre)
                + inp("cat_precio", "Precio Unitario ($) *", item?.precio, "number")
                + inp("cat_stock", "Stock Disponible *", item?.stock ?? 0, "number");
        } else if (entidad === "proveedores") {
            cont.innerHTML = inp("cat_empresa", "Nombre de la Empresa *", item?.nombre_empresa)
                + inp("cat_telefono", "Teléfono", item?.telefono)
                + inp("cat_direccion", "Dirección", item?.direccion)
                + inp("cat_email", "Email", item?.email, "email");
        } else if (entidad === "mecanicos") {
            cont.innerHTML = inp("cat_nombre", "Nombre *", item?.nombre)
                + inp("cat_apellido", "Apellido *", item?.apellido)
                + inp("cat_dni", "DNI *", item?.dni)
                + inp("cat_esp", "Especialidad *", item?.especialidad)
                + inp("cat_telefono", "Teléfono", item?.telefono)
                + inp("cat_email", "Email", item?.email, "email")
                + inp("cat_usuario", "Usuario *", item?.usuario)
                + inp("cat_pass", item ? "Nueva Contraseña (dejar vacío para mantener)" : "Contraseña *", "", "password");
        }

        modal.style.display = "flex";
    }

    function guardarRegistroCatalogo() {
        let body = {};
        const item = registroEditandoCatalogo;

        if (entidadCatalogoActual === "clientes") {
            body = {
                id_cliente: item?.id_cliente || 0,
                nombre: document.getElementById("cat_nombre").value,
                apellido: document.getElementById("cat_apellido").value,
                dni: document.getElementById("cat_dni").value,
                telefono: document.getElementById("cat_telefono").value,
                email: document.getElementById("cat_email").value
            };
        } else if (entidadCatalogoActual === "vehiculos") {
            body = {
                es_edicion: !!item,
                patente: document.getElementById("cat_patente").value,
                id_cliente: document.getElementById("cat_id_cliente").value,
                marca: document.getElementById("cat_marca").value,
                modelo: document.getElementById("cat_modelo").value,
                anio: document.getElementById("cat_anio").value,
                color: document.getElementById("cat_color").value,
                kilometraje: document.getElementById("cat_km").value
            };
        } else if (entidadCatalogoActual === "servicios") {
            body = {
                id_servicio: item?.id_servicio || 0,
                nombre: document.getElementById("cat_nombre").value,
                costo_base: document.getElementById("cat_costo").value,
                descripcion: document.getElementById("cat_desc").value
            };
        } else if (entidadCatalogoActual === "repuestos") {
            body = {
                id_repuesto: item?.id_repuesto || 0,
                id_proveedor: document.getElementById("cat_id_prov").value,
                nombre: document.getElementById("cat_nombre").value,
                precio: document.getElementById("cat_precio").value,
                stock: document.getElementById("cat_stock").value
            };
        } else if (entidadCatalogoActual === "proveedores") {
            body = {
                id_proveedor: item?.id_proveedor || 0,
                nombre_empresa: document.getElementById("cat_empresa").value,
                telefono: document.getElementById("cat_telefono").value,
                direccion: document.getElementById("cat_direccion").value,
                email: document.getElementById("cat_email").value
            };
        } else if (entidadCatalogoActual === "mecanicos") {
            body = {
                id_mecanico: item?.id_mecanico || 0,
                nombre: document.getElementById("cat_nombre").value,
                apellido: document.getElementById("cat_apellido").value,
                dni: document.getElementById("cat_dni").value,
                especialidad: document.getElementById("cat_esp").value,
                telefono: document.getElementById("cat_telefono").value,
                email: document.getElementById("cat_email").value,
                usuario: document.getElementById("cat_usuario").value,
                password: document.getElementById("cat_pass").value
            };
        }

        fetch(`api/catalogos.php?entidad=${entidadCatalogoActual}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        })
        .then(r => r.json())
        .then(resp => {
            if (resp.status === "ok") {
                document.getElementById("modalCatalogo").style.display = "none";
                cargarTablaCatalogo(entidadCatalogoActual);
            } else {
                alert(resp.mensaje);
            }
        });
    }

    // ------------------------------------------------------------------------
    // MÓDULO DE REPORTES CON FILTROS Y TOTALES
    // ------------------------------------------------------------------------
    function ejecutarFiltroReporte() {
        const fDesde = document.getElementById("repFechaDesde")?.value || "";
        const fHasta = document.getElementById("repFechaHasta")?.value || "";
        const estado = document.getElementById("repFiltroEstado")?.value || "Todos";
        const texto  = (document.getElementById("repFiltroTexto")?.value || "").toLowerCase().trim();

        const params = new URLSearchParams();
        if (fDesde) params.append("fecha_desde", fDesde);
        if (fHasta) params.append("fecha_hasta", fHasta);
        if (estado !== "Todos") params.append("estado", estado);

        fetch(`api/obtener_ordenes.php?${params.toString()}`)
            .then(r => r.json())
            .then(lista => {
                if (!Array.isArray(lista)) return;
                datosReporteActual = lista.filter(o => {
                    if (!texto) return true;
                    return o.patente.toLowerCase().includes(texto) || o.nombre_cliente.toLowerCase().includes(texto);
                });

                const tbody = document.getElementById("tbodyReporte");
                let sumaTotal = 0;

                tbody.innerHTML = datosReporteActual.map(o => {
                    const tot = parseFloat(o.total) || 0;
                    if (o.estado !== "Cancelado") sumaTotal += tot;
                    return `
                        <tr style="border-bottom: 1px solid #eee;">
                            <td style="padding: 9px;">#${String(o.id_orden).padStart(4, "0")}</td>
                            <td style="padding: 9px;">${o.fecha_inicio ? new Date(o.fecha_inicio).toLocaleDateString('es-AR') : '-'}</td>
                            <td style="padding: 9px;"><strong>${o.patente}</strong></td>
                            <td style="padding: 9px;">${o.nombre_cliente}</td>
                            <td style="padding: 9px;">${o.nombre_mecanico}</td>
                            <td style="padding: 9px;">${o.estado}</td>
                            <td style="padding: 9px;">${o.metodo_pago} (${o.estado_pago})</td>
                            <td style="padding: 9px; text-align: right; font-weight: bold;">$ ${tot.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
                        </tr>`;
                }).join("") || `<tr><td colspan="8" style="padding:15px; text-align:center; color:#888;">No se encontraron órdenes con los filtros aplicados.</td></tr>`;

                const neto = sumaTotal / 1.21;
                const iva  = sumaTotal - neto;

                document.getElementById("repTotalCantidad").textContent = datosReporteActual.length;
                document.getElementById("repTotalNeto").textContent = "$ " + neto.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                document.getElementById("repTotalIva").textContent = "$ " + iva.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                document.getElementById("repTotalFacturado").textContent = "$ " + sumaTotal.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            });
    }

    function imprimirReportePDF() {
        const filas = datosReporteActual.map(o => `
            <tr>
                <td>#${String(o.id_orden).padStart(4, "0")}</td>
                <td>${o.fecha_inicio ? new Date(o.fecha_inicio).toLocaleDateString('es-AR') : '-'}</td>
                <td>${o.patente}</td>
                <td>${o.nombre_cliente}</td>
                <td>${o.estado}</td>
                <td style="text-align:right;">$ ${(parseFloat(o.total) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
            </tr>`).join("");

        const v = window.open("", "_blank", "width=850,height=700");
        v.document.write(`
            <html><head><title>Reporte Taller Mecánico</title>
            <style>body{font-family:Arial;padding:20px;font-size:12px;} table{width:100%;border-collapse:collapse;margin-top:15px;} th,td{border:1px solid #ccc;padding:7px;} th{background:#f0f4f8;}</style>
            </head><body>
            <h2>Reporte de Órdenes de Trabajo - Taller Mecánico</h2>
            <p><strong>Fecha de emisión:</strong> ${new Date().toLocaleDateString('es-AR')} | <strong>Total Facturado (válido):</strong> ${document.getElementById("repTotalFacturado").textContent}</p>
            <table><thead><tr><th>Orden</th><th>Fecha</th><th>Patente</th><th>Cliente</th><th>Estado</th><th>Total</th></tr></thead><tbody>${filas}</tbody></table>
            <script>window.onload=()=>{window.print();}<\/script>
            </body></html>`);
        v.document.close();
    }

    // ========================================================================
    // 3. DETALLE DE LA ORDEN (detalle.html)
    // ========================================================================
    const ESTADOS_ORDEN = [
        "Ingresado",
        "En Arreglo",
        "Esperando Repuesto",
        "Listo para Entregar",
        "Entregado",
        "Cancelado"
    ];
    let estadoActualOrden = "En Arreglo";
    let serviciosOrden = [];
    let repuestosOrden = [];
    let listaProveedores = [];
    let catalogoClientes = [];
    let catalogoVehiculos = [];
    let catalogoServicios = [];
    let catalogoRepuestos = [];
    let fotosVehiculo = [];

    function actualizarBotonEstado(nuevoEstado) {
        estadoActualOrden = ESTADOS_ORDEN.includes(nuevoEstado) ? nuevoEstado : "En Arreglo";
        const btnEstado = document.getElementById("btnEstadoOrden");
        if (!btnEstado) return;

        btnEstado.textContent = estadoActualOrden;
        btnEstado.className = "tag-badge";

        if (estadoActualOrden === "En Arreglo" || estadoActualOrden === "Ingresado") {
            btnEstado.classList.add("tag-pendiente");
        } else if (estadoActualOrden === "Listo para Entregar" || estadoActualOrden === "Entregado") {
            btnEstado.classList.add("tag-listo");
        } else {
            btnEstado.classList.add("tag-espera");
        }
    }

    if (esDetallePage) {
        const urlParams = new URLSearchParams(window.location.search);
        const idOrden = parseInt(urlParams.get("id")) || 0;

        document.getElementById("btnEstadoOrden")?.addEventListener("click", () => {
            const idx = ESTADOS_ORDEN.indexOf(estadoActualOrden);
            actualizarBotonEstado(ESTADOS_ORDEN[(idx + 1) % ESTADOS_ORDEN.length]);
        });

        // Selector de Cliente existente vs Nuevo Cliente
        document.getElementById("selectClienteOrden")?.addEventListener("change", (e) => {
            const idCli = parseInt(e.target.value) || 0;
            const boxNuevo = document.getElementById("boxNuevoCliente");
            if (idCli > 0) {
                boxNuevo.style.display = "none";
                const veh = catalogoVehiculos.find(v => parseInt(v.id_cliente) === idCli);
                if (veh && !document.getElementById("inputPatente").value) {
                    document.getElementById("inputPatente").value = veh.patente;
                    document.getElementById("inputMarca").value = veh.marca;
                    document.getElementById("inputModelo").value = veh.modelo;
                    document.getElementById("inputAnio").value = veh.anio;
                    document.getElementById("inputColor").value = veh.color || "";
                }
            } else {
                boxNuevo.style.display = "flex";
            }
        });

        // Autocompletar vehículo si se escribe una patente existente
        document.getElementById("inputPatente")?.addEventListener("blur", (e) => {
            const pat = e.target.value.toUpperCase().trim();
            const veh = catalogoVehiculos.find(v => v.patente === pat);
            if (veh) {
                document.getElementById("inputMarca").value = veh.marca;
                document.getElementById("inputModelo").value = veh.modelo;
                document.getElementById("inputAnio").value = veh.anio;
                document.getElementById("inputColor").value = veh.color || "";
                document.getElementById("selectClienteOrden").value = veh.id_cliente;
                document.getElementById("boxNuevoCliente").style.display = "none";
            }
        });

        // Pestañas
        const tabs = document.querySelectorAll(".tabs-nav .tab-item");
        const tabContents = document.querySelectorAll(".tab-content");
        tabs.forEach(tab => {
            tab.addEventListener("click", (e) => {
                e.preventDefault();
                const targetTabId = tab.getAttribute("data-tab");
                tabs.forEach(t => t.classList.remove("active"));
                tab.classList.add("active");
                tabContents.forEach(content => content.classList.toggle("active", content.id === targetTabId));
            });
        });

        // Modal Agregar Servicio / Repuesto desde Catálogo
        const modalItem = document.getElementById("modalAgregarItem");
        const selectTipo = document.getElementById("selectTipoItem");
        const camposServ = document.getElementById("camposServicio");
        const camposRep = document.getElementById("camposRepuesto");

        document.getElementById("btnAbrirModalItem")?.addEventListener("click", () => {
            const inputRapido = document.getElementById("inputItemRapido");
            const texto = inputRapido ? inputRapido.value.trim() : "";
            if (texto) {
                document.getElementById("servNombre").value = texto;
                document.getElementById("repNombre").value = texto;
                inputRapido.value = "";
            }
            modalItem.style.display = "flex";
        });

        document.getElementById("linkAbrirModalItem")?.addEventListener("click", () => {
            modalItem.style.display = "flex";
        });

        document.getElementById("btnCerrarModalItem")?.addEventListener("click", () => {
            modalItem.style.display = "none";
        });

        selectTipo?.addEventListener("change", (e) => {
            const esRepuesto = e.target.value === "repuesto";
            camposServ.style.display = esRepuesto ? "none" : "block";
            camposRep.style.display = esRepuesto ? "block" : "none";
        });

        // Autocompletar campos al elegir un Servicio del catálogo
        document.getElementById("selectCatalogoServicio")?.addEventListener("change", (e) => {
            const idS = parseInt(e.target.value) || 0;
            const s = catalogoServicios.find(item => parseInt(item.id_servicio) === idS);
            if (s) {
                document.getElementById("servNombre").value = s.nombre;
                document.getElementById("servCostoBase").value = s.costo_base;
                document.getElementById("servDescripcion").value = s.descripcion || "";
            } else {
                document.getElementById("servNombre").value = "";
                document.getElementById("servCostoBase").value = "";
                document.getElementById("servDescripcion").value = "";
            }
        });

        // Autocompletar campos al elegir un Repuesto del catálogo
        document.getElementById("selectCatalogoRepuesto")?.addEventListener("change", (e) => {
            const idR = parseInt(e.target.value) || 0;
            const r = catalogoRepuestos.find(item => parseInt(item.id_repuesto) === idR);
            if (r) {
                document.getElementById("repProveedor").value = r.id_proveedor || "";
                document.getElementById("repNombre").value = r.nombre;
                document.getElementById("repPrecio").value = r.precio;
                document.getElementById("repStock").value = r.stock;
            } else {
                document.getElementById("repProveedor").value = "";
                document.getElementById("repNombre").value = "";
                document.getElementById("repPrecio").value = "";
                document.getElementById("repStock").value = "";
            }
        });

        // Agregar ítem seleccionado a la orden
        document.getElementById("formAgregarItem")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const tipo = selectTipo.value;

            if (tipo === "servicio") {
                const id_servicio = parseInt(document.getElementById("selectCatalogoServicio").value) || 0;
                const nombre = document.getElementById("servNombre").value.trim();
                const costo_base = parseFloat(document.getElementById("servCostoBase").value) || 0;
                const cantidad = Math.max(1, parseInt(document.getElementById("servCantidad").value) || 1);
                const descripcion = document.getElementById("servDescripcion").value.trim();

                if (!nombre) return alert("Seleccione o ingrese el nombre del servicio.");

                serviciosOrden.push({ id_servicio, nombre, costo_base, cantidad, descripcion });
                document.getElementById("selectCatalogoServicio").value = "0";
                document.getElementById("servNombre").value = "";
                document.getElementById("servCostoBase").value = "";
                document.getElementById("servCantidad").value = "1";
                document.getElementById("servDescripcion").value = "";
            } else {
                const id_repuesto = parseInt(document.getElementById("selectCatalogoRepuesto").value) || 0;
                const selectProv = document.getElementById("repProveedor");
                const id_proveedor = parseInt(selectProv.value) || 0;
                const nombre_proveedor = selectProv.options[selectProv.selectedIndex]?.text || "Sin proveedor";
                const nombre = document.getElementById("repNombre").value.trim();
                const precio = parseFloat(document.getElementById("repPrecio").value) || 0;
                const stock = parseInt(document.getElementById("repStock").value) || 0;
                const cantidad = Math.max(1, parseInt(document.getElementById("repCantidad").value) || 1);

                if (!nombre) return alert("Seleccione o ingrese el nombre del repuesto.");
                if (id_repuesto > 0 && cantidad > stock) {
                    return alert(`Stock insuficiente para ${nombre}. Disponible: ${stock} unidades.`);
                }

                repuestosOrden.push({ id_repuesto, id_proveedor, nombre_proveedor, nombre, precio, stock, cantidad });
                document.getElementById("selectCatalogoRepuesto").value = "0";
                document.getElementById("repNombre").value = "";
                document.getElementById("repPrecio").value = "";
                document.getElementById("repStock").value = "";
                document.getElementById("repCantidad").value = "1";
            }

            renderizarTablasItems();
            modalItem.style.display = "none";
        });

        cargarDatosOrden(idOrden);

        document.getElementById("inputCombustible")?.addEventListener("input", (e) => actualizarVisualCombustible(e.target.value));
        document.getElementById("inputManoObra")?.addEventListener("input", () => calcularTotal());

        // Subida de fotos
        const dropzoneFotos = document.getElementById("dropzoneFotos");
        const inputSubirFotos = document.getElementById("inputSubirFotos");
        dropzoneFotos?.addEventListener("click", () => inputSubirFotos?.click());
        dropzoneFotos?.addEventListener("dragover", (e) => { e.preventDefault(); dropzoneFotos.style.borderColor = "#2979ff"; });
        dropzoneFotos?.addEventListener("dragleave", () => { dropzoneFotos.style.borderColor = "#ccc"; });
        dropzoneFotos?.addEventListener("drop", (e) => {
            e.preventDefault();
            dropzoneFotos.style.borderColor = "#ccc";
            if (e.dataTransfer.files.length > 0) subirArchivosFotos(e.dataTransfer.files);
        });
        inputSubirFotos?.addEventListener("change", (e) => {
            if (e.target.files.length > 0) {
                subirArchivosFotos(e.target.files);
                e.target.value = "";
            }
        });

        const selectMetodoPago = document.getElementById("selectMetodoPago");
        const grupoCuotas = document.getElementById("grupoCuotas");
        selectMetodoPago?.addEventListener("change", () => {
            grupoCuotas.style.display = selectMetodoPago.value === "Tarjeta de Crédito" ? "block" : "none";
        });

        document.getElementById("btnImprimirFactura")?.addEventListener("click", () => generarFacturaPDF(idOrden));
        esDetallePage.addEventListener("click", (e) => {
            e.preventDefault();
            guardarCambiosBD(idOrden);
        });
    }

    function poblarSelectoresCatalogos(data) {
        listaProveedores  = data.proveedores || [];
        catalogoClientes  = data.clientes || [];
        catalogoVehiculos = data.vehiculos || [];
        catalogoServicios = data.catalogo_servicios || [];
        catalogoRepuestos = data.catalogo_repuestos || [];

        const selCli = document.getElementById("selectClienteOrden");
        if (selCli) {
            selCli.innerHTML = '<option value="0">+ Registrar nuevo cliente...</option>';
            catalogoClientes.forEach(c => {
                selCli.innerHTML += `<option value="${c.id_cliente}">${c.nombre} ${c.apellido || ''} (DNI: ${c.dni})</option>`;
            });
        }

        const selectProv = document.getElementById("repProveedor");
        if (selectProv) {
            selectProv.innerHTML = '<option value="">Seleccione un proveedor...</option>';
            listaProveedores.forEach(p => {
                selectProv.innerHTML += `<option value="${p.id_proveedor}">${p.nombre}</option>`;
            });
        }

        const selServ = document.getElementById("selectCatalogoServicio");
        if (selServ) {
            selServ.innerHTML = '<option value="0">+ Crear servicio nuevo en catálogo...</option>';
            catalogoServicios.forEach(s => {
                selServ.innerHTML += `<option value="${s.id_servicio}">${s.nombre} ($${parseFloat(s.costo_base).toLocaleString('es-AR')})</option>`;
            });
        }

        const selRep = document.getElementById("selectCatalogoRepuesto");
        if (selRep) {
            selRep.innerHTML = '<option value="0">+ Crear repuesto nuevo en catálogo...</option>';
            catalogoRepuestos.forEach(r => {
                selRep.innerHTML += `<option value="${r.id_repuesto}">${r.nombre} - Stock: ${r.stock} ($${parseFloat(r.precio).toLocaleString('es-AR')})</option>`;
            });
        }
    }

    function subirArchivosFotos(archivos) {
        const formData = new FormData();
        formData.append("patente", document.getElementById("inputPatente")?.value || "vehiculo");
        for (let i = 0; i < archivos.length; i++) formData.append("fotos[]", archivos[i]);

        fetch("api/subir_fotos.php", { method: "POST", body: formData })
            .then(res => res.json())
            .then(data => {
                if (data.status === "ok" && Array.isArray(data.rutas)) {
                    fotosVehiculo = fotosVehiculo.concat(data.rutas);
                    renderizarGaleriaFotos();
                } else {
                    alert("No se pudieron subir las fotos: " + (data.mensaje || "Error desconocido"));
                }
            });
    }

    function renderizarGaleriaFotos() {
        const galeria = document.getElementById("galeriaFotos");
        if (!galeria) return;
        galeria.innerHTML = fotosVehiculo.map((ruta, index) => `
            <div style="position: relative; border-radius: 6px; overflow: hidden; border: 1px solid #ddd; height: 110px; background: #f4f4f4;">
                <img src="${ruta}" alt="Foto vehículo" style="width: 100%; height: 100%; object-fit: cover; cursor: pointer;" onclick="window.open('${ruta}', '_blank')">
                <button type="button" onclick="eliminarFoto(${index})" style="position: absolute; top: 4px; right: 4px; background: rgba(231, 76, 60, 0.9); color: white; border: none; border-radius: 50%; width: 22px; height: 22px; cursor: pointer; font-weight: bold;">&times;</button>
            </div>`).join("");
    }

    window.eliminarFoto = (index) => {
        fotosVehiculo.splice(index, 1);
        renderizarGaleriaFotos();
    };

    function renderizarTablasItems() {
        const contServ = document.getElementById("contenedorServicios");
        const contRep = document.getElementById("contenedorRepuestos");

        if (contServ) {
            contServ.innerHTML = serviciosOrden.length === 0
                ? `<div style="padding: 8px; color: #999;">Sin servicios cargados...</div>`
                : serviciosOrden.map((s, index) => {
                    const cant = parseInt(s.cantidad) || 1;
                    const sub = (parseFloat(s.costo_base) || 0) * cant;
                    return `
                        <div class="tabla-fila" style="display: grid; grid-template-columns: 2fr 2.5fr 0.8fr 1.4fr 40px; align-items: center; padding: 8px; border-bottom: 1px solid #eee;">
                            <span><strong>${s.nombre}</strong></span>
                            <span>${s.descripcion || '-'}</span>
                            <span>${cant}</span>
                            <span>$${sub.toLocaleString('es-AR')}</span>
                            <span style="text-align:center;"><i class="bx bx-minus-circle icon-delete" style="cursor: pointer; color: #e74c3c;" onclick="eliminarServicio(${index})"></i></span>
                        </div>`;
                }).join("");
        }

        if (contRep) {
            contRep.innerHTML = repuestosOrden.length === 0
                ? `<div style="padding: 8px; color: #999;">Sin repuestos cargados...</div>`
                : repuestosOrden.map((r, index) => {
                    const cant = parseInt(r.cantidad) || 1;
                    const sub = (parseFloat(r.precio) || 0) * cant;
                    return `
                        <div class="tabla-fila" style="display: grid; grid-template-columns: 2fr 1.8fr 0.8fr 1.4fr 40px; align-items: center; padding: 8px; border-bottom: 1px solid #eee;">
                            <span><strong>${r.nombre}</strong></span>
                            <span>${r.nombre_proveedor || 'S/D'}</span>
                            <span>${cant}</span>
                            <span>$${sub.toLocaleString('es-AR')}</span>
                            <span style="text-align:center;"><i class="bx bx-minus-circle icon-delete" style="cursor: pointer; color: #e74c3c;" onclick="eliminarRepuesto(${index})"></i></span>
                        </div>`;
                }).join("");
        }

        calcularTotal();
    }

    window.eliminarServicio = (index) => {
        serviciosOrden.splice(index, 1);
        renderizarTablasItems();
    };

    window.eliminarRepuesto = (index) => {
        repuestosOrden.splice(index, 1);
        renderizarTablasItems();
    };

    function cargarDatosOrden(id) {
        fetch(`api/obtener_ordenes.php?id=${id}`)
            .then(res => res.json())
            .then(data => {
                if (data.error) return alert(data.error);

                poblarSelectoresCatalogos(data);

                if (id === 0 || !data.orden) {
                    prepararOrdenNueva();
                    return;
                }

                const o = data.orden;

                if (!mecanicoSesion || !mecanicoSesion.id_mecanico) {
                    verificarSesionMecanico();
                    return;
                }

                if (parseInt(o.id_mecanico) !== parseInt(mecanicoSesion.id_mecanico)) {
                    alert("Acceso rechazado: solo el creador de la orden puede entrar a modificarla.");
                    window.location.href = "index.html";
                    return;
                }

                actualizarBotonEstado(o.estado || "En Arreglo");

                document.getElementById("selectClienteOrden").value = o.id_cliente || "0";
                document.getElementById("boxNuevoCliente").style.display = parseInt(o.id_cliente) > 0 ? "none" : "flex";
                document.getElementById("inputCliente").value = o.nombre_cliente || "";
                document.getElementById("inputDniCliente").value = o.dni_cliente || "";

                document.getElementById("txtNotasInternas").value = o.problema || "";
                document.getElementById("inputPatente").value = o.patente || "";
                document.getElementById("inputMarca").value = o.marca || "";
                document.getElementById("inputModelo").value = o.modelo || "";
                document.getElementById("inputAnio").value = o.anio || "";
                document.getElementById("inputColor").value = o.color || "";

                const kmRaw = String(o.kilometraje || "").trim();
                document.getElementById("inputKilometros").value = parseFloat(kmRaw) || "";
                document.getElementById("selectUnidadKm").value = kmRaw.includes("Mi.") ? "Mi." : "Kms.";

                actualizarVisualCombustible(o.nivel_combustible || 0);

                document.getElementById("txtInventarioVehiculo").value = o.inventario_vehiculo || "";
                document.getElementById("txtEstadoRecepcion").value = o.estado_recepcion || "";

                if (o.fecha_inicio) {
                    const partsIni = o.fecha_inicio.split(" ");
                    document.getElementById("inputFechaInicio").value = partsIni[0];
                    document.getElementById("inputHoraInicio").value = partsIni[1] ? partsIni[1].substring(0, 5) : "";
                }
                if (o.fecha_fin) {
                    const partsFin = o.fecha_fin.split(" ");
                    document.getElementById("inputFechaFin").value = partsFin[0];
                    document.getElementById("inputHoraFin").value = partsFin[1] ? partsFin[1].substring(0, 5) : "";
                }

                // Cargar método de pago, cuotas y estado de pago guardados en BD
                document.getElementById("selectMetodoPago").value = o.metodo_pago || "Efectivo";
                document.getElementById("selectCuotas").value = o.cuotas || "1";
                document.getElementById("grupoCuotas").style.display = (o.metodo_pago === "Tarjeta de Crédito") ? "block" : "none";
                document.getElementById("selectEstadoPago").value = o.estado_pago || "Pendiente";

                serviciosOrden = data.servicios || [];
                repuestosOrden = data.repuestos || [];
                renderizarTablasItems();

                document.getElementById("inputManoObra").value = parseFloat(o.mano_obra) || 0;
                calcularTotal();

                fotosVehiculo = o.fotos ? o.fotos.split(",").map(f => f.trim()).filter(f => f !== "") : [];
                renderizarGaleriaFotos();
            })
            .catch(err => console.error("Error al cargar detalle:", err));
    }

    function prepararOrdenNueva() {
        const hoy = new Date().toISOString().split("T")[0];
        const hora = new Date().toTimeString().split(" ")[0].substring(0, 5);

        actualizarBotonEstado("En Arreglo");
        serviciosOrden = [];
        repuestosOrden = [];
        fotosVehiculo = [];
        renderizarGaleriaFotos();
        renderizarTablasItems();

        document.getElementById("selectClienteOrden").value = "0";
        document.getElementById("boxNuevoCliente").style.display = "flex";
        document.getElementById("inputCliente").value = "";
        document.getElementById("inputDniCliente").value = "";
        document.getElementById("inputFechaInicio").value = hoy;
        document.getElementById("inputHoraInicio").value = hora;
        document.getElementById("txtNotasInternas").value = "";
        document.getElementById("inputPatente").value = "";
        document.getElementById("inputMarca").value = "";
        document.getElementById("inputModelo").value = "";
        document.getElementById("inputAnio").value = new Date().getFullYear();
        document.getElementById("inputColor").value = "";
        document.getElementById("inputKilometros").value = "";
        document.getElementById("selectUnidadKm").value = "Kms.";
        actualizarVisualCombustible(50);
        document.getElementById("txtInventarioVehiculo").value = "";
        document.getElementById("txtEstadoRecepcion").value = "";
        document.getElementById("inputManoObra").value = 0;
        document.getElementById("txtTotal").textContent = "$ 0";
        document.getElementById("selectMetodoPago").value = "Efectivo";
        document.getElementById("selectCuotas").value = "1";
        document.getElementById("grupoCuotas").style.display = "none";
        document.getElementById("selectEstadoPago").value = "Pendiente";
    }

    function calcularTotal() {
        const mo = parseFloat(document.getElementById("inputManoObra")?.value) || 0;
        const totalServicios = serviciosOrden.reduce((acc, s) => acc + ((parseFloat(s.costo_base) || 0) * (parseInt(s.cantidad) || 1)), 0);
        const totalRepuestos = repuestosOrden.reduce((acc, r) => acc + ((parseFloat(r.precio) || 0) * (parseInt(r.cantidad) || 1)), 0);

        const subtotal = mo + totalServicios + totalRepuestos;
        const tot = subtotal * 1.21;

        const txtTot = document.getElementById("txtTotal");
        if (txtTot) txtTot.textContent = "$ " + tot.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
        return Math.round(tot * 100) / 100;
    }

    function actualizarVisualCombustible(valor) {
        const pct = Math.max(0, Math.min(100, parseInt(valor) || 0));
        const inputComb = document.getElementById("inputCombustible");
        const txtComb = document.getElementById("txtCombustiblePorcentaje");
        const segmentos = document.querySelectorAll("#barraSegmentosCombustible .seg");

        if (inputComb) inputComb.value = pct;
        if (txtComb) txtComb.textContent = `${pct}%`;

        segmentos.forEach((seg, index) => {
            const inicioSeg = index * 10;
            const finSeg = (index + 1) * 10;
            if (pct >= finSeg) {
                seg.style.background = "#00b894";
            } else if (pct <= inicioSeg) {
                seg.style.background = "#ffffff";
            } else {
                const rellenoParcial = ((pct - inicioSeg) / 10) * 100;
                seg.style.background = `linear-gradient(to right, #00b894 ${rellenoParcial}%, #ffffff ${rellenoParcial}%)`;
            }
        });
    }

    function guardarCambiosBD(idOrden) {
        if (!mecanicoSesion || !mecanicoSesion.id_mecanico) {
            alert("Debe iniciar sesión como mecánico para guardar la orden.");
            verificarSesionMecanico();
            return;
        }

        const total = calcularTotal();
        const id_cliente = parseInt(document.getElementById("selectClienteOrden")?.value) || 0;
        const nombre_cliente = document.getElementById("inputCliente")?.value.trim() || "";
        const dni_cliente = document.getElementById("inputDniCliente")?.value.trim() || "";

        const fIni = document.getElementById("inputFechaInicio")?.value;
        const hIni = document.getElementById("inputHoraInicio")?.value;
        const fFin = document.getElementById("inputFechaFin")?.value;
        const hFin = document.getElementById("inputHoraFin")?.value;
        const kmValor = document.getElementById("inputKilometros")?.value || "0";
        const kmUnidad = document.getElementById("selectUnidadKm")?.value || "Kms.";

        const fechaInicioFull = (fIni && hIni) ? `${fIni} ${hIni}:00` : (fIni ? `${fIni} 00:00:00` : null);
        const fechaFinFull = (fFin && hFin) ? `${fFin} ${hFin}:00` : (fFin ? `${fFin} 00:00:00` : null);

        const payload = {
            id_orden: idOrden,
            estado: estadoActualOrden,
            id_cliente,
            nombre_cliente,
            dni_cliente,
            problema: document.getElementById("txtNotasInternas")?.value || "",
            patente: document.getElementById("inputPatente")?.value || "",
            marca: document.getElementById("inputMarca")?.value || "",
            modelo: document.getElementById("inputModelo")?.value || "",
            anio: document.getElementById("inputAnio")?.value || 0,
            color: document.getElementById("inputColor")?.value || "",
            kilometraje: `${kmValor} ${kmUnidad}`,
            combustible: document.getElementById("inputCombustible")?.value || 0,
            fotos: fotosVehiculo.join(","),
            estado_recepcion: document.getElementById("txtEstadoRecepcion")?.value || "",
            inventario: document.getElementById("txtInventarioVehiculo")?.value || "",
            id_mecanico: mecanicoSesion.id_mecanico,
            servicios: serviciosOrden,
            repuestos: repuestosOrden,
            mano_obra: parseFloat(document.getElementById("inputManoObra")?.value) || 0,
            metodo_pago: document.getElementById("selectMetodoPago")?.value || "Efectivo",
            cuotas: parseInt(document.getElementById("selectCuotas")?.value) || 1,
            estado_pago: document.getElementById("selectEstadoPago")?.value || "Pendiente",
            total: total,
            fecha_inicio: fechaInicioFull,
            fecha_fin: fechaFinFull
        };

        if ((id_cliente <= 0 && !nombre_cliente) || !payload.patente) {
            alert("Por favor seleccione o ingrese un cliente y la patente del vehículo.");
            return;
        }

        fetch("api/agregar_orden.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(res => {
            if (res.status === "ok") {
                alert("¡Orden guardada con éxito en la Base de Datos!");
                window.location.href = "index.html";
            } else {
                alert("Error al guardar: " + res.mensaje);
            }
        })
        .catch(err => console.error("Error al guardar:", err));
    }

    function generarFacturaPDF(idOrden) {
        const escapar = (texto) => String(texto || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

        const formatearMoneda = (num) => "$ " + (parseFloat(num) || 0).toLocaleString("es-AR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

        const numeroOrden = idOrden > 0 ? `#${String(idOrden).padStart(5, "0")}` : "BORRADOR";
        const fechaEmision = new Date().toLocaleDateString("es-AR");
        const fIni = document.getElementById("inputFechaInicio")?.value || "-";
        const hIni = document.getElementById("inputHoraInicio")?.value || "";
        const fFin = document.getElementById("inputFechaFin")?.value || "En proceso";
        const hFin = document.getElementById("inputHoraFin")?.value || "";
        const mecanicoNombre = (mecanicoSesion?.nombre && mecanicoSesion?.apellido)
            ? `${mecanicoSesion.nombre} ${mecanicoSesion.apellido}`
            : (mecanicoSesion?.usuario || "Sin asignar");

        const selCli = document.getElementById("selectClienteOrden");
        const idCli = parseInt(selCli?.value) || 0;
        const cliente = idCli > 0
            ? selCli.options[selCli.selectedIndex].text
            : (document.getElementById("inputCliente")?.value.trim() || "Consumidor Final");

        const marca = document.getElementById("inputMarca")?.value.trim() || "";
        const modelo = document.getElementById("inputModelo")?.value.trim() || "";
        const anio = document.getElementById("inputAnio")?.value.trim() || "";
        const color = document.getElementById("inputColor")?.value.trim() || "";
        const patente = (document.getElementById("inputPatente")?.value.trim() || "S/D").toUpperCase();
        const km = document.getElementById("inputKilometros")?.value.trim() || "0";
        const unidadKm = document.getElementById("selectUnidadKm")?.value || "Kms.";
        const combustible = document.getElementById("inputCombustible")?.value || "0";
        const estadoRecepcion = document.getElementById("txtEstadoRecepcion")?.value.trim() || "Sin observaciones de recepción.";
        const inventario = document.getElementById("txtInventarioVehiculo")?.value.trim() || "Sin inventario registrado.";
        const notasInternas = document.getElementById("txtNotasInternas")?.value.trim() || "Sin notas adicionales.";

        const metodoPago = document.getElementById("selectMetodoPago")?.value || "Efectivo";
        const cuotas = parseInt(document.getElementById("selectCuotas")?.value || "1", 10);
        const estadoPago = document.getElementById("selectEstadoPago")?.value || "Pendiente";

        const manoObra = parseFloat(document.getElementById("inputManoObra")?.value) || 0;
        const subtotalServicios = serviciosOrden.reduce((acc, s) => acc + ((parseFloat(s.costo_base) || 0) * (parseInt(s.cantidad) || 1)), 0);
        const subtotalRepuestos = repuestosOrden.reduce((acc, r) => acc + ((parseFloat(r.precio) || 0) * (parseInt(r.cantidad) || 1)), 0);
        const subtotalNeto = manoObra + subtotalServicios + subtotalRepuestos;
        const montoIva = subtotalNeto * 0.21;
        const totalFinal = subtotalNeto + montoIva;

        const detalleCuotasHTML = (metodoPago === "Tarjeta de Crédito")
            ? `<p><strong>Plan de Cuotas:</strong> ${cuotas} ${cuotas === 1 ? "cuota" : "cuotas"} de ${formatearMoneda(totalFinal / cuotas)}</p>`
            : "";

        const filasServicios = serviciosOrden.length > 0
            ? serviciosOrden.map(s => {
                const cant = parseInt(s.cantidad) || 1;
                const sub = (parseFloat(s.costo_base) || 0) * cant;
                return `
                <tr>
                    <td>${escapar(s.nombre)}</td>
                    <td>${escapar(s.descripcion || "-")}</td>
                    <td class="num">${cant}</td>
                    <td class="num">${formatearMoneda(sub)}</td>
                </tr>`;
            }).join("")
            : `<tr><td colspan="4" class="vacio">No se registraron servicios en esta orden.</td></tr>`;

        const filasRepuestos = repuestosOrden.length > 0
            ? repuestosOrden.map(r => {
                const cant = parseInt(r.cantidad) || 1;
                const sub = (parseFloat(r.precio) || 0) * cant;
                return `
                <tr>
                    <td>${escapar(r.nombre)}</td>
                    <td>${escapar(r.nombre_proveedor || "S/D")}</td>
                    <td class="num">${cant}</td>
                    <td class="num">${formatearMoneda(sub)}</td>
                </tr>`;
            }).join("")
            : `<tr><td colspan="4" class="vacio">No se registraron repuestos en esta orden.</td></tr>`;

        const htmlFactura = `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Factura Orden ${escapar(numeroOrden)} - ${escapar(patente)}</title>
    <style>
        @page { size: A4; margin: 14mm; }
        * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; color: #222; }
        body { margin: 0; padding: 20px; background: #fff; font-size: 12px; }
        .no-print { margin-bottom: 16px; text-align: right; }
        .btn-pdf { background: #2979ff; color: #fff; border: none; padding: 9px 16px; border-radius: 5px; font-weight: bold; cursor: pointer; }
        .factura-box { max-width: 800px; margin: 0 auto; border: 1px solid #ccc; padding: 24px; border-radius: 6px; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2979ff; padding-bottom: 14px; margin-bottom: 18px; }
        .header h1 { margin: 0 0 4px 0; font-size: 22px; color: #2979ff; }
        .header p { margin: 2px 0; font-size: 12px; color: #555; }
        .badge-estado { display: inline-block; padding: 4px 10px; background: #eef4ff; color: #2979ff; border: 1px solid #b6d0ff; border-radius: 4px; font-weight: bold; font-size: 11px; margin-top: 4px; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 18px; }
        .card-info { border: 1px solid #e0e0e0; border-radius: 5px; padding: 12px; background: #fafafa; }
        .card-info h3 { margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; color: #2979ff; border-bottom: 1px solid #e0e0e0; padding-bottom: 4px; }
        .card-info p { margin: 4px 0; line-height: 1.4; }
        h2.sec-titulo { font-size: 13px; text-transform: uppercase; color: #333; margin: 16px 0 6px 0; border-left: 3px solid #2979ff; padding-left: 8px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        th { background: #f0f4f8; text-align: left; padding: 7px 8px; font-size: 11px; text-transform: uppercase; border-bottom: 1px solid #ccc; }
        td { padding: 7px 8px; border-bottom: 1px solid #eee; }
        th.num, td.num { text-align: right; }
        td.vacio { text-align: center; color: #888; font-style: italic; }
        .bloque-texto { border: 1px solid #e0e0e0; border-radius: 5px; padding: 10px 12px; background: #fff; margin-bottom: 14px; white-space: pre-wrap; line-height: 1.4; }
        .resumen-bottom { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 18px; align-items: start; }
        .totales-tabla { width: 100%; border: 1px solid #ddd; border-radius: 5px; overflow: hidden; }
        .totales-tabla td { padding: 7px 10px; border-bottom: 1px solid #eee; }
        .totales-tabla tr.total-final td { background: #2979ff; color: #fff; font-weight: bold; font-size: 14px; border-bottom: none; }
        @media print { body { padding: 0; } .no-print { display: none; } .factura-box { border: none; padding: 0; } }
    </style>
</head>
<body>
    <div class="no-print"><button class="btn-pdf" onclick="window.print()">Guardar / Imprimir PDF</button></div>
    <div class="factura-box">
        <div class="header">
            <div>
                <h1>COMPROBANTE DE ORDEN DE TRABAJO</h1>
                <p><strong>Orden N°:</strong> ${escapar(numeroOrden)}</p>
                <p><strong>Mecánico Responsable:</strong> ${escapar(mecanicoNombre)}</p>
                <span class="badge-estado">${escapar(estadoActualOrden)}</span>
            </div>
            <div style="text-align: right;">
                <p><strong>Fecha de Emisión:</strong> ${escapar(fechaEmision)}</p>
                <p><strong>Ingreso:</strong> ${escapar(fIni)} ${escapar(hIni)}</p>
                <p><strong>Entrega / Fin:</strong> ${escapar(fFin)} ${escapar(hFin)}</p>
            </div>
        </div>
        <div class="grid-2">
            <div class="card-info">
                <h3>Datos del Cliente y Vehículo</h3>
                <p><strong>Cliente:</strong> ${escapar(cliente)}</p>
                <p><strong>Vehículo:</strong> ${escapar(`${marca} ${modelo}`.trim() || "S/D")} ${anio ? `(${escapar(anio)})` : ""}</p>
                <p><strong>Patente:</strong> ${escapar(patente)} | <strong>Color:</strong> ${escapar(color || "S/D")}</p>
                <p><strong>Kilometraje:</strong> ${escapar(km)} ${escapar(unidadKm)}</p>
                <p><strong>Nivel de Combustible:</strong> ${escapar(combustible)}%</p>
            </div>
            <div class="card-info">
                <h3>Recepción e Inventario</h3>
                <p><strong>Estado General:</strong> ${escapar(estadoRecepcion)}</p>
                <p><strong>Inventario:</strong> ${escapar(inventario)}</p>
            </div>
        </div>
        <h2 class="sec-titulo">Servicios Realizados</h2>
        <table>
            <thead><tr><th>Servicio</th><th>Descripción</th><th class="num">Cant.</th><th class="num">Subtotal</th></tr></thead>
            <tbody>${filasServicios}</tbody>
        </table>
        <h2 class="sec-titulo">Repuestos Utilizados</h2>
        <table>
            <thead><tr><th>Repuesto</th><th>Proveedor</th><th class="num">Cant.</th><th class="num">Subtotal</th></tr></thead>
            <tbody>${filasRepuestos}</tbody>
        </table>
        <h2 class="sec-titulo">Notas y Observaciones</h2>
        <div class="bloque-texto">${escapar(notasInternas)}</div>
        <div class="resumen-bottom">
            <div class="card-info">
                <h3>Información de Pago</h3>
                <p><strong>Método de Pago:</strong> ${escapar(metodoPago)}</p>
                ${detalleCuotasHTML}
                <p><strong>Estado del Pago:</strong> ${escapar(estadoPago)}</p>
            </div>
            <table class="totales-tabla">
                <tbody>
                    <tr><td>Subtotal Servicios</td><td class="num">${formatearMoneda(subtotalServicios)}</td></tr>
                    <tr><td>Subtotal Repuestos</td><td class="num">${formatearMoneda(subtotalRepuestos)}</td></tr>
                    <tr><td>Mano de Obra</td><td class="num">${formatearMoneda(manoObra)}</td></tr>
                    <tr><td><strong>Subtotal Neto</strong></td><td class="num"><strong>${formatearMoneda(subtotalNeto)}</strong></td></tr>
                    <tr><td>IVA (21%)</td><td class="num">${formatearMoneda(montoIva)}</td></tr>
                    <tr class="total-final"><td>TOTAL</td><td class="num">${formatearMoneda(totalFinal)}</td></tr>
                </tbody>
            </table>
        </div>
    </div>
    <script>window.onload = function () { setTimeout(function () { window.focus(); window.print(); }, 250); };<\/script>
</body>
</html>`;

        const ventanaFactura = window.open("", "_blank", "width=900,height=750");
        if (!ventanaFactura) {
            alert("El navegador bloqueó la ventana emergente.");
            return;
        }
        ventanaFactura.document.open();
        ventanaFactura.document.write(htmlFactura);
        ventanaFactura.document.close();
    }
});