<?php
require_once "db.php";

$data = json_decode(file_get_contents("php://input"), true);

if (!$data) {
    echo json_encode(["status" => "error", "mensaje" => "No se recibieron datos válidos"]);
    exit();
}

try {
    $pdo->beginTransaction();

    $id_orden       = intval($data['id_orden'] ?? 0);
    $estado         = trim($data['estado'] ?? 'Ingresado');
    $id_cliente_in  = intval($data['id_cliente'] ?? 0);
    $nombre_cliente = trim($data['nombre_cliente'] ?? '');
    $dni_cliente    = trim($data['dni_cliente'] ?? '');
    $tel_cliente    = trim($data['telefono_cliente'] ?? 'S/D');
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
    $mano_obra      = floatval($data['mano_obra'] ?? 0);
    $metodo_pago    = trim($data['metodo_pago'] ?? 'Efectivo');
    $cuotas         = intval($data['cuotas'] ?? 1);
    $estado_pago    = trim($data['estado_pago'] ?? 'Pendiente');
    $total          = floatval($data['total'] ?? 0);
    $fecha_inicio   = !empty($data['fecha_inicio']) ? $data['fecha_inicio'] : date('Y-m-d H:i:s');
    $fecha_fin      = !empty($data['fecha_fin']) ? $data['fecha_fin'] : null;

    if ($patente === '' || $id_mecanico <= 0 || ($id_cliente_in <= 0 && $nombre_cliente === '')) {
        throw new Exception("Faltan datos obligatorios (cliente, patente o mecánico).");
    }



    // Paso 1: Identificar al cliente por su ID exacto o DNI para evitar reasignar autos por nombres repetidos
    if ($id_cliente_in > 0) {
        $id_cliente = $id_cliente_in;
    } else {
        $cli = null;
        if ($dni_cliente !== '') {
            $stmtDni = $pdo->prepare("SELECT id_cliente FROM clientes WHERE dni = :dni LIMIT 1");
            $stmtDni->execute(['dni' => $dni_cliente]);
            $cli = $stmtDni->fetch();
        }

        if ($cli) {
            $id_cliente = $cli['id_cliente'];
        } else {
            $partesNombre = explode(" ", $nombre_cliente, 2);
            $nomCli = $partesNombre[0];
            $apeCli = $partesNombre[1] ?? '';
            $dniFinal = $dni_cliente !== '' ? $dni_cliente : ('S/D-' . substr(uniqid(), -6));

            $stmtInsCli = $pdo->prepare("INSERT INTO clientes (nombre, apellido, dni, telefono) VALUES (:nom, :ape, :dni, :tel)");
            $stmtInsCli->execute([
                'nom' => $nomCli,
                'ape' => $apeCli,
                'dni' => $dniFinal,
                'tel' => $tel_cliente !== '' ? $tel_cliente : 'S/D'
            ]);
            $id_cliente = $pdo->lastInsertId();
        }
    }



    // Paso 2: Insertar o actualizar vehículo manteniendo la integridad del propietario
    $stmtVeh = $pdo->prepare("SELECT patente, id_cliente FROM vehiculos WHERE patente = :pat");
    $stmtVeh->execute(['pat' => $patente]);
    $vehExistente = $stmtVeh->fetch();

    if ($vehExistente) {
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



    // Paso 3: Si es una edición, restaurar stock previo y limpiar detalles anteriores para recalcular
    $estadoAnterior = '';
    if ($id_orden > 0) {
        $stmtEst = $pdo->prepare("SELECT estado FROM ordenes_trabajo WHERE id_orden = :id");
        $stmtEst->execute(['id' => $id_orden]);
        $estadoAnterior = $stmtEst->fetchColumn() ?: '';

        if ($estadoAnterior !== 'Cancelado') {
            $stmtOldRep = $pdo->prepare("SELECT id_repuesto, cantidad FROM detalle_repuestos WHERE id_orden = :id");
            $stmtOldRep->execute(['id' => $id_orden]);
            while ($old = $stmtOldRep->fetch()) {
                $pdo->prepare("UPDATE repuestos SET stock = stock + :cant WHERE id_repuesto = :id_r")
                    ->execute(['cant' => $old['cantidad'], 'id_r' => $old['id_repuesto']]);
            }
        }

        $pdo->prepare("DELETE FROM detalle_servicios WHERE id_orden = :id")->execute(['id' => $id_orden]);
        $pdo->prepare("DELETE FROM detalle_repuestos WHERE id_orden = :id")->execute(['id' => $id_orden]);

        $stmtUpdOrden = $pdo->prepare("UPDATE ordenes_trabajo 
            SET patente = :pat, id_mecanico = :id_mec, fecha_inicio = :f_ini, fecha_fin = :f_fin, 
                estado = :estado, notas_mecanico = :notas, mano_obra = :mo, 
                metodo_pago = :mp, cuotas = :cuotas, estado_pago = :ep, total = :total 
            WHERE id_orden = :id_orden");
        $stmtUpdOrden->execute([
            'pat'      => $patente,
            'id_mec'   => $id_mecanico,
            'f_ini'    => $fecha_inicio,
            'f_fin'    => $fecha_fin,
            'estado'   => $estado,
            'notas'    => $problema,
            'mo'       => $mano_obra,
            'mp'       => $metodo_pago,
            'cuotas'   => $cuotas,
            'ep'       => $estado_pago,
            'total'    => $total,
            'id_orden' => $id_orden
        ]);
    } else {
        $stmtInsOrden = $pdo->prepare("INSERT INTO ordenes_trabajo 
            (patente, id_mecanico, fecha_inicio, fecha_fin, estado, notas_mecanico, mano_obra, metodo_pago, cuotas, estado_pago, total) 
            VALUES (:pat, :id_mec, :f_ini, :f_fin, :estado, :notas, :mo, :mp, :cuotas, :ep, :total)");
        $stmtInsOrden->execute([
            'pat'    => $patente,
            'id_mec' => $id_mecanico,
            'f_ini'  => $fecha_inicio,
            'f_fin'  => $fecha_fin,
            'estado' => $estado,
            'notas'  => $problema,
            'mo'     => $mano_obra,
            'mp'     => $metodo_pago,
            'cuotas' => $cuotas,
            'ep'     => $estado_pago,
            'total'  => $total
        ]);
        $id_orden = $pdo->lastInsertId();
    }



    // Paso 4: Guardar TODOS los servicios en detalle_servicios usando el catálogo sin duplicar
    $servicios = $data['servicios'] ?? [];
    if (is_array($servicios)) {
        $stmtInsDetServ = $pdo->prepare("INSERT INTO detalle_servicios (id_orden, id_servicio, cantidad, precio_aplicado) 
                                         VALUES (:id_ord, :id_serv, :cant, :precio)");
        foreach ($servicios as $s) {
            $id_s   = intval($s['id_servicio'] ?? 0);
            $cant_s = max(1, intval($s['cantidad'] ?? 1));
            $precio = floatval($s['costo_base'] ?? 0);

            if ($id_s <= 0) {
                $nomServ = trim($s['nombre'] ?? 'Servicio');
                $stmtBusqServ = $pdo->prepare("SELECT id_servicio FROM servicios WHERE LOWER(nombre) = LOWER(:nom) LIMIT 1");
                $stmtBusqServ->execute(['nom' => $nomServ]);
                $id_s = intval($stmtBusqServ->fetchColumn());

                if ($id_s <= 0) {
                    $stmtInsServ = $pdo->prepare("INSERT INTO servicios (nombre, costo_base, descripcion) VALUES (:nom, :costo, :desc)");
                    $stmtInsServ->execute([
                        'nom'   => $nomServ,
                        'costo' => $precio,
                        'desc'  => trim($s['descripcion'] ?? '')
                    ]);
                    $id_s = $pdo->lastInsertId();
                }
            }

            $stmtInsDetServ->execute([
                'id_ord'  => $id_orden,
                'id_serv' => $id_s,
                'cant'    => $cant_s,
                'precio'  => $precio
            ]);
        }
    }



    // Paso 5: Guardar TODOS los repuestos en detalle_repuestos y descontar stock real
    $repuestos = $data['repuestos'] ?? [];
    if (is_array($repuestos)) {
        $stmtInsDetRep = $pdo->prepare("INSERT INTO detalle_repuestos (id_orden, id_repuesto, cantidad, precio_aplicado) 
                                        VALUES (:id_ord, :id_rep, :cant, :precio)");
        foreach ($repuestos as $r) {
            $id_r   = intval($r['id_repuesto'] ?? 0);
            $cant_r = max(1, intval($r['cantidad'] ?? 1));
            $precio = floatval($r['precio'] ?? 0);

            if ($id_r <= 0) {
                $nomRep = trim($r['nombre'] ?? 'Repuesto');
                $stmtBusqRep = $pdo->prepare("SELECT id_repuesto FROM repuestos WHERE LOWER(nombre) = LOWER(:nom) LIMIT 1");
                $stmtBusqRep->execute(['nom' => $nomRep]);
                $id_r = intval($stmtBusqRep->fetchColumn());

                if ($id_r <= 0) {
                    $id_prov = intval($r['id_proveedor'] ?? 0);
                    $stmtInsRep = $pdo->prepare("INSERT INTO repuestos (id_proveedor, nombre, precio, stock) VALUES (:prov, :nom, :precio, :stock)");
                    $stmtInsRep->execute([
                        'prov'   => $id_prov > 0 ? $id_prov : null,
                        'nom'    => $nomRep,
                        'precio' => $precio,
                        'stock'  => max($cant_r, intval($r['stock'] ?? 0))
                    ]);
                    $id_r = $pdo->lastInsertId();
                }
            }

            // Validar y descontar stock si la orden no está cancelada
            if ($estado !== 'Cancelado') {
                $stmtStock = $pdo->prepare("SELECT nombre, stock FROM repuestos WHERE id_repuesto = :id_r");
                $stmtStock->execute(['id_r' => $id_r]);
                $repDB = $stmtStock->fetch();

                if ($repDB && intval($repDB['stock']) < $cant_r) {
                    throw new Exception("Stock insuficiente para '" . $repDB['nombre'] . "' (disponible: " . $repDB['stock'] . ").");
                }

                $pdo->prepare("UPDATE repuestos SET stock = stock - :cant WHERE id_repuesto = :id_r")
                    ->execute(['cant' => $cant_r, 'id_r' => $id_r]);
            }

            $stmtInsDetRep->execute([
                'id_ord' => $id_orden,
                'id_rep' => $id_r,
                'cant'   => $cant_r,
                'precio' => $precio
            ]);
        }
    }

    $pdo->commit();
    echo json_encode(["status" => "ok", "id_orden" => $id_orden]);

} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    echo json_encode(["status" => "error", "mensaje" => $e->getMessage()]);
}
?>