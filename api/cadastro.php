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

$setor = $_GET['setor'] ?? '';
$user = $_GET['user'] ?? '';
$password = $_GET['password'] ?? '';
$nome = $_GET['nome'] ?? '';
$cargo = $_GET['cargo'] ?? '';
$email = $_GET['email'] ?? '';
$matricula = $_GET['matricula'] ?? '';

$sql = "
    SELECT 
        id
    FROM usuarios
    WHERE login = '$user'
";

$dados = $db->query($sql)->fetchAll();
if($dados){
    sendError(409) ;
}
else{
    $sql = "
        INSERT INTO usuarios (sistema, setor, login, senha, nome, cargo, email, matricula) VALUES
        ( 'SIMP', ?, ?, ?, ?, ?, ?, ?)
    ";
    
    $stmt = $db -> prepare($sql) ;
    $stmt -> execute([
        $setor, 
        $user, 
        $password,
        $nome, 
        $cargo, 
        $email, 
        $matricula
    ]) ;

    sendResponse(200);
}