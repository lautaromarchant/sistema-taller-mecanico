<?php
require_once "db.php";

// Recibe el objeto JSON enviado al presionar Guardar cambios
$data = json_decode(file_get_contents("php://input"), true);

if (!$data) {
    echo json_encode(["status" => "error", "mensaje" => "No se recibieron datos válidos"]);
    exit();
}



try {
    // Inicia una transacción para asegurar que todas las tablas se guarden juntas
    $pdo->beginTransaction();

    $id_orden       = intval($data['id_orden'] ?? 0);
    $estado         = trim($data['estado'] ?? 'Ingresado');
    $nombre_cliente = trim($data['nombre_cliente'] ?? '');
    $problema       = trim($data['problema'] ?? '');
    $patente        = strtoupper(trim($data['patente'] ?? ''));
    $marca          = trim($data['marca'] ?? '');
    $modelo         = trim($data['modelo'] ?? '');
    $anio           = intval($data['anio'] ?? date('Y'));
    $color          = trim($data['color'] ?? '');
    $kilometraje    = trim((string)($data['kilometraje'] ?? '0 Kms.'));
    $combustible    = intval($data['combustible'] ?? 0);
    $estado_recep   = trim($data['estado_recepcion'] ?? '');
    $inventario     = trim($data['inventario'] ?? '');
    $fotos          = trim($data['fotos'] ?? '');
    $id_mecanico    = intval($data['id_mecanico'] ?? 0);
    $total          = floatval($data['total'] ?? 0);
    $fecha_inicio   = !empty($data['fecha_inicio']) ? $data['fecha_inicio'] : date('Y-m-d H:i:s');
    $fecha_fin      = !empty($data['fecha_fin']) ? $data['fecha_fin'] : null;

    if ($nombre_cliente === '' || $patente === '' || $id_mecanico <= 0) {
        throw new Exception("Faltan datos obligatorios (cliente, patente o mecánico).");
    }



    // Paso 1: busca el cliente por nombre o lo crea si es nuevo
    $partesNombre = explode(" ", $nombre_cliente, 2);
    $nomCli = $partesNombre[0];
    $apeCli = $partesNombre[1] ?? '';

    $stmtCliente = $pdo->prepare("SELECT id_cliente FROM clientes WHERE TRIM(CONCAT(nombre, ' ', IFNULL(apellido, ''))) = :completo OR nombre = :nom LIMIT 1");
    $stmtCliente->execute(['completo' => $nombre_cliente, 'nom' => $nomCli]);
    $cli = $stmtCliente->fetch();

    if ($cli) {
        $id_cliente = $cli['id_cliente'];
    } else {
        $dniTemporal = 'S/D-' . substr(uniqid(), -6);
        $stmtInsCli = $pdo->prepare("INSERT INTO clientes (nombre, apellido, dni, telefono) VALUES (:nom, :ape, :dni, 'S/D')");
        $stmtInsCli->execute([
            'nom' => $nomCli,
            'ape' => $apeCli,
            'dni' => $dniTemporal
        ]);
        $id_cliente = $pdo->lastInsertId();
    }



    // Paso 2: actualiza el vehículo si la patente ya existe o lo inserta si es nuevo
    $stmtVeh = $pdo->prepare("SELECT patente FROM vehiculos WHERE patente = :pat");
    $stmtVeh->execute(['pat' => $patente]);

    if ($stmtVeh->fetch()) {
        $stmtUpdVeh = $pdo->prepare("UPDATE vehiculos 
            SET id_cliente = :id_cli, marca = :marca, modelo = :modelo, anio = :anio, 
                color = :color, kilometraje = :km, nivel_combustible = :comb, 
                estado_general = :est, inventario = :inv, fotos = :fotos 
            WHERE patente = :pat");
        $stmtUpdVeh->execute([
            'id_cli' => $id_cliente,
            'marca'  => $marca,
            'modelo' => $modelo,
            'anio'   => $anio,
            'color'  => $color,
            'km'     => $kilometraje,
            'comb'   => $combustible,
            'est'    => $estado_recep,
            'inv'    => $inventario,
            'fotos'  => $fotos,
            'pat'    => $patente
        ]);
    } else {
        $stmtInsVeh = $pdo->prepare("INSERT INTO vehiculos 
            (patente, id_cliente, marca, modelo, anio, color, kilometraje, nivel_combustible, estado_general, inventario, fotos) 
            VALUES (:pat, :id_cli, :marca, :modelo, :anio, :color, :km, :comb, :est, :inv, :fotos)");
        $stmtInsVeh->execute([
            'pat'    => $patente,
            'id_cli' => $id_cliente,
            'marca'  => $marca,
            'modelo' => $modelo,
            'anio'   => $anio,
            'color'  => $color,
            'km'     => $kilometraje,
            'comb'   => $combustible,
            'est'    => $estado_recep,
            'inv'    => $inventario,
            'fotos'  => $fotos
        ]);
    }



    // Paso 3: inserta los servicios nuevos y guarda su ID
    $id_servicio_final = null;
    $servicios = $data['servicios'] ?? [];
    if (is_array($servicios)) {
        foreach ($servicios as $s) {
            $id_s = intval($s['id_servicio'] ?? 0);
            if ($id_s > 0) {
                $id_servicio_final = $id_s;
            } else {
                $stmtInsServ = $pdo->prepare("INSERT INTO servicios (nombre, costo_base, descripcion) VALUES (:nom, :costo, :desc)");
                $stmtInsServ->execute([
                    'nom'   => trim($s['nombre'] ?? 'Servicio'),
                    'costo' => floatval($s['costo_base'] ?? 0),
                    'desc'  => trim($s['descripcion'] ?? '')
                ]);
                $id_servicio_final = $pdo->lastInsertId();
            }
        }
    }



    // Paso 4: inserta los repuestos nuevos y guarda su ID
    $id_repuesto_final = null;
    $repuestos = $data['repuestos'] ?? [];
    if (is_array($repuestos)) {
        foreach ($repuestos as $r) {
            $id_r = intval($r['id_repuesto'] ?? 0);
            if ($id_r > 0) {
                $id_repuesto_final = $id_r;
            } else {
                $id_prov = intval($r['id_proveedor'] ?? 0);
                $stmtInsRep = $pdo->prepare("INSERT INTO repuestos (id_proveedor, nombre, precio, stock) VALUES (:prov, :nom, :precio, :stock)");
                $stmtInsRep->execute([
                    'prov'   => $id_prov > 0 ? $id_prov : null,
                    'nom'    => trim($r['nombre'] ?? 'Repuesto'),
                    'precio' => floatval($r['precio'] ?? 0),
                    'stock'  => intval($r['stock'] ?? 0)
                ]);
                $id_repuesto_final = $pdo->lastInsertId();
            }
        }
    }



    // Paso 5: actualiza la orden existente o crea una nueva en ordenes_trabajo
    if ($id_orden > 0) {
        $stmtUpdOrden = $pdo->prepare("UPDATE ordenes_trabajo 
            SET patente = :pat, id_mecanico = :id_mec, fecha_inicio = :f_ini, fecha_fin = :f_fin, 
                estado = :estado, id_servicio = :id_serv, id_repuesto = :id_rep, 
                notas_mecanico = :notas, total = :total 
            WHERE id_orden = :id_orden");
        $stmtUpdOrden->execute([
            'pat'      => $patente,
            'id_mec'   => $id_mecanico,
            'f_ini'    => $fecha_inicio,
            'f_fin'    => $fecha_fin,
            'estado'   => $estado,
            'id_serv'  => $id_servicio_final,
            'id_rep'   => $id_repuesto_final,
            'notas'    => $problema,
            'total'    => $total,
            'id_orden' => $id_orden
        ]);
    } else {
        $stmtInsOrden = $pdo->prepare("INSERT INTO ordenes_trabajo 
            (patente, id_mecanico, fecha_inicio, fecha_fin, estado, id_servicio, id_repuesto, notas_mecanico, total) 
            VALUES (:pat, :id_mec, :f_ini, :f_fin, :estado, :id_serv, :id_rep, :notas, :total)");
        $stmtInsOrden->execute([
            'pat'     => $patente,
            'id_mec'  => $id_mecanico,
            'f_ini'   => $fecha_inicio,
            'f_fin'   => $fecha_fin,
            'estado'  => $estado,
            'id_serv' => $id_servicio_final,
            'id_rep'  => $id_repuesto_final,
            'notas'   => $problema,
            'total'   => $total
        ]);
    }

    // Confirma todos los cambios en la base de datos
    $pdo->commit();
    echo json_encode(["status" => "ok"]);

} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    echo json_encode(["status" => "error", "mensaje" => $e->getMessage()]);
}
?>