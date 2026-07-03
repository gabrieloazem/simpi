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
    update cla_processos 
    set tipo = 'Licitatório'
    WHERE sistema = 'S';

    update cla_processos 
    set tipo = 'Prorrogação'
    WHERE sistema = 'N';

    update cla_processos 
    set tipo = 'Dispensa'
    WHERE sistema = '2';

    update cla_processos 
    set tipo = 'Inexigibilidade'
    WHERE sistema = '3';

    update cla_processos 
    set tipo = 'Emergêncial'
    WHERE sistema = 'E';

    update cla_processos 
    set tipo = 'Adesão'
    WHERE sistema = 'ADESÃO';
";

$dados = $db->query($sql)->fetchAll();

sendResponse($dados);