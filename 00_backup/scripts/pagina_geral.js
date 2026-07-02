async function pagina_geral(){
    await pagina_geral_estrutura()
    pagina_geral_cabecalho()
    await pagina_geral_consultar_dados()
    await pagina_geral_graficos()
    
}

async function pagina_geral_consultar_dados(){

    let restricao_de_registros = ''
    let restricao_somatorios = ''
    
    if(acessos['gerencia'].includes(setor_logado)){
        restricao_de_registros = ` AND gerencia = '${setor_logado}'`
        
        restricao_somatorios = `
            ,SUM(CASE WHEN t2.finalizado = 'N' AND t1.gerencia = '${setor_logado}' THEN 1 ELSE 0 END) AS andamento,
            SUM(CASE WHEN t2.finalizado = 'S' AND t1.gerencia = '${setor_logado}' THEN 1 ELSE 0 END) AS finalizados,
            SUM(CASE WHEN t2.finalizado = 'N' AND t1.gerencia = '${setor_logado}' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS processos_na_gerencia
        `
    }
    
    
    if(acessos['carga'].includes(setor_logado)){
        let carga = carga_logado[setor_logado]
        restricao_de_registros = ` AND carga = '${carga}'`
        
        restricao_somatorios = `
            ,SUM(CASE WHEN t2.finalizado = 'N' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS andamento,
            SUM(CASE WHEN t2.finalizado = 'S' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS finalizados,
            SUM(CASE WHEN t2.finalizado = 'N' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS processos_na_gerencia
        `
    }
    

    
    let dados = {
        destino: 'Página Geral',
        
        atributos: `        
            pca, 
            gerencia, 
            carga, 
            numero, 
            etapa_atual, 
            ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) as tempo_decorrido, 
            IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
            IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
            sistema, 
            objeto, 
            pe, 
            t2.finalizado,
            desde2 as ultima_movimentacao,
            ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante,
            primeira_homologacao2,
            processo_prorrogacao,
            quantidade_itens_mapa,
            valor_total_estimado,
            passou_procuradoria,
            anotacoes,
            ultima_atualizacao
        `,
        
        base:`
            FROM cla_processos t1
            LEFT JOIN cla_fluxo as t2
            ON t1.etapa_atual = t2.etapa
            WHERE t1.id > 0
            AND t1.sistema <> 'E'
            ${restricao_de_registros}
        `,
        
        ordenacao: `ORDER BY t2.finalizado ASC, ( DATEDIFF(data_prevista2,CURRENT_DATE) ) ASC`,
        
        funcao_de_inserir: pagina_geral_inserir_processo
    }
    
    // Update
    await paginacao_iniciar(dados)
    
    processosTot.sort((a, b) => {
        const ta = a.tempo_restante;
        const tb = b.tempo_restante;

        const fa = a.finalizado === 'S';
        const fb = b.finalizado === 'S';

        // Finalizados e/ou tempo zero vão para o fim
        if ((fa || ta === 0) && !(fb || tb === 0)) return 1;
        if (!(fa || ta === 0) && (fb || tb === 0)) return -1;
        if ((fa || ta === 0) && (fb || tb === 0)) return 0;

        // Negativos em ordem crescente
        if (ta < 0 && tb < 0) return ta - tb;
        if (ta < 0) return -1;
        if (tb < 0) return 1;

        // Positivos em ordem crescente
        if (ta > 0 && tb > 0) return ta - tb;
        if (ta > 0) return -1;
        if (tb > 0) return 1;
    
        return 0;
    });
    
    //             LIMIT 50
        
    resultados_sql = await database('select',`
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.gerencia = 'GAM' THEN 1 ELSE 0 END) AS andamento_gam,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.gerencia = 'GAMP' THEN 1 ELSE 0 END) AS andamento_gamp,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.gerencia = 'GAMC' THEN 1 ELSE 0 END) AS andamento_gamc,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.gerencia = 'GAMJ' THEN 1 ELSE 0 END) AS andamento_gamj,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.gerencia = 'GAS' THEN 1 ELSE 0 END) AS andamento_gas,
        
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA' THEN 1 ELSE 0 END) AS carga_cla,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA' THEN 1 ELSE 0 END) AS carga_ca,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAM' THEN 1 ELSE 0 END) AS carga_gam,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAMC' THEN 1 ELSE 0 END) AS carga_gamc,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAMP' THEN 1 ELSE 0 END) AS carga_gamp,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAS' THEN 1 ELSE 0 END) AS carga_gas,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/GAMJ' THEN 1 ELSE 0 END) AS carga_gamj,
        SUM(CASE WHEN t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/GL' THEN 1 ELSE 0 END) AS carga_gl,
            
        SUM(CASE WHEN t2.finalizado = 'S' AND t1.gerencia = 'GAM' THEN 1 ELSE 0 END) AS finalizado_gam,
        SUM(CASE WHEN t2.finalizado = 'S' AND t1.gerencia = 'GAMP' THEN 1 ELSE 0 END) AS finalizado_gamp,
        SUM(CASE WHEN t2.finalizado = 'S' AND t1.gerencia = 'GAMC' THEN 1 ELSE 0 END) AS finalizado_gamc,
        SUM(CASE WHEN t2.finalizado = 'S' AND t1.gerencia = 'GAMJ' THEN 1 ELSE 0 END) AS finalizado_gamj,
        SUM(CASE WHEN t2.finalizado = 'S' AND t1.gerencia = 'GAS' THEN 1 ELSE 0 END) AS finalizado_gas,
            
        
        SUM(CASE WHEN t1.pca = '2025' AND t1.status_processo = 'EM ANDAMENTO' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_andamento,
        SUM(CASE WHEN t1.pca = '2025' AND t1.status_processo = 'CONCLUÍDO TOTAL' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_concluido_total,
        SUM(CASE WHEN t1.pca = '2025' AND t1.status_processo = 'CONCLUÍDO PARCIALMENTE' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_concluido_parcialmente,
        SUM(CASE WHEN t1.pca = '2025' AND t1.status_processo = 'ARQUIVADO' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_arquivado,
        SUM(CASE WHEN t1.pca = '2025' AND t1.status_processo = 'SOBRESTADO' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_sobrestado,
            
        SUM(CASE WHEN t1.pca = '2026' AND t1.status_processo = 'EM ANDAMENTO' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_andamento,
        SUM(CASE WHEN t1.pca = '2026' AND t1.status_processo = 'CONCLUÍDO TOTAL' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_concluido_total,
        SUM(CASE WHEN t1.pca = '2026' AND t1.status_processo = 'CONCLUÍDO PARCIALMENTE' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_concluido_parcialmente,
        SUM(CASE WHEN t1.pca = '2026' AND t1.status_processo = 'ARQUIVADO' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_arquivado,
        SUM(CASE WHEN t1.pca = '2026' AND t1.status_processo = 'SOBRESTADO' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_sobrestado,
        
        SUM(CASE WHEN t1.pca = '2027' AND t1.status_processo = 'EM ANDAMENTO' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2027_andamento,
        SUM(CASE WHEN t1.pca = '2027' AND t1.status_processo = 'CONCLUÍDO TOTAL' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2027_concluido_total,
        SUM(CASE WHEN t1.pca = '2027' AND t1.status_processo = 'CONCLUÍDO PARCIALMENTE' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2027_concluido_parcialmente,
        SUM(CASE WHEN t1.pca = '2027' AND t1.status_processo = 'ARQUIVADO' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2027_arquivado,
        SUM(CASE WHEN t1.pca = '2027' AND t1.status_processo = 'SOBRESTADO' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2027_sobrestado
        
        ${restricao_somatorios}
            
        FROM cla_processos t1
        JOIN cla_fluxo t2 
        ON t1.etapa_atual = t2.etapa
    `)
    
    consultar_registros_mostrados(processosTot)
}

