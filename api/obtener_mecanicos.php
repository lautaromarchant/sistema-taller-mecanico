<?php
require_once "db.php";

try {
    $stmt = $pdo->query("SELECT id_mecanico, nombre FROM mecanicos");
    echo json_encode($stmt->fetchAll());
} catch (Exception $e) {
    echo json_encode(["error" => $e->getMessage()]);
}
?>