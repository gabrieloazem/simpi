function elem2(config) {
    
    const {
        tipo,
        categoria,
        id,
        classes,
        destino,
        texto,
        imagem,
        onClick
    } = config;
    
    // Tipo
    var elemento = document.createElement(`${tipo}`);
    
    // ID
    if(id != undefined && id != ''){
        elemento.setAttribute("id", id);
    }
    
    // CSS
    if (classes != undefined && classes != '') {
        elemento.className = classes;
    }
    
    // Texto
    if(texto != undefined && texto != ''){
        if (tipo == 'option') {
            elemento.innerText = texto;
        } 
        if (tipo != 'option') {
            elemento.innerHTML = texto;
        }
    }
    
    if (Array.isArray(imagem) && imagem.length === 2) {
        elemento.style.background = `url("${imagem[0]}.${imagem[1]}")`;
        elemento.style.backgroundSize = '100% 100%';
        elemento.style.backgroundRepeat = 'no-repeat';
    }
    
    if (onClick && typeof onClick === 'function') {
        elemento.addEventListener('click', onClick);
    }
    
    // Destino
    if (tipo === 'option') {
        // Para <option>, destino[0] é o ID do select
        document.getElementById(destino[0]).appendChild(elemento);
    } 
    else if (destino[0] === 'body') {
        document.getElementsByTagName("body")[0].appendChild(elemento);
    } 
    else {
        if (destino.length === 1) {
            document.getElementById(`${destino[0]}`).appendChild(elemento);
        } 
        else if (destino.length === 2) {
            document.getElementsByClassName(`${destino[0]}`)[destino[1]].appendChild(elemento);
        }
    }
}


function remover_elemento(id) {
 var elemento = document.getElementById(id);
 if(document.body.contains(elemento)) {
  elemento.remove()
 }
}

function removerOpcoes(nome){
 while(document.body.contains ( document.getElementsByClassName(nome)[0]) == true  ) {
  document.getElementsByClassName(nome)[0].remove()
 }
}

function id (nome){
 return document.getElementById(nome)
}

function classe (nome,indice){
 return document.getElementsByClassName(nome)[indice]
}

