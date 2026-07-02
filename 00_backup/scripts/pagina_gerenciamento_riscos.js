
async function gerenciamento_de_riscos(){
    
    criar_elemento({
        id: 'graficos',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-20 ',
        destino: ['conteudo']
    })
    
    criar_elemento({
        id: 'total_de_resultados',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 texto-centralizado',
        texto: '? Resultados',
        destino: ['conteudo']
    })
    
    criar_elemento({
        id: 'filtros',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 texto-centralizado',
        destino: ['conteudo']
    })
    
    criar_elemento({
        id: 'filtro_gerencia',
        tipo: 'select',
        opcoes: ['Gerência','GAM','GAMC','GAMP','GAMJ','GAS'],
        classes: 'f df-c-c w-15 h-100 texto-centralizado borda-radius',
        destino: ['filtros'],
        onChange: async () => {
            let elemento = document.getElementById('filtro_gerencia').value
            if(elemento == 'Gerência'){
                paginacao_filtro_2(``)
                document.getElementById('grafico_baixoc').style.display = 'block'
                document.getElementById('grafico_medioc').style.display = 'block'
                document.getElementById('grafico_altoc').style.display = 'block'
                document.getElementById('grafico_elevadoc').style.display = 'block'

                document.getElementById('filtro_pca').style.display = 'block'
                document.getElementById('filtro_tipo').style.display = 'block'
                document.getElementById('filtro_risco').style.display = 'block'

                remover_elemento('grafico_gerenciac')
                await paginacao_filtro_5 ( ``)
            }
            else{
                paginacao_filtro_2(`AND gerencia = '${elemento}' AND risco <> ''`)
                await grafico_risco_gerencia(elemento)

                document.getElementById('filtro_pca').style.display = 'none'
                document.getElementById('filtro_tipo').style.display = 'none'
                document.getElementById('filtro_risco').style.display = 'none'
            }
        }
    })

    criar_elemento({
        id: 'filtro_pca',
        tipo: 'select',
        opcoes: ['Todos os PCA', '2027', '2026', '2025' ],
        classes: 'f df-c-c w-15 h-100 texto-centralizado borda-radius',
        destino: ['filtros'],
        onChange: async (event) => {
            let pca = event.target.value
            if(pca == 'Todos os PCA'){
                paginacao_filtro_2(``)
                await risco_graficos()
            }
            else{
                paginacao_filtro_2(`AND pca = '${pca}'`)
                await risco_graficos({ pca: pca })
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_tipo',
        tipo: 'select',
        opcoes: ['Tipo','Licitatório','Prorrogação'],
        classes: 'f df-c-c w-15 h-100 texto-centralizado borda-radius',
        destino: ['filtros'],
        onChange: async () => {
            let elemento = document.getElementById('filtro_tipo').value
            if(elemento == 'Tipo'){
                paginacao_filtro_3(``)
                await risco_graficos()
            }
            else{
                elemento = {
                    'Licitatório': 'S',
                    'Prorrogação': 'N'
                }[elemento]
                paginacao_filtro_3(`AND sistema = '${elemento}'`)
                await risco_graficos({ tipo: elemento })
            }
        }
    })
    
    criar_elemento({
        id: 'cabecalho',
        tipo: 'div',
        classes: 'f bg-3484ac cor-white w-98 ml-1 hr-2 d-flex font-07 mt-1',
        destino: ['conteudo']
    })
    
    let atributos = ['RISCO','TIPO','PCA','GERÊNCIA','PROCESSO','OBJETO','ETAPA','DESCRITIVO ETAPAVA','ETEMPO<br>ESTIMADO','TEMPO<br>DECORRIDO','CARGA','DESDE','DATA PREVISTA','TEMPO RESTANTE DAS ETAPAS','TEMPO RESTANTE PARA CONCLUSÃO','PORCENTAGEM','ANO DE CONCLUSÃO']
    for(let c1 = 0; c1 < atributos.length; c1++){
        let atributo = atributos[c1]
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-13 df-c-c texto-centralizado',
            texto: atributo,
            destino: ['cabecalho']
        })
    }
    
    criar_elemento({
        id: 'registros',
        tipo: 'div',
        classes: 'f w-98 ml-1 hr-35 cor-white scroll-y-invisivel',
        destino: ['conteudo'],
        onScroll: () => {
            paginacao_carregar_mais_registros()
        }
    })
    
    let dados = {
        destino: 'Gerênciamento de Risco',
        
        atributos: `        
            pca, 
            gerencia, 
            data_prevista2,
            carga, 
            numero, 
            etapa_atual, 
            ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) as tempo_decorrido, 
            IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
            IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
            sistema, 
            tempo_etapas_restante,
            tempo_etapas_restante / ( DATEDIFF(data_prevista2,CURRENT_DATE) ) AS risco_porcentagem,
            risco,
            
            objeto, 
            pe, 
            t2.finalizado,
            desde2 as ultima_movimentacao,
            ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante,
            primeira_homologacao2
        `,
        
        base:`
            FROM cla_processos t1
            LEFT JOIN cla_fluxo as t2
            ON t1.etapa_atual = t2.etapa
            WHERE t1.id > 0
            AND data_prevista2 is not NULL
            AND data_prevista2 <> '0000-00-00'
            AND t1.etapa_atual <> 'Concluído'
            AND t1.etapa_atual <> 'Finalizado 01'
            AND t1.etapa_atual <> 'Finalizado 02'
            AND t1.etapa_atual <> 'Finalizado 03'
            AND t1.etapa_atual <> 'Finalizado 04'
            AND t1.etapa_atual <> 'Finalizado 05'
            AND t1.etapa_atual <> 'Finalizado 06'
            AND t1.etapa_atual <> 'Arquivado'
            AND t1.etapa_atual <> 'Cancelado'
            AND t1.etapa_atual <> 'Suspenso'
            AND t1.etapa_atual <> 'Sobrestado'
        `,
        
        ordenacao: `ORDER BY t2.finalizado ASC, ( DATEDIFF(data_prevista2,CURRENT_DATE) ) ASC`
        
        ,funcao_de_inserir: inserir_registro_gerenciamento_de_risco
    }
    
    // Update
    await paginacao_iniciar(dados)
    
    await risco_graficos()
    
}

