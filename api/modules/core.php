<?php

function sendResponse($data) {
    echo json_encode([
        'data' => $data,
        'error' => null
    ]);
    exit;
}

function sendError($erro) {
    echo json_encode([
        'data' => [],
        'error' => $erro
    ]);
    exit;
}

function connectDatabase() {
    static $conn = null; 

    if ($conn === null) {
        $isLocal = ($_SERVER['HTTP_HOST'] === 'localhost' || $_SERVER['HTTP_HOST'] === '127.0.0.1');

        $host     = $isLocal ? 'localhost' : 'dfd_mysql';
        $username = $isLocal ? 'root'      : 'dfd_user';
        $password = $isLocal ? ''          : 'byNC9019mLZx';
        $db_name  = 'cla';

        try {
            $conn = new PDO(
                "mysql:host={$host};dbname={$db_name};charset=utf8",
                $username,
                $password,
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_TIMEOUT => 5
                ]
            );
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(["ok" => false, "mensagem" => "Erro de conexão"]);
            exit;
        }
    }

    return $conn;
}

function auth($db, $id) {
    $stmt = $db->prepare("SELECT id FROM usuarios WHERE id = ?");
    $stmt -> execute([$id]);
    $usuario = $stmt->fetch();

    if (!$usuario) {
        sendError(401);
    }
}