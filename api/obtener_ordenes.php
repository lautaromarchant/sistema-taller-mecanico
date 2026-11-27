<?php
require_once "db.php";

try {
    // Modo detalle: si llega ?id= devuelve proveedores, orden, servicio y repuesto
    if (isset($_GET['id'])) {
        $id = intval($_GET['id']);

        // Consulta los proveedores para llenar el desplegable del modal
        $stmtProv = $pdo->query("SELECT id_proveedor, nombre_empresa AS nombre FROM proveedores ORDER BY nombre_empresa ASC");
        $proveedores = $stmtProv->fetchAll();

        if ($id <= 0) {
            echo json_encode([
                "orden" => null,
                "servicios" => [],
                "repuestos" => [],
                "proveedores" => $proveedores
            ]);
            exit();
        }

        // Consulta los datos principales uniendo orden, vehículo y cliente
        $sql = "SELECT 
                    ot.id_orden,
                    ot.patente,
                    ot.id_mecanico,
                    ot.fecha_inicio,
                    ot.fecha_fin,
                    ot.estado,
                    ot.id_servicio,
                    ot.id_repuesto,
                    ot.notas_mecanico AS problema,
                    ot.total,
                    v.marca,
                    v.modelo,
                    v.anio,
                    v.color,
                    v.kilometraje,
                    v.nivel_combustible,
                    v.estado_general AS estado_recepcion,
                    v.inventario AS inventario_vehiculo,
                    v.fotos,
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

        // Consulta el servicio asociado si la orden tiene uno cargado
        $servicios = [];
        if (!empty($orden['id_servicio'])) {
            $stmtServ = $pdo->prepare("SELECT id_servicio, nombre, costo_base, descripcion FROM servicios WHERE id_servicio = :id_s");
            $stmtServ->execute(['id_s' => $orden['id_servicio']]);
            if ($s = $stmtServ->fetch()) {
                $servicios[] = $s;
            }
        }

        // Consulta el repuesto asociado junto con el nombre de su proveedor
        $repuestos = [];
        if (!empty($orden['id_repuesto'])) {
            $sqlRep = "SELECT r.id_repuesto, r.id_proveedor, r.nombre, r.precio, r.stock, p.nombre_empresa AS nombre_proveedor
                       FROM repuestos r
                       LEFT JOIN proveedores p ON r.id_proveedor = p.id_proveedor
                       WHERE r.id_repuesto = :id_r";
            $stmtRep = $pdo->prepare($sqlRep);
            $stmtRep->execute(['id_r' => $orden['id_repuesto']]);
            if ($r = $stmtRep->fetch()) {
                $repuestos[] = $r;
            }
        }

        echo json_encode([
            "orden" => $orden,
            "servicios" => $servicios,
            "repuestos" => $repuestos,
            "proveedores" => $proveedores
        ]);
        exit();
    }



    // Modo listado: devuelve todas las órdenes para las tarjetas de index.html
    $sql = "SELECT 
                ot.id_orden,
                ot.patente,
                ot.id_mecanico,
                ot.fecha_inicio,
                ot.fecha_fin,
                ot.estado,
                ot.notas_mecanico,
                ot.total,
                v.marca,
                v.modelo,
                v.anio,
                v.color,
                TRIM(CONCAT(c.nombre, ' ', IFNULL(c.apellido, ''))) AS nombre_cliente,
                TRIM(CONCAT(m.nombre, ' ', IFNULL(m.apellido, ''))) AS nombre_mecanico
            FROM ordenes_trabajo ot
            INNER JOIN vehiculos v ON ot.patente = v.patente
            INNER JOIN clientes c ON v.id_cliente = c.id_cliente
            INNER JOIN mecanicos m ON ot.id_mecanico = m.id_mecanico
            ORDER BY ot.id_orden DESC";

    $stmt = $pdo->query($sql);
    echo json_encode($stmt->fetchAll());

} catch (Exception $e) {
    echo json_encode(["error" => $e->getMessage()]);
}
?>