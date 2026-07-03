let app = {
    data: ''
}

function get_server(){
    let server = window.location.origin
    return server
}

function get_url_base(){
    let servidor = get_server()

    let url_base = {
        'http://localhost': `${servidor}/simpi`,
        'http://subg': `${servidor}/dfd/simpi`
    }[servidor]

    return url_base
}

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

async function request_api(endpoint, method = 'GET', parametros = {}) {
    await loading_comeco();

    let parametros_url = get_url_params()
    const userId = parametros_url.get('user') || 'null'

    let url = `${get_url_base()}/api/${endpoint}.php?user=${userId}`;
    
    const options = {
        method: method.toUpperCase(),
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
    };

    if (method.toUpperCase() !== 'GET') {
        options.body = JSON.stringify(parametros);
    } 
    else if (Object.keys(parametros).length > 0) {
        const queryParams = new URLSearchParams(parametros).toString();
        url += `&${queryParams}`;
    }

    try {
        const response = await fetch(url, options);
1
        if (response.status === 401) {
            alert("Sua sessão expirou ou você não tem permissão.");
            throw new Error("Não autorizado");
        }

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const dados = await response.json();

        loading_final();
        return dados;
    } 
    catch (erro) {
        loading_final();
        if (erro.message !== "Não autorizado") {
            alert("Houve um erro, caso persista, entre em contato com o suporte.");
        }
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

function get_url_params(){
    const queryString = window.location.search;
    const urlParams = new URLSearchParams(queryString);
    return urlParams
}

async function criar_pagina_base(){
    inserirHTML(`
        <div id = 'menu_card' class = 'f bg-27548A w-15 h-100'> 
            <div class = 'f w-100 h-15 df2-c-c'> 
                <div id = 'icon-simp' class = 'f bg-black w-30 h-50' > </div>
                <div class = 'f bg-white w-90 h-01 mt-1'> </div>
            </div>

            <div id = 'menu-paginas' class = 'f w-100 h-80'> </div>

            <div class = 'f bg-13335a w-100 h-5 df-c-c font-arial font-09'> 
                <div id = 'user-icon' class="f w-15 hr-2 ml-5 bg-black"> </div>
                <div id = "user-name" class="f w-75 h-100 cor-white d-flex jc-center flex-direction-column negrito"> ${app.data.user.nome} </div>
            </div>
        </div>

        <div id = 'submenu' class = 'f w-85 h-908 df-c-d'> </div>

        <div class = 'f bg-e5dfdf w-85 h-02'> </div>

        <div id='conteudo' class = 'f w-85 h-90 scroll-y'> </div>
    `, 'body')

    setBackgroundImage('icon-simp', `${get_url_base()}/assets/logo-simp.png`)
    setBackgroundImage('user-icon', `${get_url_base()}/assets/icon-user.png`)
}

function setBackgroundImage(id, url) {
    const el = document.getElementById(id);
    if (el) {
        el.style.background = `url('${url}') center / 100% 100% no-repeat`;
    }
}

async function get_user_data(){
    let parametros_url = get_url_params()
    const userId = parametros_url.get('user');

    let resultado = await request_api({ 
        fluxo: 'usuario', 
        id: userId
    })

    let r = resultado.data[0]
    document.getElementById('user-name').innerHTML = r.login

    app.user.id = r.id
    app.user.name = r.login
    app.user.sector = r.setor 
}

function create_menu(pagina_selecionada = ''){
    console.log(app)

    let paginas = []
    paginas.push({ 'nome': 'Geral', icone: 'icon-home.svg', page: 'home' })
    paginas.push({ 'nome': 'Sair', icone: '', page: 'contratacoes-diretas' })

    for(let c1 = 0; c1 < paginas.length; c1++){
        let indice = c1
        let id_icone = `icone-${indice}`
        let id_page = `page-${indice}`
        let pagina = paginas[c1]
        let nome = pagina.nome
        let icone = pagina.icone || 'icon-config.svg'
        let page = pagina.page

        let classes_extras = ''
        if(nome == pagina_selecionada){
            classes_extras = 'pagina-selecionada'
        }

        inserirHTML(`
            <div id = '${id_page}' class = 'f w-98 ml-1 hr-2 mt-02 font-arial font-08 df-c-c pointer pagina ${classes_extras}'> 
                <div id = '${id_icone}' class = 'f bg-blue w-20 h-80 df-c-c'> </div>
                <div class = 'f cor-white w-80 h-100 df-c-e' > ${nome} </div>
            </div>
        `, `menu-paginas`)

        document.getElementById(`${id_page}`).addEventListener('click', async() => {
            let url = ''
            if(nome != 'Sair'){
                url = `${get_url_base()}/pages/${page}.html?user=${app.data.user.id}`
            }
            else{
                url = `${get_url_base()}`
            }
            window.location.href = url;
        })

        setBackgroundImage(`${id_icone}`, `${get_url_base()}/assets/${icone}`)
    }
}

function criar_icone_pdf(){
    inserirHTML(`
        <div class = 'f w-4 mr-1 h-50 bg-e3e3e3 borda-radius pointer df-c-c'> 
            <div id='icon-pdf' class = 'f w-90 h-90'> </div>
        </div>
    `, 'submenu')
    
    setBackgroundImage('icon-pdf', `${get_url_base()}/assets/icon-pdf.png`)
}

function criar_icone_excel(){
    inserirHTML(`
        <div class = 'f w-4 mr-1 h-50 bg-e3e3e3 borda-radius pointer df-c-c'> 
            <div id='icon-excel' class = 'f w-60 h-60'> </div>
        </div>
    `, 'submenu')
    
    setBackgroundImage('icon-excel', `${get_url_base()}/assets/icon-excel.png`)
}

function criar_pesquisa(){
    inserirHTML(`
        <div class = 'f w-15 pl-1 mr-1 h-40 borda-radius-15 bg-e3e3e3'>  
            <input id = 'pesquisa' class = 'f w-84 pl-1 h-100 borda-none borda-radius outline-none bg-transparent' placeholder = 'Pesquise um processo'>
            <div id = 'pesquisa-button' class = 'f bg-cbcbcb w-15 h-100 pointer'> 
                <div id='icon-search' class = 'f w-100 h-100'> </div>
            </div>
        </div>
    `, 'submenu')
    
    setBackgroundImage('icon-search', `${get_url_base()}/assets/icon-search.png`)
}

function criar_card_graficos(){
    inserirHTML(`
        <div id = 'graficos' class = 'f df-c-c w-100 hr-20 mt-1'> </div>
    `)
}

function criar_total_resultados(){
    inserirHTML(`
        <div id = 'total_de_resultados' class = 'f df-c-c w-100 hr-2 texto-centralizado'> ? Resultados </div>
    `)
}

// ================================================================================================================================

function texto_maiusculo(dado){
    if(['', null, undefined, 'null'].includes(dado)){
        return '-'
    }
    else {
        return String(dado).toUpperCase()
    }
}


function converter_data_database_para_normal(data) {
    // 1. Verifica se é nulo, undefined ou se após remover espaços a string é vazia
    if (data === null || data === undefined || String(data).trim() === '') {
        return '-';
    }

    // 2. Se o Excel mandou um objeto de Data em vez de string, convertemos para string ISO
    let dataStr = String(data).trim();

    // 3. Verifica se a string parece uma data válida (contém o separador '-')
    if (!dataStr.includes('-')) {
        return '-';
    }

    try {
        let data_dividida = dataStr.split('-');
        let ano = data_dividida[0];
        let mes = data_dividida[1];
        let dia = data_dividida[2];

        // Garante que temos as 3 partes antes de retornar
        if (!dia || !mes || !ano) return '-';

        return `${dia}/${mes}/${ano}`;
    } catch (e) {
        return '-';
    }
}

function valor_real(valor) {
    // Converte o valor para string e divide em partes inteiras e decimais
    let valorFormatado = valor.toFixed(2); // Garante que o valor tenha sempre 2 casas decimais
    let partes = valorFormatado.split(".");
    
    // Formata a parte inteira com pontos
    let parteInteira = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    
    // Retorna o valor formatado com vírgula para separar os centavos
    return `${parteInteira},${partes[1]}`;
}