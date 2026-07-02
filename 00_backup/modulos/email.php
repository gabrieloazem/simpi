<?php

    $remetente = $_POST['remetente'];
    $destinatario = $_POST['destinatario'] ;
    $assunto = $_POST['assunto'] ;
    $mensagem = $_POST['mensagem'] ;

    $headers  = "From: $remetente <'j'>\r\n";
    $headers .= "Reply-To: $remetente\r\n";
    $headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
    
    mail($destinatario,$assunto,$mensagem,$headers);
     
?>
