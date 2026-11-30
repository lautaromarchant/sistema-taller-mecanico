<?php
require_once "db.php";

$data = json_decode(file_get_contents("php://input"), true);
$id_orden = intval($data['id_orden'] ?? 0);

if ($id_orden <= 0) {
    echo json_encode(["status" => "error", "mensaje" => "ID de orden inválido"]);
    exit();
}

try {
    $pdo->beginTransaction();

    // Restaurar stock de repuestos si la orden no estaba cancelada
    $stmtOrd = $pdo->prepare("SELECT estado FROM ordenes_trabajo WHERE id_orden = :id");
    $stmtOrd->execute(['id' => $id_orden]);
    $estado = $stmtOrd->fetchColumn();

    if (!$estado) {
        throw new Exception("La orden no existe.");
    }

    if ($estado !== 'Cancelado') {
        $stmtRep = $pdo->prepare("SELECT id_repuesto, cantidad FROM detalle_repuestos WHERE id_orden = :id");
        $stmtRep->execute(['id' => $id_orden]);
        while ($item = $stmtRep->fetch()) {
            $pdo->prepare("UPDATE repuestos SET stock = stock + :cant WHERE id_repuesto = :id_r")
                ->execute(['cant' => $item['cantidad'], 'id_r' => $item['id_repuesto']]);
        }
    }

    // Elimina la orden (detalle_servicios y detalle_repuestos se eliminan por cascada de detalle)
    $stmtDel = $pdo->prepare("DELETE FROM ordenes_trabajo WHERE id_orden = :id");
    $stmtDel->execute(['id' => $id_orden]);

    $pdo->commit();
    echo json_encode(["status" => "ok", "mensaje" => "Orden eliminada y stock restaurado."]);

} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    echo json_encode(["status" => "error", "mensaje" => $e->getMessage()]);
}
?>