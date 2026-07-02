function inserirHTML(html, destino = 'conteudo') {
    let el;

    if (destino === 'body') {
        el = document.body;
    } else {
        el = document.getElementById(destino);
    }

    if (el) {
        el.insertAdjacentHTML('beforeend', html);
    }
}

function get_url_base(){
    return window.location.origin + (window.location.hostname === 'localhost' ? '/simp' : '/dfd/simp');
}

async function request_api(parametros = {}) {
    await loading_comeco()

    url = `${get_url_base()}/api/index.php`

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

async function delay(tempo){
    await new Promise(resolve => setTimeout(resolve, tempo))
}

async function loading_comeco(){
    inserirHTML(`
        <div id="loading" class="absolute bg-black cor-white df-c-c w-100 h-100 font-2 texto-centralizado opacity-50 camada3">
            <div class="spinner"></div>
            <div>Carregando</div>
        </div>
    `, 'body')
    
    await delay(100)
}

function loading_final() {
    const el = document.getElementById('loading');
    if (el) {
        el.remove();
    }
}

async function pagina_layout(){
    inserirHTML(`
        <div class = 'f bg-27548A w-15 h-100'> </div>
        <div class = 'f bg-gray w-85 h-10'> </div>
        <div class = 'f bg-blue w-85 h-1'> </div>
    `, 'body')
}