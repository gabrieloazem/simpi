/*
    Cada sistema deve implementar o caminho
    
    arquivo_config = {
        destino: 'anotacoes/'
    }
*/

async function enviar_arquivo(config) {
    const {
        destino,
        nome_do_arquivo,
        extensao_nova
    } = config
    
    if (!destino) {
        alert('Caminho inválido!')
        return
    }

    let arquivo = inputArquivo.files[0]
    if (!arquivo) {
        alert("Selecione um arquivo antes de enviar")
        return
    }

    // Define nome final do arquivo
    let extensaoOriginal = arquivo.name.split(".").pop()
    let extensaoFinal = extensao_nova 
        ? extensao_nova.replace(".", "") 
        : extensaoOriginal
    
    let nomeFinal = (nome_do_arquivo || arquivo.name.split(".")[0]) + "." + extensaoFinal

    let formData = new FormData()
    formData.append("meu_arquivo", arquivo, nomeFinal) 
    formData.append("destino", destino)

    try {
        let resposta = await fetch("../00_modulos/enviar_arquivo.php", {
            method: "POST",
            body: formData
        })
        let resultado = await resposta.text()
        console.log("Servidor respondeu:", resultado)
        alert('Arquivo enviado com sucesso !')
    } catch (e) {
        console.error("Erro no upload:", e)
        throw e
    }  
}

async function selecionar_arquivo(config) {
    return new Promise((resolve, reject) => {
        const inputArquivo = document.getElementById('arquivo')

        // limpa arquivos anteriores
        inputArquivo.value = ""

        inputArquivo.onchange = async () => {
            if (inputArquivo.files.length > 0) {
                try {
                    // se não passou config, usa o global arquivo_config
                    await enviar_arquivo(config || arquivo_config)  
                    resolve(inputArquivo.files[0])
                } catch (err) {
                    reject(err)
                }
            } else {
                reject("Nenhum arquivo selecionado")
            }
        }

        inputArquivo.click()
    })
}


// cria o input escondido só uma vez
criar_elemento({
    id: 'arquivo',
    tipo: 'input',
    categoria: 'file',
    classes: 'none',   // escondido
    destino: ['body']
})

let inputArquivo = document.getElementById('arquivo')

// cada módulo define o config que quiser
let arquivo_config = {
    destino: 'anotacoes/'
}