function pagina_geral_graficos(){
    
    if(acessos['adm'].includes(setor_logado)){
        pagina_geral_grafico_andamento()
        pagina_geral_grafico_cargas()
        pagina_geral_grafico_finalizados()
        // pagina_geral_grafico_pca2025()
        // pagina_geral_grafico_pca2026()
    }
    
    if(acessos['gerencia'].includes(setor_logado)){
        pagina_geral_grafico_gerencia()
        pagina_geral_grafico_carga()
        // pagina_geral_grafico_pca2025()
        // pagina_geral_grafico_pca2026()
    }
    
    if(acessos['carga'].includes(setor_logado)){
        pagina_geral_grafico_carga_gerencial()
        pagina_geral_grafico_carga()
        // pagina_geral_grafico_pca2025()
        // pagina_geral_grafico_pca2026()
    }
    
    pagina_geral_grafico_pca()
}


function pagina_geral_estrutura(){
    elem2({
        tipo: 'div',
        id: 'graficos',
        classes: 'f df-c-c w-100 hr-25 mt-1',
        destino: ['conteudo']
    })
    
    criar_elemento({
        id: 'total_de_resultados',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 texto-centralizado',
        texto: '? Resultados',
        destino: ['conteudo']
    })

    elem('div',['id','geral_container1'],'', ['conteudo'], 'f w-98 ml-1 hr-2 pt-05 display-flex')

    elem('input',['id','carga_input_pesquisa'],'', ['geral_container1'], 'f df-c-c w-15 h-100 texto-centralizado borda-radius borda-gray')
    document.getElementById('carga_input_pesquisa').placeholder = 'Pesquise um Setor' 
    document.getElementById('carga_input_pesquisa').addEventListener('keyup',function(){
        pesquisar_cargas()
    })
    
    elem('select',['id','carga_select_pesquisa'],'', ['geral_container1'], 'f bg-3484ac cor-white df-c-c w-15 h-100 texto-centralizado borda-radius')
    document.getElementById('carga_select_pesquisa').addEventListener('change',function(){
        let elemento = document.getElementById('carga_select_pesquisa').value
        if(elemento == 'Todos'){
            paginacao_filtro_1('')
        }
        if(elemento != 'Todos'){
            if(lista_de_cargas_geral.includes(elemento) == true){
                paginacao_filtro_1(`AND carga LIKE '%${elemento}%'`)
            }
            if(lista_de_cargas_geral.includes(elemento) == false){
                paginacao_filtro_1(`AND carga = '${elemento}'`)
            }
        }
    })
    elem('option',['class',''],'Todos', ['carga_select_pesquisa'], 'bg-3484ac cor-white')
    elem('div',['id','container_cargas'],'', ['conteudo'], 'f w-100')
    inserir_cargas()
    ocultar_cargas_geral()
    
    elem('select',['id','filtro_select_pesquisa'],'', ['geral_container1'], 'f bg-3484ac cor-white df-c-c w-15 h-100 texto-centralizado borda-radius')
    document.getElementById('filtro_select_pesquisa').addEventListener('change',function(){
        let elemento = document.getElementById('filtro_select_pesquisa').value
        if(elemento == 'Todos os Processos'){
            paginacao_filtro_2('')
        }
        if(elemento == 'Licitatórios'){
            paginacao_filtro_2(`AND sistema = 'S'`) 
        }
        if(elemento == 'Prorrogações'){
            paginacao_filtro_2(`AND sistema = 'N'`) 
        }

        if(elemento == 'Processos Atrasados'){
            let tempo_estimado = `IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao)`
            let tempo_decorrido = `( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior )`
            
            paginacao_filtro_2(`
                AND ( ${tempo_estimado} > 0 
                AND ${tempo_decorrido} > ${tempo_estimado} 
                AND finalizado = 'N' 
                AND ( sistema = 'N' OR sistema = 'S' ) )
            `)
        }
        
        if(elemento == 'Licitatórios em Atraso'){
            let tempo_estimado = `IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao)`
            let tempo_decorrido = `( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior )`
            
            paginacao_filtro_2(`
                AND ( ${tempo_estimado} > 0 
                AND ${tempo_decorrido} > ${tempo_estimado} 
                AND finalizado = 'N' 
                AND sistema = 'S' )
            `)
        }
        
        if(elemento == 'Prorrogações em Atraso'){
            let tempo_estimado = `IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao)`
            let tempo_decorrido = `( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior )`
            
            paginacao_filtro_2(`
                AND ( ${tempo_estimado} > 0 
                AND ${tempo_decorrido} > ${tempo_estimado} 
                AND finalizado = 'N' 
                AND sistema = 'N' )
            `)
        }
        
        if(elemento == 'Valor Total Estimado'){
            paginacao_filtro_2(`
                AND passou_procuradoria = 'SIM'
                AND clinica_familia = 'NÃO'
            `)
        }
        
        if(elemento == 'Adesão'){
            paginacao_filtro_2(`
                AND objeto LIKE '%adesao%'
            `)
        }
        
        if(elemento == 'Sem Valor Total Estimado'){
            paginacao_filtro_2(`AND passou_procuradoria = 'SIM' AND clinica_familia = 'NÃO' AND valor_total_estimado = 0`)
        }
        
        if(elemento == 'Com Valor Total Estimado'){
            paginacao_filtro_2(`AND passou_procuradoria = 'SIM' AND clinica_familia = 'NÃO' AND valor_total_estimado <> 0`)
        }
        
        if(elemento == 'Superior a 1.400.000'){
            paginacao_filtro_2(`AND passou_procuradoria = 'SIM' AND clinica_familia = 'NÃO' AND valor_total_estimado > 1400000`)
        }
        
        if(elemento == 'Migrados para o SEI'){
            paginacao_filtro_2(`AND migradoSei = 'S'`)
        }
        if(elemento == 'Processo RIO'){
            paginacao_filtro_2(`AND migradoSei <> 'S'`)
        }
        if(elemento == 'Processo RIO em Andamento'){
            paginacao_filtro_2(`AND migradoSei <> 'S' AND etapa_atual <> '' and finalizado = 'N'`)
        }
        if(elemento == 'PCA 2027'){
            paginacao_filtro_2(`AND pca = 2027`)
        }
        if(elemento == 'PCA 2026'){
            paginacao_filtro_2(`AND pca = 2026`)
        }
        if(elemento == 'PCA 2025'){
            paginacao_filtro_2(`AND pca = 2025`)
        }
    })
    elem('option',['class',''],'Todos os Processos', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Licitatórios', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Prorrogações', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Processos Atrasados', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Licitatórios em Atraso', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Prorrogações em Atraso', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Valor Total Estimado', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Sem Valor Total Estimado', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Com Valor Total Estimado', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Superior a 1.400.000', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Adesão', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Migrados para o SEI', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Processo RIO', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'Processo RIO em Andamento', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'PCA 2027', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'PCA 2026', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    elem('option',['class',''],'PCA 2025', ['filtro_select_pesquisa'], 'bg-3484ac cor-white')
    
    criar_elemento({
        id: 'processo_rio',
        tipo: 'select',
        opcoes: ['Todos','Sem Etapa','Última Etapa ≠ Etapa Atual','Sem Anotação de Etapa'],
        classes: 'f bg-3484ac cor-white df-c-c w-15 h-100 texto-centralizado borda-radius',
        destino: ['geral_container1'],
        onChange: () => {
            let valor = document.getElementById('processo_rio').value
            if(valor == 'Todos'){
                paginacao_filtro_3('')   
            }
            if(valor == 'Sem Etapa'){
                paginacao_filtro_3(`AND etapa_atual = ''`)   
            }
            if(valor == 'Última Etapa ≠ Etapa Atual'){
                paginacao_filtro_3(`AND ultima_etapa <> etapa_atual AND ultima_etapa <> '' AND etapa_atual <> ''`)   
            }
            if(valor == 'Sem Anotação de Etapa'){
                paginacao_filtro_3(`AND ultima_etapa = ''`)   
            }
        }
    })
    
        criar_elemento({
            id: 'filtro_gerenciaa',
            tipo: 'select',
            classes: 'f bg-3484ac cor-white w-15 h-100 borda-radius texto-centralizado',
            opcoes: ['Todas as Gerências','GAMC','GAMP','GAMJ','GAS','GAM'],
            destino: ['geral_container1'],

            onChange: (event) =>{
                let elemento = document.getElementById('filtro_gerenciaa').value
                if(elemento == 'Todas as Gerências'){
                    paginacao_filtro_5(``)   
                }
                if(elemento != 'Atrasado'){
                    paginacao_filtro_5(`
                        AND gerencia = '${elemento}'
                    `)
                }
            }
        })
    
    // markkkkk
    criar_elemento({
        id: 'filtro_tempo_restante',
        tipo: 'select',
        classes: `f bg-3484ac cor-white df-c-c w-15 h-100 texto-centralizado borda-radius`,
        opcoes: ['Tempo Restante','Atrasados','Em dia','Sem Registro','Finalizados','Até 10 dias','Até 20 dias','Até 30 dias'],
        onChange: async() => {
            let filtro = document.getElementById('filtro_tempo_restante').value
            if(filtro == 'Tempo Restante') {
                paginacao_filtro_4(``)   
            }
            
            if(filtro == 'Atrasados') {
                paginacao_filtro_4(`AND ( ( DATEDIFF(data_prevista2,CURRENT_DATE) ) <= 0 AND finalizado = 'N' )`)
            }
            
            if(filtro == 'Em dia') {
                paginacao_filtro_4(`AND ( ( DATEDIFF(data_prevista2,CURRENT_DATE) ) > 0 AND finalizado = 'N' )`)  
            }
            
            if(filtro == 'Sem Registro') {
                paginacao_filtro_4(`AND ( DATEDIFF(data_prevista2,CURRENT_DATE) ) is NULL AND finalizado = 'N'`)
            }
            
            if(filtro == 'Finalizados') {
                paginacao_filtro_4(`AND finalizado = 'S'`)
            }
            
            if(filtro == 'Até 10 dias') {
                paginacao_filtro_4(`AND ( ( DATEDIFF(data_prevista2,CURRENT_DATE) ) > 0 AND ( DATEDIFF(data_prevista2,CURRENT_DATE) ) <= 10 AND finalizado = 'N' )`)
            }
            
            if(filtro == 'Até 20 dias') {
                paginacao_filtro_4(`AND ( ( DATEDIFF(data_prevista2,CURRENT_DATE) ) > 0 AND ( DATEDIFF(data_prevista2,CURRENT_DATE) ) <= 20 AND finalizado = 'N' )`)
            }
            
            if(filtro == 'Até 30 dias') {
                paginacao_filtro_4(`AND ( ( DATEDIFF(data_prevista2,CURRENT_DATE) ) > 0 AND ( DATEDIFF(data_prevista2,CURRENT_DATE) ) <= 30 AND finalizado = 'N' )`)
            }
            
        },
        destino: ['geral_container1']
    })


    // markkkkk
    criar_elemento({
        id: 'filtro_ano',
        tipo: 'select',
        classes: `f bg-3484ac cor-white df-c-c w-15 h-100 texto-centralizado borda-radius`,
        opcoes: ['Todos os Anos','2023','2024','2025'],
        onChange: async() => {
            let filtro = document.getElementById('filtro_ano').value
            if(filtro == 'Todos os Anos'){
                paginacao_filtro_8(``)     
            }
            if(filtro != 'Todos os Anos'){
                paginacao_filtro_8(`AND numero LIKE '%${filtro}%'`)     
            }
        },
        destino: ['geral_container1']
    })
    

    criar_elemento({
        id: 'conteudo_pesquisa',
        tipo: 'input',
        classes: 'f display-flex w-15 h-100 texto-centralizado borda-radius borda-gray',
        placeholder: 'Pesquise um Processo',
        destino: ['geral_container1'],
        onFiltro: async() => {
            let elemento = app.utilidades.texto_maiusculo(document.getElementById('conteudo_pesquisa').value)
            let pesquisa = elemento
            if(elemento == '-'){
                paginacao_filtro_5('') 
            }
            
            if(elemento != '-'){
                let acabou = 'N'
                
                // Pesquisar ( Gerência )
                if(['GAM','GAMC','GAMJ','GAMP','GAS'].includes(elemento) == true){
                    paginacao_filtro_5(`AND gerencia = '${elemento}'`) 
                    acabou = 'S'
                }
                
                // Pesquisa ( Atributos )
                if(acabou == 'N'){
                    paginacao_filtro_5(`
                        AND ( 
                            numero LIKE '%${elemento}%' OR
                            pca LIKE '%${elemento}%' OR
                            objeto LIKE '%${elemento}%' OR
                            carga LIKE '%${elemento}%' OR
                            pe LIKE '%${elemento}%' OR
                            etapa_atual = '${elemento}'
                        )`   
                    ) 
                }
            }
            
            let dados = await request_api({
                fluxo: 'verificar_se_processo_existe',
                processo: pesquisa
            })
            existe = dados.dados
            
            if(existe == '' && acessos['adm'].includes(setor_logado) && app.utilidades.texto_maiusculo(pesquisa).includes('SMS') ){
                let escolha = confirm('Este processo ainda não está no sistema, deseja incluir ?')   
                if(escolha == true){
                    pagina_novo_processo()
                    document.getElementById('novo_numero').value = pesquisa
                    await adicionar_processo()
                }
            }
        }
    })

    /*
    elem('input',['id','conteudo_pesquisa'],'', ['geral_container1'], 'f display-flex w-15 h-100 texto-centralizado borda-radius borda-gray')
    document.getElementById('conteudo_pesquisa').placeholder = 'Pesquise um Processo'
    document.getElementById('conteudo_pesquisa').addEventListener('keyup', async function(){
        
        let tecla = tecla_pressionada ( event )
        let pesquisa = document.getElementById('conteudo_pesquisa').value
        if ( tecla == 'Enter' || tecla == 'v' || pesquisa == '') {

        }
    })
    */
    
    criar_elemento({
        tipo: 'div',
        classes: 'f display-flex w-15 h-100 texto-centralizado borda-radius bg-27548A cor-white borda-gray pointer',
        texto: 'Buscar Processo',
        destino: ['geral_container1'],
        onClick: () => {
            let pesquisa = document.getElementById('conteudo_pesquisa').value
                let elemento = app.utilidades.texto_maiusculo(pesquisa)
            if(elemento == '-'){
                paginacao_filtro_5('') 
            }
            
            if(elemento != '-'){
                let acabou = 'N'
                
                // Pesquisar ( Gerência )
                if(['GAM','GAMC','GAMJ','GAMP','GAS'].includes(elemento) == true){
                    paginacao_filtro_5(`AND gerencia = '${elemento}'`) 
                    acabou = 'S'
                }
                
                // Pesquisa ( Atributos )
                if(acabou == 'N'){
                    paginacao_filtro_5(`
                        AND ( 
                            numero LIKE '%${elemento}%' OR
                            pca LIKE '%${elemento}%' OR
                            objeto LIKE '%${elemento}%' OR
                            carga LIKE '%${elemento}%' OR
                            pe LIKE '%${elemento}%' OR
                            etapa_atual = '${elemento}'
                        )`   
                    ) 
                }
            }
        }
    })
    
    criar_elemento({
        id: 'pdf',
        tipo: 'div',
        classes: 'f display-flex bg-27548A cor-white w-15 h-100 texto-centralizado borda-radius pointer',
        texto: 'Gerar PDF',
        destino: ['geral_container1'],
        onClick: async () => {
            await paginacao_carregar_todos()
            
            print()
            
        }
    })
    
    
    criar_elemento({
        id: 'pdf',
        tipo: 'div',
        classes: 'f display-flex bg-27548A cor-white w-15 h-100 texto-centralizado borda-radius pointer',
        texto: 'Gerar Excel',
        destino: ['geral_container1'],
        onClick: async () => {
            await planilha_geral()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'tabela',
        classes: 'f w-98 mt-02 ml-1 mr-1',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'cabecalho',
        classes: `f bg-3484ac w-100 texto-centralizado pt-05 hr-3 camada2 font-07 d-flex`,
        destino: ['tabela']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'registros',
        classes: 'f w-100 scroll-y-invisivel hr-40',
        destino: ['tabela'],
        onScroll: () => {
            paginacao_carregar_mais_registros()
        }
    })
}

function pagina_geral_cabecalho(){
    
    let atributos = [
        'TTPO',
        'PCA',
        'GERÊNCIA',
        'PROCESSO',
        'OBJETO',
        'ETAPA',
        'DESCRITIVO<br>ETAPA',
        'TEMPO<br>ESTIMADO',
        'TEMPO<br>DECORRIDO',
        'CARGA',
        'DESDE',
        'ITENS<br>NO MAPA',
        'TOTAL<br>ESTIMADO',
        'TEMPO RESTANTE<br>PARA CONCLUSÃO',
        'ANO DE CONCLUSÃO',
        'PRORROGAÇÃO',
        'GESTÃO DOS PROCESSOS À PROCURADORIA'
    ]
    
    for(let c1 = 0; c1 < atributos.length; c1++){
        let atributo = atributos[c1]
        
        criar_elemento({
            tipo: 'div',
            classes: `f df-c-c bg-3484ac cor-white w-7 h-100 negrito`,
            texto: atributo,
            destino: ['cabecalho']
        })
    }
}

function pagina_geral_inserir_processo(registr){
    let registro = registr
    let indice = paginacao['registros_adicionados']
    let pca = app.utilidades.texto_maiusculo( registro['pca'] )
    let gerencia = app.utilidades.texto_maiusculo( registro['gerencia'] )
    let carga = app.utilidades.texto_maiusculo( registro['carga'] )
    let numero = app.utilidades.texto_maiusculo( registro['numero'] )
    let etapa = app.utilidades.texto_maiusculo( registro['etapa_atual'] )
        etapa = etapa.replace('NONE','')
    let tempo_decorrido = registro['tempo_decorrido']
    let tempo_estimado = registro['tempo_estimado']
    let tipo = app.utilidades.texto_maiusculo( sistema_tipo( registro['sistema'] ) )
    let objeto = app.utilidades.texto_maiusculo( registro['objeto'] )
    let ultima_movimentacao = registro['ultima_movimentacao']
        ultima_movimentacao = converter_data_database_para_normal(ultima_movimentacao)
    let tempo_restante = registro['tempo_restante']
    let finalizado = registro['finalizado']
    let ultima_atualizacao = registro['ultima_atualizacao']
    
    let quantidade_itens_mapa = registro['quantidade_itens_mapa']
    let valor_total_estimado = registro['valor_total_estimado']
    if(valor_total_estimado != 0){
        valor_total_estimado = valor_real(valor_total_estimado)
    }
    
    if(finalizado == 'S'){
        tempo_restante = 'FINALIZADO'
    }
    let processo_prorrogacao = registro['processo_prorrogacao']
    
    let ano_de_conclusao = ''
    let primeira_homologacao2 = registro['primeira_homologacao2']
    if(['undefined','','0000-00-00',null].includes(primeira_homologacao2) == false){
        ano_de_conclusao = primeira_homologacao2.split('-')[0]
    }

    let descricao_da_etapa = app.utilidades.texto_maiusculo(registro['descricao_da_etapa'])
    let passou_procuradoria = registro['passou_procuradoria']
    let anotacoes = registro['anotacoes'] || ''
    
    
    criar_elemento({
        id: `Registro${indice}`,
        tipo: 'div',
        classes: `visao_geral_registro register df align-items-center f bg-F1EFEC w-100 font-07 mt-02 texto-centralizado pt-05`,
        destino: ['registros']
    })
    
    let atributos = [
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
        quantidade_itens_mapa,
        valor_total_estimado,
        tempo_restante,
        ano_de_conclusao,
        processo_prorrogacao,
        passou_procuradoria
    ]
    
    let legenda = ''
    
    for(let c1 = 0; c1 < atributos.length; c1++){
        let atributo = atributos[c1]
        
        if(c1 == 11){
            legenda = `legenda: ['${anotacoes}','abaixo'],`
        }
        
        criar_elemento({
            tipo: 'div',
            classes: `f w-7 pointer atributo_valor`,
            texto: atributo,
            destino: [`Registro${indice}`],
            legenda: [`Última Atualização em ${ultima_atualizacao}`,'abaixo'],
            onClickEsquerdo: async() => {
                await processoDados(numero)
            },
            onClickDireito: (e) => {
                copiar_texto(atributo)
                // aquik
                criar_balao_aviso("Texto copiado!", e.clientX + 10, e.clientY - 30, 1000, e);
            }
        })
    }
}

