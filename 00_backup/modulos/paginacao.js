/* EXEMPLO ==========================================================================
    let dados = {
        atributos: `atributo1, atributo2`,
        base: `FROM tabela WHERE id > 0`,
        ordenacao: `ORDER BY nome ASC`,
        funcao_de_inserir: inserir_registros_geral
    }
    await paginacao_iniciar(dados)
================================================================================= */ 

let paginacao = {}

async function paginacao_iniciar(dados){
    paginacao_resetar_dados()
    paginacao_atualizar_dados(dados)
    paginacao_remover_registros()
    await paginacao_atualizar_total()
    await paginacao_carregar_registros()
}

function paginacao_resetar_dados(){
    paginacao = {
        atributos: '',
        base: '',
        filtro_grafico: '',
        filtro_1: '',
        filtro_2: '',
        filtro_3: '',
        filtro_4: '',
        filtro_5: '',
        filtro_6: '',
        filtro_7: '',
        filtro_8: '',
        filtro_9: '',
        filtros: {}, 
        agrupamento: '',
        filtro_grupo: '',
        ordenacao: '',
        funcao_de_inserir: '',
        total_de_registros: 0,
        limite_de_registros: 50,
        registros_adicionados: 0,
        em_carregamento: false
    }
}

function paginacao_atualizar_dados(dados){
    paginacao['atributos'] = dados['atributos'] || '*'
    paginacao['base'] = dados['base'] || ''
    
    paginacao['filtro_grafico'] = dados['filtro_grafico'] || ''
    paginacao['filtro_1'] = dados['filtro_1'] || ''
    paginacao['filtro_2'] = dados['filtro_2'] || ''
    paginacao['filtro_3'] = dados['filtro_3'] || ''
    paginacao['filtro_4'] = dados['filtro_4'] || ''
    paginacao['filtro_5'] = dados['filtro_5'] || ''
    paginacao['filtro_6'] = dados['filtro_6'] || ''
    paginacao['filtro_7'] = dados['filtro_7'] || ''
    paginacao['filtro_8'] = dados['filtro_8'] || ''
    paginacao['filtro_9'] = dados['filtro_9'] || ''
    
    paginacao['agrupamento'] = dados['agrupamento'] || ''
    paginacao['filtro_grupo'] = dados['filtro_grupo'] || ''
    
    paginacao['ordenacao'] = dados['ordenacao'] || ''
    paginacao['funcao_de_inserir'] = dados['funcao_de_inserir'] || '' 
}

function paginacao_remover_registros(){
    if (typeof remover_elementos === 'function') {
        remover_elementos('register')
    }
}

async function paginacao_atualizar_total(){
    try {
        let base = paginacao['base'] || '';
        let filtro_grafico = paginacao['filtro_grafico'] || '';
        let f1 = paginacao['filtro_1'] || '';
        let f2 = paginacao['filtro_2'] || '';
        let f3 = paginacao['filtro_3'] || '';
        let f4 = paginacao['filtro_4'] || '';
        let f5 = paginacao['filtro_5'] || '';
        let f6 = paginacao['filtro_6'] || '';
        let f7 = paginacao['filtro_7'] || '';
        let f8 = paginacao['filtro_8'] || '';
        let f9 = paginacao['filtro_9'] || '';
        let agrupamento = paginacao['agrupamento'] || '';
        let filtro_grupo = paginacao['filtro_grupo'] || '';

        let atributos = `count(*) AS total`
        if(agrupamento != ''){
            let agrp_limpo = agrupamento.replace(/GROUP BY/gi, '')
            atributos = `COUNT(DISTINCT ${agrp_limpo}) AS total`
        }

        let consulta = ` ${atributos} ${base} ${filtro_grafico} ${f1} ${f2} ${f3} ${f4} ${f5} ${f6} ${f7} ${f8} ${f9} `

        if(filtro_grupo != ''){
            let consultaAgrupada = ` SELECT 1 ${base} ${filtro_grafico} ${f1} ${f2} ${f3} ${f4} ${f5} ${f6} ${f7} ${f8} ${f9} ${paginacao['agrupamento']} ${filtro_grupo} `
            consulta = ` COUNT(*) AS total FROM ( ${consultaAgrupada} ) AS sub `
        }

        let retorno = await database('select', consulta)
        
        if (retorno && retorno[0] && retorno[0]['total'] !== undefined) {
            paginacao['total_de_registros'] = parseInt(retorno[0]['total']);
        } else {
            paginacao['total_de_registros'] = 0;
        }

    } catch (e) {
        paginacao['total_de_registros'] = 0;
    }

    let el = document.getElementById('total_de_resultados');
    if (el) {
        el.innerHTML = `${paginacao['total_de_registros'] || 0} Resultados`;
    }
}

