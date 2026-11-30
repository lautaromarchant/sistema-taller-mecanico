<?php
require_once "db.php";

try {
    // MODO DETALLE: Devuelve una orden específica junto con sus detalles N:M y los catálogos para los selectores
    if (isset($_GET['id'])) {
        $id = intval($_GET['id']);

        $proveedores = $pdo->query("SELECT id_proveedor, nombre_empresa AS nombre FROM proveedores ORDER BY nombre_empresa ASC")->fetchAll();
        $clientes    = $pdo->query("SELECT id_cliente, nombre, apellido, dni, telefono, email FROM clientes ORDER BY nombre ASC, apellido ASC")->fetchAll();
        $vehiculos   = $pdo->query("SELECT patente, id_cliente, marca, modelo, anio, color, kilometraje, nivel_combustible, estado_general, inventario, fotos FROM vehiculos ORDER BY patente ASC")->fetchAll();
        $catServ     = $pdo->query("SELECT id_servicio, nombre, costo_base, descripcion FROM servicios ORDER BY nombre ASC")->fetchAll();
        $catRep      = $pdo->query("SELECT r.id_repuesto, r.id_proveedor, r.nombre, r.precio, r.stock, p.nombre_empresa AS nombre_proveedor 
                                    FROM repuestos r LEFT JOIN proveedores p ON r.id_proveedor = p.id_proveedor ORDER BY r.nombre ASC")->fetchAll();

        if ($id <= 0) {
            echo json_encode([
                "orden"               => null,
                "servicios"           => [],
                "repuestos"           => [],
                "proveedores"         => $proveedores,
                "clientes"            => $clientes,
                "vehiculos"           => $vehiculos,
                "catalogo_servicios"  => $catServ,
                "catalogo_repuestos"  => $catRep
            ]);
            exit();
        }

        // Consulta cabecera de la orden vinculada al vehículo y al cliente real por id_cliente
        $sql = "SELECT 
                    ot.id_orden,
                    ot.patente,
                    ot.id_mecanico,
                    ot.fecha_inicio,
                    ot.fecha_fin,
                    ot.estado,
                    ot.notas_mecanico AS problema,
                    ot.mano_obra,
                    ot.metodo_pago,
                    ot.cuotas,
                    ot.estado_pago,
                    ot.total,
                    v.id_cliente,
                    v.marca,
                    v.modelo,
                    v.anio,
                    v.color,
                    v.kilometraje,
                    v.nivel_combustible,
                    v.estado_general AS estado_recepcion,
                    v.inventario AS inventario_vehiculo,
                    v.fotos,
                    c.dni AS dni_cliente,
                    TRIM(CONCAT(c.nombre, ' ', IFNULL(c.apellido, ''))) AS nombre_cliente
                FROM ordenes_trabajo ot
                INNER JOIN vehiculos v ON ot.patente = v.patente
                INNER JOIN clientes c ON v.id_cliente = c.id_cliente
                WHERE ot.id_orden = :id";

        $stmt = $pdo->prepare($sql);
        $stmt->execute(['id' => $id]);
        $orden = $stmt->fetch();

        if (!$orden) {
            echo json_encode(["error" => "Orden no encontrada"]);
            exit();
        }

        // Carga todos los servicios asociados en detalle_servicios
        $stmtServ = $pdo->prepare("SELECT ds.id_detalle_servicio, ds.id_servicio, s.nombre, ds.cantidad, ds.precio_aplicado AS costo_base, s.descripcion 
                                   FROM detalle_servicios ds
                                   INNER JOIN servicios s ON ds.id_servicio = s.id_servicio
                                   WHERE ds.id_orden = :id");
        $stmtServ->execute(['id' => $id]);
        $servicios = $stmtServ->fetchAll();

        // Carga todos los repuestos asociados en detalle_repuestos
        $stmtRep = $pdo->prepare("SELECT dr.id_detalle_repuesto, dr.id_repuesto, r.id_proveedor, r.nombre, dr.cantidad, dr.precio_aplicado AS precio, r.stock, p.nombre_empresa AS nombre_proveedor
                                  FROM detalle_repuestos dr
                                  INNER JOIN repuestos r ON dr.id_repuesto = r.id_repuesto
                                  LEFT JOIN proveedores p ON r.id_proveedor = p.id_proveedor
                                  WHERE dr.id_orden = :id");
        $stmtRep->execute(['id' => $id]);
        $repuestos = $stmtRep->fetchAll();

        echo json_encode([
            "orden"               => $orden,
            "servicios"           => $servicios,
            "repuestos"           => $repuestos,
            "proveedores"         => $proveedores,
            "clientes"            => $clientes,
            "vehiculos"           => $vehiculos,
            "catalogo_servicios"  => $catServ,
            "catalogo_repuestos"  => $catRep
        ]);
        exit();
    }



    // MODO LISTADO Y REPORTES: Soporta filtros por fechas, estado y búsqueda de texto
    $where = [];
    $params = [];

    if (!empty($_GET['fecha_desde'])) {
        $where[] = "DATE(ot.fecha_inicio) >= :f_desde";
        $params['f_desde'] = $_GET['fecha_desde'];
    }
    if (!empty($_GET['fecha_hasta'])) {
        $where[] = "DATE(ot.fecha_inicio) <= :f_hasta";
        $params['f_hasta'] = $_GET['fecha_hasta'];
    }
    if (!empty($_GET['estado']) && $_GET['estado'] !== 'Todos') {
        $where[] = "ot.estado = :estado";
        $params['estado'] = $_GET['estado'];
    }

    $condicionSQL = count($where) > 0 ? "WHERE " . implode(" AND ", $where) : "";

    $sql = "SELECT 
                ot.id_orden,
                ot.patente,
                ot.id_mecanico,
                ot.fecha_inicio,
                ot.fecha_fin,
                ot.estado,
                ot.notas_mecanico,
                ot.mano_obra,
                ot.metodo_pago,
                ot.cuotas,
                ot.estado_pago,
                ot.total,
                v.id_cliente,
                v.marca,
                v.modelo,
                v.anio,
                v.color,
                c.dni AS dni_cliente,
                TRIM(CONCAT(c.nombre, ' ', IFNULL(c.apellido, ''))) AS nombre_cliente,
                TRIM(CONCAT(m.nombre, ' ', IFNULL(m.apellido, ''))) AS nombre_mecanico
            FROM ordenes_trabajo ot
            INNER JOIN vehiculos v ON ot.patente = v.patente
            INNER JOIN clientes c ON v.id_cliente = c.id_cliente
            INNER JOIN mecanicos m ON ot.id_mecanico = m.id_mecanico
            $condicionSQL
            ORDER BY ot.id_orden DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    echo json_encode($stmt->fetchAll());

} catch (Exception $e) {
    echo json_encode(["error" => $e->getMessage()]);
}
?>