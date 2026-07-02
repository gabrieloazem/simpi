<?php
if(isset($_FILES['meu_arquivo']) && isset($_POST['destino'])){
    $nome = $_FILES['meu_arquivo']['name'];
    $tmp  = $_FILES['meu_arquivo']['tmp_name'];

    // Sanitiza o caminho informado (evita ../ e caracteres perigosos)
    $destino_subpasta = preg_replace('/[^a-zA-Z0-9_\-\/]/', '', $_POST['destino']);

    // Caminho relativo à raiz do projeto
    $base_path = dirname(__DIR__) . "/";  // sobe 1 nível a partir de /00_modulos/

    $pasta_destino = $base_path . $destino_subpasta . "/";
    if(!is_dir($pasta_destino)){
        mkdir($pasta_destino, 0777, true);
    }

    $destino = $pasta_destino . basename($nome);

    if(move_uploaded_file($tmp, $destino)){
        echo "Arquivo salvo em: $destino_subpasta/" . basename($nome);
    } else {
        echo "Falha no upload.";
    }
} else {
    echo "Requisição inválida.";
}
