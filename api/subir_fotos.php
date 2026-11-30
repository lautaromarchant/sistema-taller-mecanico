<?php
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["status" => "error", "mensaje" => "Método no permitido"]);
    exit();
}

if (empty($_FILES['fotos'])) {
    echo json_encode(["status" => "error", "mensaje" => "No se recibieron imágenes"]);
    exit();
}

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

for ($i = 0; $i < $cantidad; $i++) {
    $nombreOriginal = is_array($archivos['name']) ? $archivos['name'][$i] : $archivos['name'];
    $tmpName        = is_array($archivos['tmp_name']) ? $archivos['tmp_name'][$i] : $archivos['tmp_name'];
    $error          = is_array($archivos['error']) ? $archivos['error'][$i] : $archivos['error'];

    if ($error !== UPLOAD_ERR_OK) continue;

    $ext = strtolower(pathinfo($nombreOriginal, PATHINFO_EXTENSION));
    if (!in_array($ext, $extensionesPermitidas)) continue;

    $nombreFinal = $patente . "_" . uniqid() . "." . $ext;
    $destinoFisico = $carpetaFisica . $nombreFinal;

    if (move_uploaded_file($tmpName, $destinoFisico)) {
        // Ruta relativa desde detalle.html para guardar en BD y usar en <img src="...">
        $rutasGuardadas[] = "uploads/fotos/" . $nombreFinal;
    }
}

echo json_encode([
    "status" => "ok",
    "rutas" => $rutasGuardadas
]);
?>