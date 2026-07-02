function pasta(caminho){
    console.log(caminho)
    
    $.ajax ({
        url: '../00 Scripts/pasta.php', 
        type: 'POST',
        async: false,
        data: { 
            caminho: caminho
        },
        success: function ( resultado ) {
            console.log(resultado)
        }
    })

}