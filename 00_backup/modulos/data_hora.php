<?php 
// --- ADICIONE ESTAS LINHAS AQUI ---
    header("Access-Control-Allow-Origin: *"); // Permite acesso de qualquer origem
    header("Access-Control-Allow-Methods: POST, GET, OPTIONS"); // Permite os métodos usados
    header("Access-Control-Allow-Headers: Content-Type"); // Permite cabeçalhos

    date_default_timezone_set('America/Sao_Paulo');

    $dia = date("d") ;
    $mes = date("m") ;
    $ano = date("Y") ;
    $hora = date("H") ;
    $minuto = date("i") ;
    $segundos = date("s") ;

    echo ("$dia/$mes/$ano às $hora:$minuto:$segundos") ;
?>
