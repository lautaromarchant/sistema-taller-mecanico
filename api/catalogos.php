<?php
require_once "db.php";

$entidad = $_GET['entidad'] ?? '';
$metodo  = $_SERVER['REQUEST_METHOD'];
$data    = json_decode(file_get_contents("php://input"), true) ?? [];

try {
    // ------------------------------------------------------------------------
    // LISTADO (GET)
    // ------------------------------------------------------------------------
    if ($metodo === 'GET') {
        switch ($entidad) {
            case 'clientes':
                $stmt = $pdo->query("SELECT * FROM clientes ORDER BY id_cliente DESC");
                echo json_encode($stmt->fetchAll());
                break;

            case 'vehiculos':
                $stmt = $pdo->query("SELECT v.*, TRIM(CONCAT(c.nombre, ' ', IFNULL(c.apellido, ''))) AS nombre_cliente 
                                     FROM vehiculos v INNER JOIN clientes c ON v.id_cliente = c.id_cliente 
                                     ORDER BY v.patente ASC");
                echo json_encode($stmt->fetchAll());
                break;

            case 'servicios':
                $stmt = $pdo->query("SELECT * FROM servicios ORDER BY id_servicio DESC");
                echo json_encode($stmt->fetchAll());
                break;

            case 'repuestos':
                $stmt = $pdo->query("SELECT r.*, p.nombre_empresa AS nombre_proveedor 
                                     FROM repuestos r LEFT JOIN proveedores p ON r.id_proveedor = p.id_proveedor 
                                     ORDER BY r.id_repuesto DESC");
                echo json_encode($stmt->fetchAll());
                break;

            case 'proveedores':
                $stmt = $pdo->query("SELECT * FROM proveedores ORDER BY id_proveedor DESC");
                echo json_encode($stmt->fetchAll());
                break;

            case 'mecanicos':
                $stmt = $pdo->query("SELECT id_mecanico, nombre, apellido, dni, especialidad, telefono, email, usuario, activo 
                                     FROM mecanicos ORDER BY id_mecanico DESC");
                echo json_encode($stmt->fetchAll());
                break;

            default:
                echo json_encode(["status" => "error", "mensaje" => "Entidad no válida"]);
        }
        exit();
    }



    // ------------------------------------------------------------------------
    // ALTA Y MODIFICACIÓN (POST)
    // ------------------------------------------------------------------------
    if ($metodo === 'POST') {
        switch ($entidad) {
            case 'clientes':
                $id  = intval($data['id_cliente'] ?? 0);
                $nom = trim($data['nombre'] ?? '');
                $ape = trim($data['apellido'] ?? '');
                $dni = trim($data['dni'] ?? '');
                $tel = trim($data['telefono'] ?? '');
                $ema = trim($data['email'] ?? '');

                if ($nom === '' || $dni === '' || $tel === '') throw new Exception("Nombre, DNI y teléfono son obligatorios.");

                if ($id > 0) {
                    $pdo->prepare("UPDATE clientes SET nombre=:nom, apellido=:ape, dni=:dni, telefono=:tel, email=:ema WHERE id_cliente=:id")
                        ->execute(['nom'=>$nom, 'ape'=>$ape, 'dni'=>$dni, 'tel'=>$tel, 'ema'=>$ema, 'id'=>$id]);
                } else {
                    $pdo->prepare("INSERT INTO clientes (nombre, apellido, dni, telefono, email) VALUES (:nom, :ape, :dni, :tel, :ema)")
                        ->execute(['nom'=>$nom, 'ape'=>$ape, 'dni'=>$dni, 'tel'=>$tel, 'ema'=>$ema]);
                }
                break;

            case 'vehiculos':
                $esEdicion = !empty($data['es_edicion']);
                $pat       = strtoupper(trim($data['patente'] ?? ''));
                $id_cli    = intval($data['id_cliente'] ?? 0);
                $marca     = trim($data['marca'] ?? '');
                $modelo    = trim($data['modelo'] ?? '');
                $anio      = intval($data['anio'] ?? date('Y'));
                $color     = trim($data['color'] ?? '');
                $km        = trim($data['kilometraje'] ?? '0 Kms.');

                if ($pat === '' || $id_cli <= 0 || $marca === '' || $modelo === '') {
                    throw new Exception("Patente, dueño, marca y modelo son obligatorios.");
                }

                if ($esEdicion) {
                    $pdo->prepare("UPDATE vehiculos SET id_cliente=:cli, marca=:mar, modelo=:mod, anio=:anio, color=:col, kilometraje=:km WHERE patente=:pat")
                        ->execute(['cli'=>$id_cli, 'mar'=>$marca, 'mod'=>$modelo, 'anio'=>$anio, 'col'=>$color, 'km'=>$km, 'pat'=>$pat]);
                } else {
                    $pdo->prepare("INSERT INTO vehiculos (patente, id_cliente, marca, modelo, anio, color, kilometraje, nivel_combustible, estado_general, inventario, fotos) 
                                   VALUES (:pat, :cli, :mar, :mod, :anio, :col, :km, 50, '', '', '')")
                        ->execute(['pat'=>$pat, 'cli'=>$id_cli, 'mar'=>$marca, 'mod'=>$modelo, 'anio'=>$anio, 'col'=>$color, 'km'=>$km]);
                }
                break;

            case 'servicios':
                $id    = intval($data['id_servicio'] ?? 0);
                $nom   = trim($data['nombre'] ?? '');
                $costo = floatval($data['costo_base'] ?? 0);
                $desc  = trim($data['descripcion'] ?? '');

                if ($nom === '') throw new Exception("El nombre del servicio es obligatorio.");

                if ($id > 0) {
                    $pdo->prepare("UPDATE servicios SET nombre=:nom, costo_base=:costo, descripcion=:desc WHERE id_servicio=:id")
                        ->execute(['nom'=>$nom, 'costo'=>$costo, 'desc'=>$desc, 'id'=>$id]);
                } else {
                    $pdo->prepare("INSERT INTO servicios (nombre, costo_base, descripcion) VALUES (:nom, :costo, :desc)")
                        ->execute(['nom'=>$nom, 'costo'=>$costo, 'desc'=>$desc]);
                }
                break;

            case 'repuestos':
                $id     = intval($data['id_repuesto'] ?? 0);
                $prov   = intval($data['id_proveedor'] ?? 0);
                $nom    = trim($data['nombre'] ?? '');
                $precio = floatval($data['precio'] ?? 0);
                $stock  = intval($data['stock'] ?? 0);

                if ($nom === '') throw new Exception("El nombre del repuesto es obligatorio.");

                if ($id > 0) {
                    $pdo->prepare("UPDATE repuestos SET id_proveedor=:prov, nombre=:nom, precio=:precio, stock=:stock WHERE id_repuesto=:id")
                        ->execute(['prov'=>$prov > 0 ? $prov : null, 'nom'=>$nom, 'precio'=>$precio, 'stock'=>$stock, 'id'=>$id]);
                } else {
                    $pdo->prepare("INSERT INTO repuestos (id_proveedor, nombre, precio, stock) VALUES (:prov, :nom, :precio, :stock)")
                        ->execute(['prov'=>$prov > 0 ? $prov : null, 'nom'=>$nom, 'precio'=>$precio, 'stock'=>$stock]);
                }
                break;

            case 'proveedores':
                $id  = intval($data['id_proveedor'] ?? 0);
                $nom = trim($data['nombre_empresa'] ?? '');
                $tel = trim($data['telefono'] ?? '');
                $dir = trim($data['direccion'] ?? '');
                $ema = trim($data['email'] ?? '');

                if ($nom === '') throw new Exception("El nombre de la empresa es obligatorio.");

                if ($id > 0) {
                    $pdo->prepare("UPDATE proveedores SET nombre_empresa=:nom, telefono=:tel, direccion=:dir, email=:ema WHERE id_proveedor=:id")
                        ->execute(['nom'=>$nom, 'tel'=>$tel, 'dir'=>$dir, 'ema'=>$ema, 'id'=>$id]);
                } else {
                    $pdo->prepare("INSERT INTO proveedores (nombre_empresa, telefono, direccion, email) VALUES (:nom, :tel, :dir, :ema)")
                        ->execute(['nom'=>$nom, 'tel'=>$tel, 'dir'=>$dir, 'ema'=>$ema]);
                }
                break;

            case 'mecanicos':
                $id   = intval($data['id_mecanico'] ?? 0);
                $nom  = trim($data['nombre'] ?? '');
                $ape  = trim($data['apellido'] ?? '');
                $dni  = trim($data['dni'] ?? '');
                $esp  = trim($data['especialidad'] ?? '');
                $tel  = trim($data['telefono'] ?? '');
                $ema  = trim($data['email'] ?? '');
                $usu  = trim($data['usuario'] ?? '');
                $pass = trim($data['password'] ?? '');

                if ($nom === '' || $ape === '' || $dni === '' || $usu === '') {
                    throw new Exception("Nombre, apellido, DNI y usuario son obligatorios.");
                }

                if ($id > 0) {
                    if ($pass !== '') {
                        $hash = password_hash($pass, PASSWORD_DEFAULT);
                        $pdo->prepare("UPDATE mecanicos SET nombre=:nom, apellido=:ape, dni=:dni, especialidad=:esp, telefono=:tel, email=:ema, usuario=:usu, password=:pass WHERE id_mecanico=:id")
                            ->execute(['nom'=>$nom, 'ape'=>$ape, 'dni'=>$dni, 'esp'=>$esp, 'tel'=>$tel, 'ema'=>$ema, 'usu'=>$usu, 'pass'=>$hash, 'id'=>$id]);
                    } else {
                        $pdo->prepare("UPDATE mecanicos SET nombre=:nom, apellido=:ape, dni=:dni, especialidad=:esp, telefono=:tel, email=:ema, usuario=:usu WHERE id_mecanico=:id")
                            ->execute(['nom'=>$nom, 'ape'=>$ape, 'dni'=>$dni, 'esp'=>$esp, 'tel'=>$tel, 'ema'=>$ema, 'usu'=>$usu, 'id'=>$id]);
                    }
                } else {
                    if ($pass === '') throw new Exception("Debe ingresar una contraseña para el nuevo mecánico.");
                    $hash = password_hash($pass, PASSWORD_DEFAULT);
                    $pdo->prepare("INSERT INTO mecanicos (nombre, apellido, dni, especialidad, telefono, email, usuario, password, activo) VALUES (:nom, :ape, :dni, :esp, :tel, :ema, :usu, :pass, 1)")
                        ->execute(['nom'=>$nom, 'ape'=>$ape, 'dni'=>$dni, 'esp'=>$esp, 'tel'=>$tel, 'ema'=>$ema, 'usu'=>$usu, 'pass'=>$hash]);
                }
                break;
        }
        echo json_encode(["status" => "ok"]);
        exit();
    }



    // ------------------------------------------------------------------------
    // BAJA (DELETE) - Protegida por integridad referencial
    // ------------------------------------------------------------------------
    if ($metodo === 'DELETE') {
        $id = $data['id'] ?? '';
        switch ($entidad) {
            case 'clientes':
                $pdo->prepare("DELETE FROM clientes WHERE id_cliente = :id")->execute(['id' => intval($id)]);
                break;
            case 'vehiculos':
                $pdo->prepare("DELETE FROM vehiculos WHERE patente = :id")->execute(['id' => strtoupper(trim($id))]);
                break;
            case 'servicios':
                $pdo->prepare("DELETE FROM servicios WHERE id_servicio = :id")->execute(['id' => intval($id)]);
                break;
            case 'repuestos':
                $pdo->prepare("DELETE FROM repuestos WHERE id_repuesto = :id")->execute(['id' => intval($id)]);
                break;
            case 'proveedores':
                $pdo->prepare("DELETE FROM proveedores WHERE id_proveedor = :id")->execute(['id' => intval($id)]);
                break;
            case 'mecanicos':
                // Intenta eliminar físicamente; si tiene órdenes asociadas, realiza baja lógica (activo = 0)
                try {
                    $pdo->prepare("DELETE FROM mecanicos WHERE id_mecanico = :id")->execute(['id' => intval($id)]);
                } catch (PDOException $ex) {
                    $pdo->prepare("UPDATE mecanicos SET activo = 0 WHERE id_mecanico = :id")->execute(['id' => intval($id)]);
                    echo json_encode(["status" => "ok", "mensaje" => "El mecánico tiene órdenes históricas: se realizó baja lógica (inactivo)."]);
                    exit();
                }
                break;
        }
        echo json_encode(["status" => "ok"]);
        exit();
    }

} catch (PDOException $e) {
    if ($e->getCode() == 23000) {
        echo json_encode(["status" => "error", "mensaje" => "No se puede eliminar o duplicar el registro porque está vinculado a otros datos."]);
    } else {
        echo json_encode(["status" => "error", "mensaje" => "Error en BD: " . $e->getMessage()]);
    }
} catch (Exception $e) {
    echo json_encode(["status" => "error", "mensaje" => $e->getMessage()]);
}
?>