async function risco_graficos(config = {}){

    await risco_graficos_baixo(config)
    await risco_graficos_medio(config)
    await risco_graficos_alto(config)
    await risco_graficos_elevado(config)
}

async function grafico_risco_gerencia(gerencia){
    // markkkk
    remover_elemento('grafico_gerenciac')
    document.getElementById('grafico_baixoc').style.display = 'none'
    document.getElementById('grafico_medioc').style.display = 'none'
    document.getElementById('grafico_altoc').style.display = 'none'
    document.getElementById('grafico_elevadoc').style.display = 'none'
    
    let registros = await request_api({
        fluxo: 'obter_estatisticas_risco_gerencia',
        gerencia: gerencia
    })
    
    // marck
    let dataX = []
    let dataY = []
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let registro = registros.dados[c1]
        let risco = registro['risco']
        let quantidade = registro['quantidade']
        dataX.push(risco)
        dataY.push(quantidade)
    }
    
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_gerenciac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_gerencia'],'', ['grafico_gerenciac'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_gerencia',
        titulo: `Risco da ${gerencia} (${soma})`,
        legendas: dataX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_5 ( `AND gerencia = '${gerencia}' AND risco = '${legenda}'` )
        } 
    })
}

async function risco_graficos_baixo(config){
    let {
        pca = '',
        tipo = ''
    } = config

    let registros = await request_api({
       fluxo: 'obter_estatisticas_risco_nivel',
       valor: 'Baixo',
       pca: pca,
       tipo: tipo
    })
    
    // marck
    let dataX = ['GAM','GAMC','GAMJ','GAMP','GAS']
    let dataY = [0,0,0,0,0]
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let registro = registros.dados[c1]
        let gerencia = registro['gerencia']
        let quantidade = registro['quantidade']
        for(let c2 = 0; c2 < dataX.length; c2++){
            if(dataX[c2] == gerencia){
                dataY[c2] = quantidade
            }
        }
    }
    
    const soma = somatorio(dataY)
    
    remover_elemento('grafico_baixoc')
    
    elem('div',['id','grafico_baixoc'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_baixo'],'', ['grafico_baixoc'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_baixo',
        titulo: `Risco Baixo (${soma})`,
        legendas: dataX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_1 ( `AND risco = 'Baixo' AND gerencia = '${legenda}'` )
        } 
    })

    if(soma == 0){
        remover_elemento('grafico_baixoc')
    }
}

async function risco_graficos_medio(config){
    let {
        pca = '',
        tipo = '',
    } = config

    let registros = await request_api({
       fluxo: 'obter_estatisticas_risco_nivel',
       valor: 'Médio',
       pca: pca,
       tipo: tipo
    })
    
    // marck
    let dataX = ['GAM','GAMC','GAMJ','GAMP','GAS']
    let dataY = [0,0,0,0,0]
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let registro = registros.dados[c1]
        let gerencia = registro['gerencia']
        let quantidade = registro['quantidade']
        for(let c2 = 0; c2 < dataX.length; c2++){
            if(dataX[c2] == gerencia){
                dataY[c2] = quantidade
            }
        }
    }
    
    remover_elemento('grafico_medioc')
    
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_medioc'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_medio'],'', ['grafico_medioc'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_medio',
        titulo: `Risco Médio (${soma})`,
        legendas: dataX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_1 ( `AND risco = 'Médio' AND gerencia = '${legenda}'` )
        } 
    })

    if(soma == 0){
        remover_elemento('grafico_medioc')
    }
}

