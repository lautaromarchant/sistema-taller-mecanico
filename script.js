document.addEventListener("DOMContentLoaded", () => {

    // Referencias principales de página y variables globales de estado
    const contenedorCards = document.querySelector(".contenedor-cards-vehiculos");
    const esDetallePage = document.getElementById("btnGuardarCambios");
    const ESTADOS_ORDEN = [
        "Ingresado",
        "En Arreglo",
        "Esperando Repuesto",
        "Listo para Entregar",
        "Entregado",
        "Cancelado"
    ];

    let mecanicoSesion = null;
    let modoRegistro = false;
    let estadoActualOrden = "En Arreglo";
    let serviciosOrden = [];
    let repuestosOrden = [];
    let listaProveedores = [];
    let fotosVehiculo = [];

    try {
        mecanicoSesion = JSON.parse(localStorage.getItem("mecanico_activo"));
    } catch (e) {
        mecanicoSesion = null;
    }



    // Función que verifica si hay un mecánico logueado y muestra u oculta el modal de login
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



    // Ejecutar control de sesión apenas carga la página
    verificarSesionMecanico();



    // Evento para cerrar o cambiar la sesión del mecánico desde la barra superior
    document.getElementById("boxMecanicoActivo")?.addEventListener("click", () => {
        if (!mecanicoSesion) {
            verificarSesionMecanico();
            return;
        }
        if (confirm("¿Deseás cambiar de sesión de mecánico?")) {
            localStorage.removeItem("mecanico_activo");
            mecanicoSesion = null;
            verificarSesionMecanico();
            if (contenedorCards) contenedorCards.innerHTML = "";
        }
    });



    // Evento para alternar el modal entre iniciar sesión y registrar un mecánico nuevo
    document.getElementById("linkToggleAuth")?.addEventListener("click", (e) => {
        e.preventDefault();
        modoRegistro = !modoRegistro;
        document.getElementById("modalTitulo").textContent = modoRegistro ? "Registrar Nuevo Mecánico" : "Iniciar Sesión Mecánico";
        document.getElementById("camposRegistro").style.display = modoRegistro ? "block" : "none";
        document.getElementById("btnAuthSubmit").textContent = modoRegistro ? "Registrarse" : "Ingresar";
        e.target.textContent = modoRegistro ? "¿Ya tenés cuenta? Iniciá sesión" : "¿No tenés cuenta? Registrate acá";
    });



    // Evento que envía los datos de login o registro al servidor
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

        // Fetch que valida o crea el usuario mecánico en la base de datos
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
                    const urlParams = new URLSearchParams(window.location.search);
                    const idOrden = parseInt(urlParams.get("id")) || 0;
                    if (idOrden > 0) cargarDatosOrden(idOrden);
                }
            } else {
                alert(data.mensaje);
            }
        })
        .catch(err => console.error("Error autenticación:", err));
    });



    // Inicialización exclusiva del menú principal (index.html)
    if (contenedorCards) {
        if (mecanicoSesion) {
            cargarOrdenesPrincipal();
        }

        // Botón para abrir una orden de trabajo vacía
        document.querySelector(".btn-nuevo-registro")?.addEventListener("click", () => {
            if (!mecanicoSesion) {
                alert("Debe iniciar sesión primero para crear una orden.");
                verificarSesionMecanico();
                return;
            }
            window.location.href = "detalle.html?id=0";
        });

        // Buscador en vivo por patente o nombre de cliente
        document.getElementById("inputBuscar")?.addEventListener("keyup", (e) => {
            const texto = e.target.value.toLowerCase().trim();

            document.querySelectorAll(".card-cliente").forEach(card => {
                const patente = card.querySelector(".patente-badge")?.textContent.toLowerCase() || "";
                const cliente = card.querySelector(".card-cliente-body h3")?.textContent.toLowerCase() || "";
                const coincide = patente.includes(texto) || cliente.includes(texto);

                card.style.display = coincide ? "flex" : "none";
            });
        });
    }



    // Función que trae todas las órdenes desde PHP y dibuja las tarjetas en index.html
    function cargarOrdenesPrincipal() {
        // Fetch para obtener el listado general de órdenes de trabajo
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
                            <span class="tag-badge ${claseEstado}">${item.estado}</span>
                        </div>
                        <div class="card-cliente-body">
                            <h3><i class="bx bx-user"></i> ${item.nombre_cliente}</h3>
                            <p class="vehiculo-sub"><i class="bx bx-car"></i> ${item.marca} ${item.modelo} - ${item.anio} (${item.color || 'S/D'})</p>
                            <div class="info-meta">
                                <span><strong>Notas:</strong> ${item.notas_mecanico || 'Sin observaciones'}</span>
                                <span><strong>Inicio:</strong> ${item.fecha_inicio ? new Date(item.fecha_inicio).toLocaleDateString('es-AR') : 'Sin fecha'}</span>
                                <span><strong>Fin:</strong> ${item.fecha_fin ? new Date(item.fecha_fin).toLocaleDateString('es-AR') : 'En proceso'}</span>
                            </div>
                        </div>
                        <div class="card-cliente-footer">
                            <span class="mecanico-tag"><i class="bx bx-wrench"></i> Mecánico: ${item.nombre_mecanico}</span>
                            <span class="monto-total">$ ${parseFloat(item.total).toLocaleString('es-AR')}</span>
                        </div>
                    `;

                    // Controla que solo el mecánico dueño de la orden pueda abrirla
                    card.addEventListener("click", () => {
                        if (!mecanicoSesion) {
                            alert("Debe iniciar sesión para ingresar a una orden.");
                            verificarSesionMecanico();
                            return;
                        }

                        if (parseInt(item.id_mecanico) !== parseInt(mecanicoSesion.id_mecanico)) {
                            alert("acceso rechazado: solo el creador de la orden puede entrar a modificarla, cambie de usuario e intente de nuevo");
                            return;
                        }

                        window.location.href = `detalle.html?id=${item.id_orden}`;
                    });

                    contenedorCards.appendChild(card);
                });
            })
            .catch(err => console.error("Error al cargar ordenes:", err));
    }



    // Función que actualiza el texto y el color del botón de estado de la orden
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



    // Inicialización exclusiva de la página de detalle (detalle.html)
    if (esDetallePage) {
        const urlParams = new URLSearchParams(window.location.search);
        const idOrden = parseInt(urlParams.get("id")) || 0;

        // Botón para ir rotando el estado de la orden al hacer clic
        document.getElementById("btnEstadoOrden")?.addEventListener("click", () => {
            const idx = ESTADOS_ORDEN.indexOf(estadoActualOrden);
            const siguiente = ESTADOS_ORDEN[(idx + 1) % ESTADOS_ORDEN.length];
            actualizarBotonEstado(siguiente);
        });

        // Cambio entre las pestañas Vehículo, Fotos, Notas y Pago
        const tabs = document.querySelectorAll(".tabs-nav .tab-item");
        const tabContents = document.querySelectorAll(".tab-content");
        tabs.forEach(tab => {
            tab.addEventListener("click", (e) => {
                e.preventDefault();
                e.stopPropagation();
                const targetTabId = tab.getAttribute("data-tab");
                tabs.forEach(t => t.classList.remove("active"));
                tab.classList.add("active");
                tabContents.forEach(content => {
                    content.classList.toggle("active", content.id === targetTabId);
                });
            });
        });

        // Controles del modal para agregar servicios o repuestos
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

            if (modalItem) modalItem.style.display = "flex";
        });

        document.getElementById("linkAbrirModalItem")?.addEventListener("click", () => {
            if (modalItem) modalItem.style.display = "flex";
        });

        document.getElementById("btnCerrarModalItem")?.addEventListener("click", () => {
            if (modalItem) modalItem.style.display = "none";
        });

        selectTipo?.addEventListener("change", (e) => {
            const esRepuesto = e.target.value === "repuesto";
            camposServ.style.display = esRepuesto ? "none" : "block";
            camposRep.style.display = esRepuesto ? "block" : "none";
        });

        // Evento que agrega un servicio o repuesto a las listas de la orden
        document.getElementById("formAgregarItem")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const tipo = selectTipo.value;

            if (tipo === "servicio") {
                const nombre = document.getElementById("servNombre").value.trim();
                const costo_base = parseFloat(document.getElementById("servCostoBase").value) || 0;
                const descripcion = document.getElementById("servDescripcion").value.trim();

                if (!nombre) return alert("Ingrese el nombre del servicio.");

                serviciosOrden.push({ id_servicio: 0, nombre, costo_base, descripcion });
                document.getElementById("servNombre").value = "";
                document.getElementById("servCostoBase").value = "";
                document.getElementById("servDescripcion").value = "";
            } else {
                const selectProv = document.getElementById("repProveedor");
                const id_proveedor = parseInt(selectProv.value) || 0;
                const nombre_proveedor = selectProv.options[selectProv.selectedIndex]?.text || "Sin proveedor";
                const nombre = document.getElementById("repNombre").value.trim();
                const precio = parseFloat(document.getElementById("repPrecio").value) || 0;
                const stock = parseInt(document.getElementById("repStock").value) || 0;

                if (!id_proveedor || !nombre) return alert("Seleccione un proveedor e ingrese el nombre del repuesto.");

                repuestosOrden.push({ id_repuesto: 0, id_proveedor, nombre_proveedor, nombre, precio, stock });
                document.getElementById("repNombre").value = "";
                document.getElementById("repPrecio").value = "";
                document.getElementById("repStock").value = "";
            }

            renderizarTablasItems();
            modalItem.style.display = "none";
        });

        // Cargar proveedores y datos de la orden al entrar
        cargarDatosOrden(idOrden);

        // Actualizar barra de combustible en tiempo real
        document.getElementById("inputCombustible")?.addEventListener("input", (e) => {
            actualizarVisualCombustible(e.target.value);
        });

        // Recalcular el total cada vez que cambia la mano de obra
        document.getElementById("inputManoObra")?.addEventListener("input", () => calcularTotal());

        // Eventos de clic y arrastrar/soltar para subir fotos
        const dropzoneFotos = document.getElementById("dropzoneFotos");
        const inputSubirFotos = document.getElementById("inputSubirFotos");

        dropzoneFotos?.addEventListener("click", () => inputSubirFotos?.click());

        dropzoneFotos?.addEventListener("dragover", (e) => {
            e.preventDefault();
            dropzoneFotos.style.borderColor = "#2979ff";
            dropzoneFotos.style.background = "#eef4ff";
        });

        dropzoneFotos?.addEventListener("dragleave", () => {
            dropzoneFotos.style.borderColor = "#ccc";
            dropzoneFotos.style.background = "#fafafa";
        });

        dropzoneFotos?.addEventListener("drop", (e) => {
            e.preventDefault();
            dropzoneFotos.style.borderColor = "#ccc";
            dropzoneFotos.style.background = "#fafafa";
            if (e.dataTransfer.files.length > 0) {
                subirArchivosFotos(e.dataTransfer.files);
            }
        });

        inputSubirFotos?.addEventListener("change", (e) => {
            if (e.target.files.length > 0) {
                subirArchivosFotos(e.target.files);
                e.target.value = "";
            }
        });

        // Mostrar u ocultar el selector de cuotas según el método de pago
        const selectMetodoPago = document.getElementById("selectMetodoPago");
        const grupoCuotas = document.getElementById("grupoCuotas");
        if (selectMetodoPago && grupoCuotas) {
            selectMetodoPago.addEventListener("change", () => {
                grupoCuotas.style.display = selectMetodoPago.value === "Tarjeta de Crédito" ? "block" : "none";
            });
        }

        // Botón para generar la factura en formato PDF
        document.getElementById("btnImprimirFactura")?.addEventListener("click", () => {
            generarFacturaPDF(idOrden);
        });

        // Botón principal para guardar todos los cambios en la base de datos
        esDetallePage.addEventListener("click", (e) => {
            e.preventDefault();
            guardarCambiosBD(idOrden);
        });
    }



    // Función que llena el desplegable de proveedores en el modal
    function poblarSelectProveedores(proveedores) {
        listaProveedores = proveedores || [];
        const selectProv = document.getElementById("repProveedor");
        if (!selectProv) return;

        selectProv.innerHTML = '<option value="">Seleccione un proveedor...</option>';
        listaProveedores.forEach(p => {
            selectProv.innerHTML += `<option value="${p.id_proveedor}">${p.nombre}</option>`;
        });
    }



    // Función que envía las imágenes seleccionadas al servidor PHP
    function subirArchivosFotos(archivos) {
        const formData = new FormData();
        const patente = document.getElementById("inputPatente")?.value || "vehiculo";
        formData.append("patente", patente);

        for (let i = 0; i < archivos.length; i++) {
            formData.append("fotos[]", archivos[i]);
        }

        // Fetch para guardar las fotos en la carpeta del servidor
        fetch("api/subir_fotos.php", {
            method: "POST",
            body: formData
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === "ok" && Array.isArray(data.rutas)) {
                fotosVehiculo = fotosVehiculo.concat(data.rutas);
                renderizarGaleriaFotos();
            } else {
                alert("No se pudieron subir las fotos: " + (data.mensaje || "Error desconocido"));
            }
        })
        .catch(err => console.error("Error subiendo fotos:", err));
    }



    // Función que dibuja las miniaturas de las fotos cargadas en la pestaña Fotos
    function renderizarGaleriaFotos() {
        const galeria = document.getElementById("galeriaFotos");
        if (!galeria) return;

        galeria.innerHTML = "";
        fotosVehiculo.forEach((ruta, index) => {
            galeria.innerHTML += `
                <div style="position: relative; border-radius: 6px; overflow: hidden; border: 1px solid #ddd; height: 110px; background: #f4f4f4;">
                    <img src="${ruta}" alt="Foto vehículo" style="width: 100%; height: 100%; object-fit: cover; cursor: pointer;" onclick="window.open('${ruta}', '_blank')">
                    <button type="button" onclick="eliminarFoto(${index})" title="Quitar foto" style="position: absolute; top: 4px; right: 4px; background: rgba(231, 76, 60, 0.9); color: white; border: none; border-radius: 50%; width: 22px; height: 22px; cursor: pointer; font-weight: bold; line-height: 1;">&times;</button>
                </div>
            `;
        });
    }



    // Función global para quitar una foto de la lista
    window.eliminarFoto = (index) => {
        fotosVehiculo.splice(index, 1);
        renderizarGaleriaFotos();
    };



    // Función que dibuja las filas de servicios y repuestos en pantalla
    function renderizarTablasItems() {
        const contServ = document.getElementById("contenedorServicios");
        const contRep = document.getElementById("contenedorRepuestos");

        if (contServ) {
            contServ.innerHTML = "";
            if (serviciosOrden.length === 0) {
                contServ.innerHTML = `<div style="padding: 8px; color: #999;">Sin servicios cargados...</div>`;
            } else {
                serviciosOrden.forEach((s, index) => {
                    contServ.innerHTML += `
                        <div class="tabla-fila" style="display: grid; grid-template-columns: 2fr 3fr 1.5fr 50px; align-items: center; padding: 8px; border-bottom: 1px solid #eee;">
                            <span><strong>${s.nombre}</strong></span>
                            <span>${s.descripcion || '-'}</span>
                            <span>$${parseFloat(s.costo_base).toLocaleString('es-AR')}</span>
                            <span><i class="bx bx-minus-circle icon-delete" style="cursor: pointer; color: #e74c3c;" onclick="eliminarServicio(${index})"></i></span>
                        </div>`;
                });
            }
        }

        if (contRep) {
            contRep.innerHTML = "";
            if (repuestosOrden.length === 0) {
                contRep.innerHTML = `<div style="padding: 8px; color: #999;">Sin repuestos cargados...</div>`;
            } else {
                repuestosOrden.forEach((r, index) => {
                    contRep.innerHTML += `
                        <div class="tabla-fila" style="display: grid; grid-template-columns: 2fr 2fr 1fr 1.5fr 50px; align-items: center; padding: 8px; border-bottom: 1px solid #eee;">
                            <span><strong>${r.nombre}</strong></span>
                            <span>${r.nombre_proveedor || 'S/D'}</span>
                            <span>${r.stock}</span>
                            <span>$${parseFloat(r.precio).toLocaleString('es-AR')}</span>
                            <span><i class="bx bx-minus-circle icon-delete" style="cursor: pointer; color: #e74c3c;" onclick="eliminarRepuesto(${index})"></i></span>
                        </div>`;
                });
            }
        }

        calcularTotal();
    }



    // Función global para quitar un servicio de la tabla
    window.eliminarServicio = (index) => {
        serviciosOrden.splice(index, 1);
        renderizarTablasItems();
    };



    // Función global para quitar un repuesto de la tabla
    window.eliminarRepuesto = (index) => {
        repuestosOrden.splice(index, 1);
        renderizarTablasItems();
    };



    // Función que pide a la base de datos una orden específica y completa todos los campos
    function cargarDatosOrden(id) {
        // Fetch para traer proveedores y los datos de la orden por ID
        fetch(`api/obtener_ordenes.php?id=${id}`)
            .then(res => res.json())
            .then(data => {
                if (data.error) return alert(data.error);

                poblarSelectProveedores(data.proveedores);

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
                    alert("acceso rechazado: solo el creador de la orden puede entrar a modificarla, cambie de usuario e intente de nuevo");
                    window.location.href = "index.html";
                    return;
                }

                actualizarBotonEstado(o.estado || "En Arreglo");

                document.getElementById("inputCliente").value = o.nombre_cliente || "";
                const txtNotas = document.getElementById("txtNotasInternas");
                if (txtNotas) txtNotas.value = o.problema || "";
                document.getElementById("inputPatente").value = o.patente || "";
                document.getElementById("inputMarca").value = o.marca || "";
                document.getElementById("inputModelo").value = o.modelo || "";
                document.getElementById("inputAnio").value = o.anio || "";
                document.getElementById("inputColor").value = o.color || "";

                const kmRaw = String(o.kilometraje || "").trim();
                document.getElementById("inputKilometros").value = parseFloat(kmRaw) || "";
                if (document.getElementById("selectUnidadKm")) {
                    document.getElementById("selectUnidadKm").value = kmRaw.includes("Mi.") ? "Mi." : "Kms.";
                }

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

                serviciosOrden = data.servicios || [];
                repuestosOrden = data.repuestos || [];
                renderizarTablasItems();

                // Calcula la mano de obra descontando el 21% de IVA del total guardado
                const sumaItems = serviciosOrden.reduce((acc, s) => acc + parseFloat(s.costo_base || 0), 0)
                                + repuestosOrden.reduce((acc, r) => acc + parseFloat(r.precio || 0), 0);
                const subtotalSinIva = (parseFloat(o.total) || 0) / 1.21;
                const diffMo = Math.max(0, Math.round((subtotalSinIva - sumaItems) * 100) / 100);
                if (document.getElementById("inputManoObra")) document.getElementById("inputManoObra").value = diffMo;
                calcularTotal();

                fotosVehiculo = o.fotos ? o.fotos.split(",").map(f => f.trim()).filter(f => f !== "") : [];
                renderizarGaleriaFotos();
            })
            .catch(err => console.error("Error al cargar detalle:", err));
    }



    // Función que limpia todos los campos cuando se crea una orden nueva (id=0)
    function prepararOrdenNueva() {
        const hoy = new Date().toISOString().split("T")[0];
        const hora = new Date().toTimeString().split(" ")[0].substring(0, 5);

        actualizarBotonEstado("En Arreglo");
        serviciosOrden = [];
        repuestosOrden = [];
        fotosVehiculo = [];
        renderizarGaleriaFotos();
        renderizarTablasItems();

        document.getElementById("inputFechaInicio").value = hoy;
        document.getElementById("inputHoraInicio").value = hora;
        document.getElementById("inputCliente").value = "";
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



    // Función que suma servicios, repuestos y mano de obra, y aplica el 21% de IVA
    function calcularTotal() {
        const mo = parseFloat(document.getElementById("inputManoObra")?.value) || 0;
        const totalServicios = serviciosOrden.reduce((acc, s) => acc + (parseFloat(s.costo_base) || 0), 0);
        const totalRepuestos = repuestosOrden.reduce((acc, r) => acc + (parseFloat(r.precio) || 0), 0);

        const subtotal = mo + totalServicios + totalRepuestos;
        const tot = subtotal * 1.21;

        const txtTot = document.getElementById("txtTotal");
        if (txtTot) txtTot.textContent = "$ " + tot.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
        return Math.round(tot * 100) / 100;
    }



    // Función que pinta los 10 bloques de la barra verde de combustible según el porcentaje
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



    // Función del botón Guardar cambios: junta todos los datos y los envía a PHP
    function guardarCambiosBD(idOrden) {
        if (!mecanicoSesion || !mecanicoSesion.id_mecanico) {
            alert("Debe iniciar sesión como mecánico para guardar la orden.");
            verificarSesionMecanico();
            return;
        }

        const total = calcularTotal();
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
            nombre_cliente: document.getElementById("inputCliente")?.value || "",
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
            total: total,
            fecha_inicio: fechaInicioFull,
            fecha_fin: fechaFinFull
        };

        if (!payload.nombre_cliente || !payload.patente) {
            alert("Por favor complete como mínimo el nombre del cliente y la patente del vehículo.");
            return;
        }

        // Fetch que guarda o actualiza la orden completa en MySQL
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



    // Función del botón Imprimir factura: arma una ventana A4 con los datos y abre impresión PDF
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

        const cliente = document.getElementById("inputCliente")?.value.trim() || "Consumidor Final";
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
        const subtotalServicios = serviciosOrden.reduce((acc, s) => acc + (parseFloat(s.costo_base) || 0), 0);
        const subtotalRepuestos = repuestosOrden.reduce((acc, r) => acc + (parseFloat(r.precio) || 0), 0);
        const subtotalNeto = manoObra + subtotalServicios + subtotalRepuestos;
        const montoIva = subtotalNeto * 0.21;
        const totalFinal = subtotalNeto + montoIva;

        const detalleCuotasHTML = (metodoPago === "Tarjeta de Crédito")
            ? `<p><strong>Plan de Cuotas:</strong> ${cuotas} ${cuotas === 1 ? "cuota" : "cuotas"} de ${formatearMoneda(totalFinal / cuotas)}</p>`
            : "";

        const filasServicios = serviciosOrden.length > 0
            ? serviciosOrden.map(s => `
                <tr>
                    <td>${escapar(s.nombre)}</td>
                    <td>${escapar(s.descripcion || "-")}</td>
                    <td class="num">${formatearMoneda(s.costo_base)}</td>
                </tr>
            `).join("")
            : `<tr><td colspan="3" class="vacio">No se registraron servicios en esta orden.</td></tr>`;

        const filasRepuestos = repuestosOrden.length > 0
            ? repuestosOrden.map(r => `
                <tr>
                    <td>${escapar(r.nombre)}</td>
                    <td>${escapar(r.nombre_proveedor || "S/D")}</td>
                    <td class="num">${escapar(r.stock)}</td>
                    <td class="num">${formatearMoneda(r.precio)}</td>
                </tr>
            `).join("")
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
        @media print {
            body { padding: 0; }
            .no-print { display: none; }
            .factura-box { border: none; padding: 0; }
        }
    </style>
</head>
<body>
    <div class="no-print">
        <button class="btn-pdf" onclick="window.print()">Guardar / Imprimir PDF</button>
    </div>

    <div class="factura-box">
        <div class="header">
            <div>
                <h1>FACTURA / ORDEN DE TRABAJO</h1>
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
            <thead>
                <tr>
                    <th style="width: 32%;">Servicio</th>
                    <th style="width: 48%;">Descripción</th>
                    <th class="num" style="width: 20%;">Costo Base</th>
                </tr>
            </thead>
            <tbody>${filasServicios}</tbody>
        </table>

        <h2 class="sec-titulo">Repuestos Utilizados</h2>
        <table>
            <thead>
                <tr>
                    <th style="width: 34%;">Repuesto</th>
                    <th style="width: 32%;">Proveedor</th>
                    <th class="num" style="width: 14%;">Stock</th>
                    <th class="num" style="width: 20%;">Precio</th>
                </tr>
            </thead>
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
                    <tr>
                        <td>Subtotal Servicios</td>
                        <td class="num">${formatearMoneda(subtotalServicios)}</td>
                    </tr>
                    <tr>
                        <td>Subtotal Repuestos</td>
                        <td class="num">${formatearMoneda(subtotalRepuestos)}</td>
                    </tr>
                    <tr>
                        <td>Mano de Obra</td>
                        <td class="num">${formatearMoneda(manoObra)}</td>
                    </tr>
                    <tr>
                        <td><strong>Subtotal Neto</strong></td>
                        <td class="num"><strong>${formatearMoneda(subtotalNeto)}</strong></td>
                    </tr>
                    <tr>
                        <td>IVA (21%)</td>
                        <td class="num">${formatearMoneda(montoIva)}</td>
                    </tr>
                    <tr class="total-final">
                        <td>TOTAL</td>
                        <td class="num">${formatearMoneda(totalFinal)}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    <script>
        window.onload = function () {
            setTimeout(function () {
                window.focus();
                window.print();
            }, 250);
        };
    <\/script>
</body>
</html>`;

        const ventanaFactura = window.open("", "_blank", "width=900,height=750");
        if (!ventanaFactura) {
            alert("El navegador bloqueó la ventana emergente. Habilitá las ventanas emergentes para generar la factura en PDF.");
            return;
        }
        ventanaFactura.document.open();
        ventanaFactura.document.write(htmlFactura);
        ventanaFactura.document.close();
    }
});