<?php 
    // localhost / ID / Senha / Banco de dados
    
    $database = mysqli_connect ( 
        'hoost', 
        'root', 
        '', 
        'cla' 
    );
    // $database = mysqli_connect ( 'localhost', 'root', '', 'banco_de_dados' );

    return $database ;
?>
