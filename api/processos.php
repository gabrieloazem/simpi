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

$db = connectDatabase();

$sql = "
    SELECT 
        id, 
        numero, 
        etapa_atual, 
        desde2, 
        carga 
    FROM cla_processos
";
;
$dados = $db->query($sql)->fetchAll();

sendResponse($dados);