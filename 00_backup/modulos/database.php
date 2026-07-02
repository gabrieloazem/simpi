<?php 
    // localhost / ID / Senha / Banco de dados
    
    // $database = mysqlI_connect( Host , Usuário , Senha , Banco de Dados );
    $database = mysqli_connect ( 'localhost', 'root', '', 'banco_de_dados' );
    // $database = mysqli_connect ( 'sql105.infinityfree.com', 'if0_34925955', 'lOG6w7K9Uj6oi', 'if0_34925955_banco_de_dados' );

    // mysqli_set_charset($database, "utf8");
    // $database ->query("SET NAMES 'utf8_general_ci'");    

    return $database ;
?>
