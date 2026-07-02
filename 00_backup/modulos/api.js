async function request_api(parametros = {}) {
    await loading_comeco()
    let url = window.location.origin
    if(url.includes('localhost')){
        url = 'http://localhost/simp/api/index.php'
    }
    else{
        url = 'http://subg/dfd/simp/api/index.php'
    }

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            body: JSON.stringify(parametros)
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const dados = await response.json();
        loading_final()
        return dados;
    } 
    catch (erro) {
        loading_final()
        alert("Houve um erro, caso persista, entre em contato com o suporte pelo email coordenadoriadeaquisicoes2025@gmail.com");
        throw erro;
    }
}

async function database(tipo, sql) {
    return await request_api({
        fluxo: tipo,
        sql: sql
    })
}