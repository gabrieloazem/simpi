<?php
header('Content-Type: application/json');

$caminho = $_POST['caminho'] ?? '';

if (!$caminho) {
    echo json_encode(false);
    exit;
}

// Caminho base do projeto (um nível acima de 00_modulos)
$base = realpath(__DIR__ . '/../');

// Caminho absoluto do arquivo/pasta solicitado
$caminho_real = realpath($base . '/' . $caminho);

// Se não conseguiu resolver ou caminho está fora da base, retorna false
if (!$caminho_real || strpos($caminho_real, $base) !== 0) {
    echo json_encode(false);
    exit;
}

// Retorna true ou false conforme existência
echo json_encode(file_exists($caminho_real));