async function risco_graficos_alto(config){
    let {
        pca = '',
        tipo = ''
    } = config

    let registros = await request_api({
       fluxo: 'obter_estatisticas_risco_nivel',
       valor: 'Alto',
       pca: pca,
       tipo: tipo
    })
    
    // marck
    let dataX = ['GAM','GAMC','GAMJ','GAMP','GAS']
    let dataY = [0,0,0,0,0]
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let registro = registros.dados[c1]
        let gerencia = registro['gerencia']
        let quantidade = registro['quantidade']
        for(let c2 = 0; c2 < dataX.length; c2++){
            if(dataX[c2] == gerencia){
                dataY[c2] = quantidade
            }
        }
    }
    
    remover_elemento('grafico_altoc')
    
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_altoc'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_alto'],'', ['grafico_altoc'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_alto',
        titulo: `Risco Alto (${soma})`,
        legendas: dataX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_1 ( `AND risco = 'Alto' AND gerencia = '${legenda}'` )
        } 
    })

    if(soma == 0){
        remover_elemento('grafico_altoc')
    }
}

async function risco_graficos_elevado(config){
    let {
        pca = '',
        tipo = ''
    } = config

    let registros = await request_api({
       fluxo: 'obter_estatisticas_risco_nivel',
       valor: 'Elevado',
       pca: pca,
       tipo: tipo
    })
    
    // marck
    let dataX = ['GAM','GAMC','GAMJ','GAMP','GAS']
    let dataY = [0,0,0,0,0]
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let registro = registros.dados[c1]
        let gerencia = registro['gerencia']
        let quantidade = registro['quantidade']
        for(let c2 = 0; c2 < dataX.length; c2++){
            if(dataX[c2] == gerencia){
                dataY[c2] = quantidade
            }
        }
    }
    
    remover_elemento('grafico_elevadoc')
    
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_elevadoc'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_elevado'],'', ['grafico_elevadoc'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_elevado',
        titulo: `Risco Elevado (${soma})`,
        legendas: dataX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_1 ( `AND risco = 'Elevado' AND gerencia = '${legenda}'` )
        } 
    })

    if(soma == 0){
        remover_elemento('grafico_elevadoc')
    }
}

function inserir_registro_gerenciamento_de_risco(registro){
    
    let indice = paginacao['registros_adicionados']
    let pca = app.utilidades.texto_maiusculo( registro['pca'] )
    let gerencia = app.utilidades.texto_maiusculo( registro['gerencia'] )
    let carga = app.utilidades.texto_maiusculo( registro['carga'] )
    let numero = app.utilidades.texto_maiusculo( registro['numero'] )
    let etapa = app.utilidades.texto_maiusculo( registro['etapa_atual'] )
        etapa = etapa.replace('NONE','')
    let tempo_decorrido = registro['tempo_decorrido']
    let tempo_estimado = registro['tempo_estimado'] || '.'
    let tipo = app.utilidades.texto_maiusculo( sistema_tipo( registro['sistema'] ) )
    let objeto = app.utilidades.texto_maiusculo( registro['objeto'] )
    let ultima_movimentacao = registro['ultima_movimentacao']
        ultima_movimentacao = converter_data_database_para_normal(ultima_movimentacao)
    let tempo_restante = registro['tempo_restante']
    let finalizado = registro['finalizado']
    if(finalizado == 'S'){
        tempo_restante = 'FINALIZADO'
    }
    let data_prevista = converter_data_database_para_normal(registro['data_prevista2'])
    
    let ano_de_conclusao = ''
    let primeira_homologacao2 = registro['primeira_homologacao2']
    if(['undefined','','0000-00-00',null].includes(primeira_homologacao2) == false){
        ano_de_conclusao = primeira_homologacao2.split('-')[0]
    }

    let descricao_da_etapa = app.utilidades.texto_maiusculo(registro['descricao_da_etapa'])
    let risco = app.utilidades.texto_maiusculo(registro['risco'])
    let tempo_etapas_restante = registro['tempo_etapas_restante']
    let risco_porcentagem = registro['risco_porcentagem']
    
    let atributos = [
        risco,
        tipo,
        pca,
        gerencia,
        numero,
        objeto,
        etapa,
        descricao_da_etapa,
        tempo_estimado,
        tempo_decorrido,
        carga,
        ultima_movimentacao,
        data_prevista,
        tempo_etapas_restante,
        tempo_restante,
        risco_porcentagem,
        ano_de_conclusao
    ]
    
    criar_elemento({
        id: `Registro${indice}`,
        tipo: 'div',
        classes: 'f bg-F1EFEC cor-black w-100 d-flex font-07 mt-02 pt-05 register',
        destino: ['registros']
    })
    
    for(let c1 = 0; c1 < atributos.length; c1++){
        let atributo = atributos[c1]
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-13 df-c-c texto-centralizado',
            texto: atributo,
            destino: [`Registro${indice}`]
        })
    }
}