function paginacao_ultima_consulta_base(){
    return `
        ${paginacao['base'] || ''} 
        ${paginacao['filtro_grafico'] || ''} 
        ${paginacao['filtro_1'] || ''} ${paginacao['filtro_2'] || ''} ${paginacao['filtro_3'] || ''} 
        ${paginacao['filtro_4'] || ''} ${paginacao['filtro_5'] || ''} ${paginacao['filtro_6'] || ''} 
        ${paginacao['filtro_7'] || ''} ${paginacao['filtro_8'] || ''} ${paginacao['filtro_9'] || ''} 
        ${paginacao['agrupamento'] || ''} ${paginacao['filtro_grupo'] || ''} 
        ${paginacao['ordenacao'] || ''}
    `
}

function paginacao_ultima_consulta(){
    let atributos = paginacao['atributos'] || '*'
    let limite = paginacao['limite_de_registros']
    let offset = paginacao['registros_adicionados']
    
    return `
        ${atributos} 
        ${paginacao_ultima_consulta_base()}
        LIMIT ${limite} OFFSET ${offset}
    `
}

async function paginacao_carregar_registros(){
    let total = paginacao['total_de_registros']
    let consulta = paginacao_ultima_consulta()
    let funcao_de_inserir = paginacao['funcao_de_inserir']

    if(typeof funcao_de_inserir !== 'function') return;

    let dados = await database('select', consulta)   
    
    if(dados && dados.length > 0){
        for (let c1 = 0; (c1 < dados.length && paginacao['registros_adicionados'] < total); c1++){
            paginacao['registros_adicionados'] += 1
            funcao_de_inserir(dados[c1])
        }
    }
}

async function paginacao_carregar_mais_registros(){
    let conteudo = document.getElementById('registros')
    if(!conteudo) return;

    let altura_atual = conteudo.scrollTop
    let altura_total = conteudo.scrollHeight

    if ((altura_total - altura_atual) < 1500) {
        if (paginacao['em_carregamento']) return;
        if (paginacao['registros_adicionados'] >= paginacao['total_de_registros']) return;

        paginacao['em_carregamento'] = true
        await paginacao_carregar_registros()
        paginacao['em_carregamento'] = false
    }
}

async function paginacao_carregar_todos(){
    while(paginacao['registros_adicionados'] < paginacao['total_de_registros']){
        await paginacao_carregar_registros()
    }
}

function get_dados(){
    return {
        atributos: paginacao['atributos'],
        base: paginacao['base'],
        filtro_grafico: paginacao['filtro_grafico'],
        filtro_1: paginacao['filtro_1'],
        filtro_2: paginacao['filtro_2'],
        filtro_3: paginacao['filtro_3'],
        filtro_4: paginacao['filtro_4'],
        filtro_5: paginacao['filtro_5'],
        filtro_6: paginacao['filtro_6'],
        filtro_7: paginacao['filtro_7'],
        filtro_8: paginacao['filtro_8'],
        filtro_9: paginacao['filtro_9'],
        agrupamento: paginacao['agrupamento'],
        filtro_grupo: paginacao['filtro_grupo'],
        ordenacao: paginacao['ordenacao'],
        funcao_de_inserir: paginacao['funcao_de_inserir']
    }
}

// Funções de Filtro
async function paginacao_filtro_grafico(filtro){
    let dados = get_dados()
    dados['filtro_grafico'] = filtro
    dados['filtro_1'] = ''; dados['filtro_2'] = ''; dados['filtro_3'] = ''
    dados['filtro_4'] = ''; dados['filtro_5'] = ''; dados['filtro_6'] = ''
    dados['filtro_7'] = ''; dados['filtro_8'] = ''; dados['filtro_9'] = ''
    dados['agrupamento'] = ''; dados['filtro_grupo'] = ''; dados['ordenacao'] = ''
    await paginacao_iniciar(dados)
}

async function paginacao_limpar_filtros(){
    await paginacao_filtro_grafico('')
}

// Atalhos para filtros 1-9
for(let i=1; i<=9; i++){
    window[`paginacao_filtro_${i}`] = async function(filtro){
        let dados = get_dados()
        dados[`filtro_${i}`] = filtro
        await paginacao_iniciar(dados)
    }
}

async function paginacao_agrupamento(filtro){
    let dados = get_dados()
    dados['agrupamento'] = filtro
    await paginacao_iniciar(dados)
}

async function paginacao_filtro_grupo(filtro){
    let dados = get_dados()
    dados['filtro_grupo'] = filtro
    await paginacao_iniciar(dados)
}

async function paginacao_filtro_ordenacao(filtro){
    let dados = get_dados()
    dados['ordenacao'] = filtro
    await paginacao_iniciar(dados)
}
