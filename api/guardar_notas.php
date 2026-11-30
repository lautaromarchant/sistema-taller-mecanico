<?php
require_once "db.php";

// Leer el cuerpo de la petición POST enviada por JSON
$data = json_decode(file_get_contents("php://input"), true);

if (isset($data['id_orden']) && isset($data['notas'])) {
    try {
        $sql = "UPDATE ordenes_trabajo SET notas_mecanico = :notas WHERE id_orden = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            'notas' => $data['notas'],
            'id' => $data['id_orden']
        ]);

        echo json_encode(["status" => "ok", "mensaje" => "Notas actualizadas correctamente"]);
    } catch (Exception $e) {
        echo json_encode(["status" => "error", "mensaje" => $e->getMessage()]);
    }
} else {
    echo json_encode(["status" => "error", "mensaje" => "Datos incompletos"]);
}
?>