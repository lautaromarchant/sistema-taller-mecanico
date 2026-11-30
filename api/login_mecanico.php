<?php
require_once "db.php";

$data = json_decode(file_get_contents("php://input"), true);
$accion = $data['accion'] ?? '';



// Proceso de inicio de sesión con validación de hash bcrypt y migración automática de claves antiguas
if ($accion === 'login') {
    $usuario  = trim($data['usuario'] ?? '');
    $password = trim($data['password'] ?? '');

    $stmt = $pdo->prepare("SELECT * FROM mecanicos WHERE LOWER(usuario) = LOWER(:usuario) AND activo = 1 LIMIT 1");
    $stmt->execute(['usuario' => $usuario]);
    $mecanico = $stmt->fetch();

    $autenticado = false;
    if ($mecanico) {
        if (password_verify($password, $mecanico['password'])) {
            $autenticado = true;
        } elseif ($mecanico['password'] === $password) {
            // Si la contraseña estaba en texto plano, la encripta automáticamente en la base de datos
            $nuevoHash = password_hash($password, PASSWORD_DEFAULT);
            $upd = $pdo->prepare("UPDATE mecanicos SET password = :hash WHERE id_mecanico = :id");
            $upd->execute(['hash' => $nuevoHash, 'id' => $mecanico['id_mecanico']]);
            $autenticado = true;
        }
    }

    if ($autenticado) {
        unset($mecanico['password']);
        echo json_encode(["status" => "ok", "mecanico" => $mecanico]);
    } else {
        echo json_encode(["status" => "error", "mensaje" => "Usuario o contraseña incorrectos, o cuenta desactivada."]);
    }
}



// Proceso de registro de nuevo mecánico con contraseña encriptada
if ($accion === 'registro') {
    $nombre       = trim($data['nombre'] ?? '');
    $apellido     = trim($data['apellido'] ?? '');
    $dni          = trim($data['dni'] ?? '');
    $especialidad = trim($data['especialidad'] ?? '');
    $telefono     = trim($data['telefono'] ?? '');
    $email        = trim($data['email'] ?? '');
    $usuario      = trim($data['usuario'] ?? '');
    $password     = trim($data['password'] ?? '');

    if (empty($nombre) || empty($dni) || empty($usuario) || empty($password)) {
        echo json_encode(["status" => "error", "mensaje" => "Por favor complete todos los campos obligatorios."]);
        exit();
    }

    try {
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("INSERT INTO mecanicos (nombre, apellido, dni, especialidad, telefono, email, usuario, password, activo) 
                               VALUES (:nom, :ape, :dni, :esp, :tel, :mail, :usu, :pass, 1)");
        $stmt->execute([
            'nom'  => $nombre,
            'ape'  => $apellido,
            'dni'  => $dni,
            'esp'  => $especialidad,
            'tel'  => $telefono,
            'mail' => $email,
            'usu'  => $usuario,
            'pass' => $hash
        ]);

        echo json_encode([
            "status" => "ok",
            "mecanico" => [
                "id_mecanico" => $pdo->lastInsertId(),
                "nombre"      => $nombre,
                "apellido"    => $apellido,
                "usuario"     => $usuario
            ]
        ]);
    } catch (PDOException $e) {
        if ($e->getCode() == 23000) {
            echo json_encode(["status" => "error", "mensaje" => "El DNI o el nombre de usuario ya se encuentran registrados."]);
        } else {
            echo json_encode(["status" => "error", "mensaje" => "Error en BD: " . $e->getMessage()]);
        }
    }
}
?>