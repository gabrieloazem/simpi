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
        tipo,
        numero,
        etapa_atual AS etapa,
        desde2 AS ultimo_despacho,
        carga
    FROM cla_processos
    WHERE ( migradoSei = 'S'
    OR migradoSEI = 'SIM' )
    ORDER BY id DESC
";

$dados = $db->query($sql)->fetchAll();

sendResponse($dados);