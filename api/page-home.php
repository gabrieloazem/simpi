<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, User-Agent");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit();
}

require_once __DIR__ . '/modules/core.php';

function getUserInfo($db, $userId) {
    $sql = "
        SELECT 
            id, 
            login AS nome,
            setor
        FROM usuarios 
        WHERE id = ?
    ";

    $stmt = $db -> prepare($sql);
    $stmt -> execute([$userId]);
    return $stmt -> fetch() ; 
}

function getProcessos($db, $setor){
    $sql = "
        SELECT 
            id,
            numero,
            etapa_atual,
            desde2,
            carga
        FROM cla_processos
        WHERE id > 0
        ORDER BY id DESC
    ";

    return $db->query($sql)->fetchAll();
}

$db = connectDatabase();

$result = [];

$userId = $_GET['user'] ?? null;
auth($db, $userId);

$result['user'] = getUserInfo($db, $userId) ;
$setor = $result['user']['setor'] ;

$result['menu'] = ['Geral', 'Sair'];

$result['processos'] = getProcessos($db, $setor) ;
sendResponse($result);