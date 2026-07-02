/*
    SISTEMAS DEPENDENTES
    - SIMP
    
    MÓDULOS DEPENDENTES
    - ELEMENTOS HTML
    
*/


let historico = {
    paginas_anteriores: [],
    paginas_seguintes: []
}

function historico_adicionar_pagina(pagina){
    historico['paginas_anteriores'].push(pagina)
    historico['paginas_seguintes'] = []
}

function historico_pagina_atual(){
    let indice_pagina_atual = historico['paginas_anteriores'].length - 1
    let pagina_atual = historico['paginas_anteriores'][indice_pagina_atual]
    pagina_atual()
    
    /*
    let existe_voltar = elemento_existe('card_voltar')
    if(existe_voltar == true){
        if(historico['paginas_anteriores'].length > 1) {
            document.getElementById('card_voltar').style.display = 'flex'
            document.getElementById('card_voltar').style.alignItems = 'center'
        }
        else{
            document.getElementById('card_voltar').style.display = 'none'
        }
    }
    
    let existe_seguinte = elemento_existe('card_seguinte')
    if(existe_seguinte == true){
        if(historico['paginas_seguintes'].length > 0) {
            document.getElementById('card_seguinte').style.display = 'flex'
            document.getElementById('card_seguinte').style.alignItems = 'center'
        }
        else{
            document.getElementById('card_seguinte').style.display = 'none'
        }
    }
    */

}

function historico_pagina_anterior(){
    if(historico['paginas_anteriores'].length > 1) {
        let indice_pagina_anterior = historico['paginas_anteriores'].length - 1
        let pagina_anterior = historico['paginas_anteriores'][indice_pagina_anterior]
        historico['paginas_anteriores'].pop()
        historico['paginas_seguintes'].push(pagina_anterior)
        historico_pagina_atual()
    }
}

function historico_pagina_seguinte(){
    if (historico['paginas_seguintes'].length > 0) {
        let indice_pagina_seguinte = historico['paginas_seguintes'].length - 1
        let pagina_seguinte = historico['paginas_seguintes'][indice_pagina_seguinte]
        historico['paginas_seguintes'].pop()
        historico['paginas_anteriores'].push(pagina_seguinte)
        historico_pagina_atual()
    }
}