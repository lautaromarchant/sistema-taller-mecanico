<?php
// Configuración de respuesta JSON y datos de conexión a MySQL
header("Content-Type: application/json; charset=UTF-8");

$host = "localhost";
$db_name = "taller_mecanico";
$username = "root";
$password = "";



// Conexión a la base de datos usando PDO con manejo de errores
try {
    $pdo = new PDO("mysql:host=" . $host . ";dbname=" . $db_name . ";charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    echo json_encode(["error" => "Error de conexión: " . $e->getMessage()]);
    exit();
}
?>