async function processoInfo(dados){
     const elementoTeste = document.getElementById('valor_total_estimado');
    
    if (!elementoTeste) {
        // Se não achou, vamos esperar um pouco, mas com cautela
        console.warn('DOM não pronto, tentando novamente em 100ms...');
        
        // Em vez de chamar a função de novo e criar várias execuções paralelas,
        // use uma promessa de delay:
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Tenta rodar a lógica de novo (recursão controlada)
        return processoInfo(dados); 
    }
    console.log('funcionando')
    console.log(dados)

    processo_dados_originais = {}
    
    let registro = dados[0]
    processo_id = registro['id']
    let numero = registro['numero']
    let cadastro_usuario = registro['cadastro_usuario']
    let cadastro_data = registro['cadastro_data']
        cadastro_data = converter_data_database_para_normal(cadastro_data)
    let anotacoes = registro['anotacoes']
    let artigo = registro['artigo']
    let tipo = sistema_tipo(registro['sistema'])
    let fluxo = registro['fluxo']
    let pregao = registro['pe']
    let ata = registro['ata']
    let itens_quantidade = registro['itens_quantidade']
    let itens_prorrogados = registro['itens_prorrogados']
        itens_prorrogados = app.utilidades.texto_iniciais_maiusculas(itens_prorrogados)
    let objeto = registro['objeto']
        objeto = app.utilidades.texto_maiusculo(objeto)
    let data_autuacao = registro['data_autuacao']
    let data_prevista = registro['data_prevista2']
    let gerencia = registro['gerencia']
    let pca = registro['pca']
    let pesquisa_finalizada = registro['pesquisa_finalizada']
    let passou_pg = registro['passou_pg']
    let etapa_atual = registro['etapa_atual']
    let ultima_atualizacao = registro['ultima_atualizacao']
    let quantidade_itens_mapa = registro['quantidade_itens_mapa']
    let valor_total_estimado = registro['valor_total_estimado']
    let migradoSei = registro['migradoSei']
        migradoSei = migradoSei.replace('S','Sim')
    
    let etapa_descricao = {
        'Licitatório': registro['descricao_licitatorio'],
        'Dispensa': registro['descricao_licitatorio'],
        'Inexigibilidade': registro['descricao_licitatorio'],
        'Prorrogação': registro['descricao_prorrogacao'],
    }[tipo]
    
    let carga = registro['carga']
    let desde = registro['desde2']
    let licitacao_realizacao = registro['licitacao_realizacao2']
    let fase_interna = registro['fase_interna']
    let primeira_homologacao = registro['primeira_homologacao2']
    let data_conclusao_total = registro['data_conclusao_total']
    let fase_externa = registro['fase_externa']
    let usuario_atual = registro['usuario']
        usuario_atual = app.utilidades.texto_iniciais_maiusculas(usuario_atual)
    let analista_responsavel = registro['analista_responsavel']
        analista_responsavel = analista_responsavel
    let analista_revisor = registro['analista_revisao']
    let processo_prorrogacao = registro['processo_prorrogacao']

    atualizarValor({ id: 'name', valor: numero })
    
    console.log(`ata FROM cla_processo_atas WHERE key_processo = '${numero}'`)
    let atas = await database('select',`ata FROM cla_processo_atas WHERE key_processo = '${numero}'`)
    console.log(atas)


    for(let c1 = 0; c1 < atas.length; c1++){
        let registro = atas[c1]
        let ata = registro['ata']
        
        criar_elemento({
            tipo: 'option',
            texto: ata,
            destino: ['processo_ata_select']
        })
    }
 
    await consultar_extrato_da_ata()
    
    document.getElementById('migradoSei').value = migradoSei
    document.getElementById('processo_cadastro_usuario').value = `${cadastro_usuario} em ${cadastro_data}`
    document.getElementById('processo_anotacoes').value = anotacoes
    document.getElementById('processo_tipo').value = tipo
    document.getElementById('processo_artigo').value = artigo
    document.getElementById('processo_fluxo').value = fluxo
    document.getElementById('processo_pregao').value = pregao
    atas_anteriores = ata
    document.getElementById('processo_itens_quantidade').value = itens_quantidade
    document.getElementById('processo_itens_prorrogados').value = itens_prorrogados
    document.getElementById('processo_objeto').value = objeto
    document.getElementById('processo_data_autuacao').value = data_autuacao
    document.getElementById('processo_data_prevista').value = data_prevista
    document.getElementById('processo_gerencia').value = gerencia
    document.getElementById('processo_pca').value = pca
    document.getElementById('processo_pesquisa').value = pesquisa_finalizada
    document.getElementById('processo_pg').value = passou_pg
    document.getElementById('processo_etapa').value = etapa_atual
    document.getElementById('processo_etapa_status').value = etapa_descricao
    document.getElementById('processo_carga').value = carga
    document.getElementById('processo_desde_data').value = desde
    document.getElementById('processo_realizacao_data').value =  licitacao_realizacao
    document.getElementById('processo_fase_interna').value = fase_interna // Atenção
    document.getElementById('processo_primeira_homologacao_data').value = primeira_homologacao
    document.getElementById('processo_data_conclusao_total').value = data_conclusao_total
    document.getElementById('processo_fase_externa').value = fase_externa // Atenção
    document.getElementById('processo_usuario_atual').value = usuario_atual
    document.getElementById('processo_analista_responsavel').value = analista_responsavel
    document.getElementById('processo_analista_revisor').value = analista_revisor
    document.getElementById('ultima_atualizacao').value = ultima_atualizacao
    document.getElementById('processo_prorrogacao').value = processo_prorrogacao
    document.getElementById('itens_no_mapa').value = quantidade_itens_mapa
    document.getElementById('valor_total_estimado').value = valor_total_estimado
    

    processo_dados_originais['Anotações'] = anotacoes
    processo_dados_originais['Tipo'] = tipo
    processo_dados_originais['Artigo'] = artigo
    processo_dados_originais['Fluxo'] = fluxo
    processo_dados_originais['Pregao'] = pregao
    processo_dados_originais['Quantidade de Itens'] = itens_quantidade
    processo_dados_originais['Objeto'] = objeto
    processo_dados_originais['Data Autuação'] = data_autuacao
    processo_dados_originais['Data Prevista'] = data_prevista
    processo_dados_originais['Gerencia'] = gerencia
    processo_dados_originais['PCA'] = pca
    processo_dados_originais['Pesquisa'] = pesquisa_finalizada
    processo_dados_originais['PG'] = passou_pg
    processo_dados_originais['Etapa'] = etapa_atual
    processo_dados_originais['Carga'] = carga
    processo_dados_originais['Despacho'] = desde
    processo_dados_originais['Realização da Licitação'] = licitacao_realizacao
    processo_dados_originais['Primeira Homologação'] = primeira_homologacao
    processo_dados_originais['Data Conclusão Total'] = data_conclusao_total
    processo_dados_originais['Usuário'] = usuario_atual

    if(tipo == 'Prorrogação'){
        document.getElementById('container_artigo').style.display = 'none'
        document.getElementById('container_fluxo').style.display = 'none'
        document.getElementById('container_pca').style.display = 'none'
        document.getElementById('container_pesquisa').style.display = 'none'
        document.getElementById('container_pg').style.display = 'none'
        document.getElementById('container_realizacao').style.display = 'none'
        document.getElementById('container_fase_interna').style.display = 'none'
        document.getElementById('container_primeira_homologacao').style.display = 'none'
        document.getElementById('container_fase_externa').style.display = 'none'
    }
}


