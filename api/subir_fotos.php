<?php
header('Content-Type: application/json');

// Valida que la petición sea POST y traiga archivos adjuntos
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || empty($_FILES['fotos'])) {
    echo json_encode(["status" => "error", "mensaje" => "No se recibieron imágenes válidas"]);
    exit();
}



// Crea la carpeta de destino si todavía no existe
$carpetaFisica = "../uploads/fotos/";
if (!is_dir($carpetaFisica)) {
    mkdir($carpetaFisica, 0777, true);
}

$patente = preg_replace('/[^a-zA-Z0-9]/', '', strtolower($_POST['patente'] ?? 'vehiculo'));
if ($patente === '') $patente = 'vehiculo';

$extensionesPermitidas = ['jpg', 'jpeg', 'png', 'webp'];
$rutasGuardadas = [];
$archivos = $_FILES['fotos'];
$cantidad = is_array($archivos['name']) ? count($archivos['name']) : 1;



// Recorre las imágenes recibidas, valida su extensión y las guarda en el servidor
for ($i = 0; $i < $cantidad; $i++) {
    $nombreOriginal = is_array($archivos['name']) ? $archivos['name'][$i] : $archivos['name'];
    $tmpName        = is_array($archivos['tmp_name']) ? $archivos['tmp_name'][$i] : $archivos['tmp_name'];
    $error          = is_array($archivos['error']) ? $archivos['error'][$i] : $archivos['error'];

    if ($error !== UPLOAD_ERR_OK) continue;

    $ext = strtolower(pathinfo($nombreOriginal, PATHINFO_EXTENSION));
    if (!in_array($ext, $extensionesPermitidas)) continue;

    $nombreFinal = $patente . "_" . uniqid() . "." . $ext;
    if (move_uploaded_file($tmpName, $carpetaFisica . $nombreFinal)) {
        $rutasGuardadas[] = "uploads/fotos/" . $nombreFinal;
    }
}

echo json_encode([
    "status" => "ok",
    "rutas" => $rutasGuardadas
]);
?>