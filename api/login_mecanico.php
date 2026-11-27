<?php
require_once "db.php";

// Recibe el JSON enviado desde el formulario de login o registro
$data = json_decode(file_get_contents("php://input"), true);
$accion = $data['accion'] ?? '';



// Proceso de inicio de sesión: busca el usuario y contraseña en la tabla mecanicos
if ($accion === 'login') {
    $usuario = trim($data['usuario'] ?? '');
    $password = trim($data['password'] ?? '');

    $stmt = $pdo->prepare("SELECT * FROM mecanicos WHERE LOWER(usuario) = LOWER(:usuario) AND password = :pass");
    $stmt->execute(['usuario' => $usuario, 'pass' => $password]);
    $mecanico = $stmt->fetch();

    if ($mecanico) {
        echo json_encode(["status" => "ok", "mecanico" => $mecanico]);
    } else {
        echo json_encode(["status" => "error", "mensaje" => "Usuario o contraseña incorrectos"]);
    }
}



// Proceso de registro: valida campos obligatorios e inserta un mecánico nuevo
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
        $stmt = $pdo->prepare("INSERT INTO mecanicos (nombre, apellido, dni, especialidad, telefono, email, usuario, password) VALUES (:nom, :ape, :dni, :esp, :tel, :mail, :usu, :pass)");
        $stmt->execute([
            'nom'  => $nombre,
            'ape'  => $apellido,
            'dni'  => $dni,
            'esp'  => $especialidad,
            'tel'  => $telefono,
            'mail' => $email,
            'usu'  => $usuario,
            'pass' => $password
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