async function pagina_individual(){
    let data_atual = app.utilidades.obter_data_atual()
    criar_conteudo()

  elem('div',['id','linha'],'', ['conteudo'], 'f w-100 hr-2 mt-1')

 elem('input',['id','processo'],'', ['linha'], 'f w-66 ml-1 h-100 texto-centralizado borda-gray borda-radius')
 document.getElementById('processo').placeholder = 'Pesquise um processo'
 document.getElementById('processo').addEventListener('keyup',function(){
  pesquisarProcesso()
 })

 elem('button',['id','gerar_pdf'],'Gerar PDF', ['linha'], 'f bg-3484ac cor-white w-15 ml-1 h-100 borda-none borda-radius pointer')
 document.getElementById('gerar_pdf').addEventListener('click',function(){
  print()
 })

 elem('div',['id','processoResultados'],'', ['conteudo'], 'f w-100 mt-1')

    let restricao_gerencia = ''
    let restricao_carga = ''

    if(setor_logado ==  'CLA' || setor_logado ==  'CA'){
        // OK
    }
 
    if(acessos['gerencia'].includes(setor_logado)){
        restricao_gerencia = setor_logado
    }
 
    if(acessos['carga'].includes(setor_logado)){
        restricao_carga = carga_logado[setor_logado]
    }

    processosTot = await request_api({
        fluxo: 'lista_processos_total',
        gerencia: restricao_gerencia,
        carga: restricao_carga
    })
    processosTot = processosTot.dados

    for(var c1 = 0; c1 < processosTot.length; c1++){
        numero = processosTot[c1].numero
        inserirProcesso(c1,numero)
    }

    elem('div',['id','container_name'],'', ['conteudo'], 'f display-flex w-100 mt-02 hr-2 font-2 negrito') 
    elem('div',['id','name'],'', ['container_name'], 'f df-c-c h-100 font-2 negrito pointer')
        document.getElementById('name').addEventListener('click',function(){
            var processoNumero = document.getElementById('name').innerHTML
            var escolha = confirm('Deseja ver o processo de forma mais detalhada no PROCESSO RIO ?')
        if(escolha == true){
            window.open(`https://acesso.processo.rio/sigaex/app/expediente/doc/exibir?sigla=${processoNumero}`, "_blank");
        }
    })

    elem('div',['id','copy_individual'],'', ['container_name'], 'f w-2 h-100 pointer')
    imagem('imagens/copy','png','copy_individual')
    document.getElementById('copy_individual').addEventListener('click',function(){
        var processo = document.getElementById('name').innerHTML
        copiar_texto(processo)
    })

 elem('div',['id','graficos'],'', ['conteudo'], 'f display-flex w-100 hr-20 mt-1')

 elem('div',['id','individual_linha2'],'', ['conteudo'], 'f w-100 hr-2 mt-05')

 elem('div',['id','individual_apagar'],'Apagar', ['individual_linha2'], 'fr display-flex bg-CF0F47 cor-white w-10 mr-1 h-100 borda-radius pointer')
 document.getElementById('individual_apagar').addEventListener('click', async function(){

    if(acessos['adm'].includes(setor_logado)){
        var escolha = confirm('Você realmente deseja apagar esse processo ?')
        if( escolha == true){
            var processo = document.getElementById('name').innerHTML
            
            await request_api({
                fluxo: 'apagar_processo',
                usuario: usuario_logado,
                id: processo_id,
                processo: numero
            })

            alert('Processo Apagado !')
            mudarConteudo('geral','')
        }
    }
    else{
        alert('Você não possui permissão para acessar esse módulo !')
    }

 })
 
  elem('div',['id','individual_atualizar'],'Salvar', ['individual_linha2'], 'fr display-flex bg-3484ac cor-white w-10 mr-1 h-100 borda-radius pointer'
)
 document.getElementById('individual_atualizar').addEventListener('click',function(){
  atualizar_processo()
 })
 
 inserirHTML(`
    <div class = 'legenda f w-100 hr-2 mt-02'> 
        <div class = 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda'> Migrado para o SEI </div>
        <input id = 'migradoSei' class = 'f bg-F1EFEC display-flex2 w-78 pl-1 h-100 borda-none'> </input>
    </div>
 `)
 
 // ===================================================================================
 criar_elemento({
     id: 'container_cadastro',
     tipo: 'div',
     classes: 'legenda f w-100 hr-2 mt-02',
     destino: ['conteudo']
 })
 
 criar_elemento({
     tipo: 'div',
     classes: 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda',
     texto: 'Cadastrado Por',
     destino: ['container_cadastro']
 })
 
 criar_elemento({
     id: 'processo_cadastro_usuario',
     tipo: 'input',
     classes: 'f bg-F1EFEC display-flex2 w-78 pl-1 h-100 borda-none',
     destino: ['container_cadastro']
 })
 // ===================================================================================

 elem('div',['id','container_obs'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Observações', ['container_obs'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_anotacoes'],'', ['container_obs'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
     criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_obs'],
        onClick: async () => {
            await mostrar_alteracao('Anotações')
        }
    })

 elem('div',['id','container_tipo'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Tipo', ['container_tipo'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('select',['id','processo_tipo'],'Tipo', ['container_tipo'], 'f bg-F1EFEC display-flex2 w-74 pl-1 h-100 borda-none')
 elem('option',['class','opt'],'Licitatório', ['processo_tipo'], '')
 elem('option',['class','opt'],'Dispensa', ['processo_tipo'], '')
 elem('option',['class','opt'],'Inexigibilidade', ['processo_tipo'], '')
 elem('option',['class','opt'],'Prorrogação', ['processo_tipo'], '')
 elem('option',['class','opt'],'Emergêncial', ['processo_tipo'], '')
 elem('option',['class','opt'],'Adesão', ['processo_tipo'], '')
 
      criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_tipo'],
        onClick: async () => {
            await mostrar_alteracao('Tipo')
        }
    })
    
 elem('div',['id','container_processo_prorrogacao'],'', ['conteudo'], 'f w-100 hr-2 mt-02')
 elem('div',['class',''],'Processo de Prorrogação', ['container_processo_prorrogacao'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_prorrogacao'],'', ['container_processo_prorrogacao'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')

 elem('div',['id','container_artigo'],'', ['conteudo'], 'f w-100 hr-2 mt-02')
 elem('div',['class',''],'Artigo', ['container_artigo'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('select',['id','processo_artigo'],'', ['container_artigo'], 'f bg-F1EFEC display-flex2 w-74 pl-1 h-100 borda-none')
 elem('option',['class','opt'],'', ['processo_artigo'], '')
 elem('option',['class','opt'],'Art. 28 I - Pregão', ['processo_artigo'], '')
 elem('option',['class','opt'],'Art. 28 II - Concorrência', ['processo_artigo'], '')
 elem('option',['class','opt'],'Art. 74 I', ['processo_artigo'], '')
 elem('option',['class','opt'],'Art. 74 IV', ['processo_artigo'], '')
 elem('option',['class','opt'],'Art. 75 II', ['processo_artigo'], '')
 elem('option',['class','opt'],'Art. 75 III', ['processo_artigo'], '')
 elem('option',['class','opt'],'Art. 75 VIII', ['processo_artigo'], '')
 elem('option',['class','opt'],'Art. 75 IX', ['processo_artigo'], '')
 
       criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_artigo'],
        onClick: async () => {
            await mostrar_alteracao('Artigo')
        }
    })

 elem('div',['id','container_fluxo'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Fluxo', ['container_fluxo'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('select',['id','processo_fluxo'],'', ['container_fluxo'], 'f bg-F1EFEC display-flex2 w-74 pl-1 h-100 borda-none')
 elem('option',['class','opt'],'Geral', ['processo_fluxo'], '')
 elem('option',['class','opt'],'A', ['processo_fluxo'], '')
 elem('option',['class','opt'],'B', ['processo_fluxo'], '')
 elem('option',['class','opt'],'C', ['processo_fluxo'], '')
 elem('option',['class','opt'],'D', ['processo_fluxo'], '')
 
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_fluxo'],
        onClick: async () => {
            await mostrar_alteracao('Fluxo')
        }
    })

 elem('div',['id','container_pregao'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Pregão', ['container_pregao'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_pregao'],'', ['container_pregao'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_pregao'],
        onClick: async () => {
            await mostrar_alteracao('Pregão')
        }
    })

 elem('div',['id','container_ata'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda',
        texto: 'ATAS',
        destino: ['container_ata'],
        onClick: () => {
            alert(atas_anteriores)
        }
    })
 
     criar_elemento({
        tipo: 'div',
        id: 'processo_ata',
        classes: 'f bg-F1EFEC display-flex2 w-78 pl-1 h-100',
        destino: ['container_ata'],
    })
    
     criar_elemento({
        tipo: 'select',
        id: 'processo_ata_select',
        classes: 'f w-35 h-100 bg-transparent borda-none',
        destino: ['processo_ata'],
        onChange: () => {
            consultar_extrato_da_ata()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['processo_ata'],
        onClick: async () => {
            let processo = document.getElementById('name').innerHTML
            let ata_selecionada = document.getElementById('processo_ata_select').value
            let usuario = await database('select',`usuario FROM cla_processo_atas WHERE key_processo = '${processo}' AND ata = '${ata_selecionada}'`)
                usuario = usuario[0]['usuario']
            alert(usuario)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-3484ac df-c-c cor-white w-15 pr-1 ml-1 h-100 texto-centralizado individual_legenda',
        texto: 'Extrato da ATA',
        destino: ['processo_ata'],
    })
    
     criar_elemento({
        tipo: 'input',
        categoria: 'data',
        id: 'processo_ata_extrato_data',
        classes: 'f w-26 h-100 bg-transparent borda-none',
        destino: ['processo_ata'],
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '✓',
        destino: ['processo_ata'],
        onClick: () => {
            atualizar_extrato_da_data()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '-',
        destino: ['processo_ata'],
        onClick: () => {
            remover_ata()
        }
    })
    
    
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '+',
        destino: ['processo_ata'],
        onClick: () => {
            adicionar_ata()
        }
    })

 elem('div',['id','container_itens_quantidade'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Quantidade de Itens', ['container_itens_quantidade'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_itens_quantidade'],'', ['container_itens_quantidade'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
     criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_itens_quantidade'],
        onClick: async () => {
            await mostrar_alteracao('Quantidade de Itens')
        }
    })

 elem('div',['id','container_itens_prorrogados'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Itens Prorrogados', ['container_itens_prorrogados'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_itens_prorrogados'],'', ['container_itens_prorrogados'], 'f bg-F1EFEC display-flex2 w-78 pl-1 h-100 borda-none')
 document.getElementById('processo_itens_prorrogados').addEventListener('click',function(){
     let processo = document.getElementById('name').innerHTML
     pagina_itens_prorrogados(processo)
 })
 
 elem('div',['id','container_objeto'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Objeto', ['container_objeto'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_objeto'],'', ['container_objeto'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_objeto'],
        onClick: async () => {
            await mostrar_alteracao('Objeto')
        }
    })

 elem('div',['id','container_atuacao'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Data Autuação', ['container_atuacao'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_data_autuacao'],'', ['container_atuacao'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_atuacao'],
        onClick: async () => {
            await mostrar_alteracao('Data Autuação')
        }
    })

 elem('div',['id','container_data_prevista'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Data Prevista', ['container_data_prevista'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_data_prevista'],'', ['container_data_prevista'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_data_prevista'],
        onClick: async () => {
            await mostrar_alteracao('Data Prevista')
        }
    })

 elem('div',['id','container_gerencia'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Gerência', ['container_gerencia'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('select',['id','processo_gerencia'],'', ['container_gerencia'], 'f bg-F1EFEC display-flex2 w-74 pl-1 h-100 borda-none')
 elem('option',['class','opt'],'GAM', ['processo_gerencia'], '')
 elem('option',['class','opt'],'GAMC', ['processo_gerencia'], '')
 elem('option',['class','opt'],'GAMP', ['processo_gerencia'], '')
 elem('option',['class','opt'],'GAMJ', ['processo_gerencia'], '')
 elem('option',['class','opt'],'GAS', ['processo_gerencia'], '')
 
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_gerencia'],
        onClick: async () => {
            await mostrar_alteracao('Gerência')
        }
    })

 elem('div',['id','container_pca'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'PCA', ['container_pca'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('select',['id','processo_pca'],'', ['container_pca'], 'f bg-F1EFEC display-flex2 w-74 pl-1 h-100')
 elem('option',['class','opt'],'', ['processo_pca'], '')
 elem('option',['class','opt'],'2027', ['processo_pca'], '')
 elem('option',['class','opt'],'2026', ['processo_pca'], '')
 elem('option',['class','opt'],'2025', ['processo_pca'], '')
  elem('option',['class','opt'],'2024', ['processo_pca'], '')
 
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_pca'],
        onClick: async () => {
            await mostrar_alteracao('PCA')
        }
    })

 elem('div',['id','container_pesquisa'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Pesquisa Finalizada', ['container_pesquisa'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_pesquisa'],'', ['container_pesquisa'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_pesquisa'],
        onClick: async () => {
            await mostrar_alteracao('Pesquisa')
        }
    })

 elem('div',['id','container_pg'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Passou PG', ['container_pg'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_pg'],'', ['container_pg'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_pg'],
        onClick: async () => {
            await mostrar_alteracao('PG')
        }
    })

 elem('div',['id','container_etapa'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Etapa', ['container_etapa'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('select',['id','processo_etapa'],'', ['container_etapa'], 'f bg-F1EFEC display-flex2 w-74 pl-1 h-100 borda-none')
 elem('option',['class','opt'],'', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 1.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 1.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 1.3', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 2.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 2.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 2.3', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 2.4', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 3', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 3.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 3.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 3.3', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 3.4', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 4', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 4.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 4.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 4.3', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 4.4', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 4.5', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 5', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 6', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 6.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 6.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 7', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 8', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 8.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 8.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 8.3', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 9', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 10', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 11', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 12', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 13', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 14', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 14.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 14.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 14.3', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 14.4', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 14.5', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 14.6', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 14.7', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 15', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 16', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 17', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 18', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 19', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 20', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 21', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 22', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 23', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 24', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 25', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 26', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 27', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 28', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 29', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 30', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.3', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.4', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.5', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.6', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.7', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.8', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.9', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.10', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.11', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.12', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.13', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 31.14', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 32', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 33', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 34', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 35', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 36', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.3', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.4', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.5', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.6', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.7', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.8', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.9', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.10', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.11', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 37.12', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 38', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 39', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 40', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 41', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 42', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 43', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 43.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 44', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 44.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 45', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 45.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 45.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 46', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 47', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 48', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 48.1', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 48.2', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 49', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 50', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 51', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 52', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 53', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 54', ['processo_etapa'], '')
elem('option',['class','opt'],'Etapa 55', ['processo_etapa'], '')
elem('option',['class','opt'],'Concluído', ['processo_etapa'], '')
elem('option',['class','opt'],'Concluído parcialmente', ['processo_etapa'], '')
elem('option',['class','opt'],'Arquivado', ['processo_etapa'], '')
elem('option',['class','opt'],'Suspenso', ['processo_etapa'], '')
elem('option',['class','opt'],'Cancelado', ['processo_etapa'], '')
elem('option',['class','opt'],'Sobrestado', ['processo_etapa'], '')
elem('option',['class','opt'],'Sugerido arquivamento', ['processo_etapa'], '')
elem('option',['class','opt'],'Finalizado 01', ['processo_etapa'], '')
elem('option',['class','opt'],'Finalizado 02', ['processo_etapa'], '')
elem('option',['class','opt'],'Finalizado 03', ['processo_etapa'], '')
elem('option',['class','opt'],'Finalizado 04', ['processo_etapa'], '')
elem('option',['class','opt'],'Finalizado 05', ['processo_etapa'], '')
elem('option',['class','opt'],'Finalizado 06', ['processo_etapa'], '')
elem('option',['class','opt'],'Em andamento', ['processo_etapa'], '')

    criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_etapa'],
        onClick: async () => {
            await mostrar_alteracao('Etapa')
        }
    })


 elem('div',['id','container_etapa_status'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Etapa (Status)', ['container_etapa_status'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_etapa_status'],'', ['container_etapa_status'], 'f bg-F1EFEC display-flex2 w-78 pl-1 h-100 borda-none')

 elem('div',['id','container_carga'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Carga Atual', ['container_carga'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_carga'],'', ['container_carga'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
     criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_carga'],
        onClick: async () => {
            await mostrar_alteracao('Carga')
        }
    })

 elem('div',['id','container_desde'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Última Movimentação', ['container_desde'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_desde_data'],'', ['container_desde'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
      criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_desde'],
        onClick: async () => {
            await mostrar_alteracao('Despacho')
        }
    })

 elem('div',['id','container_realizacao'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Realização da Licitação', ['container_realizacao'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_realizacao_data'],'', ['container_realizacao'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
       criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_realizacao'],
        onClick: async () => {
            await mostrar_alteracao('Realização da Licitação')
        }
    })
 

 elem('div',['id','container_primeira_homologacao'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Primeira Homologação', ['container_primeira_homologacao'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_primeira_homologacao_data'],'', ['container_primeira_homologacao'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
       criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_primeira_homologacao'],
        onClick: async () => {
            await mostrar_alteracao('Primeira Homologação')
        }
    })
 
 
 elem('div',['id','container_data_conclusao_total'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Conclusão Total', ['container_data_conclusao_total'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_data_conclusao_total'],'', ['container_data_conclusao_total'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
       criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_data_conclusao_total'],
        onClick: async () => {
            await mostrar_alteracao('Data Conclusão Total')
        }
    })
 
 elem('div',['id','container_fase_interna'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Fase Interna', ['container_fase_interna'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_fase_interna'],'', ['container_fase_interna'], 'f bg-F1EFEC display-flex2 w-78 pl-1 h-100 borda-none')

 elem('div',['id','container_fase_externa'],'', ['conteudo'], 'legenda f w-100 hr-2 mt-02')
 elem('div',['class',''],'Fase Externa', ['container_fase_externa'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_fase_externa'],'', ['container_fase_externa'], 'f bg-F1EFEC display-flex2 w-78 pl-1 h-100 borda-none')

 elem('div',['id','container_usuario_atual'],'', ['conteudo'], 'f w-100 hr-2 mt-02')
 elem('div',['class',''],'Analista Atual', ['container_usuario_atual'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_usuario_atual'],'', ['container_usuario_atual'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
     criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_usuario_atual'],
        onClick: async () => {
            await mostrar_historico_usuarios()
        }
    })

 elem('div',['id','container_analista_responsavel'],'', ['conteudo'], 'f w-100 hr-2 mt-02')
 elem('div',['class',''],'Analista Responsável', ['container_analista_responsavel'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_analista_responsavel'],'', ['container_analista_responsavel'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
 elem('div',['id','container_analista_revisor'],'', ['conteudo'], 'f w-100 hr-2 mt-02')
 elem('div',['class',''],'Analista Revisor', ['container_analista_revisor'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','processo_analista_revisor'],'', ['container_analista_revisor'], 'f bg-F1EFEC display-flex2 w-73 pl-1 h-100 borda-none')
 
     criar_elemento({
        tipo: 'div',
        classes: 'f bg-D4C9BE cor-white w-5 h-100 df-c-c pointer',
        texto: '👁',
        destino: ['container_analista_responsavel'],
        onClick: async () => {
            // marccc
            let processo = document.getElementById('name').innerHTML
            await mostrar_historico_usuarios2(processo)
        }
    })
    

    
 elem('div',['id','container_ultima_atualizacao'],'', ['conteudo'], 'f w-100 hr-2 mt-02')
 elem('div',['class',''],'Última Atualização', ['container_ultima_atualizacao'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','ultima_atualizacao'],'', ['container_ultima_atualizacao'], 'f bg-F1EFEC display-flex2 w-78 pl-1 h-100 borda-none')
 
 elem('div',['id','container_itens_no_mapa'],'', ['conteudo'], 'f w-100 hr-2 mt-02')
 elem('div',['class',''],'Itens no Mapa', ['container_itens_no_mapa'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','itens_no_mapa'],'', ['container_itens_no_mapa'], 'f bg-F1EFEC display-flex2 w-78 pl-1 h-100 borda-none')
 
 elem('div',['id','container_total_estimado'],'', ['conteudo'], 'f w-100 hr-2 mt-02')
 elem('div',['class',''],'Valor Total Estimado', ['container_total_estimado'], 'f bg-3484ac display-flex3 cor-white w-18 pr-1 ml-1 h-100 texto-centralizado individual_legenda')
 elem('input',['id','valor_total_estimado'],'', ['container_total_estimado'], 'f bg-F1EFEC display-flex2 w-78 pl-1 h-100 borda-none')

 if(acessos['gerencia'].includes(setor_logado) || acessos['carga'].includes(setor_logado) ){
  document.getElementById('processo_anotacoes').disabled = true
  document.getElementById('processo_tipo').disabled = true
  document.getElementById('processo_artigo').disabled = true
  document.getElementById('processo_fluxo').disabled = true
  document.getElementById('processo_objeto').disabled = true

  document.getElementById('processo_data_autuacao').disabled = true
  document.getElementById('processo_data_prevista').disabled = true
  document.getElementById('processo_gerencia').disabled = true
  document.getElementById('processo_pca').disabled = true
  document.getElementById('processo_pesquisa').disabled = true

  document.getElementById('processo_pg').disabled = true

  document.getElementById('processo_etapa_status').disabled = true
  document.getElementById('processo_carga').disabled = true
  document.getElementById('processo_desde_data').disabled = true
  document.getElementById('processo_pregao').disabled = true

  document.getElementById('processo_realizacao_data').disabled = true
  document.getElementById('processo_fase_interna').disabled = true
  document.getElementById('processo_primeira_homologacao_data').disabled = true
  document.getElementById('processo_fase_externa').disabled = true
  document.getElementById('processo_usuario_atual').disabled = true

 }
 
    criar_elemento({
        id: 'itens_do_processoo',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 mt-1 pointer',
        texto: 'Mostrar Itens do Processo',
        legenda: ['Clique para mostrar os itens do processo','abaixo'],
        destino: ['conteudo'],
        onClick: async() => {
            
            let gerencia = document.getElementById('processo_gerencia').value
            
            historico_adicionar_pagina( 
                async() => {
                    await mostrar_itens_do_processo(item_processo_numero, gerencia)
                }
            )   
            historico_pagina_atual()
            
        }
    })
 
}