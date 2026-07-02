aviso_google_sheets = `Função temporariamente indisponível !\n\nPedimos desculpas pelo transtorno, estamos trabalhando para restabelecer o mais breve possível`

dataAtual = obter_data_atual() 

const origin = window.location.origin; 
const fullUrl = window.location.href;
linkHospedagem = origin; 
const formatarLink = (path) => `${linkHospedagem.replace(/\/$/, '')}/${path}`;
linkSistema = `${linkHospedagem}/simp`
linkGoogleSheets = formatarLink('api_google_sheets/index.php');
linkDataHora      = formatarLink('simp/modulos/data_hora.php'); 

menu_orientacao = 'direita'

cores = {
    menu: '27548A',
    card_usuario: '13335a',
    submenu: '27548A',
    botao_acao: '13335a'
}

function mostrar_aviso(mensagem){
    alert(mensagem)
}
        
function copiar_texto(texto) {
  if (navigator.clipboard && window.isSecureContext) {
    // Tenta usar a API moderna se for contexto seguro
    return navigator.clipboard.writeText(texto);
  } else {
    // Fallback para HTTP (Intranet sem SSL)
    let textArea = document.createElement("textarea");
    textArea.value = texto;
    
    // Garante que o elemento não seja visível mas esteja no DOM
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    textArea.style.top = "0";
    document.body.appendChild(textArea);
    
    textArea.focus();
    textArea.select();
    
    try {
      document.execCommand('copy');
    } catch (err) {
      console.error('Erro ao copiar', err);
    }
    
    document.body.removeChild(textArea);
  }
}

function inserir_html(config) {
    let {
        html,
        destino = 'conteudo'
    } = config

    let elemento;

    if (destino === 'body') {
        elemento = document.body
    } else {
        elemento = document.getElementById(destino)
    }

    if (elemento) {
        elemento.insertAdjacentHTML('beforeend', html)
    }
}

async function gerar_planilha_tcm(){
    let sql = `
        UPDATE cla_processos SET 
        passou_procuradoria = 'NÃO'
    `
    await database('sql',sql)
    
    sql = `UPDATE cla_processos t1
        JOIN cla_fluxo t2 
            ON t1.etapa_atual = t2.etapa
        SET t1.passou_procuradoria = 'SIM'
        WHERE t2.finalizado = 'N'
          AND t1.gerencia <> ''
          AND t1.sistema = 'S'
          AND t2.id >= 138
          AND t2.id <= 166
          AND t1.etapa_atual <> ''
          AND t1.etapa_atual <> 'Em andamento'
          AND numero NOT IN (
            'SMS-PRO-2024/24721',
            'SMS-PRO-2024/44852',
            'SMS-PRO-2024/20974',
            'SMS-PRO-2023/25268',
            'SMS-PRO-2024/11830',
            'SMS-PRO-2023/27189',
            'SMS-PRO-2024/50007',
            'SMS-PRO-2023/29299'
          );
    `
    await database('sql',sql)
    
    let cabecalho = [
        'Tipo',
        'PCA',
        'Gerência',
        'Processo',
        'Objeto',
        'Etapa',
        'Descritivo',
        'Carga',
        'Itens no Mapa',
        'Total Estimado'
    ]
    
    let dados = []
    
    let registros = await database('select',`
        
            t1.id,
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
            anotacoes
            FROM cla_processos t1
            LEFT JOIN cla_fluxo as t2
            ON t1.etapa_atual = t2.etapa
            WHERE t1.id > 0
            AND passou_procuradoria = 'SIM'
            AND clinica_familia = 'NÃO'
        ORDER BY t2.finalizado ASC, ( DATEDIFF(data_prevista2,CURRENT_DATE) ) ASC;
    `)

    for(let c1 = 0; c1 < registros.length; c1++){
        let r = registros[c1]
        dados.push([
            sistema_tipo(r['sistema']),
            r['pca'] || '-',
            r['gerencia'],
            r['numero'],
            r['objeto'],
            r['etapa_atual'],
            r['descricao_da_etapa'],
            r['carga'],
            r['quantidade_itens_mapa'],
            r['valor_total_estimado']
        ])
    }

    gerar_planilha('Planilha do TCM','Registros',cabecalho, dados, 20)
}

async function sincronizar_prorrogacoes(){
    let prorrogacoes = []
    let registros = await request_api({ fluxo: 'obter_processos_prorrogacao' })
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let r = registros.dados[c1]
        let processo = r.processo
        prorrogacoes.push(processo)
    }
    
    let sql = []
    mostrar_aviso(aviso_google_sheets)
    return
    var dados = await planilha_google('R','1XfcCQmsDWeONnUlXOUB7tfPVCaXWcDQtWye4yjdLVKA','PROCESSOS DE PRORROGAÇÃO','','')    
    
    let cabecalho = dados.dados[1]
    
    for(let c1 = 2; c1 < dados.dados.length; c1++){
        let r = dados.dados[c1]
        let processo = r[cabecalho.indexOf('N° PROCESSO')]
        let objeto = r[cabecalho.indexOf('OBJETO')]
        
        if(objeto){
            objeto = objeto
                .replace(/[\r\n]+/g, ' ')      // 1. Troca quebras de linha (LF/CRLF) por um espaço
                .replace(/['"‘“’”]/g, '')      // 2. Remove aspas simples, duplas e variantes
                .replace(/\\/g, '/')           // 3. Troca barras invertidas por barras normais
                .trim();   
        }
        let ata = r[cabecalho.indexOf('N° DA ATA')]
        let pregao = r[cabecalho.indexOf('N° DO PE')]
        let gerencia = r[cabecalho.indexOf('GERÊNCIA')]
        if(processo){
            processo = processo.trim()
            if(processo.includes('sms')){
                processo = texto_maiusculo(processo)
            }
        }
        if(processo){
            if(prorrogacoes.includes(processo) == false){
                sql.push(`
                    INSERT INTO cla_processos (sistema, numero, objeto, ata, pe, gerencia) VALUES (
                        'N', '${processo}', '${objeto}', '${ata}', '${pregao}', '${gerencia}'
                    )
                `)
            }
        }
    }
    sql = sql.join(';').replace(/\n/g, ' ').replace(/\s\s+/g, ' ');

    await request_api({ 
        fluxo: 'sql', 
        sql: sql 
    })
    alert('Processos de Prorrogação Sincronizados !')
}

function repetirHTML(quantidade, codigo){
    let codigoFinal = ''
    for(let c1 = 0; c1 < quantidade; c1++){
        codigoFinal += codigo
    }
    return codigoFinal
}


async function itens_da_gerencia(){
    criar_conteudo()
    
    if(['GAMC','GAM','GAMP','GAMJ','GAS'].includes(setor_logado)){
        inserirHTML(`
        
            <div class = 'f w-30'>
                <input id = 'mes' type = 'month' class = 'f ml-1 mt-1 w-48 hr-2 mb-1 borda-radius borda-gray' onChange()> </input>  
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Licitatórios em Andamento </div>
                    <input id = 'licitatoriosAndamento' class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div id = 'licitatoriosConcluidos' class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Licitatórios Concluídos </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div id = 'itensRegistrados' class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Registrados </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Desertos </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Fracassados </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
            
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Homologados </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Prorrogados </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
    
            </div>
    
            <div class = 'f w-50'>
            </div>
        `)    
    }
    
    if(['GL'].includes(setor_logado)){
        inserirHTML(`
        
            <div class = 'f w-40'>
                <input id = 'mes' type = 'month' class = 'f ml-1 mt-1 w-48 hr-2 mb-1 borda-radius borda-gray' > </input>  
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Licitações Agendadas por Gerência </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens por Atas de registro de Preço ( Extrato da Ata Licitatório) </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens por Atas de registro de Preço ( Extrato da Ata Prorrogação) </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Desertos </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Fracassados </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
            
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens homologados </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens concluídos por pregão tradicional / concorrência </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens em Análise / Sub Júdice </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
    
            </div>
    
            <div class = 'f w-50'>
            </div>
        `)    
    }
    
    if(['CLA'].includes(setor_logado)){
        inserirHTML(`
        
            <div class = 'f w-30'>
                <input id = 'mes' type = 'month' class = 'f ml-1 mt-1 w-48 hr-2 mb-1 borda-radius borda-gray' > </input>  
                
                <select id = 'gerencia' class = 'f ml-1 w-48 mt-1 hr-2 mb-1 borda-radius borda-gray' >
                    <option> Todas as Gerências </option>
                    <option> GAM </option>
                    <option> GAMC </option>
                    <option> GAMP </option>
                    <option> GAMJ </option>
                    <option> GAS </option>
                    <option> GL </option>
                </select>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Licitatórios em Andamento </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Licitatórios Concluídos </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Registrados </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Desertos </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Fracassados </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
            
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Homologados </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
                
                <div class = 'f ml-1 w-98 hr-2 mt-02'> 
                    <div class = 'f w-90 h-100 bg-3484ac cor-white df-c-c texto-centralizado'> Itens Prorrogados </div>
                    <input class = 'f w-10 h-100 borda-none bg-F1EFEC texto-centralizado'> </input>
                </div>
    
            </div>
    
            <div class = 'f w-50'>
            </div>
        `)    
    }
    
    document.getElementById('mes').addEventListener('change', async(event) => {
        let data = `${event.target.value}-01`
        
        let registro = []
        
        if( ['GAM','GAMC','GAMP','GAMJ','GAS', 'GL'].includes(setor_logado) ){
            registro = await request_api({
                fluxo: 'obterIndicadoresGerencias',
                data: data,
                gerencia: setor_logado
            })
        }
        
        r = registro.dados[0]
        document.getElementById('licitatoriosAndamento').value = r.licitatoriosAndamento
        
    })
    
    document.getElementById('licitatoriosAndamento').addEventListener('keyup', async(event) => {
        let data = `${document.getElementById('mes').value}-01`
        let valor = event.target.value
        
            await request_api({
                fluxo: 'atualizarlicitatoriosAndamento',
                data: data,
                gerencia: setor_logado,
                valor: valor
            })
    })
    
}

let usuario_logado = ''
let setor_logado = ''

let item_processo_numero = ''
let item_processo_etapa = ''
let item_processo_tipo = ''
let item_processo_finalizado = ''

let processo_dados_originais = {}
let pagina_selecionada = ''
let subpagina_selecionada = ''
let processosTot = []
let registros_mostrados = []
let somatorios = [{}]
let registros_total2 = []
let resultados_sql = ''
const gerenciasX = ['GAM', 'GAMC', 'GAMJ', 'GAMP', 'GAS']
const cargasX = ['S/SUBG/CLA','S/SUBG/CLA/CA','S/SUBG/CLA/CA/GAM','S/SUBG/CLA/CA/GAMC','S/SUBG/CLA/CA/GAMP','S/SUBG/CLA/CA/GAS','S/SUBG/CLA/GAMJ','S/SUBG/CLA/GL']
const pcaX = ['Em andamento','Concluído','Concluído parcialmente','Arquivado','Suspenso','Cancelado','Sobrestado']
let total_fase_interna = ''
let total_fase_externa = ''
let etapas_registradas = ''
let acoes = []
let grafico_etapas_tipo = 'Licitatório ( Fase Interna e Externa )'
let lista_de_emails = ''
let atas_anteriores = ''
let gerencia_selecionada = 'GAS'
let atraso_minimo = 0
let atraso_maximo = 99999

let acessos = {
    adm: ["CLA", "CA"],
    gerencia: ["GAM", "GAMC", "GAMJ", 'GAMP', 'GAS' ],
    carga: ['GL','SUBG','GAR']
}

let carga_logado = {
 CLA: "S/SUBG/CLA",
 CA: "S/SUBG/CLA",
 GAM: "S/SUBG/CLA/CA/GAM",
 GAMC: "S/SUBG/CLA/CA/GAMC",
 GAMP: "S/SUBG/CLA/CA/GAMP",
 GAMJ: "S/SUBG/CLA/GAMJ",
 GAS: "S/SUBG/CLA/CA/GAS",
 GL: 'S/SUBG/CLA/GL',
 SUBG: 'S/SUBG',
 GAR: 'S/SUBG/CLA/GAR'
}

let lista_de_cargas = [
 'CODESP','FP/SUBGGC','IPLANRIO','PG/PADM','RS/PRE','S/SUBG','S/SUBG/CLA','S/SUBG/CLA/CA','S/SUBG/CLA/GAR','S/SUBG/CLA/CA/GAM','S/SUBG/CLA/CA/GAMC',
 'S/SUBG/CLA/CA/GAMP','S/SUBG/CLA/CA/GAS','S/SUBG/CLA/GAMJ','S/SUBG/CLA/GL','S/SUBG/CA','S/SUBG/CAC','S/SUBG/CDI','S/SUBG/CGP','S/SUBG/CIL',
 'S/SUBG/CIL/GPL','S/SUBG/CTGOS','S/SUBGERAL','S/ACS','S/CEP','S/CGFS','S/COMS','S/IVISA-RIO', 'S/IVISA-RIO/CTATS','S/IVISA-RIO/CAD','S/SECOMS','S/SUBG/CDI/GAT',
 'S/SUBEX','S/SUBHUE','S/SUBPAV', 'S/SUBPAV/SVS'
]

let lista_de_cargas_geral = ['S/IVISA-RIO/CTATS','S/IVISA-RIO/CAD', 'S/SUBGERAL', 'S/SUBHUE', 'S/SUBPAV','S/SUBG/CIL','S/SUBG/CIL/GPL','IPLANRIO','S/SUBG/CDI/GAT','S/SUBG/CDI','S/IVISA-RIO']
let processos_atrasados_licitatorios = []
let processos_atrasados_prorrogacao = []
let processo_id = ''

const app = {
    
    // app.global
    global: {
        
        // app.global.paginas
        paginas: []
    },
    
    planilhas: {
        kelly: async() => {
            await request_api({ fluxo: 'planilha_kelly' })
            await brunno('Medicamentos')
            await brunno('Saneantes')
            await brunno('Correlatos')
            alert('Atualizado !')
        },
        
        itens: async() => {
            await pca2026()
        }
    },
    
    menu: {
        tipo: 'superior',
        largura: 85,
        altura: 80
    },
    
    // app.usuario
    usuario: {
        nome: '',
        setor: '',
        cargo: '',
        foto: ''
    },
    
    // app.sistema
    sistema: {
        
        // app.sistema.iniciar_sistema
        iniciar_sistema: async() => {
            await app.paginas.login.renderizar_pagina()
        },
    },
    
    // app.registro
    registro: {
        
        // app.registro.criar_estrutura
        criar_estrutura: registro.criar_estrutura,
        
        // app.registro.consultar_registro
        consultar_registro: registro.consultar_registro,
        
        // app.registro.atualizar_registro
        atualizar_registro: registro.atualizar_registro,
        
        // app.registro.adicionar_registro
        adicionar_registro: registro.adicionar_registro,
        
        // app.registro.base_item_catalogo
        base_item_catalogo: () => {
            let listagem = [
                
                {
                    id: 'item_id', 
                    nome: 'ID', 
                    tipo: 'input', 
                    valor: '',
                    id_database: 'id',
                    oculto: 'sim',
                    id_planilha: ''
                },
                
                {
                    id: 'item_id_sistema', 
                    nome: 'ID ( Sistema )', 
                    tipo: 'input', 
                    valor: '',
                    id_database: 'id_sistema',
                    id_planilha: 'ID ( SISTEMA )',
                    oculto: 'sim'
                },
                
                {
                    id: 'item_gerencia', 
                    nome: 'Gerência', 
                    tipo: 'select', 
                    opcoes: ['GAM','GAMC','GAMP','GAMJ','GAS'],
                    valor: '',
                    id_database: 'gerencia',
                    id_planilha: ''
                },
                
                {
                    id: 'item_codigo_sigma', 
                    nome: 'Código Sigma', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'codigo_sigma',
                    id_planilha: 'Código Sigma'
                },
                
                {
                    id: 'item_codigo_br', 
                    nome: 'Código BR', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'codigo_br',
                    id_planilha: 'Código BR'
                },
                
                {
                    id: 'item_descricao', 
                    nome: 'Descrição', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'especificacao',
                    id_planilha: 'Especificação'
                },
                
                {
                    id: 'item_ata', 
                    nome: 'ATA', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'ata',
                    id_planilha: 'Número da ATA'
                },
                
                {
                    id: 'item_pregao', 
                    nome: 'Pregão', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'pregao',
                    id_planilha: 'Número do Pregão'
                },
                
                {
                    id: 'item_preco', 
                    nome: 'Preço', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'preco',
                    id_planilha: 'Preço Unitário'
                },
                
                {
                    id: 'item_quantidade', 
                    nome: 'Quantidade', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'quantidade',
                    id_planilha: 'Quantitativo do Item'
                },
                
                {
                    id: 'item_cota', 
                    nome: 'Cota', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'cota',
                    id_planilha: 'Cota'
                },
                
                {
                    id: 'item_empresa', 
                    nome: 'Empresa', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'empresa',
                    id_planilha: 'Empresa Contemplada'
                },
                
                {
                    id: 'item_processo', 
                    nome: 'Processo', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'processo',
                    id_planilha: 'Número do Processo'
                },
                
                {
                    id: 'item_vigencia_status', 
                    nome: 'Vigência', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'item_vigencia',
                    id_planilha: 'Status oficial do item'
                },
                    
                {
                    id: 'item_vigencia_fim', 
                    nome: 'Fim da Vigência', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'ata_termino',
                    id_planilha: 'Data de Término da ATA',
                    categoria: 'data'
                },
                

                
                {
                    id: 'item_prorrogacao', 
                    nome: 'Prorrogação', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'prorrogacao',
                    id_planilha: 'Planejamento de Prorrogação'
                },
                
                {
                    id: 'item_processo_prorrogacao', 
                    nome: 'Processo de Prorrogação', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'prorrogacao_processo',
                    id_planilha: 'Processo de Prorrogação'
                },
                
                {
                    id: 'item_processo_licitatorio', 
                    nome: 'Processo Licitatório', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'processo_andamento1',
                    id_planilha: 'Processo Licitatório em andamento'
                },
                
                {
                    id: 'item_processo_licitatorio_status', 
                    nome: 'Processo Licitatório ( Status )', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'processo_andamento_status1',
                    id_planilha: 'Status do processo em andamento'
                },
                
                {
                    id: 'item_processo_licitatorio_etapa', 
                    nome: 'Processo Licitatório ( Etapa )', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'processo_andamento_etapa1',
                    id_planilha: 'Etapa do Processo Licitatório substituto em Andamento'
                },
                
                {
                    id: 'item_processo_substituto', 
                    nome: 'Processo Substituto', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'processo_andamento2',
                    id_planilha: 'Processo Licitatório substituto em andamento'
                },
                
                {
                    id: 'item_processo_substituto_etapa', 
                    nome: 'Processo Substituto ( Etapa )', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'processo_andamento_etapa2',
                    id_planilha: 'Etapa do Processo Licitatório substituto em Andamento'
                },
                
                {
                    id: 'item_processo_pca_2026', 
                    nome: 'Processo PCA 2026', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'processo_pca_2026',
                    id_planilha: 'Etapa do Processo Licitatório substituto em Andamento'
                },
                
                
                {
                    id: 'item_grupo_id', 
                    nome: 'Grupo ID', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'grupo_id',
                    id_planilha: 'Etapa do Processo Licitatório substituto em Andamento'
                },
                
                
                {
                    id: 'item_grupo_nome', 
                    nome: 'Nome do Grupo', 
                    tipo: 'input',
                    valor: '',
                    id_database: 'grupo_nome',
                    id_planilha: 'Etapa do Processo Licitatório substituto em Andamento'
                }
                
            ] 
            
            return listagem
        }
        
    },
    
    // app.paginas
    paginas: {
        
        // app.paginas.login
        login: {
            renderizar_pagina: criar_pagina_login,
            
            logar: logar,
            
            cadastrar: cadastrar
        },
        
        // app.paginas.geral
        geral: {},
        
        // app.paginas.licitatorios
        licitatorios: {},

        // app.paginas.prorrogacao
        prorrogacao: {},
        
        // app.paginas.contratacoes
        contratacoes: {},
        
        // app.paginas.individual
        individual: {},
        
        // app.paginas.etapas
        etapas: {},
        
        // app.paginas.registros
        registros: {},
        
        // app.paginas.caixa_de_entrada
        caixa_de_entrada: {},
        
        // app.paginas.novos_usuarios
        novos_usuarios: {},
        
        // app.paginas.senhas
        senhas: {},
        
        // app.paginas.catalogo
        catalogo: {
            
            // app.paginas.catalogo.favoritos
            favoritos: [],
            
            // app.paginas.catalogo.etapas
            etapas: {},
            
            // app.paginas.catalogo.filtros
            filtros: {
                grafico: '',
                codigo: '',
                especificacao: '',
                grupo: '',
                status: '',
                processo: '',
                ata: '',
                pregao: ''
            },
            
            // app.paginas.catalogo.recuperar_filtros
            recuperar_filtros: async() => {
                let dados = get_dados()
                dados['filtro_grafico'] = app.paginas.catalogo.filtros.grafico
                dados['filtro_1'] = app.paginas.catalogo.filtros.codigo
                dados['filtro_2'] = app.paginas.catalogo.filtros.especificacao
                dados['filtro_3'] = app.paginas.catalogo.filtros.grupo
                dados['filtro_4'] = app.paginas.catalogo.filtros.status
                dados['filtro_5'] = app.paginas.catalogo.filtros.processo
                dados['filtro_6'] = app.paginas.catalogo.filtros.ata
                dados['filtro_7'] = app.paginas.catalogo.filtros.pregao
                await paginacao_iniciar(dados)
            },
            
            // app.paginas.catalogo.renderizar_pagina
            renderizar_pagina: async(gerencia) => {
                criar_conteudo()
                await app.paginas.catalogo.criar_graficos(gerencia)
                app.utilidades.criar_total_de_resultados()
                app.paginas.catalogo.criar_filtros()
                app.paginas.catalogo.obter_etapas()
                app.paginas.catalogo.criar_cabecalho()
                app.utilidades.criar_card_registros()
                await app.paginas.catalogo.consultar_registros(gerencia)
                // await app.paginas.catalogo.recuperar_filtros()
            },
            
            criar_graficos: async(gerencia) => {
                app.utilidades.criar_graficos()
                if(gerencia == ''){
                    await app.paginas.catalogo.graficos.gerencias(gerencia)   
                }
                await app.paginas.catalogo.graficos.situacao_das_atas(gerencia)
                await app.paginas.catalogo.graficos.sem_ata(gerencia)
                await app.paginas.catalogo.graficos.vigencia_dos_itens(gerencia)
                await app.paginas.catalogo.graficos.atas(gerencia)
            },
            
            graficos: {
                
                // app.paginas.catalogo.graficos.gerencias
                gerencias: async() => {
                        
                    let dados1 = await request_api({
                        fluxo: 'obter_estatisticas_catalogo_gerencias'
                    })
                    dados1 = dados1.dados
                
                    dataX = ['GAM','GAMC','GAMP','GAMJ','GAS']
                    dataY = [
                        dados1[0]['GAM'],
                        dados1[0]['GAMC'],
                        dados1[0]['GAMP'],
                        dados1[0]['GAMJ'],
                        dados1[0]['GAS']
                    ]
                    
                    let total = 0
                    for(c1 = 0 ; c1 < dataY.length; c1 ++){
                        total += dataY[c1]
                    }
                    
                    criar_elemento({
                        id: 'grafico_itens_por_gerenciac',
                        tipo: 'div',
                        classes: 'f w-30 h-100 graphics',
                        destino: ['graficos']
                    })
                    
                    criar_elemento({
                        id: 'grafico_itens_por_gerencia',
                        tipo: 'canvas',
                        classes: 'f w-100 h-100',
                        destino: ['grafico_itens_por_gerenciac']
                    })
                    
                    grafico_donutss({
                        id: 'grafico_itens_por_gerencia',
                        titulo: `Itens por Gerência (${total})`,
                        legendas: dataX,
                        valores: dataY,
                        cores: get_cores_gerencias(),
                        onClick: async (indice, legenda,valor) => {
                            historico_adicionar_pagina( 
                                async () => {
                                    await app.paginas.catalogo.renderizar_pagina(legenda)
                                }
                            )
                            
                            historico_pagina_atual()
                        }
                    })
                },

                // app.paginas.catalogo.graficos.situacao_das_atas
                situacao_das_atas: async(gerencia) => {
                    var atas_vigentes = 0
                    var atas_vazias = 0
                    var atas_expiradas = 0
                    var zerados = 0
                    var sem_preco = 0
                    let restricao = ''
                    if(gerencia != ''){
                        // aquiii
                        restricao = `AND gerencia = '${gerencia}'`
                    }
                    
                    let dados1 = await request_api({
                        fluxo: 'obter_estatisticas_catalogo_atas'
                    })
                    dados1 = dados1.dados
                
                    dataX = []
                    dataY = []
                
                    if(dados1[0]['atas_vigentes'] != 0){
                        dataX.push('Ata Vigente')
                        dataY.push(dados1[0]['atas_vigentes'])
                    }
                
                    if(dados1[0]['atas_expiradas'] != 0){
                        dataX.push('Ata Vencida')
                        dataY.push(dados1[0]['atas_expiradas'])
                    }
                    dataX.push('Falsa Vencida')
                    dataY.push(dados1[0]['atas_expiradas_falsa'])
                    
                    const soma = somatorio(dataY)
                
                    criar_elemento({
                        id: 'grafico_situacao_dos_itensc',
                        tipo: 'div',
                        classes: 'f w-20 h-100 graphics',
                        destino: ['graficos']
                    })
                    
                    // aquiy
                    
                    criar_elemento({
                        id: 'grafico_situacao_dos_itens',
                        tipo: 'canvas',
                        classes: 'f w-100 h-100',
                        destino: ['grafico_situacao_dos_itensc']
                    })
                
                    grafico_barras({
                        id: 'grafico_situacao_dos_itens',
                        titulo: `Situação das ATAS (${soma})`,
                        legendas: dataX,
                        valores: dataY,
                        cores: get_cores_gerencias(),
                        // aqui
                        tamanho_minimo: 10,
                        onClick: async (indice, legenda,valor) => {
                            let sql = ''
                            await app.paginas.catalogo.limpar_filtros()
                            if(legenda == 'Ata Vigente'){
                                sql = `AND ata <> '' AND ( statuss LIKE '%VIGENTE%' OR prorrogacao_item_status LIKE '%VIGENTE%') ${restricao}`
                            }
                            if(legenda == 'Ata Vencida'){
                                sql = `AND ata <> '' AND (statuss LIKE '%EXPIRADO%' AND prorrogacao_item_status NOT LIKE '%VIGENTE%')${restricao}`
                            }
                            if(legenda == 'Falsa Vencida'){
                                sql = `AND ata <> '' AND (statuss LIKE '%EXPIRADO%' AND prorrogacao_item_status LIKE '%VIGENTE%')${restricao}`
                            }
                            app.paginas.catalogo.filtros.grafico = sql
                            await paginacao_filtro_grafico(sql)
                        }
                    })
                },
                
                // app.paginas.catalogo.graficos.sem_ata
                sem_ata: async(gerencia) => {



                    let restricao = ''
                    if(gerencia != ''){
                        restricao = `AND gerencia = '${gerencia}'`
                    }
                    
                    let dados1 = await request_api({
                        fluxo: 'obter_estatisticas_catalogo_sem_ata'
                    })
                    dados1 = dados1.dados
                
                    dataX = ['2026','2025','2024','2023','Sem Ano']
                    dataY = [
                        parseInt(dados1[0]['r2026']),
                        parseInt(dados1[0]['r2025']),
                        parseInt(dados1[0]['r2024']),
                        parseInt(dados1[0]['r2023']),
                        parseInt(dados1[0]['r0']),
                    ]
                    
                    const soma = somatorio(dataY)
                
                    criar_elemento({
                        id: 'grafico_sem_atac',
                        tipo: 'div',
                        classes: 'f w-20 h-100 graphics',
                        destino: ['graficos']
                    })
                    
                    criar_elemento({
                        id: 'grafico_sem_ata',
                        tipo: 'canvas',
                        classes: 'f w-100 h-100',
                        destino: ['grafico_sem_atac']
                    })
                
                    grafico_barras({
                        id: 'grafico_sem_ata',
                        titulo: `Itens sem ATA (${soma})`,
                        legendas: dataX,
                        valores: dataY,
                        cores: get_cores_gerencias(),
                        // aqui
                        tamanho_minimo: 10,
                        onClick: async (indice, legenda,valor) => {
                            
                            let sql = ''
                            legenda = legenda.replace('Sem Ano', '0')
                            sql = `AND (ata = '' OR ata = '-') AND ano = '${legenda}' ${restricao}`
                            app.paginas.catalogo.filtros.grafico = sql
                            await paginacao_filtro_grafico(sql)
                        }
                    })
                },
                
                // app.paginas.catalogo.graficos.vigencia_dos_itens
                vigencia_dos_itens: async(gerencia) => {
                    let restricao = ''
                    if(gerencia != ''){
                        restricao = `AND gerencia = '${gerencia}'`
                    }
                    
                    let dados1 = await request_api({
                        fluxo: 'obter_estatisticas_catalogo_vigencia_itens'
                    })
                    dados1 = dados1.dados
                
                    var dataX = []
                    var dataY = []
                 
                    if(dados1[0]['vigentes'] != 0){
                        dataX.push('Vigentes')
                        dataY.push(dados1[0]['vigentes'])
                    }
                
                    if(dados1[0]['expirados'] != 0){
                        dataX.push('Expirados')
                        dataY.push(dados1[0]['expirados'])
                    }
                    
                    const soma = somatorio(dataY)
                    
                    criar_elemento({
                        id: 'grafico_itens_por_vigenciac',
                        tipo: 'div',
                        classes: 'f w-20 h-100 graphics',
                        destino: ['graficos']
                    })
                    
                    criar_elemento({
                        id: 'grafico_itens_por_vigencia',
                        tipo: 'canvas',
                        classes: 'f w-100 h-100',
                        destino: ['grafico_itens_por_vigenciac']
                    })
                
                    grafico_donutss({
                        id: 'grafico_itens_por_vigencia',
                        titulo: `Itens por Vigência (${soma})`,
                        legendas: dataX,
                        valores: dataY,
                        cores: get_cores_gerencias(),
                        onClick: async (indice, legenda,valor) => {
                            let sql = ''
                            if(legenda == 'Vigentes'){
                                sql = `AND statuss LIKE '%VIGENTE%' ${restricao}`
                            }
                            if(legenda == 'Expirados'){
                                sql = `AND ( statuss LIKE '%EXPIRADO%' AND prorrogacao_item_status NOT LIKE '%VIGENTE%')${restricao}`
                            }
                            app.paginas.catalogo.filtros.grafico = sql
                            await paginacao_filtro_grafico(sql)
                        }
                    })
                },
                
                // app.paginas.catalogo.graficos.atas
                atas: async(gerencia) => {
                    let restricao = ''
                    if(gerencia != ''){
                        restricao = `AND gerencia = '${gerencia}'`
                    }
 
                    let dados1 = await request_api({
                        fluxo: 'obter_estatisticas_catalogo_atas_vencer'
                    })
                    dados1 = dados1.dados
                
                    dataX = [
                        '1 Mês' ,'2 Meses', '3 Meses', 
                        '4 Meses', '5 Meses', '6 Meses'
                    ]
                    
                    dataY = [
                        dados1[0]['r1'],
                        dados1[0]['r2'],
                        dados1[0]['r3'],
                        dados1[0]['r4'],
                        dados1[0]['r5'],
                        dados1[0]['r6']
                    ]
                    
                    var total = 0
                    for(c1 = 0 ; c1 < dataY.length; c1 ++){
                        total += dataY[c1]
                    }
                
                    criar_elemento({
                        id: 'grafico_atas_a_vencerc',
                        tipo: 'div',
                        classes: 'f w-20 h-100 graphics',
                        destino: ['graficos']
                    })
                    
                    criar_elemento({
                        id: 'grafico_atas_a_vencer',
                        tipo: 'canvas',
                        classes: 'f w-100 h-100',
                        destino: ['grafico_atas_a_vencerc']
                    })
                
                    grafico_barras({
                        id: 'grafico_atas_a_vencer',
                        titulo: `Atas a Vencer (${total})`,
                        legendas: dataX,
                        orientacao: 'y',
                        valores: dataY,
                        cores: get_cores_gerencias(),
                        onClick: async (indice, legenda,valor) => {
                            let sql = ''
                            let elemento = legenda
                            if(elemento == '1 Mês'){
                                sql = `AND (ata_termino_dias > 0 AND ata_termino_dias < 30 ${restricao})`
                            }
                            if(elemento == '2 Meses'){
                                sql = `AND (ata_termino_dias >= 30 AND ata_termino_dias < 60 ${restricao})`
                            }
                            if(elemento == '3 Meses'){
                                sql = `AND (ata_termino_dias >= 60 AND ata_termino_dias < 90 ${restricao})`
                            }
                            if(elemento == '4 Meses'){
                                sql = `AND (ata_termino_dias >= 90 AND ata_termino_dias < 120 ${restricao})`
                            }
                            if(elemento == '5 Meses'){
                                sql = `AND (ata_termino_dias >= 120 AND ata_termino_dias < 150 ${restricao})`
                            }
                            if(elemento == '6 Meses'){
                                sql = `AND (ata_termino_dias >= 150 AND ata_termino_dias < 180 ${restricao})`
                            }
                            app.paginas.catalogo.filtros.grafico = sql
                            await paginacao_filtro_grafico(sql)
                        }
                    })
                },
                
            },
            
            // app.paginas.catalogo.limpar_filtros
            limpar_filtros: async() => {
                app.paginas.catalogo.filtros.grafico =  ''
                app.paginas.catalogo.filtros.codigo = '',
                app.paginas.catalogo.filtros.especificacao = '',
                app.paginas.catalogo.filtros.grupo = '',
                app.paginas.catalogo.filtros.status = '',
                app.paginas.catalogo.filtros.processo = '',
                app.paginas.catalogo.filtros.ata = '',
                app.paginas.catalogo.filtros.pregao = ''
                
                await paginacao_filtro_grafico('')
                document.getElementById('pesquisa_codigo').value = ''
                document.getElementById('pesquisa_nome').value = ''
                document.getElementById('pesquisa_grupo').value = ''
                document.getElementById('pesquisa_status').value = 'Vigência'
                document.getElementById('pesquisa_processo').value = ''
                document.getElementById('pesquisa_ata').value = ''
                document.getElementById('pesquisa_pregao').value = ''
            },
            
            // app.paginas.catalogo.criar_filtros
            criar_filtros: () => {
               app.utilidades.criar_card_filtros()
                
                // FILTRO ( CÓDIGO SIGMA ) =======================================================================================================================
                criar_elemento({
                    id: 'pesquisa_codigo',
                    tipo: 'input',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross',
                    placeholder: 'Código Sigma',
                    destino: ['filtros'],
                    onFiltro: async() => {
                        let sql = ''
                        let elemento = document.getElementById('pesquisa_codigo').value
                        if(elemento == ''){
                            sql = ''
                        }
                        if(elemento != ''){
                            sql = `AND codigo_sigma LIKE '%${elemento}%'`
                        }
                        app.paginas.catalogo.filtros.codigo = sql
                        await paginacao_filtro_1(sql) 
                    }
                })
                
                // FILTRO ( STATUS ) =======================================================================================================================
                criar_elemento({
                    id: 'pesquisa_status',
                    tipo: 'select',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross',
                    opcoes: ['Vigência','Vigentes','Expirados'],
                    destino: ['filtros'],
                    onChange: async() => {
                        let sql = ''
                        let elemento = document.getElementById('pesquisa_status').value
                        if(elemento == 'Vigência'){
                            sql = ''
                        }
                        if(elemento == 'Vigentes'){
                            sql = `AND statuss LIKE '%VIGENTE%'`
                        }
                        if(elemento == 'Expirados'){
                            sql = `AND statuss LIKE '%EXPIRADO%'`
                        }
                        app.paginas.catalogo.filtros.status = sql
                        await paginacao_filtro_4(sql) 
                    }
                })
                
                // FILTRO ( ESPECIFICAÇÃO ) =======================================================================================================================
                criar_elemento({
                    id: 'pesquisa_nome',
                    tipo: 'input',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross',
                    placeholder: 'Especificação',
                    destino: ['filtros'],
                    onFiltro: async() => {
                        let sql = ''
                        let elemento = document.getElementById('pesquisa_nome').value
                        if(elemento == ''){
                            sql = ''
                        }
                        if(elemento != ''){
                            sql = `AND especificacao LIKE '%${elemento}%'`
                        }
                        app.paginas.catalogo.filtros.especificacao = sql
                        await paginacao_filtro_2(sql) 
                    }
                })
            
                // FILTRO ( PREGÃO ) =======================================================================================================================
                criar_elemento({
                    id: 'filtro_ano',
                    tipo: 'select',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross',
                    opcoes: ['Todos os Anos','2026','2025','2024','2023'],
                    destino: ['filtros'],
                    onChange: async() => {
                        let sql = ''
                        let elemento = document.getElementById('filtro_ano').value
                        if(elemento == 'Todos os Anos'){
                            sql = ``
                        }
                        if(elemento != 'Todos os Anos'){
                            sql = `AND ano = '${elemento}'`
                        }
                        app.paginas.catalogo.filtros.status = sql
                        await paginacao_filtro_8(sql) 
                    }
                })
                
                // FILTRO ( CATEGORIA ) =======================================================================================================================
                criar_elemento({
                    id: 'pesquisa_grupo',
                    tipo: 'input',
                    placeholder: 'Grupo',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross',
                    destino: ['filtros'],
                    onFiltro: async() => {
                        let sql = ''
                        let elemento = document.getElementById('pesquisa_grupo').value
                        if(elemento == ''){
                            sql = ''
                        }
                        if(elemento != ''){
                            sql = `AND grupo_nome LIKE '%${elemento}%'`
                        }
                        app.paginas.catalogo.filtros.grupo = sql
                        await paginacao_filtro_3(sql) 
                    }
                })
                
                // FILTRO ( PROCESSO ) =======================================================================================================================
                criar_elemento({
                    id: 'pesquisa_processo',
                    tipo: 'input',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross',
                    placeholder: 'Processo',
                    destino: ['filtros'],
                    onFiltro: async() => {
                        let sql = ''
                        let elemento = document.getElementById('pesquisa_processo').value
                        if(elemento == ''){
                            sql = ``
                        }
                        if(elemento != ''){
                            sql = `
                                AND ( 
                                    processo LIKE '${elemento}'
                                    OR processo_andamento1 LIKE '${elemento}'
                                    OR processo_andamento2 LIKE '${elemento}' 
                                    OR processo_andamento3 LIKE '${elemento}'
                                    OR processo_pca_2026 LIKE '${elemento}'
                                )
                            `
                        }
                        app.paginas.catalogo.filtros.processo = sql
                        await paginacao_filtro_5(sql) 
                    }
                })
                
                // FILTRO ( ATA ) =======================================================================================================================
                criar_elemento({
                    id: 'pesquisa_ata',
                    tipo: 'input',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross',
                    placeholder: 'ATA',
                    destino: ['filtros'],
                    onFiltro: async() => {
                        let sql = ''
                        let elemento = document.getElementById('pesquisa_ata').value
                        if(elemento == ''){
                            sql = ''
                        }
                        if(elemento != ''){
                            sql = `AND ata LIKE '%${elemento}%'`
                        }
                        app.paginas.catalogo.filtros.ata = sql
                        await paginacao_filtro_6(sql) 
                    }
                })
             
                // FILTRO ( PREGÃO ) =======================================================================================================================
                criar_elemento({
                    id: 'pesquisa_pregao',
                    tipo: 'input',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross',
                    placeholder: 'Pregão',
                    destino: ['filtros'],
                    onFiltro: async() => {
                        let sql = ''
                        let elemento = document.getElementById('pesquisa_pregao').value
                        if(elemento == ''){
                            sql = ''
                        }
                        if(elemento != ''){
                            sql = `AND pregao LIKE '%${elemento}%'`
                        }
                        app.paginas.catalogo.filtros.pregao = sql
                        await paginacao_filtro_7(sql) 
                    }
                })
                
                criar_elemento({
                    id: 'limpar_filtros',
                    tipo: 'div',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross df-c-c bg-3484ac cor-white pointer',
                    texto: 'Limpar Filtros',
                    destino: ['filtros'],
                    onClick: async () => {
                        await app.paginas.catalogo.limpar_filtros()
                    }
                })
                
                criar_elemento({
                    tipo: 'div',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross df-c-c bg-3484ac cor-white pointer',
                    texto: 'Novo Item',
                    destino: ['filtros'],
                    onClick: () => {
                        app.paginas.catalogo.novo_item()
                    }
                })
                
                criar_elemento({
                    tipo: 'div',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross df-c-c bg-3484ac cor-white pointer',
                    texto: 'Excel',
                    destino: ['filtros'],
                    onClick: async() => {
                        let cabecalho = [
                            'Gerência',
                            'Código SIGMA',
                            'Código BR',
                            'Especificação',
                            'ATA',
                            'Pregão',
                            'Preço',
                            'Quantidade',
                            'Cota',
                            'Empresa',
                            'Processo',
                            'Vigência do Item',
                            'Término da ATA',
                            'Prorrogado',
                            'Processo de Prorrogação',
                            'Processo Licitatório',
                            'Processo Licitatório (Status)'
                        ]
                        
                        let dados = []
                        
                        let registros = await request_api({
                            fluxo: 'gerar_excel_registros_catalogo',
                        })
                        for(let c1 = 0; c1 < registros.dados.length; c1++){
                            let r = registros.dados[c1]
                            dados.push([
                                r['gerencia'],
                                r['codigo_sigma'],
                                r['codigo_br'],
                                
                                r['especificacao'],
                                r['ata'],
                                r['pregao'],
                                registro['preco'],
                                r['quantidade'],
                                r['cota'],
                                r['empresa'],
                                
                                r['processo'],
                                r['item_vigencia'],
                                r['ata_termino'],
                                r['prorrogacao'],
                                r['prorrogacao_processo'],
                                r['processo_andamento1'],
                                r['processo_andamento_status1']
                            ])
                        }
                    
                        gerar_planilha('Itens','Registros',cabecalho, dados, 15)
                    }
                })
                
                criar_elemento({
                    tipo: 'div',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross df-c-c bg-3484ac cor-white pointer',
                    texto: 'Favoritos',
                    destino: ['filtros'],
                    onClick: async() => {
                        if(app.paginas.catalogo.favoritos != ''){
                            let sql = `AND id IN (${app.paginas.catalogo.favoritos.join(',')})`
                            paginacao_filtro_7(sql)   
                        }
                    }
                })
                
                criar_elemento({
                    id: 'pdff',
                    tipo: 'div',
                    classes: 'f w-10 h-100 borda-gray borda-radius texto-centralizado filtross df-c-c bg-3484ac cor-white pointer',
                    texto: 'PDF',
                    destino: ['filtros'],
                    onClick: async () => {
                        await paginacao_carregar_todos ()
                        
                        print()
                    }
                })
            },
            
            // app.paginas.catalogo.criar_cabecalho
            criar_cabecalho: () => {
                criar_elemento({
                    id: 'cabecalho',
                    tipo: 'div',
                    classes: 'f w-98 ml-1 hr-3 mt-1 font-07 display-flex bg-27548A',
                    destino: ['conteudo']
                })  
                
                let atributos = ['GERÊNCIA','GRUPO','CÓDIGO SIGMA','CÓDIGO BR','NOME','ATA','PCA','PROCESSO','STATUS','STATUS<br>PRORROGAÇÃO','VIGÊNCIA','TERMINO DA ATA','FIM DA VIGÊNCIA' ,'PLANEJAMENTO<br>PRORROGAÇÃO','PROCESSO DE PRORROGAÇÃO','PROCESSO ANDAMENTO','PROCESSO STATUS','PROCESSO ETAPA','PROCESSO SUBSTITUTO','PROCESSO PCA','FAVORITOS']
                
                for(let c1 = 0; c1 < atributos.length; c1 ++){
                    let atributo = atributos[c1]
                    let tamanho = {
                        'NOME': 7
                    }[atributo] || 7
                    
                    criar_elemento({
                        id: `cabecalho_${atributo.toLowerCase()}`,
                        tipo: 'div',
                        classes: `f df-c-c cor-white w-${tamanho} h-100 texto-centralizado`,
                        texto: `<b>${atributo}</b>`,
                        destino: ['cabecalho']
                    })  
                }
            },
            
            // app.paginas.catalogo.obter_etapas
            obter_etapas: async () => {
                let dados = await request_api({
                    fluxo: 'obter_etapas'
                })
                
                app.paginas.catalogo.etapas = {}
                for(c1 = 0; c1 < dados.dados.length; c1++){
                    var registro = dados.dados[c1]
                    var numero = registro['numero']
                    var etapa_atual = registro['etapa_atual']
                    app.paginas.catalogo.etapas[numero] = etapa_atual
                }
            },
            
            // app.paginas.catalogo.consultar_registros
            consultar_registros: async(gerencia) => {
                let restricao = ''
                if(gerencia != ''){
                    restricao = `AND gerencia = '${gerencia}'`
                }
                let dados = {
                    destino: 'Catálogo',
                    
                    atributos: `
                        id,
                        gerencia,
                        codigo_sigma,
                        codigo_br,
                        especificacao,
                        ata,
                        processo,
                        statuss,
                        prorrogacao_item_status,
                        item_vigencia,
                        ata_termino,
                        prorrogacao,
                        prorrogacao_inicio,
                        prorrogacao_fim,
                        prorrogacao_processo,
                        processo_andamento1,
                        processo_andamento2,
                        processo_andamento_status1,
                        processo_pca_2026,
                        
                        pca,
                        grupo_nome,
                        grupo_id
                    `,
                    
                    base: `
                        FROM itens
                        WHERE id > 0
                        ${restricao}
                    `,
                    
                    ordenacao: '',
                    
                    funcao_de_inserir: app.paginas.catalogo.inserir_registros
                }
    
                await paginacao_iniciar(dados)
            },
            
            // app.paginas.catalogo.inserir_registros
            inserir_registros: (registro) => {
                let indice = paginacao['registros_adicionados']
                
                let id = registro['id']
                let grupo_nome = app.utilidades.texto_maiusculo(registro['grupo_nome'])
                let gerencia = registro['gerencia']
                let codigo_sigma = registro['codigo_sigma']
                let codigo_br = registro['codigo_br']
                let especificacao = app.utilidades.texto_maiusculo(registro['especificacao'])
                    especificacao = limitar_texto(especificacao,150)
                let ata = registro['ata']
                let processo = registro['processo']
                let vigencia = app.utilidades.texto_maiusculo(registro['statuss'])
                let item_vigencia = app.utilidades.texto_maiusculo(registro['item_vigencia'])
                let ata_termino = converter_data_database_para_normal(registro['ata_termino'])
                let prorrogacao_inicio = converter_data_database_para_normal( registro['prorrogacao_inicio'] )
                    if(ata_termino == '00/00/0000'){
                        ata_termino = ''
                    }
                let pca = registro['pca']
                let prorrogado = registro['prorrogacao']
                let processo_prorrogacao = registro['prorrogacao_processo']
                let processo_licitatorio = registro['processo_andamento1']
                if(processo_licitatorio != '' && processo_licitatorio != '-'){
                    processo_licitatorio = processo_licitatorio.split(' ')[0]
                }
                let processo_licitatorio_status = registro['processo_andamento_status1']
                let prcesso_andamento2 = registro['processo_andamento2']
                
                if(processo == processo_licitatorio && processo != ''){
                    processo_licitatorio = registro['processo_andamento2']
                    if(processo_licitatorio != '' && processo_licitatorio != '-'){
                        processo_licitatorio = processo_licitatorio.split(' ')[0]
                    }
                }
                
                let etapa_atual = '-'
                let etapa = app.paginas.catalogo.etapas[processo_licitatorio]
                if(etapa != undefined){
                    etapa_atual = app.utilidades.texto_maiusculo(etapa)
                }  
            
                let cor = 'F1EFEC'
                if(app.paginas.catalogo.favoritos.includes(id)){
                    cor = '9fd1e7'
                }
                let prorrogacao_item_status = registro['prorrogacao_item_status']
                let processo_pca_2026 = registro['processo_pca_2026']
                
                // Registro
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: `f w-100 bg-${cor} mt-02 display-flex pt-05 register font-07`,
                    destino: ['registros']
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'GERÊNCIA',
                    destino: [`registro${indice}`]
                })
                
                // Gerência
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: gerencia,
                    destino: [`registro${indice}`],
                    onClick: async () => {
                        await app.paginas.catalogo.detalhar_item(id,true)
                    }
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'GRUPO',
                    destino: [`registro${indice}`]
                })
                
                // Código Sigma
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: grupo_nome,
                    destino: [`registro${indice}`],
                    onClick: async () => {
                        await app.paginas.catalogo.detalhar_item(id,true)
                    }
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'CÓDIGO SIGMA',
                    destino: [`registro${indice}`]
                })
                
                // Código Sigma
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: codigo_sigma,
                    destino: [`registro${indice}`],
                    onClick: async () => {
                        await app.paginas.catalogo.detalhar_item(id,true)
                    }
                })

                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'CÓDIGO BR',
                    destino: [`registro${indice}`]
                })
                
                // Código BR
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: codigo_br,
                    destino: [`registro${indice}`]
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'ITEM',
                    destino: [`registro${indice}`]
                })
                
                // Nome
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado pointer atributo_valor',
                    texto: especificacao,
                    destino: [`registro${indice}`],
                    onClick: async () => {
                        await app.paginas.catalogo.detalhar_item(id,true)
                    }
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'ATA',
                    destino: [`registro${indice}`]
                })
                
                // ATA
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: ata,
                    destino: [`registro${indice}`]
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'PCA',
                    destino: [`registro${indice}`]
                })
                
                // Item Vigência
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: pca,
                    destino: [`registro${indice}`]
                })
                
                // ===========================================================================
                
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'PROCESSO',
                    destino: [`registro${indice}`]
                })
                
                // Processo
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado pointer atributo_valor',
                    texto: processo,
                    destino: [`registro${indice}`],
                    onClick: async() => {
                        await processoDados(processo)
                    }
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'VIGÊNCIA',
                    destino: [`registro${indice}`]
                })
                

                
                // Status
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: vigencia,
                    destino: [`registro${indice}`]
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'PRORROGADO',
                    destino: [`registro${indice}`]
                })
                
                
                // Status
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: prorrogacao_item_status,
                    destino: [`registro${indice}`]
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'VIGÊNCIA',
                    destino: [`registro${indice}`]
                })
                
                
                // Item Vigência
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: item_vigencia,
                    destino: [`registro${indice}`]
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'FIM DA ATA',
                    destino: [`registro${indice}`]
                })
                
                // Item Vigência
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: ata_termino,
                    destino: [`registro${indice}`]
                })
                
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: prorrogacao_inicio,
                    destino: [`registro${indice}`]
                })
                
                // ==============================================================================
                
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'PRORROGADO',
                    destino: [`registro${indice}`]
                })
                
                // Porrogado
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: prorrogado,
                    destino: [`registro${indice}`]
                })
                
                // ==============================================================================
                
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'PROCESSO<br>PRORROGAÇÃO',
                    destino: [`registro${indice}`]
                })
                
                // Processo de Prorrogação
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado pointer atributo_valor',
                    texto: processo_prorrogacao,
                    destino: [`registro${indice}`],
                    onClick: async() => {
                        await processoDados(processo_prorrogacao)
                    }
                })
                
                // ==============================================================================
                
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'PROCESSO<br>LICITATÓRIO',
                    destino: [`registro${indice}`]
                })
                
                // Processo Licitatório
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado pointer atributo_valor',
                    texto: processo_licitatorio,
                    destino: [`registro${indice}`],
                    onClick: async() => {
                        await processoDados(processo_licitatorio)
                    }
                })
                
                // ==============================================================================
                
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'STATUS',
                    destino: [`registro${indice}`]
                })
            
                // Processo Licitatório ( Status )
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: processo_licitatorio_status,
                    destino: [`registro${indice}`]
                })
                
                // ==============================================================================
                
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'ETAPA',
                    destino: [`registro${indice}`]
                })
                
                // Processo Licitatório ( Etapa )
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor',
                    texto: etapa_atual,
                    destino: [`registro${indice}`]
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'PROCESSO 2',
                    destino: [`registro${indice}`]
                })
                
                // Processo Licitatório ( Etapa )
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor pointer',
                    texto: prcesso_andamento2,
                    destino: [`registro${indice}`],
                    onClick: async() => {
                        await processoDados(prcesso_andamento2)
                    }
                })
                
                    // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'PROCESSO PCA',
                    destino: [`registro${indice}`]
                })
                
                    // Processo Licitatório ( Etapa )
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor pointer',
                    texto: processo_pca_2026,
                    destino: [`registro${indice}`],
                    onClick: async() => {
                        await processoDados(processo_pca_2026)
                    }
                })
                
                // ===========================================================================
        
                criar_elemento({
                    tipo: 'div',
                    classes: `f atributo_legenda none`,
                    texto: 'FAVORITO',
                    destino: [`registro${indice}`]
                })
                
                // Processo Licitatório ( Etapa )
                criar_elemento({
                    id: `registro${indice}`,
                    tipo: 'div',
                    classes: 'f w-7 texto-centralizado atributo_valor pointer',
                    texto: 'FAVORITAR',
                    destino: [`registro${indice}`],
                    onClick: () => {
                        if(app.paginas.catalogo.favoritos.includes(id)){
                            app.paginas.catalogo.favoritos = remover_elemento_da_lista(app.paginas.catalogo.favoritos,id)
                            document.getElementById(`registro${indice}`).style.background = '#F1EFEC'
                        }
                        else{
                            app.paginas.catalogo.favoritos.push(id)
                            document.getElementById(`registro${indice}`).style.background = '#9fd1e7'
                        }
                    }
                })
            },
            
            detalhar_item: async(id, adicionar = false) => {
                if(adicionar == true){
                    // aquiiii
                    historico_adicionar_pagina( 
                        async () => {
                            criar_conteudo()
                            app.utilidades.criar_card_filtros()
                            app.utilidades.criar_botao_salvar({classes: 'fr hr-2 w-10 borda-radius bg-3484ac df-c-c cor-white pointer impressao-ocultar mr-1 mb-1', destino: ['conteudo'], funcao: () => app.paginas.catalogo.atualizar_item(id) })
                            app.utilidades.criar_botao_apagar({classes: 'fr hr-2 w-10 borda-radius bg-3484ac df-c-c cor-white pointer impressao-ocultar mr-1 mb-1', destino: ['conteudo'], funcao: () => app.paginas.catalogo.apagar_item(id) })
                            let listagem = app.registro.base_item_catalogo()
                            app.registro.criar_estrutura(listagem)
                            listagem = await app.registro.consultar_registro(id,'itens',listagem)
                        }
                    )
                }
                criar_conteudo()
                app.utilidades.criar_card_filtros()
                app.utilidades.criar_botao_salvar({classes: 'fr hr-2 w-10 borda-radius bg-3484ac df-c-c cor-white pointer impressao-ocultar mr-1 mb-1', destino: ['conteudo'], funcao: () => app.paginas.catalogo.atualizar_item(id) })
                app.utilidades.criar_botao_apagar({classes: 'fr hr-2 w-10 borda-radius bg-3484ac df-c-c cor-white pointer impressao-ocultar mr-1 mb-1', destino: ['conteudo'], funcao: () => app.paginas.catalogo.apagar_item(id) })
                let listagem = app.registro.base_item_catalogo()
                app.registro.criar_estrutura(listagem)
                listagem = await app.registro.consultar_registro(id,'itens',listagem)
            },
            
            atualizar_item: async(id) => {
                let listagem = app.registro.base_item_catalogo()
                listagem = await app.registro.atualizar_registro(id,'itens',listagem)
                alert('Registro Atualizado !')
            },
            
            novo_item: async() => {
                criar_conteudo()
                app.utilidades.criar_botao_salvar({classes: 'fr hr-2 w-10 borda-radius bg-3484ac df-c-c cor-white pointer impressao-ocultar mr-1 mb-1', destino: ['conteudo'], funcao: async() => app.paginas.catalogo.adicionar_registro() })
                let listagem = app.registro.base_item_catalogo()
                app.registro.criar_estrutura(listagem)
                
                // aqui
                document.getElementById('item_codigo_sigma').addEventListener('keyup',async function(){
                    let tecla = tecla_pressionada ( event )
                    let pesquisa = document.getElementById('item_codigo_sigma').value
                    if ( tecla == 'Enter' || tecla == 'v' || pesquisa == '') {
                        await buscar_codigo_sigma(pesquisa)
                    }
                })
                
            },
            
            apagar_item: async(id) => {
                await request_api({
                    fluxo: `apagar_item`,
                    id: id
                })
                
                alert('Registro Apagado !')
                await app.paginas.catalogo.renderizar_pagina('')
                await app.paginas.catalogo.limpar_filtros()
            },
            
            // app.paginas.catalogo.adicionar_registro
            adicionar_registro: async() => {
                let listagem = app.registro.base_item_catalogo()
                listagem = await app.registro.adicionar_registro('itens',listagem)
                await adicionar_novo_item_na_planilha(listagem)
                alert('Registro Adicionado !')
            }
            
        },
        
        // app.paginas.itens_gam
        itens_gam: {},
        
        // app.paginas.riscos
        riscos: {}
        
    },
    
    // app.utilidades
    utilidades: {
        
        // app.utilidades.criar_janela
        criar_janela: criar_janela,
        
        // app.utilidades.criar_conteudo
        criar_conteudo: criar_conteudo,
        
        // app.utilidades.criar_elemento
        criar_elemento: criar_elemento,
        
        // app.utilidades.criar_total_de_resultados
        criar_total_de_resultados: criar_total_de_resultados,
        
        // app.utilidades.criar_graficos
        criar_graficos: () => {
            criar_elemento({
                id: 'graficos',
                tipo: 'div',
                classes: 'f w-100 hr-25 df-c-c',
                destino: ['conteudo']
            })
        },
        
        criar_card_filtros: () => {
            criar_elemento({
                id: 'filtros',
                tipo: 'div',
                classes: 'f w-98 ml-1 hr-2 mt-1 display-flex',
                destino: ['conteudo']
            })
        },
        
        // app.utilidades.criar_card_registros
        criar_card_registros: () => {
            criar_elemento({
                id: 'registros',
                tipo: 'div',
                classes: 'f w-98 ml-1 hr-35 scroll-y-invisivel',
                destino: ['conteudo'],
                onScroll: () => {
                    paginacao_carregar_mais_registros()
                }
            })
        },
        
        criar_botao_pdf: (config_json) => {
            criar_elemento({
                id: 'pdf',
                tipo: 'div',
                classes: config_json['classes'],
                texto: 'Gerar PDF',
                destino: config_json['destino'],
                onClick: () => {
                    print()
                }
            })
        },
        
        criar_botao_salvar: (config_json) => {
            criar_elemento({
                id: 'pdf',
                tipo: 'div',
                classes: config_json['classes'],
                texto: 'Salvar',
                destino: config_json['destino'],
                onClick: config_json['funcao']
            })
        },
        
        criar_botao_apagar: (config_json) => {
            criar_elemento({
                id: 'pdf',
                tipo: 'div',
                classes: config_json['classes'],
                texto: 'Apagar',
                destino: config_json['destino'],
                onClick: config_json['funcao']
            })
        },
        
        // app.utilidades.texto_iniciais_maiusculas
        texto_iniciais_maiusculas: texto_iniciais_maiusculas,
        
        // app.utilidades.texto_maiusculo
        texto_maiusculo: texto_maiusculo,
        
        // app.utilidades.obter_data_atual
        obter_data_atual: obter_data_atual
        
    }
}


async function adicionar_novo_item_na_planilha(listagem){
    return

    let gerencia = listagem[2]['valor']
    
    let id_planilha = '1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ'
    let aba = `${gerencia} - Monitoramento de itens`
    
    mostrar_aviso(aviso_google_sheets)
    return
    cabecalho = await planilha_google('Read Line', id_planilha, aba, '',1)
    cabecalho = cabecalho.dados
    
    let atributos = []
    for(let c1 = 0; c1 < cabecalho.length; c1 ++){
        atributos.push('')
    }
    
    let id_novo = await novo_item_id(gerencia)
    listagem[1]['valor'] = id_novo

    for(let c1 = 0; c1 < listagem.length; c1 ++){
        let registro = listagem[c1]
        let id_planilha = registro['id_planilha']
        if(id_planilha != ''){
            let valor = registro['valor']
            for(let c2 = 0; c2 < cabecalho.length; c2++){
                let legenda = cabecalho[c2]
                if(legenda == id_planilha){
                    atributos[c2] = valor
                }
            }
        }
    }
    
    mostrar_aviso(aviso_google_sheets)
    return
    await planilha_google('C', id_planilha, aba, atributos,'')
    
    
}

async function novo_item_id(gerencia){
    
    let ultimo = await request_api({
        fluxo: 'obter_id_ultimo_item_gerencia',
        gerencia: gerencia
    })
    
    ultimo = ultimo.dados[0]['ultimo']
    ultimo += 1
    
    return ultimo
}

async function buscar_codigo_sigma(codigo_sigma){
    let registro = await request_api({
        fluxo: 'obter_dados_item',
        codigo_sigma: codigo_sigma
    })
    
    if(registro){
        let r = registro.dados[0]
        let especificacao = r.especificacao
        let ata = r.ata
        let pregao = r.pregao
        document.getElementById('item_descricao').value = especificacao
    }
    if(registro == '' || codigo_sigma == ''){
        alert('Item não encontrado !')
        document.getElementById('item_descricao').value = ''
    }
}

function criar_pagina_login(){
    adicionarHTML(`
        <div id = 'janela' class='f w-100 h-100 font-arial relative'>
            <div class='absolute bg-blue w-100 h-100 camada1' style="background: url('imagens/pagina_login/background.png') center / 100% 100% no-repeat;"> </div>
            <div class='absolute bg-26262d w-100 h-100 camada2 opacity-50'> </div>
            <div class='absolute h-100 w-40 ml-30 camada3 df2 w-100 display-flex flex-column align-items-center justify-center'>
                <div class='hr-10 w-15 borda-radius' style="background: url('imagens/prefeitura_logo_branca.png') center / 100% 100% no-repeat;"> </div>
                <div class='f font-1 negrito cor-white mt-1 sombra-black mb-1 font-cabin'> Coordenadoria de Licitações e Aquisições </div>
                <div id='card_login' class='f w-50 ml-1 borda-radius borda-none padding-2 bg-FFFFFF1A'>
                    <div id='login_card_logos' class='df1 hr-6 w-100'>
                        <div id='login_card_logo' class='f w-30 h-100 borda-radius' style="background: url('imagens/pagina_login/simp.png') center / 100% 100% no-repeat;"> </div>
                        <div id='logo_nome' class='f w-60 df1 h-2 negrito cor-white font-cabin font-1 sombra-black'> Sistema Interno de <br> Monitoramento Processual </div>
                    </div>
                    <div id='usuario_legenda' class='f mt-1 font-1 hr-2 negrito w-100 cor-white sombra-black'> Nome </div>
                    <input id='card_login_usuario' class='f cor-white hr-2 font-1 w-99 pl-1 borda-radius borda-3484ac bg-transparent placeholder-branco' placeholder='Informe seu nome completo'>
                    <div id='senha_legenda' class='f mt-1 font-1 hr-2 negrito w-100 cor-white sombra-black'> Senha </div>
                    <input type='password' id='card_login_senha' class='f cor-white hr-2 font-1 w-99 pl-1 borda-radius borda-3484ac bg-transparent placeholder-branco' placeholder='Informe sua senha'>
                    <div id='card_login_entrar' class='f display-flex bg-3484ac cor-white mt-1 font-1 hr-2 w-100 texto-centralizado borda-radius pointer'> Entrar </div>
                    <div id='card_login_cadastro' class='f display-flex bg-white cor-3484ac mt-1 font-1 hr-2 w-100 texto-centralizado borda-radius pointer borda-3484ac'> Cadastre-se </div>
                </div>
            </div>
        </div>
    `)
    
    document.getElementById('card_login_entrar').addEventListener('click', async () => {
        await app.paginas.login.logar();
    })
    
    document.getElementById('card_login_usuario').addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') await app.paginas.login.logar();
    })

    document.getElementById('card_login_cadastro').addEventListener('click', () => {
        criar_pagina_cadastro()
    })
}

function criar_pagina_cadastro(){
    adicionarHTML(`
        <div id='janela' class='f w-100 h-100 font-arial relative'>
            <div class='absolute bg-blue w-100 h-100 camada1' style="background: url('imagens/pagina_login/background.png') center / 100% 100% no-repeat;"> </div>
            <div class='absolute bg-26262d w-100 h-100 camada2 opacity-50'> </div>
            <div class='absolute h-100 w-40 ml-30 camada3 df2 w-100 display-flex flex-column align-items-center justify-center'>

                <div id='card_login' class='f w-50 ml-1 borda-radius borda-none padding-2 bg-FFFFFF1A'>
                    <div id='usuario_legenda' class='f mt-1 font-1 hr-2 negrito w-100 cor-white sombra-black'> Nome </div>
                    <input id='card_login_usuario' class='f cor-white hr-2 font-1 w-99 pl-1 borda-radius borda-3484ac bg-transparent placeholder-branco' placeholder='Informe seu nome completo'>
                    
                    <div id='senha_legenda' class='f mt-1 font-1 hr-2 negrito w-100 cor-white sombra-black'> Senha </div>
                    <input type='password' id='card_login_senha' class='f cor-white hr-2 font-1 w-99 pl-1 borda-radius borda-3484ac bg-transparent placeholder-branco' placeholder='Informe sua senha'>

                    <div id='card_cadastro_usuario_legenda' class='f mt-1 font-1 hr-2 negrito w-100 cor-white sombra-black'> Nome </div>
                    <input id='card_cadastro_usuario' class='f cor-white hr-2 font-1 w-99 pl-1 borda-radius borda-3484ac bg-transparent placeholder-branco' placeholder='Informe seu nome completo'>

                    <div id='card_cadastro_senha_legenda' class='f mt-1 font-1 hr-2 negrito w-100 cor-white sombra-black'> Senha </div>
                    <input type='password' id='card_cadastro_senha' class='f cor-white hr-2 font-1 w-99 pl-1 borda-radius borda-3484ac bg-transparent placeholder-branco' placeholder='Informe sua senha'>

                    <div id='card_cadastro_setor_legenda' class='f mt-1 font-1 hr-2 negrito w-100 cor-white sombra-black'>Setor</div>
                    <select id='card_cadastro_setor' class='f cor-white hr-2 font-1 w-99 pl-1 borda-radius borda-3484ac bg-transparent'>
                        <option value='CLA'>CLA</option>
                        <option value='CA'>CA</option>
                        <option value='GAM'>GAM</option>
                        <option value='GAMC'>GAMC</option>
                        <option value='GAMP'>GAMP</option>
                        <option value='GAS'>GAS</option>
                        <option value='GAMJ'>GAMJ</option>
                        <option value='GL'>GL</option>
                        <option value='SUBG'>SUBG</option>
                        <option value='GAR'>GAR</option>
                    </select>

                    <div id='card_cadastro_cargo_legenda' class='f mt-1 font-1 hr-2 negrito w-100 cor-white sombra-black'>Cargo</div>
                    <select id='card_cadastro_cargo' class='f cor-white hr-2 font-1 w-99 pl-1 borda-radius borda-3484ac bg-transparent'>
                        <option value='Coordenador(a)'>Coordenador(a)</option>
                        <option value='Assessoria CLA'>Assessoria CLA</option>
                        <option value='Gerente'>Gerente</option>
                        <option value='Analista Administrativo'>Analista Administrativo</option>
                        <option value='Assistente Administrativo'>Assistente Administrativo</option>
                        <option value='Substituto'>Substituto</option>
                    </select>

                    <div id='card_cadastro_email_legenda' class='f mt-1 font-1 hr-2 negrito w-100 cor-white sombra-black'>E-mail</div>
                    <input id='card_cadastro_email' class='f cor-white hr-2 font-1 w-99 pl-1 borda-radius borda-3484ac bg-transparent placeholder-branco' placeholder='Informe seu e-mail'>

                    <div id='card_cadastro_matricula_legenda' class='f mt-1 font-1 hr-2 negrito w-100 cor-white sombra-black'>Matrícula</div>
                    <input id='card_cadastro_matricula' class='f cor-white hr-2 font-1 w-99 pl-1 borda-radius borda-3484ac bg-transparent placeholder-branco' placeholder='Informe sua matrícula'>

                    <div id='card_cadastro_cadastro' class='f display-flex bg-3484ac cor-white mt-1 font-1 hr-2 w-100 texto-centralizado borda-radius pointer borda-3484ac'>Cadastrar</div>
                    <div id='card_possuo_cadastro' class='f display-flex bg-white cor-3484ac mt-1 font-1 hr-2 w-100 texto-centralizado borda-radius pointer borda-3484ac'>Já possuo cadastro</div>
                    
                    <div id='termo' class='f display-flex cor-white mt-1 font-1 hr-2 w-100 texto-centralizado borda-radius pointer borda-3484ac'>Política de Privacidade</div>
                
                </div>
            </div>
        </div>
    `)

    document.getElementById('card_cadastro_cadastro').addEventListener('click', async () => {
        await await app.paginas.login.cadastrar()
    })
    
    document.getElementById('card_login_usuario').addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') await app.paginas.login.cadastrar();
    })
    
    document.getElementById('termo').addEventListener('click', () => {
        pagina_politica_de_privacidade('login')   
    })

    document.getElementById('card_possuo_cadastro').addEventListener('click', () => {
        criar_pagina_login()
    })
}

function mudar_card_login(modo){
    let elementos_login = [
        'usuario_legenda',
        'card_login_usuario',
        'senha_legenda',
        'card_login_senha',
        'card_login_entrar',
        'card_login_cadastro',
        'acesso_movel',
        'qr_code'
    ]
    
    let elementos_cadastro = [
        'card_cadastro_usuario_legenda',
        'card_cadastro_usuario',
        'card_cadastro_senha_legenda',
        'card_cadastro_senha',
        'card_cadastro_setor_legenda',
        'card_cadastro_setor',
        'card_cadastro_cargo_legenda',
        'card_cadastro_cargo',
        'card_cadastro_email_legenda',
        'card_cadastro_email',
        'card_cadastro_matricula_legenda',
        'card_cadastro_matricula',
        'card_cadastro_cadastro',
        'card_possuo_cadastro',
        'termo'
    ]

    let elementos = []
    if(modo == 'cadastro'){
        elementos = [elementos_login, elementos_cadastro]
    }
    if(modo == 'login'){
        elementos = [elementos_cadastro, elementos_login]
    }
    
    for(let c1 = 0; c1 < elementos[0].length; c1++){
        let elemento = elementos[0][c1]
        adicionar_classe(elemento,'none')
    }
    
    for(let c1 = 0; c1 < elementos[1].length; c1++){
        let elemento = elementos[1][c1]
        remover_classe(elemento,'none')
    }
}

async function logar(){
    let data_atual = app.utilidades.obter_data_atual()
    var usuario = document.getElementById('card_login_usuario').value
    var senha = document.getElementById('card_login_senha').value
    
    let r = await request_api({
        fluxo: 'logar',
        usuario: usuario,
        senha: senha
    })

    if(!r.dados[0]){
        alert('Você não possui permissão para acessar o sistema !')
        return
    }
    
    r = r.dados[0]
    permissao = r.permissao || ''
    termo = r.termo || ''
    
    if(permissao == 'S'){
        if(termo == 'N'){
            var escolha = confirm(`Bem-vindo ao Sistema de Monitoramento de Processos.
            
Ao acessar este ambiente, o usuário compromete-se com o cumprimento das normas de confidencialidade e privacidade dos dados, conforme disposto na Lei Geral de Proteção de Dados (LGPD - Lei n.º 13.709/2018). É essencial que os dados aqui tratados sejam usados exclusivamente para as finalidades autorizadas, garantindo transparência e segurança no manuseio da informação.

O uso indevido ou a partilha não autorizada de informações poderão resultar em sanções disciplinares e legais, conforme a LGPD e as diretrizes institucionais.

Ao prosseguir, declara aceitar e respeitar integralmente essas responsabilidades, de acordo com nosso Termo de Uso e Política de Privacidade.
`)   
            if(escolha == true){
                let r2 = await request_api({
                    fluxo: 'aceitou_termo',
                    usuario: usuario
                })
                
                termo = 'S'
            }
        }
        if(termo == 'S'){
            let r2 = await request_api({
                fluxo: 'log_login',
                usuario: usuario
            })
            
            usuario_logado = r.login || ''
            setor_logado = r.setor || ''
            
            app.usuario.nome = r.login || ''
            app.usuario.cargo = r.cargo || ''
            app.usuario.setor = r.setor || ''
            app.usuario.foto = app.utilidades.texto_iniciais_maiusculas(r.login)
            
            // ================================================
            
            arquivo_config = {
                destino: 'licitacoes/imagens/perfil/',
                nome_do_arquivo: app.usuario.foto,
                extensao_nova: 'png'
            }
        
            app.utilidades.criar_janela('font-arial')
            // await criar_menu()
            await criarMenu()


            criar_conteudo()
        
            historico_adicionar_pagina( 
                () => {
                    mudarConteudo('geral','')  
                }
            )
            
            historico_pagina_atual()

            
        }
    }
}

async function cadastrar(){
    let data_atual = app.utilidades.obter_data_atual()
    var usuario = document.getElementById('card_cadastro_usuario').value
    var senha = document.getElementById('card_cadastro_senha').value
    var setor = document.getElementById('card_cadastro_setor').value
    var cargo = document.getElementById('card_cadastro_cargo').value
    var emailll = document.getElementById('card_cadastro_email').value
    var matricula = document.getElementById('card_cadastro_matricula').value
    if(usuario != '' && senha != '' && setor != ''  && cargo != ''  && emailll != '' && matricula != ''){
      
        var escolha = confirm(`TERMO DE CONSENTIMENTO PARA TRATAMENTO DE DADOS PESSOAIS

Nos termos da Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018), ao prosseguir com o uso deste sistema, autorizo o tratamento dos meus dados pessoais para as finalidades relacionadas à gestão de acesso e à operação dos processos licitatórios.

Estou ciente de que:
- Meus dados serão utilizados exclusivamente para fins institucionais;
- Todas as ações realizadas no sistema serão registradas e armazenadas;
- Posso, a qualquer momento, exercer meus direitos como titular de dados pessoais.

Declaro que li e estou de acordo com a Política de Privacidade disponível neste sistema.`)

    if(escolha == true){
        await request_api({
            fluxo: 'cadastrar',
            usuario: usuario,
            senha: senha,
            setor: setor,
            cargo: cargo,
            matricula: matricula,
            email: emailll
        })
        
        email('Coordenadoria de Licitações e Aquisições','gabrieloazemvieira@gmail.com', 'assunto', `Novo Usuário = '${usuario}'`, '')
   alert('O acesso ao sistema foi solicitado, por favor aguarde enquanto seu pedido é analisado !')
    }

  }
  if(usuario == '' || senha == ''){
   alert('Informe todas as informações !')
  }
}


// ========================================================================================================================================================
//- PÁGINA DE ?
// ========================================================================================================================================================

function criar_conteudo(){
    remover_elemento('conteudo')
    remover_elemento('impressao')

    criar_elemento({
        id: 'conteudo',
        tipo: 'div',
        classes: `f w-${app.menu.largura} h-${app.menu.altura} scroll-y`,
        destino: ['janela']
    })
}

function criarConteudo(){
    remover_elemento('conteudo')

    criar_elemento({
        id: 'conteudo',
        tipo: 'div',
        classes: `f w-100 h-90 scroll-y`,
        destino: ['janela']
    })
}


async function riscos(){
    let data_atual = app.utilidades.obter_data_atual()
    let sql = []
    
    let registros = await request_api({
        fluxo: 'obter_dados_risco_1'
    })
    
    let registros2 = await request_api({
        fluxo: 'obter_dados_risco_2'
    })
    
    let etapas = [{}]
    for(let c1 = 0; c1 < registros2.dados.length; c1++){
        let registro = registros2.dados[c1]
        let etapa = registro['etapa']
        let id_etapa = registro['id_etapa']
        let prazo_fluxo_geral = registro['prazo_fluxo_geral']
        let prazo_fluxo_prorrogacao = registro['prazo_fluxo_prorrogacao']

        etapas[etapa] = {
            'id': id_etapa,
            'geral': prazo_fluxo_geral,
            'prorrogacao': prazo_fluxo_prorrogacao
        }
    }

    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let registro = registros.dados[c1]
        let data_prevista = registro['data_prevista2']
        let tempo_restante = diferenca_entre_datas(data_prevista,data_atual)
        let etapa_atual = registro['etapa_atual']
        let tipo = registro['sistema']
        let processo = registro['numero']
        
        let tempo_etapas_restante = 0
        let id_etapa_atual = etapas[etapa_atual]?.['id'] ?? "";
        for(let c2 = 0 ; c2 < registros2.dados.length; c2++){
            let registro2 = registros2.dados[c2]
            let etapa = registro2['etapa']
            let id_etapa = registro2['id_etapa']
            let prazo_fluxo_geral = registro2['prazo_fluxo_geral']
            let prazo_fluxo_prorrogacao = registro2['prazo_fluxo_prorrogacao']
            
            if(id_etapa >= id_etapa_atual && tipo == 'N'){
                tempo_etapas_restante += prazo_fluxo_prorrogacao
            }
            
            if(id_etapa >= id_etapa_atual && tipo != 'N'){
                tempo_etapas_restante += prazo_fluxo_geral
            }
    
        }
        let diferenca = tempo_etapas_restante / tempo_restante
        
        let risco = ''
        if(diferenca > 0 && diferenca <= 0.3){
            risco = 'Baixo'
        }
        if(diferenca > 0.3 && diferenca <= 0.5){
            risco = 'Médio'
        }
        if(diferenca > 0.5 && diferenca <= 0.8){
            risco = 'Alto'
        }
        if(diferenca <= 0 || diferenca > 0.8){
            risco = 'Elevado'
        }
        
        sql.push(`UPDATE cla_processos SET tempo_etapas_restante = '${tempo_etapas_restante}', risco = '${risco}' WHERE numero = '${processo}'`)
        
    }
    sql = sql.join(';')
    await request_api({ 
        fluxo: 'sql',
        sql: sql 
    })
    alert('Riscos Atualizados')
}

function mudarConteudo(pagina, subpagina, adicionarHistorico = true) {

    if (adicionarHistorico) {
        historico_adicionar_pagina(() => {
            mudarConteudo(pagina, subpagina, false)
        })
    }

    pagina_selecionada = pagina
    subpagina_selecionada = subpagina
    
    let titulo = ''
    if(subpagina){
        titulo = `${pagina} ( ${subpagina} )`
    }
    else{        
      titulo = `${pagina}`
    }
    titulo = texto_maiusculo(titulo)

    criar_conteudo()
    
    atualizarValor({ id: 'pagina_selecionada', valor: titulo })

    if(pagina == 'geral') pagina_geral()
    if(pagina == 'licitatorios') pagina_licitatorios()
    if(pagina == 'contratacoes') pagina_contratacoes()
    if(pagina == 'prorrogacao') pagina_prorrogacao()
    if(pagina == 'individual') pagina_individual()
    if(pagina == 'etapas') pagina_etapas()
    if(pagina == 'atrasados') pagina_atrasados(subpagina)
    if(pagina == 'finalizados') pagina_finalizados(subpagina)
    if(pagina == 'registros') pagina_registros()
    if(pagina == 'alerta') pagina_alerta(subpagina)
    if(pagina == 'itens_prorrogados') pagina_itens_prorrogadoss()
    if(pagina == 'usuarios') pagina_adm()
    if(pagina == 'senhas') pagina_senhas()
    if(pagina == 'itens2') pagina_itens2()
    if(pagina == 'controle_de_alerta') controle_de_alerta(subpagina)
    if(pagina == 'gerenciamento_de_riscos') gerenciamento_de_riscos()
    if(pagina == 'catalogo') app.paginas.catalogo.renderizar_pagina('')
    if(pagina == 'sair') window.location.reload()

}

function criar_total_de_resultados(){
    criar_elemento({
        id: 'total_de_resultados',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 texto-centralizado',
        texto: '? Resultados',
        destino: ['conteudo']
    })
}

async function controle_de_alerta(tipo){
    tipo = tipo.replace('licitatorios','licitatorio')
    
    criar_elemento({
        id: 'total',
        tipo: 'div',
        classes: 'f w-98 ml-1 mt-1 df-c-c',
        texto: '? Resultados',
        destino: ['conteudo']
    })
    
    
     criar_elemento({
        tipo: 'input',
        categoria: 'data',
        id: 'dia_do_alerta',
        classes: 'ml-1 f w-15 hr-2 mt-2 borda-radius',
        destino: ['conteudo'],
        onChange: async () => {
            let data = document.getElementById('dia_do_alerta').value
            await mostrar_ultimo_alerta(tipo,data,'Movimentação')
        }
    })
    
     criar_elemento({
        tipo: 'select',
        id: 'movimentacao',
        opcoes: ['Movimentação','Não','Sim'],
        classes: 'ml-1 f w-15 hr-2 mt-2 borda-radius',
        destino: ['conteudo'],
        onChange: async () => {
            let data = document.getElementById('dia_do_alerta').value
            let movimentacao = document.getElementById('movimentacao').value
            await mostrar_ultimo_alerta(tipo,data,movimentacao)
        }
    })
    
     criar_elemento({
        tipo: 'div',
        id: 'pdf',
        texto: 'PDF',
        classes: 'bg-3484ac cor-white ml-1 f w-15 hr-2 mt-2 borda-radius pointer df-c-c',
        destino: ['conteudo'],
        onClick: () => {
            print()   
        }
    })
    
    let ultimo = await request_api({
       fluxo: 'obter_data_ultimo_alerta',
       tipo: tipo
    })

    ultimo = ultimo.dados[0]['dataa']
    document.getElementById('dia_do_alerta').value = ultimo
    
        elem('div', ['id', 'cabecalho'], '', ['conteudo'], 'f bg-3484ac cor-white w-98 ml-1 hr-2 d-flex font-07 mt-1')
        
        let atributos = ['PCA','TIPO','PROCESSOS','CARGA ANTERIOR','CARGA ATUAL','ANALISTA ATUAL','ETAPA ATUAL','DIAS EM ATRASO','ANDAMENTO']
        for(let c1 = 0; c1 < atributos.length; c1++){
            let atributo = atributos[c1]
            
            criar_elemento({
                tipo: 'div',
                classes: 'f w-13 df-c-c',
                texto: atributo,
                destino: ['cabecalho']
            })
        }
    
    await mostrar_ultimo_alerta(tipo,ultimo,'Movimentação')
    
}

async function mostrar_ultimo_alerta(tipo,data,movimentacao){
    tipo = tipo.replace('licitatorio','S')
    tipo = tipo.replace('prorrogacao','N')
    
    let registros = await request_api({
       fluxo: 'obter_processos_ultimo_alerta',
       tipo: tipo
    })

    let cargas = {}
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let registro = registros.dados[c1]
        let processo = registro['numero']
        let carga = registro['carga']
        cargas[processo] = carga
    }
    
    let dados = await request_api({
       fluxo: 'obter_processos_alerta_dia',
       data: data
    })
    dados = dados.dados

    remover_elemento('registros')
        
        elem('div', ['id', 'registros'], '', ['conteudo'], 'f w-98 ml-1 scroll-y-invisivel hr-30')
        
        for (let item of dados) {
        
            let jsonString = item.processos.trim();
            jsonString = jsonString.replace(/[\r\n\t]/g, '');
    
            let processos = JSON.parse(jsonString);
        
            // transforma a string em array
            processos = JSON.parse(item.processos); 
    
            let quantidade = 0
            for (let processo of processos) {
                if(processo.tipo == tipo){
                    
                    let registro = processo
                    let pca = registro['pca']
                    let type = app.utilidades.texto_maiusculo(sistema_tipo(registro['tipo']))
                    let numero = registro['numero']
                    let carga = registro['carga']
                    let carga_atual = cargas[numero]
                    let usuario = app.utilidades.texto_maiusculo(registro['usuario'])
                    let etapa_atual = app.utilidades.texto_maiusculo(registro['etapa'])
                    let atraso = registro['atraso']
                    
                    let atributos = [
                        numero,
                        type,
                        numero,
                        carga,
                        carga_atual,
                        usuario,
                        etapa_atual,
                        atraso,
                        ''
                    ]
                    
                    let mostrar = false
                    if(movimentacao == 'Movimentação'){
                        mostrar = true
                    }
                    
                    if(movimentacao == 'Não'){
                        if(carga == carga_atual){
                            mostrar = true
                        }
                    }
                    
                    if(movimentacao == 'Sim'){
                        if(carga != carga_atual){
                            mostrar = true
                        }
                    }
                    
                    if(mostrar == true){
                        criar_elemento({
                            id: `Registro${quantidade}`,
                            tipo: 'div',
                            classes: `f w-100 hr-2 bg-F1EFEC mt-02 d-flex`,
                            destino: ['registros']
                        })
                        
    
                        for(let c1 = 0; c1 < atributos.length; c1++){
                            let atributo = atributos[c1]
                            
                            let id_atributo = ``
                            if(c1 == 8){
                                id_atributo = `status${quantidade}`
                            }
                            
                            criar_elemento({
                                id: id_atributo,
                                tipo: 'div',
                                classes: `f w-13 df-c-c font-07 texto-centralizado`,
                                texto: atributo,
                                destino: [`Registro${quantidade}`]
                            })
                            
                            if(c1 == atributos.length - 1){
                                cor_fundo = 'cd4c72'
                                if(carga != carga_atual){
                                    cor_fundo = '46A4A5'
                                }   
                                
                                criar_elemento({
                                    tipo: 'div',
                                    classes: `f w-15 hr-1 df-c-c bg-${cor_fundo} font-07 texto-centralizado redondo borda-gray`,
                                    destino: [`status${quantidade}`]
                                })
                            }
                            
                        }
                        
                        quantidade += 1   
                    }
                }
            }
            document.getElementById('total').innerHTML = `${quantidade} Resultados`
        }
}

async function pagina_adm(){
    criar_conteudo()
    let registros = await request_api({
       fluxo: 'obter_usuarios_pendentes'
    })
    
    for(c1 = 0; c1 < registros.dados.length; c1 ++){
        inserir_usuario_pendente(registros.dados[c1],c1)
    }
}

async function pagina_senhas(){
    criar_conteudo()
    let dados = await request_api({
       fluxo: 'obter_senhas'
    })

    criar_elemento({
        id: 'cabecalho',
        tipo: 'div',
        classes: 'f w-98 ml-1 hr-2 mt-1 bg-27548A cor-white',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-29 pl-1 h-100 texto-centralizado df-c-e',
        texto: 'Usuário',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-70 h-100 texto-centralizado df-c-e',
        texto: 'Senha',
        destino: ['cabecalho']
    })
    
    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]
        let usuario = registro['login']
        let senha = registro['senha']

        criar_elemento({
            id: `Registro${c1}`,
            tipo: 'div',
            classes: 'f w-98 ml-1 hr-2 mt-02 bg-F1EFEC',
            destino: ['conteudo']
        })
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-29 pl-1 h-100 texto-centralizado df-c-e',
            texto: usuario,
            destino: [`Registro${c1}`]
        })
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-70 h-100 texto-centralizado df-c-e',
            texto: senha,
            destino: [`Registro${c1}`]
        })

    }
}

async function inserir_usuario_pendente(registro,indice){
    var emailll = registro['email']
 elem('div',['class',''],registro['login'], ['conteudo'], 'f usuario df-c-c w-77 hr-2 bg-F1EFEC mt-1 ml-1 texto-centralizado')
 elem('div',['class',''],'Permitir Acesso', ['conteudo'], 'acesso f bg-27548A df-c-c w-20 hr-2 cor-white mt-1 ml-1 texto-centralizado pointer borda-radius')
 document.getElementsByClassName('acesso')[indice].addEventListener('click',async function(){
  var escolha = confirm('Você realmente deseja permitir que esse usuário possa acessar o sistema ?')
  if(escolha == true){
   email('Coordenadoria de Licitações e Aquisições',`${emailll}`, 'assunto', `Seu acesso ao SIMP foi autorizado`, '')
   var usuario = document.getElementsByClassName('usuario')[indice].innerHTML
    await request_api({
        fluxo: 'autorizar_usuario',
        usuario: usuario
    })   
   pagina_adm()
  }
 })
}

function pagina_politica_de_privacidade(){
    
    criar_elemento({
        id: 'janela_termo',
        tipo: 'div',
        classes: 'bg-white absolute w-100 h-100 camada4',
        destino: ['janela']
    })
    
    criar_elemento({
        id: 'menu2',
        tipo: 'div',
        classes: 'f bg-3484ac cor-white df-c-c w-100 h-10 font-105 font-quicksand',
        texto: 'POLÍTICA DE PRIVACIDADE – SISTEMA INTERNO DE MONITORAMENTO PROCESSUAL (SIMP)',
        destino: ['janela_termo']
    })
    
    var termo = `
<br> 
Em conformidade com a Lei nº 13.709/2018 – Lei Geral de Proteção de Dados Pessoais (LGPD), esta Política tem como objetivo esclarecer como os dados pessoais dos usuários são tratados no Sistema Interno de Monitoramento Processual. <br><br>

<b>1. Quais dados são coletados ?</b><br>
- Nome completo <br>
- Setor <br>
- Cargo <br>
- E-mail institucional <br>
- Matrícula funcional <br>
- Registros de acesso (data, hora, ações realizadas) <br><br>

<b>2. Os dados coletados são utilizados para:</b><br>
- Rastreabilidade das ações realizadas; <br>
- Cumprimento de obrigações legais e regulatórias; <br>
- Garantia da segurança da informação e da integridade dos processos. <br><br>

<b>3. Seus dados poderão ser compartilhados com:</b><br>
- Órgãos de controle interno e externo (ex: CGU, TCU, auditorias);<br>
- Setores administrativos da própria instituição, conforme permissões de acesso.<br><br>

<b> 4. Segurança e armazenamento</b><br>
Adotamos medidas técnicas e administrativas para proteger seus dados pessoais contra acessos não autorizados, perdas ou divulgações indevidas. Os registros de uso e logs são armazenados por prazo compatível com a legislação vigente. <br><br>

<b>5. Você poderá, a qualquer momento, exercer seus direitos previstos na LGPD, como:</b><br>
- Confirmação da existência de tratamento; <br>
- Acesso aos seus dados; <br>
- Correção de dados incompletos ou desatualizados; <br>
- Solicitação de anonimização, bloqueio ou eliminação de dados desnecessários. <br><br>

<b>6. Em caso de dúvidas ou solicitações relacionadas à privacidade dos seus dados:</b><br><br>

Encarregadas de Dados Centrais da SMS: <br><br>

Alessandra Almeida Lapa – Encarregada de Dados Central titular <br>
Bruna Seabra Soares – Encarregada de Dados Central suplente <br>
E-mail para atendimento ao titular de dados pessoais através de contato com a encarregada de dados pessoais da SMS: lgpd.sms@rio.rj.gov.br <br><br>

<b>Data da última atualização:</b> 30 de Junho de 2025`

    criar_elemento({
        tipo: 'div',
        classes: 'fr df-c-c bg-3484ac cor-white w-10 mr-1 hr-3 mt-1 pointer borda-radius',
        texto: 'Voltar',
        destino: ['janela_termo'],
        onClick: () => {
            remover_elemento('janela_termo')
        }
    })

    criar_elemento({
        tipo: 'div',
        classes: 'f w-100 scroll font-quicksand',
        texto: termo,
        destino: ['janela_termo']
    })

}

function icones_padrao(pagina){
    let outras_paginas = []
    
    for(c1 = 0; c1 < app.global.paginas.length; c1++){
        document.getElementById(`card_${app.global.paginas[c1]}`).style.background = '#F1EFEC'
        document.getElementById(`card_${app.global.paginas[c1]}_texto`).style.color = '#123458'
        imagem(`imagens/menu/${app.global.paginas[c1]}_padrao`, 'png',`card_${app.global.paginas[c1]}_icone`)
        
        document.getElementById(`container_${app.global.paginas[c1]}`).style.background = '#27548A'
    }
    document.getElementById(`container_${pagina}`).style.background = '#123458'
    
    for(let c1 = 0; c1 < outras_paginas.length; c1++){
        let existe = elemento_existe(`card_${outras_paginas[c1]}`)
        if(existe == true){
            document.getElementById(`card_${outras_paginas[c1]}`).style.background = '#F1EFEC'
            document.getElementById(`card_${outras_paginas[c1]}`).style.color = '#123458'   
        }
    }
    
    if(outras_paginas.includes(pagina) == false){
        document.getElementById(`card_${pagina}`).style.background = '#123458'
        document.getElementById(`card_${pagina}_texto`).style.color = 'white'
        imagem(`imagens/menu/${pagina}_selecionado`,'png',`card_${pagina}_icone`) 

    }
    
    if(outras_paginas.includes(pagina) == true){
        if(outras_paginas.includes(pagina) == true){
            document.getElementById(`card_${pagina}`).style.background = '#123458'
            document.getElementById(`card_${pagina}`).style.color = 'white'
        }
    }
}

function criar_menu_lado(){
    criar_elemento({
        id: 'menu_lado',
        tipo: 'div',
        classes: `f w-5 h-100 bg-27548A none relative transicao-width scroll-y-invisivel`,
        destino: ['janela']
    })
    
    let foto = app.utilidades.texto_iniciais_maiusculas(usuario_logado)
    
    criar_elemento({
        id: 'menu_original',
        tipo: 'div',
        classes: 'f wr-105 hr-08 mr-10 mt-05 redondo bg-3484ac cor-white texto-centralizado df-c-c font-07 pointer direita_meio absolute',
        texto: 'x',
        destino: ['menu_lado'],
        onClick: () =>{
            mudar_menu_original()
        }
    })
    
    criar_elemento({
        id: 'mais_menos',
        tipo: 'div',
        classes: 'f wr-105 hr-08 mr-10 mt-105 redondo bg-3484ac cor-white texto-centralizado df-c-c font-07 pointer direita_meio absolute',
        texto: '>',
        destino: ['menu_lado'],
        onClick: () =>{
            mudar_menu_lado()
        }
    })
    
    let nome_do_usuario = ajustar_nome_do_usuario(usuario_logado)
    
    criar_elemento({
        id: 'container_perfil',
        tipo: 'div',
        classes: 'f w-100 df-c-c mt-3',
        legenda: [nome_do_usuario,'direita'],
        destino: ['menu_lado']
    })
    
    criar_elemento({
        id: 'perfil',
        tipo: 'div',
        classes: 'f wr-205 hr-2 redondo',
        imagem: [`imagens/perfil/${app.usuario.foto}`,'png'],
        destino: ['container_perfil']
    })
    
    criar_elemento({
        id: 'usuario_nome2',
        tipo: 'div',
        classes: 'f w-100 pt-05 hr-1 cor-white negrito none texto-centralizado',
        texto: nome_do_usuario,
        destino: ['menu_lado']
    })
    
    criar_elemento({
        id: 'usuario_cargo',
        tipo: 'div',
        classes: 'f w-100 hr-1 cor-white none mb-1',
        texto: app.usuario.cargo,
        destino: ['menu_lado']
    })
    
    criar_elemento({
        id: 'paginacion',
        tipo: 'div',
        classes: 'f w-100 hr-2 cor-white texto-centralizado mb-1 none',
        destino: ['menu_lado']
    })

    criar_elemento({
        tipo: 'div',
        classes: 'f w-20 h-100 pointer df-c-c redondo bg-123458',
        texto: '&larr;',
        destino: ['paginacion'],
        onClick: async () => {
            historico_pagina_anterior()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-20 h-100 pointer df-c-c redondo bg-123458',
        texto: '&rarr;',
        destino: ['paginacion'],
        onClick: async () => {
            historico_pagina_seguinte()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-20 mr-1 h-90 pointer df-c-c redondo bg-123458',
        texto: '↻',
        destino: ['paginacion'],
        onClick: async () => {
            historico_pagina_atual()
        }
    })
    
    let paginas_titulos = {
        'geral': 'Geral',
        'licitatorios': 'Licitatórios',
        'prorrogacao': 'Prorrogação',
        'contratacoes': 'Contratações Diretas',
        'individual': 'Visão Individual',
        'etapas': 'Etapas',
        'registros': 'Registros',
        'caixa': 'Caixa de Entrada',
        'usuarios': 'Usuários',
        'senhas': 'Senhas',
        'itens2': 'Itens da GAM',
        'catalogo': 'Catálogo',
        'gerenciamento_de_riscos': 'Riscos',
        'sair': 'Sair'
    }
    
    for(let c1 = 0; c1 < app.global.paginas.length; c1++){
        let pagina = app.global.paginas[c1]
        criar_elemento({
            id: `container_${pagina}`,
            tipo: 'div',
            classes: 'f w-100 hr-2 df-c-c mt-02 pointer font-09 icone_menu',
            destino: ['menu_lado'],
            onClick: async () => {
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo(pagina,'')  
                    }
                )
                
                historico_pagina_atual()
                // icones_padrao(pagina)
            }
        })
        
        criar_elemento({
            tipo: 'div',
            classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
            imagem: [`imagens/menu/${pagina}_selecionado`,'png'],
            destino: [`container_${pagina}`],
            legenda: [paginas_titulos[pagina],'direita']
        })
        
        criar_elemento({
            id: `legenda_${pagina}`,
            tipo: 'div',
            classes: 'f cor-white none',
            texto: paginas_titulos[pagina],
            destino: [`container_${pagina}`]
        })
    }
    
    /*
    
    criar_elemento({
        id: 'container_licitatorios',
        tipo: 'div',
        classes: 'w-100 hr-2 df-c-c mt-02',
        destino: ['menu_lado']
    })

    criar_elemento({
        tipo: 'div',
        classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
        imagem: [`imagens/menu/licitatorios_selecionado`,'png'],
        destino: ['container_licitatorios'],
        legenda: ['Licitatórios','right'],
        onClick: async () => {
            historico_adicionar_pagina( 
                () => {
                    mudarConteudo('licitatorios','')  
                }
            )
            
            historico_pagina_atual()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f cor-white',
        texto: 'Licitatórios',
        destino: ['container_licitatorios']
    })
    
    criar_elemento({
        id: 'container_prorrogacao',
        tipo: 'div',
        classes: 'w-100 hr-2 df-c-c mt-02',
        destino: ['menu_lado']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
        imagem: [`imagens/menu/prorrogacao_selecionado`,'png'],
        legenda: ['Prorrogação','right'],
        destino: ['container_prorrogacao'],
        onClick: async () => {
            historico_adicionar_pagina( 
                () => {
                    mudarConteudo('prorrogacao','')  
                }
            )
            
            historico_pagina_atual()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f cor-white',
        texto: 'Prorrogação',
        destino: ['container_prorrogacao']
    })
    
    criar_elemento({
        id: 'container_contratacoes',
        tipo: 'div',
        classes: 'w-100 hr-2 df-c-c mt-02',
        destino: ['menu_lado']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
        imagem: [`imagens/menu/contratacoes_selecionado`,'png'],
        destino: ['container_contratacoes'],
        legenda: ['Contratações','right'],
        onClick: async () => {
            historico_adicionar_pagina( 
                () => {
                    mudarConteudo('contratacoes','')  
                }
            )
            
            historico_pagina_atual()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f cor-white',
        texto: 'Contratações',
        destino: ['container_contratacoes']
    })
    
    criar_elemento({
        id: 'container_individual',
        tipo: 'div',
        classes: 'w-100 hr-2 df-c-c mt-02',
        destino: ['menu_lado']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
        imagem: [`imagens/menu/individual_selecionado`,'png'],
        destino: ['container_individual'],
        legenda: ['Visão Individual','right'],
        onClick: async () => {
            historico_adicionar_pagina( 
                () => {
                    mudarConteudo('individual','')  
                }
            )
            
            historico_pagina_atual()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f cor-white',
        texto: 'Visão Individual',
        destino: ['container_individual']
    })
    
    criar_elemento({
        id: 'container_etapas',
        tipo: 'div',
        classes: 'w-100 hr-2 df-c-c mt-02',
        destino: ['menu_lado']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
        imagem: [`imagens/menu/etapas_selecionado`,'png'],
        destino: ['container_etapas'],
        legenda: ['Etapas','right'],
        onClick: async () => {
            historico_adicionar_pagina( 
                () => {
                    mudarConteudo('etapas','')  
                }
            )
            
            historico_pagina_atual()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f cor-white',
        texto: 'Etapas',
        destino: ['container_etapas']
    })
    
    criar_elemento({
        id: 'container_registros',
        tipo: 'div',
        classes: 'w-100 hr-2 df-c-c mt-02',
        destino: ['menu_lado']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
        imagem: [`imagens/menu/registros_selecionado`,'png'],
        destino: ['container_registros'],
        legenda: ['Registros','right'],
        onClick: async () => {
            historico_adicionar_pagina( 
                () => {
                    mudarConteudo('registros','')  
                }
            )
            
            historico_pagina_atual()
        }
    })

    criar_elemento({
        tipo: 'div',
        classes: 'f cor-white',
        texto: 'Registros',
        destino: ['container_registros']
    })
    
    criar_elemento({
        id: 'container_caixa',
        tipo: 'div',
        classes: 'w-100 hr-2 df-c-c mt-02',
        destino: ['menu_lado']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
        imagem: [`imagens/menu/caixa_selecionado`,'png'],
        destino: ['container_caixa'],
        legenda: ['Caixa de Entrada','right'],
        onClick: async () => {
            let usuario = usuario_logado.split(' ')[0]
            await pagina_caixa(usuario,'Colaborador',true)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f cor-white',
        texto: 'Caixa',
        destino: ['container_caixa']
    })
    
    criar_elemento({
        id: 'container_itens2',
        tipo: 'div',
        classes: 'w-100 hr-2 df-c-c mt-02',
        destino: ['menu_lado']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
        imagem: [`imagens/menu/itens2_selecionado`,'png'],
        destino: ['container_itens2'],
        legenda: ['Itens da GAM','right'],
        onClick: async () => {
            historico_adicionar_pagina( 
                () => {
                    mudarConteudo('itens2','')  
                }
            )
            
            historico_pagina_atual()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f cor-white',
        texto: 'Itens da GAM',
        destino: ['container_itens2']
    })
    
    criar_elemento({
        id: 'container_riscos',
        tipo: 'div',
        classes: 'w-100 hr-2 df-c-c mt-02',
        destino: ['menu_lado']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
        imagem: [`imagens/menu/gerenciamento_de_riscos_selecionado`,'png'],
        destino: ['container_riscos'],
        legenda: ['Gerenciamento de Risco','right'],
        onClick: async () => {
            historico_adicionar_pagina( 
                () => {
                    mudarConteudo('gerenciamento_de_riscos','')  
                }
            )
            
            historico_pagina_atual()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f cor-white',
        texto: 'Riscos',
        destino: ['container_riscos']
    })
    
    criar_elemento({
        id: 'container_sair',
        tipo: 'div',
        classes: 'w-100 hr-2 df-c-c mt-02',
        destino: ['menu_lado']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'wr-205 hr-105 cor-white df-c-c texto-centralizado pointer',
        imagem: [`imagens/menu/sair_selecionado`,'png'],
        destino: ['container_sair'],
        legenda: ['Sair','right'],
        onClick: async () => {
            window.location.reload()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f cor-white',
        texto: 'Sair',
        destino: ['container_sair']
    })
    */
}

function mudar_menu_original(){
    document.getElementById('menu_lado').style.display = 'none'
    document.getElementById('menuu').style.display = 'block'
    document.getElementById('conteudo').style.width = '100%'
    document.getElementById('conteudo').style.height = '90%'
    app.menu.largura = 100
    app.menu.altura = 10
    app.menu.tipo = 'superior'
}

function mudar_menu_lado_1(){
    document.getElementById('menu_lado').style.display = 'block'
    document.getElementById('menuu').style.display = 'none'
    document.getElementById('menu_lado').style.width = '3%'
    document.getElementById('conteudo').style.width = '97%'
    document.getElementById('conteudo').style.height = '100%'
    document.getElementById('menu_original').style.left = '70%'
    document.getElementById('mais_menos').style.left = '70%'
    document.getElementById('mais_menos').innerHTML = '>'

    remover_classe('usuario_nome2','df-c-c')
    remover_classe('usuario_cargo','df-c-c')
    remover_classe('paginacion','df-c-c')
    
    remover_classe('perfil','hr-5')
    remover_classe('perfil','wr-5')
    adicionar_classe('perfil','hr-2')
    adicionar_classe('perfil','wr-205')


    app.menu.tipo = 'lado1'
    app.menu.largura = 100
    app.menu.altura = 10
    
    for(let c1 = 0; c1 < app.global.paginas.length; c1++){
        let pagina = app.global.paginas[c1]
        document.getElementById(`container_${pagina}`).style.justifyContent = "center";
        document.getElementById(`legenda_${pagina}`).style.display = "none";
    }
}

function mudar_menu_lado_2(){
    document.getElementById('menu_lado').style.display = 'block'
    document.getElementById('menuu').style.display = 'none'
    document.getElementById('menu_lado').style.width = '10%'
    document.getElementById('conteudo').style.width = '90%'
    document.getElementById('conteudo').style.height = '100%'
    document.getElementById('menu_original').style.left = '95%'
    document.getElementById('mais_menos').style.left = '95%'
    document.getElementById('mais_menos').innerHTML = '<'
    
    adicionar_classe('usuario_nome2','df-c-c')
    adicionar_classe('usuario_cargo','df-c-c')
    adicionar_classe('paginacion','df-c-c')
    
    adicionar_classe('perfil','hr-5')
    adicionar_classe('perfil','wr-5')
    remover_classe('perfil','hr-2')
    remover_classe('perfil','wr-205')
    
    app.menu.largura = 100
    app.menu.altura = 10
    app.menu.tipo = 'lado2'
    

    for(let c1 = 0; c1 < app.global.paginas.length; c1++){
        let pagina = app.global.paginas[c1]
        document.getElementById(`container_${pagina}`).style.justifyContent = "flex-start";
        document.getElementById(`legenda_${pagina}`).style.display = "block";
    }
    
}

function ajustar_nome_do_usuario(usuario){
    let nome_do_usuario = app.utilidades.texto_iniciais_maiusculas(usuario_logado)
        nome_do_usuario = nome_do_usuario.replace('Gilberto Barbosa De Paiva Filho','Gilberto Barbosa')
        nome_do_usuario = nome_do_usuario.replace('Gabriel Oazem Vieira','Gabriel Oazem')
    return nome_do_usuario
}

function mudar_menu_lado(){
    if(app.menu.tipo == 'lado1'){
        app.menu.tipo = 'lado2'
        mudar_menu_lado_2()
    }
    else{
        app.menu.tipo = 'lado1'
        mudar_menu_lado_1()
    }
}

async function criar_foto(){
    remover_elemento('card_usuario_foto')
    let nome_da_foto = app.usuario.foto
    
    // Verifica se existe a imagem
    let arquivo_existe = await consultar_arquivo(`licitacoes/imagens/perfil/${app.usuario.foto}.png`)
    if(arquivo_existe == false){
        nome_da_foto = '-'
    }
    
    let nome_do_usuario = ajustar_nome_do_usuario(usuario_logado)

    criar_elemento({
        tipo: 'div',
        id: 'card_usuario_foto',
        classes: 'w-70 h-70 borda-radius-50',
        imagem: [`imagens/perfil/${nome_da_foto}`,'png'],
        legenda: [nome_do_usuario,'abaixo'],
        destino: ['card_usuario_container_foto'],
        onClick: async () => {
            await selecionar_arquivo()
            await criar_foto()
        }
    })
}

async function criar_menu(){ 

    elem('div',['id','menuu'],'', ['janela'], 'f w-100 h-10 bg-F1EFEC')
    
    criar_elemento({
        id: 'logo_conteiner',
        tipo: 'div',
        classes: 'f w-25 h-100 pointer',
        imagem: ['imagens/menu/simp','png'],
        destino: ['menuu'],
        onClick: () => {
            mudar_menu_lado_2()
        },
        legenda: ['Clique para mudar o menu','abaixo']
    })


 
    elem('div',['id','card_mobile'],'☰', ['menuu'], 'fisplay-flex5 bg-F1EFEC w-10 h-100 pointer font-105 none cor-27548A')
    document.getElementById('card_mobile').addEventListener('click',function(){
        alert()
    })
    
    usuario_foto = [
        'DAMIANA',
        'GABRIEL OAZEM VIEIRA',
        'BRUNNO BARSOTTELLI',
        'CAMILA BRAGA'
    ]
    
    let foto = app.usuario.foto
    if(foto != ''){
        criar_elemento({
            tipo: 'div',
            id: 'card_usuario',
            classes: 'fr bg-F1EFEC w-5 h-100 pointer font-08 relative menu_card',
            destino: ['menuu']
        })
        
        criar_elemento({
            tipo: 'div',
            id: 'card_usuario_container_foto',
            classes: 'w-100 h-100 absolute df-c-c',
            destino: ['card_usuario']
        })
    
        // markkkkkkkkk
        
        await criar_foto()
    

    }

    elem('div',['id','card_sair'],'', ['menuu'], 'fr display-flex5 bg-F1EFEC w-5 h-100 pointer font-08 menu_card')
    elem('div',['id','card_sair_icone'],'', ['card_sair'], 'f w-30 h-40')
    imagem('imagens/menu/sair_padrao','png','card_sair_icone')
    elem('div',['id','card_sair_texto'],'Sair', ['card_sair'], 'f cor-27548A display-flex w-100 h-40')
    document.getElementById('card_sair').addEventListener('click',function(){
        atualizar_pagina()
    })
    

 elem('div',['id','card_geral'],'', ['menuu'], 'fr display-flex5 bg-F1EFEC w-4 h-100 pointer font-08 menu_card')
 
 criar_elemento({
     id: 'card_geral_icone',
     tipo: 'div',
     classes: 'f w-30 h-40',
     destino: ['card_geral']
 })
 
 imagem('geral_padrao','png','card_geral_icone')
 elem('div',['id','card_geral_texto'],'Geral', ['card_geral'], 'f cor-27548A display-flex w-100 h-40')
    document.getElementById('card_geral').addEventListener('click',function(){
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('geral','')  
                    }
                )
                
                historico_pagina_atual()
     
 })
 app.global.paginas.push('geral')

 elem('div',['id','card_licitatorios'],'', ['menuu'], 'fr display-flex5 bg-F1EFEC w-5 h-100 pointer font-08 relative menu_card')
 
 criar_elemento({
     id: 'card_licitatorios_icone',
     tipo: 'div',
     classes: 'f w-30 h-40',
     destino: ['card_licitatorios'],
     onClick: async() => {
     
        historico_adicionar_pagina( 
            () => {
                mudarConteudo('licitatorios','')  
            }
        )
                    
        historico_pagina_atual()
     }
 })
 
 imagem('licitatorios_padrao','png','card_licitatorios_icone')
 elem('div',['id','card_licitatorios_texto'],'Licitatórios', ['card_licitatorios'], 'f cor-27548A display-flex w-100 h-40')
 document.getElementById('card_licitatorios').addEventListener('mouseenter',function(){
     document.getElementById('submenu_licitatorios').style.display = 'block'
 })
 document.getElementById('card_licitatorios').addEventListener('mouseleave',function(){
     document.getElementById('submenu_licitatorios').style.display = 'none'
 })
 app.global.paginas.push('licitatorios')
 
 // SUBMENU escondido
 elem('div',['id','submenu_licitatorios'],'', ['card_licitatorios'], 'w-100 bg-F1EFEC absolute abaixo none menu_card')
 elem('div',['id','submenu_licitatorios_visao_geral'],'Visão Geral', ['submenu_licitatorios'], 'df-c-c texto-centralizado w-100 hr-2')
 document.getElementById('submenu_licitatorios_visao_geral').addEventListener('click', function() {
     
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('licitatorios','')
                    }
                )
                
                historico_pagina_atual()
     
});
    if(acessos['carga'].includes(setor_logado) == false){
        elem('div',['id','submenu_licitatorios_alerta'],'Alerta', ['submenu_licitatorios'], 'df-c-c texto-centralizado w-100 hr-2')
            document.getElementById('submenu_licitatorios_alerta').addEventListener('click', function() {
                
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('alerta','licitatorios');
                    }
                )
                
                historico_pagina_atual()
            
        });
        
        elem('div',['id','submenu_licitatorios_controle_alerta'],'Gerenciamento de Alerta', ['submenu_licitatorios'], 'df-c-c texto-centralizado w-100')
            document.getElementById('submenu_licitatorios_controle_alerta').addEventListener('click', function() {
                
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('controle_de_alerta','licitatorios');
                    }
                )
                
                historico_pagina_atual()
            
        });
    }
    
    
 elem('div',['id','submenu_licitatorios_atrasados'],'Taxa de Atraso', ['submenu_licitatorios'], 'df-c-c texto-centralizado w-100 hr-2')
  document.getElementById('submenu_licitatorios_atrasados').addEventListener('click', function() {
      
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('atrasados','licitatorios');
                    }
                )
                
                historico_pagina_atual()
      

});
 elem('div',['id','submenu_licitatorios_finalizados'],'Finalizados', ['submenu_licitatorios'], 'df-c-c texto-centralizado w-100 hr-2')
  document.getElementById('submenu_licitatorios_finalizados').addEventListener('click', function() {
      
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('finalizados','licitatorios');
                    }
                )
                
                historico_pagina_atual()
      
});


 
 elem('div',['id','card_prorrogacao'],'', ['menuu'], 'fr display-flex5 bg-F1EFEC w-4 h-100 pointer font-08 relative menu_card')
 
 criar_elemento({
     id: 'card_prorrogacao_icone',
     tipo: 'div',
     classes: 'f w-30 h-40',
     destino: ['card_prorrogacao'],
     onClick: async() => {
     
        historico_adicionar_pagina( 
            () => {
                mudarConteudo('prorrogacao','')  
            }
        )
                    
        historico_pagina_atual()
     }
 })
 
 imagem('prorrogacao_padrao','png','card_prorrogacao_icone')
 elem('div',['id','card_prorrogacao_texto'],'Prorrogação', ['card_prorrogacao'], 'f cor-27548A display-flex w-100 h-40')
 app.global.paginas.push('prorrogacao')
 
 document.getElementById('card_prorrogacao').addEventListener('mouseenter',function(){
     document.getElementById('submenu_prorrogacao').style.display = 'block'
 })
 document.getElementById('card_prorrogacao').addEventListener('mouseleave',function(){
     document.getElementById('submenu_prorrogacao').style.display = 'none'
 })
 
 // SUBMENU escondido
 elem('div',['id','submenu_prorrogacao'],'', ['card_prorrogacao'], 'w-100 bg-F1EFEC absolute abaixo none')
 elem('div',['id','submenu_prorrogacao_visao_geral'],'Visão Geral', ['submenu_prorrogacao'], 'df-c-c texto-centralizado w-100 hr-2')
 document.getElementById('submenu_prorrogacao_visao_geral').addEventListener('click', function() {
     
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('prorrogacao','');
                    }
                )
                
                historico_pagina_atual()
     

});
    if(acessos['carga'].includes(setor_logado) == false){
        elem('div',['id','submenu_prorrogacao_alerta'],'Alerta', ['submenu_prorrogacao'], 'df-c-c texto-centralizado w-100 hr-2')
        document.getElementById('submenu_prorrogacao_alerta').addEventListener('click', function() {
            
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('alerta','prorrogacao');
                    }
                )
                
                historico_pagina_atual()
            

        });
    }
    
    elem('div',['id','submenu_prorrogacao_controle_alerta'],'Gerência de controle dos processos em alerta', ['submenu_prorrogacao'], 'df-c-c texto-centralizado w-100')
            document.getElementById('submenu_prorrogacao_controle_alerta').addEventListener('click', function() {
                
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('controle_de_alerta','prorrogacao');
                    }
                )
                
                historico_pagina_atual()
            
        });
    
 elem('div',['id','submenu_prorrogacao_atrasados'],'Taxa de Atraso', ['submenu_prorrogacao'], 'df-c-c texto-centralizado w-100 hr-2')
  document.getElementById('submenu_prorrogacao_atrasados').addEventListener('click', function() {
      
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('atrasados','prorrogacao');
                    }
                )
                
                historico_pagina_atual()
      

});
 elem('div',['id','submenu_prorrogacao_finalizados'],'Finalizados', ['submenu_prorrogacao'], 'df-c-c texto-centralizado w-100 hr-2')
  document.getElementById('submenu_prorrogacao_finalizados').addEventListener('click', function() {
      
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('finalizados','prorrogacao');
                    }
                )
                
                historico_pagina_atual()
      

});

    if(acessos['carga'].includes(setor_logado) == false){
 elem('div',['id','submenu_prorrogacao_itens'],'Itens Prorrogados', ['submenu_prorrogacao'], 'df-c-c texto-centralizado w-100 hr-2')
  document.getElementById('submenu_prorrogacao_itens').addEventListener('click', async function() {
      
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('itens_prorrogados','prorrogacao');
                    }
                )
                
                historico_pagina_atual()
      

});
}

 elem('div',['id','card_contratacoes'],'', ['menuu'], 'fr display-flex5 bg-F1EFEC w-4 h-100 pointer font-08 relative menu_card')
 elem('div',['id','card_contratacoes_icone'],'', ['card_contratacoes'], 'f w-30 h-40')
 imagem('contratacoes_padrao','png','card_contratacoes_icone')
 elem('div',['id','card_contratacoes_texto'],'Contratações Diretas', ['card_contratacoes'], 'f cor-27548A display-flex w-100 h-40 texto-centralizado')
 document.getElementById('card_contratacoes').addEventListener('click',function(){
     
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('contratacoes','')
                    }
                )
                
                historico_pagina_atual()
     

 })
 app.global.paginas.push('contratacoes')

 elem('div',['id','card_individual'],'', ['menuu'], 'fr display-flex5 bg-F1EFEC w-4 h-100 pointer font-08 menu_card')
 elem('div',['id','card_individual_icone'],'', ['card_individual'], 'f w-30 h-40')
 imagem('individual_padrao','png','card_individual_icone')
 elem('div',['id','card_individual_texto'],'Visão Individual', ['card_individual'], 'f cor-27548A display-flex w-100 h-40 texto-centralizado')
 document.getElementById('card_individual').addEventListener('click',function(){
     
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('individual','')
                    }
                )
                
                historico_pagina_atual()
     

 })
 app.global.paginas.push('individual')

 if(acessos['adm'].includes(setor_logado)){
  elem('div',['id','card_etapas'],'', ['menuu'], 'fr display-flex5 bg-F1EFEC w-4 h-100 pointer font-08 menu_card')
  elem('div',['id','card_etapas_icone'],'', ['card_etapas'], 'f w-30 h-40')
  imagem('etapas_padrao','png','card_etapas_icone')
  elem('div',['id','card_etapas_texto'],'Etapas', ['card_etapas'], 'f cor-27548A display-flex w-100 h-40')
  document.getElementById('card_etapas').addEventListener('click',function(){
      
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('etapas','')
                    }
                )
                
                historico_pagina_atual()
      
  })
  app.global.paginas.push('etapas')

 }
 

 if(acessos['adm'].includes(setor_logado)){
    elem('div',['id','card_registros'],'', ['menuu'], 'fr display-flex5 bg-F1EFEC w-4 h-100 pointer font-08 menu_card')
    elem('div',['id','card_registros_icone'],'', ['card_registros'], 'f cor-27548A w-50 h-40 font-2')
    imagem('registros_padrao','png','card_registros_icone')
    elem('div',['id','card_registros_texto'],'Registros', ['card_registros'], 'f cor-27548A display-flex w-100 h-40')
    document.getElementById('card_registros').addEventListener('click',function(){
        
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('registros','')
                    }
                )
                
                historico_pagina_atual()
    
    })
    app.global.paginas.push('registros')
 }
 
    // Caixa de Entrada
    criar_elemento({
        id: 'card_caixa',
        tipo: 'div',
        classes: 'fr display-flex5 bg-F1EFEC w-4 h-100 pointer font-08 relative menu_card',
        destino: ['menuu'],
        onMouseEnter: () => { 
            document.getElementById('submenu_caixa').style.display = 'block'
        },
        onMouseLeave: () => {
            document.getElementById('submenu_caixa').style.display = 'none'   
        }
    })
    
    criar_elemento({
        id: 'card_caixa_icone',
        tipo: 'div',
        classes: 'f w-50 h-40',
        destino: ['card_caixa'],
        onClick: async () => {
            let usuario = usuario_logado.split(' ')[0]
            await pagina_caixa(usuario,'Colaborador',true)
        }
    })
    
    criar_elemento({
        id: 'card_caixa_texto',
        tipo: 'div',
        classes: 'f cor-27548A display-flex w-100 h-40 texto-centralizado',
        texto: 'Caixa de<br>Entrada',
        destino: ['card_caixa']
    })
    
    
    criar_elemento({
        id: 'submenu_caixa',
        tipo: 'div',
        classes: 'w-100 bg-F1EFEC absolute abaixo none',
        destino: ['card_caixa']
    })


    if( ['Gabriel Oazem Vieira','brunno barsottelli'].includes(usuario_logado) ){
        criar_elemento({
            id: 'submenu_caixa_geral',
            tipo: 'div',
            classes: 'df-c-c texto-centralizado w-100 hr-2',
            texto: 'Visão Geral',
            destino: ['submenu_caixa'],
            onMouseEnter: () => { 
                document.getElementById('submenu_caixa_geral').style.background = '#27548A'
                document.getElementById('submenu_caixa_geral').style.color = 'white'
            },
            onMouseLeave: () => { 
                document.getElementById('submenu_caixa_geral').style.background = '#F1EFEC'
                document.getElementById('submenu_caixa_geral').style.color = 'black'
            },
            onClick: async () => {
                await pagina_caixa('','Visão Geral',true)
            }
        })
    }
    
    /*
    criar_elemento({
        id: 'submenu_caixa_individual',
        tipo: 'div',
        classes: 'df-c-c texto-centralizado w-100 hr-2',
        texto: 'Visão Colaborador',
        destino: ['submenu_caixa'],
        onMouseEnter: () => { 
            document.getElementById('submenu_caixa_individual').style.background = '#27548A'
            document.getElementById('submenu_caixa_individual').style.color = 'white'
        },
        onMouseLeave: () => { 
            document.getElementById('submenu_caixa_individual').style.background = '#F1EFEC'
            document.getElementById('submenu_caixa_individual').style.color = 'black'
        },
        onClick: async () => {
            
            let usuario = usuario_logado.split(' ')[0]
            await pagina_caixa(usuario,'Colaborador',true)
        }
    })
    */
    
    /*
    */
    
    app.global.paginas.push('caixa')
    
    
 
  criar_elemento({
     id: 'icone_menu_hamburguer',
     tipo: 'div',
     classes: 'fr cor-27548A w-15 h-100 pointer font-2 none',
     texto: '≣',
     destino: ['menuu'],
     onClick: () => {
        criar_menu_mobile()    
     }
 })
 
 if(['gabriel oazem vieira','brunno barsottelli', 'camila braga'].includes(usuario_logado.toLowerCase())){
    
    criar_elemento({
        id: 'card_usuarios',
        tipo: 'div',
        classes: 'fr display-flex5 bg-F1EFEC w-5 h-100 pointer font-08 menu_card texto-centralizado',
        destino: ['menuu'],
        onClick: () => {

                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('usuarios','')
                    }
                )
                
                historico_pagina_atual()
            
        }
    })
    
    app.global.paginas.push('usuarios')
    
    criar_elemento({
        id: 'card_usuarios_icone',
        tipo: 'div',
        classes: 'f w-50 h-40',
        destino: ['card_usuarios']
    })
    
    criar_elemento({
        id: 'card_usuarios_texto',
        tipo: 'div',
        classes: 'f cor-27548A display-flex w-100 h-40 texto-centralizado',
        texto: 'Novos<br>Usuários',
        destino: ['card_usuarios']
    })
    
    // ------------------------------------------------------
    
    
    
    criar_elemento({
        id: 'card_senhas',
        tipo: 'div',
        classes: 'fr display-flex5 bg-F1EFEC w-4 h-100 pointer font-08 menu_card',
        destino: ['menuu'],
        onClick: () => {
    
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('senhas','')
                    }
                )
                
                historico_pagina_atual()
        
        }
    })
    
    app.global.paginas.push('senhas')
    
    criar_elemento({
        id: 'card_senhas_icone',
        tipo: 'div',
        classes: 'f w-50 h-40',
        destino: ['card_senhas']
    })
    
    criar_elemento({
        id: 'card_senhas_texto',
        tipo: 'div',
        classes: 'f cor-27548A display-flex w-100 h-40 texto-centralizado',
        texto: 'Senhas',
        destino: ['card_senhas']
    })
    
    // ------------------------------------------------------------------------
    
    app.global.paginas.push('catalogo')
    
    criar_elemento({
        id: 'card_catalogo',
        tipo: 'div',
        classes: 'fr display-flex5 bg-F1EFEC w-4 h-100 pointer font-08 menu_card',
        destino: ['menuu'],
        onClick: () => {
    
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('catalogo','')
                    }
                )
                
                historico_pagina_atual()
        
        }
    })
    
    criar_elemento({
        id: 'card_catalogo_icone',
        tipo: 'div',
        classes: 'f w-50 h-40',
        destino: ['card_catalogo']
    })
    
    criar_elemento({
        id: 'card_catalogo_texto',
        tipo: 'div',
        classes: 'f cor-27548A display-flex w-100 h-40 texto-centralizado',
        texto: 'Catalogo',
        destino: ['card_catalogo']
    })
    
 }
 

    

 
 if(setor_logado == 'GAM' || ['gabriel oazem vieira','brunno barsottelli', 'camila braga'].includes(usuario_logado.toLowerCase()) ){
    criar_elemento({
        id: 'card_itens2',
        tipo: 'div',
        classes: 'fr display-flex5 bg-F1EFEC w-5 h-100 pointer font-08 menu_card',
        destino: ['menuu'],
        onClick: () => {
            
                historico_adicionar_pagina( 
                    () => {
                        mudarConteudo('itens2','')
                    }
                )
                
                historico_pagina_atual()
            
        }
        
    }) 
    criar_elemento({
        id: 'card_itens2_icone',
        tipo: 'div',
        classes: 'f w-50 h-40',
        destino: ['card_itens2']
    })
    
    criar_elemento({
        id: 'card_itens2_texto',
        tipo: 'div',
        classes: 'f cor-27548A display-flex w-100 h-40 texto-centralizado',
        texto: 'Itens GAM',
        destino: ['card_itens2']
    })
    
    app.global.paginas.push('itens2')
 }
    
     if(['gabriel oazem vieira','brunno barsottelli','damiana'].includes(usuario_logado.toLowerCase())){
        criar_elemento({
            id: 'card_gerenciamento_de_riscos',
            tipo: 'div',
            classes: 'fr display-flex5 bg-F1EFEC w-4 h-100 pointer font-08 menu_card texto-centralizado',
            destino: ['menuu'],
            onClick: () => {
                
                    historico_adicionar_pagina( 
                        () => {
                            mudarConteudo('gerenciamento_de_riscos','')
                        }
                    )
                    
                    historico_pagina_atual()
                
            }
        }) 
        
        criar_elemento({
            id: 'card_gerenciamento_de_riscos_icone',
            tipo: 'div',
            classes: 'f w-50 h-40',
            destino: ['card_gerenciamento_de_riscos']
        })
        
        criar_elemento({
            id: 'card_gerenciamento_de_riscos_texto',
            tipo: 'div',
            classes: 'f cor-27548A display-flex w-100 h-40 texto-centralizado',
            texto: 'Gerenciamento de Riscos',
            destino: ['card_gerenciamento_de_riscos']
        })
        
        app.global.paginas.push('gerenciamento_de_riscos')
     }
     
     app.global.paginas.push('sair')

 elem('div',['id','card_reload'],'↻', ['menuu'], 'fr display-flex cor-27548A font-105 w-3 mr-2 h-100 pointer')
 document.getElementById('card_reload').addEventListener('click',function(){
    historico_pagina_atual()
 })

 elem('div',['id','card_seguinte'],'&rarr;', ['menuu'], 'fr cor-27548A font-105 w-3 h-100 pointer df-c-c')
 document.getElementById('card_seguinte').addEventListener('click',function(){
  historico_pagina_seguinte()
 })

 elem('div',['id','card_voltar'],'&larr;', ['menuu'], 'fr cor-27548A font-105 w-3 h-100 pointer df-c-c')
 document.getElementById('card_voltar').addEventListener('click',function(){
  historico_pagina_anterior()
 })
 
    criar_menu_lado()

}

async function pagina_caixa(restricao,visao,adicionar = false){
    
    if(adicionar == true){
        historico_adicionar_pagina( 
            async () => {
                await pagina_caixa(visao,restricao)
            }
        )   
    }
    
    
    
    // icones_padrao('caixa')
//    document.getElementById('submenu_caixa').style.diplay = 'none'
    criar_conteudo()
    
    restricao = restricao.replace('TUTUZIN','Arthur')
    let analista = restricao
    
    if(['CLA','CA'].includes(setor_logado)){
        restricao = `AND analista_revisao in ('Brunno','Gilberto','Arthur','Rozane')`
    }
    
    // markador
    
        criar_elemento({
            id: 'filtros',
            tipo: 'div',
            classes: 'f w-98 ml-1 hr-2 mt-1 display-flex',
            destino: ['conteudo']
        })
        
        criar_elemento({
            id: 'filtro_pessoa',
            tipo: 'input',
            classes: 'f w-15 h-100 borda-radius texto-centralizado',
            placeholder: 'Analista',
            destino: ['filtros'],
            onFiltro: () =>{
                let elemento = document.getElementById('filtro_pessoa').value
                if(elemento == ''){
                    paginacao_filtro_1(``)   
                }
                else{
                    paginacao_filtro_1(`AND (historico_usuarios LIKE '%${elemento}%' OR analista_responsavel = '${elemento}' )`)
                }
            }
        })
        
        criar_elemento({
            id: 'filtro_revisor',
            tipo: 'select',
            classes: 'f w-15 h-100 borda-radius texto-centralizado',
            opcoes: ['Analista Revisor','Arthur','Brunno','Gilberto','Rozane'],
            destino: ['filtros'],
            onChange: (event) =>{
                let elemento = document.getElementById('filtro_revisor').value
                if(elemento == 'Analista Revisor'){
                    paginacao_filtro_2(``)   
                }
                else{
                    paginacao_filtro_2(`AND analista_revisao = '${elemento}'`)
                }
            }
        })
        
        criar_elemento({
            id: 'filtro_processo',
            tipo: 'input',
            classes: 'f w-15 h-100 borda-radius texto-centralizado',
            placeholder: 'Processo',
            destino: ['filtros'],
            onFiltro: () =>{
                let elemento = document.getElementById('filtro_processo').value
                if(elemento == ''){
                    paginacao_filtro_3(``)   
                }
                else{
                    paginacao_filtro_3(`AND numero LIKE '%${elemento}%'`)
                }
            }
        })
        
        criar_elemento({
            id: 'filtro_gerencia',
            tipo: 'select',
            classes: 'f w-15 h-100 borda-radius texto-centralizado',
            opcoes: ['Gerências','GAM','GAMC','GAMP','GAMJ','GAS'],
            destino: ['filtros'],
            onChange: (event) =>{
                let elemento = document.getElementById('filtro_gerencia').value
                if(elemento == 'Gerências'){
                    paginacao_filtro_4(``)   
                }
                else{
                    paginacao_filtro_4(`AND gerencia = '${elemento}'`)
                }
            }
        })

        
        criar_elemento({
            id: 'filtro_status',
            tipo: 'select',
            classes: 'f w-15 h-100 borda-radius texto-centralizado',
            opcoes: ['Tempo Restante','Atrasado','Em Dia'],
            destino: ['filtros'],

            onChange: (event) =>{
                let elemento = document.getElementById('filtro_status').value
                if(elemento == 'Tempo Restante'){
                    paginacao_filtro_5(``)   
                }
                if(elemento == 'Atrasado'){
                    paginacao_filtro_5(`
                        AND ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) > IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) 
                        AND finalizado = 'N'
                    `)
                }
                if(elemento == 'Em Dia'){
                    paginacao_filtro_5(`
                        AND ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) <= IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) 
                        AND finalizado = 'N'
                    `)
                }
            }
        })
        
        criar_elemento({
            id: 'filtro_finalizado',
            tipo: 'select',
            classes: 'f w-15 h-100 borda-radius texto-centralizado',
            opcoes: ['Status do Processo','Andamento','Finalizado'],
            destino: ['filtros'],
            onChange: (event) =>{
                let elemento = document.getElementById('filtro_finalizado').value
                if(elemento == 'Status do Processo'){
                    paginacao_filtro_6(``)   
                }
                if(elemento == 'Andamento'){
                    paginacao_filtro_6(` AND finalizado = 'N' `)
                }
                if(elemento == 'Finalizado'){
                    paginacao_filtro_6(` AND finalizado = 'S' `)
                }
            }
        })
        
        criar_elemento({
            id: 'filtro_dono',
            tipo: 'select',
            classes: 'f w-15 h-100 borda-radius texto-centralizado',
            opcoes: ['Responsável pelo Processo','Sim','Não','Sem Marcador Atualmente', 'Sem Marcador'],
            destino: ['filtros'],
            onChange: (event) =>{
                let elemento = document.getElementById('filtro_dono').value
                if(elemento == 'Responsável pelo Processo'){
                    paginacao_filtro_7(``)   
                }
                if(elemento == 'Sim'){
                    paginacao_filtro_7(`AND analista_responsavel LIKE CONCAT('%', usuario, '%') AND usuario <> ''`)
                }
                if(elemento == 'Não'){
                    paginacao_filtro_7(`AND analista_responsavel not LIKE CONCAT('%', usuario, '%')`)
                }
                if(elemento == 'Sem Marcador Atualmente'){
                    paginacao_filtro_7(`AND usuario = '' `) 
                }
                if(elemento == 'Sem Marcador'){
                    paginacao_filtro_7(`AND analista_responsavel = '' `) 
                }
            }
        })
        
        criar_elemento({
            id: 'filtro_tipo',
            tipo: 'select',
            classes: 'f w-15 h-100 borda-radius texto-centralizado',
            opcoes: ['Tipo do Processo','Licitatório','Prorrogação'],
            destino: ['filtros'],
            onChange: (event) =>{
                let elemento = document.getElementById('filtro_tipo').value
                if(elemento == 'Tipo do Processo'){
                    paginacao_filtro_8(``)   
                }
                if(elemento == 'Licitatório'){
                    paginacao_filtro_8(` AND sistema = 'S' `)
                }
                if(elemento == 'Prorrogação'){
                    paginacao_filtro_8(` AND sistema = 'N' `)
                }
            }
        })
        
        criar_elemento({
            id: 'pdf',
            tipo: 'div',
            classes: 'f bg-3484ac cor-white w-15 h-100 borda-radius texto-centralizado df-c-c pointer',
            texto: 'PDF',
            destino: ['filtros'],
            onClick: async() =>{
                await paginacao_carregar_todos()
                
                print()
            }
        })
        
        criar_elemento({
            id: 'pdf',
            tipo: 'div',
            classes: 'f bg-3484ac cor-white w-15 h-100 borda-radius texto-centralizado df-c-c pointer',
            texto: 'Alerta',
            destino: ['filtros'],
            onClick: async() =>{
            }
        })
    
    criar_elemento({
        id: 'total_de_resultados',
        tipo: 'div',
        classes: 'f w-98 ml-1 hr-2 mt-1 df-c-c',
        texto: '? Resultados',
        destino: ['conteudo']
    })

    
    criar_elemento({
        id: 'cabecalho',
        tipo: 'div',
        classes: 'f w-98 ml-1 hr-2 mt-1 df bg-27548A cor-white',
        destino: ['conteudo']
    })
    
    let legendas = [
        'Analista Atual',
        'Analista Responsável',
        'Analista Revisor',
        'Gerência',
        'Carga',
        'Tipo',
        'Processo',
        'Etapa',
        'Descrição',
        'Última Movimentação',
        'Tempo Estimado',
        'Tempo Restante',
        'Analisado'
    ]
    
    for(let c1 = 0; c1 < legendas.length; c1++){
        let legenda = legendas[c1]
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-17 h-100 df-c-c texto-centralizado',
            texto: legenda,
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
    
    let restricion = ''
    if(['Gerente','Coordenador(a)','Substituto'].includes(app.usuario.cargo)){
        if(['GAM','GAMC','GAMJ','GAMP','GAS'].includes(app.usuario.setor)){
            restricao = ''
            restricion = `AND gerencia = '${app.usuario.setor}'`
        }
    }
    
    if(['Analista Administrativo', 'Assistente Administrativo'].includes(app.usuario.cargo)){
        if(['GAM','GAMC','GAMJ','GAMP','GAS'].includes(app.usuario.setor)){
            restricao = ''
            restricion = `AND gerencia = '${app.usuario.setor}'`
            restricion = `AND analista_responsavel = '${analista}'`
        }
    }
    
    if(visao == 'Visão Geral'){
        restricao = ''
        restricion = ''
    }

    
    // mark
    
    let dados = {
        destino: 'Caixa',
        
        atributos: `        
            t1.id,
            usuario,
            analista_responsavel,
            analista_revisao,
            analisado,
            data_usuario_recebimento,
            numero,
            gerencia,
            etapa_atual,
            t2.finalizado,
            sistema,
            carga,
            ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) as tempo_decorrido, 
            IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado,
            desde2 AS ultima_movimentacao,
            IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa
        `,
        
        base:`
            FROM cla_processos t1
            LEFT JOIN cla_fluxo as t2
            ON t1.etapa_atual = t2.etapa
            WHERE t1.id > 0
            ${restricion}
            ${restricao}
        `,
        
        ordenacao: `ORDER BY usuario DESC`
        
        ,funcao_de_inserir: inserir_registro_caixa
    }
    
    await paginacao_iniciar(dados)
    
    /*
    if(restricao != ''){
        paginacao_filtro_1(`AND historico_usuarios LIKE '%${restricao}%'`)
    }
    */
    
}

function inserir_registro_caixa(registro){

    let indice = paginacao['registros_adicionados']
    let id = registro['id']
    let usuario = app.utilidades.texto_maiusculo(registro['usuario'])
    let analista_revisao = app.utilidades.texto_maiusculo(registro['analista_revisao'])
    let analisado = registro['analisado']
    let data_usuario_recebimento = registro['data_usuario_recebimento']
    let gerencia = registro['gerencia']
    let processo = registro['numero']
    let etapa_atual = app.utilidades.texto_maiusculo(registro['etapa_atual'])
    let tempo_estimado = registro['tempo_estimado']
    let tempo_decorrido = registro['tempo_decorrido']
    let tempo_restante = tempo_estimado - tempo_decorrido
    let finalizado = registro['finalizado']
    let ultima_movimentacao = converter_data_database_para_normal(registro['ultima_movimentacao'])
    if(finalizado == 'S'){
        tempo_estimado = ''
        tempo_restante = ''
    }
    let tempo_restante_cor = '27548A'
    if(tempo_restante < 0){
        tempo_restante_cor = 'CF0F47'
    }
    let descricao_da_etapa = app.utilidades.texto_maiusculo(registro['descricao_da_etapa'])
    let carga = registro['carga']
    let tipo = app.utilidades.texto_maiusculo(sistema_tipo(registro['sistema']))
    let analista_responsavel = app.utilidades.texto_maiusculo(registro['analista_responsavel'])
    
    
    let valor_analisado = 'PENDENTE'
    let cor_analisado = 'F1EFEC'
    if(analisado == 'S'){
        valor_analisado = 'ANALISADO'
        cor_analisado = '9fd1e7'
    }
    
    criar_elemento({
        id: `Registro${indice}`,
        tipo: 'div',
        classes: `f w-100 mt-02 d-fex ai-center register cor-black font-07 texto-centralizado pt-05  bg-${cor_analisado}`,
        destino: ['registros']
    })
    
    criar_elemento({
        id: `Usuário${indice}`,
        tipo: 'div',
        classes: 'f w-17 font-07',
        destino: [`Registro${indice}`],
        texto: usuario,
        onClick: async () => {
            mostrar_historico_usuarios2(processo)
        }
    })
    
    criar_elemento({
        id: `Usuário${indice}`,
        tipo: 'div',
        classes: 'f w-17 font-07',
        destino: [`Registro${indice}`],
        texto: analista_responsavel,
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-17 font-07',
        destino: [`Registro${indice}`],
        texto: analista_revisao
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-17 pointer',
        texto: gerencia,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-17 pointer',
        texto: carga,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-17 pointer',
        texto: tipo,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-17 pointer',
        texto: processo,
        destino: [`Registro${indice}`],
        onClick: async() => {
            await processoDados(processo)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-17 ',
        texto: etapa_atual,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-17 texto-centralizado',
        texto: descricao_da_etapa,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        id: `Data{indice}`,
        tipo: 'div',
        classes: 'f w-17 borda-none',
        texto: ultima_movimentacao,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-17 ',
        texto: tempo_estimado,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-17  cor-${tempo_restante_cor}`,
        texto: tempo_restante,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        id: `Analisar${indice}`,
        tipo: 'div',
        classes: `f w-17 pointer`,
        texto: valor_analisado,
        destino: [`Registro${indice}`],
        onClick: async() => {
            let valor = document.getElementById(`Analisar${indice}`).innerHTML
            if(valor == 'PENDENTE'){
                document.getElementById(`Analisar${indice}`).innerHTML = 'ANALISADO'
                document.getElementById(`Registro${indice}`).style.background = '#9fd1e7'
                
                await request_api({
                   fluxo: 'analisar_processo',
                   valor: 'S'
                })
            }
            else{
                document.getElementById(`Analisar${indice}`).innerHTML = 'PENDENTE'
                document.getElementById(`Registro${indice}`).style.background = '#F1EFEC'

                await request_api({
                   fluxo: 'analisar_processo',
                   valor: 'N'
                })
            }
        }
    })
}

async function pagina_itens2(){
    criar_conteudo()
    pagina_itens2_estrutura()
    await pagina_itens2_graficos()
    await pagina_itens2_dados()
}

async function pagina_individual_itens(id){
    historico_adicionar_pagina( 
        () => {
            pagina_individual_itens(id)
        }
    )
    
    criar_conteudo()
    pagina_individual_itens_estrutura(id)
}

function pagina_individual_itens_estrutura(id){
    let listagem = pagina_individual_itens_atributos()
    
    criar_elemento({
        tipo: 'div',
        classes: 'bg-27548A cor-white df-c-c w-10 hr-2 mt-1 fr mr-1 pointer borda-radius',
        texto: 'Salvar',
        destino: ['conteudo'],
        onClick: async () => {
            listagem = await app.registro.atualizar_registro(id,'cla_itens2',listagem)
            alert('Registro Atualizado !')
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'bg-27548A cor-white df-c-c w-10 hr-2 mt-1 fr mr-1 pointer borda-radius',
        texto: 'Apagar',
        destino: ['conteudo'],
        onClick: async () => {

            await request_api({
               fluxo: 'apagar_item_gam',
               id: id
            })

            alert('Registro apagado !')
            pagina_itens2()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'bg-27548A cor-white df-c-c w-10 hr-2 mt-1 fr mr-1 pointer borda-radius',
        texto: 'Gerar PDF',
        destino: ['conteudo'],
        onClick: () => {
            print()
        }
    })

    app.registro.criar_estrutura(listagem)
    app.registro.consultar_registro(id,'cla_itens2',listagem)
}

function pagina_item_atributos(){
    let listagem = [
        
        {
            id: 'item_id', 
            nome: 'ID', 
            tipo: 'input', 
            valor: '',
            id_database: 'id',
            oculto: 'sim'
        },
        
        {
            id: 'item_id_sistema', 
            nome: 'ID ( Sistema )', 
            tipo: 'input', 
            valor: '',
            id_database: 'id_sistema',
            oculto: 'sim'
        },
        
        {
            id: 'item_gerencia', 
            nome: 'Gerência', 
            tipo: 'select', 
            opcoes: ['GAM','GAMC','GAMP','GAMJ','GAS'],
            valor: '',
            id_database: 'gerencia'
        },
        
        {
            id: 'item_codigo_sigma', 
            nome: 'Código Sigma', 
            tipo: 'input',
            valor: '',
            id_database: 'codigo_sigma'
        },
        
        {
            id: 'item_codigo_br', 
            nome: 'Código BR', 
            tipo: 'input',
            valor: '',
            id_database: 'codigo_br'
        },
        
        {
            id: 'item_descricao', 
            nome: 'Descrição', 
            tipo: 'input',
            valor: '',
            id_database: 'especificacao'
        },
        
        {
            id: 'item_ata', 
            nome: 'ATA', 
            tipo: 'input',
            valor: '',
            id_database: 'ata'
        },
        
        {
            id: 'item_pregao', 
            nome: 'Pregão', 
            tipo: 'input',
            valor: '',
            id_database: 'pregao'
        },
        
        {
            id: 'item_preco', 
            nome: 'Preço', 
            tipo: 'input',
            valor: '',
            id_database: 'preco'
        },
        
        {
            id: 'item_quantidade', 
            nome: 'Quantidade', 
            tipo: 'input',
            valor: '',
            id_database: 'quantidade'
        },
        
        {
            id: 'item_cota', 
            nome: 'Cota', 
            tipo: 'input',
            valor: '',
            id_database: 'cota'
        },
        
        {
            id: 'item_empresa', 
            nome: 'Empresa', 
            tipo: 'input',
            valor: '',
            id_database: 'empresa'
        },
        
        {
            id: 'item_processo', 
            nome: 'Processo', 
            tipo: 'input',
            valor: '',
            id_database: 'processo'
        },
        
        {
            id: 'item_vigencia_status', 
            nome: 'Vigência', 
            tipo: 'input',
            valor: '',
            id_database: 'item_vigencia'
        },
            
        {
            id: 'item_vigencia_fim', 
            nome: 'Fim da Vigência', 
            tipo: 'input',
            valor: '',
            id_database: 'ata_termino',
            categoria: 'data'
        },
        
        {
            id: 'item_prorrogacao', 
            nome: 'Prorrogação', 
            tipo: 'input',
            valor: '',
            id_database: 'prorrogacao'
        },
        
        {
            id: 'item_processo_prorrogacao', 
            nome: 'Processo de Prorrogação', 
            tipo: 'input',
            valor: '',
            id_database: 'prorrogacao_processo'
        },
        
        {
            id: 'item_processo_licitatorio', 
            nome: 'Processo Licitatório', 
            tipo: 'input',
            valor: '',
            id_database: 'processo_andamento1'
        },
        
        {
            id: 'item_processo_licitatorio_status', 
            nome: 'Processo Licitatório ( Status )', 
            tipo: 'input',
            valor: '',
            id_database: 'processo_andamento_status1'
        },
        
        {
            id: 'item_processo_licitatorio_etapa', 
            nome: 'Processo Licitatório ( Etapa )', 
            tipo: 'input',
            valor: '',
            id_database: 'processo_andamento_etapa1'
        }
    ] 
    
    return listagem
}

function pagina_item(id){
    criar_conteudo()
    
    criar_elemento({
        tipo: 'div',
        classes: 'fr w-10 mr-1 hr-2 df-c-c texto-centralizado bg-27548A cor-white borda-radius mt-02',
        texto: 'Salvar',
        destino: ['conteudo'],
        onClick: () => {
            alert()
        }
    })
    
    let listagem = pagina_item_atributos()
    app.registro.criar_estrutura(listagem)
    app.registro.consultar_registro(id,'itens',listagem)
}

function pagina_individual_itens_atributos(){
    let listagem = [
        
        {
            id: 'item_id', 
            nome: 'ID', 
            tipo: 'input', 
            valor: '',
            id_database: 'id',
            oculto: 'sim'
        },
        
        {
            id: 'item_categoria', 
            nome: 'Categoria', 
            tipo: 'select', 
            opcoes: ['Medicamentos','Saneantes'],
            valor: '',
            id_database: 'categoria'
        },
        
        {
            id: 'item_codigo_sigma', 
            nome: 'Código Sigma', 
            tipo: 'input',
            valor: '',
            id_database: 'codigo_sigma'
        },
        
        {
            id: 'item_codigo_br', 
            nome: 'Código BR', 
            tipo: 'input',
            valor: '',
            id_database: 'codigo_br'
        },
        
        {
            id: 'item_nome', 
            nome: 'Nome', 
            tipo: 'input',
            valor: '',
            id_database: 'nome'
        },
        
        {
            id: 'item_uc', 
            nome: 'UC', 
            tipo: 'input',
            valor: '',
            id_database: 'uc'
        },
        
        {
            id: 'item_processo_licitatorio', 
            nome: 'Processo Licitatorio', 
            tipo: 'input',
            valor: '',
            id_database: 'processo_licitatorio'
        },
        
        {
            id: 'item_item', 
            nome: 'Item', 
            tipo: 'input',
            valor: '',
            id_database: 'item'
        },
        
        {
            id: 'item_cota', 
            nome: 'Cota', 
            tipo: 'input',
            valor: '',
            id_database: 'cota'
        },
        
        {
            id: 'item_quantidade', 
            nome: 'Quantidade', 
            tipo: 'input',
            valor: '',
            id_database: 'quantidade'
        },
        
        {
            id: 'item_ccon', 
            nome: 'CCON', 
            tipo: 'input',
            valor: '',
            id_database: 'ccon'
        },
        
        {
            id: 'item_pregao', 
            nome: 'Pregão', 
            tipo: 'input',
            valor: '',
            id_database: 'pregao'
        },
        
        {
            id: 'item_preco', 
            nome: 'Preço', 
            tipo: 'input',
            valor: '',
            id_database: 'preco'
        },
        
        {
            id: 'item_empresa', 
            nome: 'Empresa', 
            tipo: 'input',
            valor: '',
            id_database: 'empresa'
        },
        
        {
            id: 'item_marca', 
            nome: 'Marca', 
            tipo: 'input',
            valor: '',
            id_database: 'marca'
        },
        
        {
            id: 'item_fabricante', 
            nome: 'Fabricante', 
            tipo: 'input',
            valor: '',
            id_database: 'fabricante'
        },
        
        {
            id: 'item_ata', 
            nome: 'Ata', 
            tipo: 'input',
            valor: '',
            id_database: 'ata'
        },
        
        {
            id: 'item_vencimento_ata', 
            nome: 'Vencimento da Ata', 
            tipo: 'input',
            valor: '',
            id_database: 'vencimento_ata'
        },
        
        {
            id: 'item_statuss', 
            nome: 'Status', 
            tipo: 'input',
            valor: '',
            id_database: 'statuss'
        },
        
        {
            id: 'item_realizacao_para', 
            nome: 'Realizado Para', 
            tipo: 'input',
            valor: '',
            id_database: 'realizacao_para'
        },
        
        {
            id: 'item_observacao', 
            nome: 'Observação', 
            tipo: 'input',
            valor: '',
            id_database: 'observacao'
        }
        
    ] 
    return listagem
}

function pagina_itens2_estrutura(){
    
    criar_elemento({
        id: 'graficos',
        tipo: 'div',
        classes: 'f w-100 hr-25 df-c-c',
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
        classes: 'f df-c-c w-98 ml-1 hr-2 texto-centralizado display-flex',
        destino: ['conteudo']
    })
    
    criar_elemento({
        id: 'filtro_codigo_sigma',
        tipo: 'input',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-radius borda-gray',
        placeholder: 'Código Sigma',
        destino: ['filtros'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let elemento = document.getElementById('filtro_codigo_sigma').value
                paginacao_filtro_1(`AND codigo_sigma LIKE '%${elemento}%'`)
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_nome',
        tipo: 'input',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-radius borda-gray',
        placeholder: 'Nome',
        destino: ['filtros'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let elemento = document.getElementById('filtro_nome').value
                paginacao_filtro_2(`AND nome LIKE '%${elemento}%'`)
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_ccon',
        tipo: 'input',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-radius borda-gray',
        placeholder: 'CCON',
        destino: ['filtros'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let elemento = document.getElementById('filtro_ccon').value
                paginacao_filtro_3(`AND ccon LIKE '%${elemento}%'`)
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_ata',
        tipo: 'input',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-radius borda-gray',
        placeholder: 'ATA',
        destino: ['filtros'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let elemento = document.getElementById('filtro_ata').value
                paginacao_filtro_4(`AND ata LIKE '%${elemento}%'`)
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_processo',
        tipo: 'input',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-radius borda-gray',
        placeholder: 'Processo',
        destino: ['filtros'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let elemento = document.getElementById('filtro_processo').value
                paginacao_filtro_5(`AND processo_licitatorio LIKE '%${elemento}%'`)
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_pregao',
        tipo: 'input',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-radius borda-gray',
        placeholder: 'Pregão',
        destino: ['filtros'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let elemento = document.getElementById('filtro_pregao').value
                paginacao_filtro_6(`AND pregao LIKE '%${elemento}%'`)
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_cota',
        tipo: 'select',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-radius borda-gray',
        opcoes: ['Todas as Cotas', 'Ampla concorrência', 'Cota reservada ME EPP', 'Cota reservada ME/EPP', 'Exclusivo ME/EPP', 'Exclusivo para ME/EPP', 'Geral', 'Não Licitado'],
        destino: ['filtros'],
        onChange: async () =>{
            let filtro = document.getElementById('filtro_cota').value
            if(filtro != ''){
                await paginacao_filtro_7 (`AND cota = '${filtro}'`)   
            }
            if(filtro == 'Todas as Cotas'){
                await paginacao_filtro_7 (``)   
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_ano',
        tipo: 'select',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-radius borda-gray',
        opcoes: ['Todos os Anos','2025','2024','2023','2022','2021','NÃO LICITADO'],
        destino: ['filtros'],
        onChange: async () =>{
            let filtro = document.getElementById('filtro_ano').value
            if(filtro != ''){
                await paginacao_filtro_8 (`AND ano = '${filtro}'`)   
            }
            if(filtro == 'Todos os Anos'){
                await paginacao_filtro_8 (``)   
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_empresa',
        tipo: 'input',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-radius borda-gray',
        placeholder: 'Empresa',
        destino: ['filtros'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let elemento = document.getElementById('filtro_empresa').value
                paginacao_filtro_6(`AND empresa LIKE '%${elemento}%'`)
            }
        }
    })
    
    
    criar_elemento({
        id: 'pdf',
        tipo: 'div',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-none bg-3484ac borda-radius placeholder-branco cor-white pointer',
        texto: 'Gerar PDF',
        destino: ['filtros'],
        onClick: async () =>{
            await paginacao_carregar_todos()
            
            print()
        }
    })
    
    criar_elemento({
        id: 'novo_item2',
        tipo: 'div',
        classes: 'f df-c-c w-10 h-100 texto-centralizado borda-none bg-3484ac borda-radius placeholder-branco cor-white pointer',
        texto: 'Adicionar',
        destino: ['filtros'],
        onClick: (event) =>{
            pagina_novo_item_2()
        }
    })
    
    criar_elemento({
        id: 'pdf',
        tipo: 'div',
        classes: 'f display-flex bg-3484ac cor-white w-10 h-100 texto-centralizado borda-radius pointer',
        texto: 'Gerar Excel',
        destino: ['filtros'],
        onClick: async () => {
            await planilha_gam()
        }
    })
    
    criar_elemento({
        id: 'cabecalho',
        tipo: 'div',
        classes: 'f bg-27548A cor-white w-98 ml-1 hr-2 mt-1 font-07 texto-centralizado d-flex',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'CATEGORIA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'CÓDIGO SIGMA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'NOME',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'QUANTIDADE',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'CCON',
        destino: ['cabecalho']
    })

    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'ATA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'PROCESSO',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'PREGÃO',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'VENCIMENTO DA ATA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'COTA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'PREÇO',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: 'EMPRESA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        id: 'registros',
        tipo: 'div',
        classes: 'f w-98 ml-1 hr-30 scroll-y-invisivel',
        destino: ['conteudo'],
        onScroll: () => {
            paginacao_carregar_mais_registros()
        }
    })
}

async function planilha_gam(){
    let cabecalho = [
        'CATEGORIA',
        'CÓDIGO SMA',
        'CÓDIGO BR',	
        'NOME PADRONIZADO',	
        'U / C',	
        'PROCESSO LICITATÓRIO',	
        'ITEM',	
        'COTA',	
        'QUANTITATIVO',	
        'PREÇO',	
        'NÚMERO AUTOMÁTICO CCON',
        'PREGÃO RP',	
        'PREÇO REGISTRADO',	
        'EMPRESA VENCEDORA',	
        'MARCA REGISTRADA',	
        'FABRICANTE',	
        'ATA',	
        'VENCIMENTO DA ATA',	
        'STATUS',	
        'LICITAÇÃO REALIZADA PARA',
        'OBSERVAÇÃO',
        'ANO'
    ]
            
    let dados = []
    
    let registros = await request_api({
       fluxo: 'obter_itens_gam'
    })
    
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let atributos = []
        let registro = registros.dados[c1]
        atributos.push(registro['categoria'])
        atributos.push(registro['codigo_sigma'])
        atributos.push(registro['codigo_br'])
        atributos.push(registro['nome'])
        atributos.push(registro['uc'])
        atributos.push(registro['processo_licitatorio'])
        atributos.push(registro['item'])
        atributos.push(registro['cota'])
        atributos.push(registro['quantidade'])
        atributos.push(registro['preco'])
        atributos.push(registro['ccon'])
        atributos.push(registro['pregao'])
        atributos.push(registro['preco'])
        atributos.push(registro['empresa'])
        atributos.push(registro['marca'])
        
        atributos.push(registro['fabricante'])
        atributos.push(registro['ata'])
        atributos.push(registro['vencimento_ata'])
        
        atributos.push(registro['statuss'])
        atributos.push(registro['realizacao_para'])
        atributos.push(registro['observacoes'])
        atributos.push(registro['ano'])
        
        dados.push(atributos)
    }
    
    gerar_planilha('Itens da GAM','Registros',cabecalho,dados,15)
}


function pagina_novo_item_2(){
    criar_conteudo()
    listagem = pagina_individual_itens_atributos()
    
    criar_elemento({
        id: 'novo_item2',
        tipo: 'div',
        classes: 'fr df-c-c w-10 mr-1 hr-2 texto-centralizado borda-radius bg-3484ac cor-white pointer',
        texto: 'Adicionar',
        destino: ['conteudo'],
        onClick: async(event) =>{
            listagem = app.registro.adicionar_registro('cla_itens2',listagem)
            alert('Registro Adicionado !')
            
            let ultimo = await request_api({
                fluxo: 'obter_id_ultimo_item_gam'
            })
            
            ultimo = ultimo.dados[0]['ultimo']
            pagina_individual_itens(ultimo)
        }
    })
    
    app.registro.criar_estrutura(listagem)
}

async function pagina_itens2_dados(){
    let dados = {
        destino: 'Página de Itens 2',
        
            atributos: `        
                id,
                categoria,
                codigo_sigma,
                nome,
                ccon,
                ata,
                cota,
                processo_licitatorio,
                pregao,
                vencimento_ata_date,
                preco,
                empresa,
                quantidade
        `,
        
        base:`
            FROM cla_itens2
            WHERE id > 0
        `,
        
        ordenacao: `ORDER BY TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) ASC`
        
        ,funcao_de_inserir: pagina_itens2_inserir_registro
    }
    
    await paginacao_iniciar(dados)
}

function pagina_itens2_inserir_registro(registr){
    let indice = paginacao['registros_adicionados']
    let registro = registr
    let id = registro['id']
    let categoria = app.utilidades.texto_maiusculo(registro['categoria'])
    
    let codigo_sigma = registro['codigo_sigma']
    let nome = registro['nome']
    let ccon = registro['ccon']
    let ata = registro['ata']
    let cota = registro['cota']
    let processo_licitatorio = registro['processo_licitatorio']
    let pregao = registro['pregao']
    let vencimento_ata = converter_data_database_para_normal(registro['vencimento_ata_date'])
    let preco = registro['preco']
    let empresa = registro['empresa']
    let quantidade = registro['quantidade']
    
    criar_elemento({
        id: `Registro${indice}`,
        tipo: 'div',
        classes: 'f bg-F1EFEC w-100 mt-02 register display-flex font-07 texto-centralizado pt-05',
        destino: ['registros']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: categoria,
        destino: [`Registro${indice}`],
        onClick: () => {
            pagina_individual_itens(id)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: codigo_sigma,
        destino: [`Registro${indice}`],
        onClick: () => {
            pagina_individual_itens(id)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c pointer',
        texto: nome,
        destino: [`Registro${indice}`],
        onClick: () => {
            pagina_individual_itens(id)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c pointer',
        texto: quantidade,
        destino: [`Registro${indice}`],
        onClick: () => {
            pagina_individual_itens(id)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c pointer',
        texto: ccon,
        destino: [`Registro${indice}`],
        onClick: () => {
            hyperlink('https://siafic.rio.rj.gov.br/Ccon/ata-registro-preco')
        }
    })

    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: ata,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: processo_licitatorio,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: pregao,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: vencimento_ata,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: cota,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: preco,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-1205 h-100 df-c-c',
        texto: empresa,
        destino: [`Registro${indice}`]
    })
}

function hyperlink(link){
   window.open(link, "_blank");
}

async function pagina_itens2_graficos(){
    await pagina_itens2_grafico_categoria()
    await pagina_itens2_grafico_atencao_basica()
    await pagina_itens2_grafico_rede_hospitalar()
    await pagina_itens2_grafico_rede_e_atencao_basica()
    await pagina_itens2_grafico_vencimento_da_ata()
}

async function pagina_itens2_grafico_vencimento_da_ata(){

    let dados = await request_api({
        fluxo: 'obter_estatisticas_vencimento_ata'
    })
    dados = dados.dados
    
    const dataY = [
        parseInt(dados[0]['mes1']),
        parseInt(dados[0]['mes2']),
        parseInt(dados[0]['mes3']),
        parseInt(dados[0]['mes4']),
        parseInt(dados[0]['mes5']),
        parseInt(dados[0]['mes6'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_vencimentoc'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_vencimento'],'', ['grafico_vencimentoc'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'grafico_vencimento',
        titulo: `Vencimento das Atas (${soma})`,
        legendas: ['1 Mês','2 Meses','3 Meses', '4 Meses', '5 Meses', '6 Meses'],
        valores: dataY,
        orientacao: 'y',
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            
            if (legenda == '1 Mês') {
                await paginacao_filtro_grafico(`
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) > 0
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) < 30
                `)
            }
            
            else if (legenda == '2 Meses') {
                await paginacao_filtro_grafico(`
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) >= 30
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) < 60
                `)
            }
            
            else if (legenda == '3 Meses') {
                await paginacao_filtro_grafico(`
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) >= 60
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) < 90
                `)
            }
            
            else if (legenda == '4 Meses') {
                await paginacao_filtro_grafico(`
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) >= 90
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) < 120
                `)
            }
            
            else if (legenda == '5 Meses') {
                await paginacao_filtro_grafico(`
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) >= 120
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) < 150
                `)
            }
            
            else if (legenda == '6 Meses') {
                await paginacao_filtro_grafico(`
                    AND TIMESTAMPDIFF(DAY, CURDATE(), vencimento_ata_date) >= 150
                `)
            }

            
            
        } 
    })
}

async function pagina_itens2_grafico_categoria(){
    
    let dados = await request_api({
        fluxo: 'obter_estatisticas_itens_gam_gerencia'
    })
    dados = dados.dados
    
    const dataY = [
        parseInt(dados[0]['quantidade']),
        parseInt(dados[1]['quantidade']),
        parseInt(dados[2]['quantidade'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_categoriac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_categoria'],'', ['grafico_categoriac'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_categoria',
        titulo: `Categoria (${soma})`,
        legendas: ['Correlatos','Medicamentos','Saneantes'],
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_grafico ( `AND categoria = '${legenda}'` )
        } 
    })
}

async function pagina_itens2_grafico_atencao_basica(){
    
    let dados = await request_api({
        fluxo: 'obter_estatisticas_itens_gam_atencao_basica'
    })
    dados = dados.dados
    
    let grupos = ["2023", "2024", "2025"]
    
    let serie1 = [
        parseInt(dados[0]['h1']),
        parseInt(dados[0]['h2']),
        parseInt(dados[0]['h3'])
    ]
    
    let serie2 = [
        parseInt(dados[0]['f1']),
        parseInt(dados[0]['f2']),
        parseInt(dados[0]['f3'])
    ]
    
    let serie3 = [
        parseInt(dados[0]['d1']),
        parseInt(dados[0]['d2']),
        parseInt(dados[0]['d3'])
    ]

    
    const soma1 = somatorio(serie1)
    const soma2 = somatorio(serie2)
    const soma3 = somatorio(serie3)
    const soma = soma1 + soma2 + soma3
    
    elem('div',['id','grafico_1c'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_1'],'', ['grafico_1c'], 'f w-100 h-100')
    
    grafico_grupo_barras({
        id: 'grafico_1',
        titulo: `Atenção Básica (${soma})`,
        grupos: grupos,
    
        series: [
            { nome: 'Habilitados', valores: serie1, cor: '#27548A' },
            { nome: 'Fracassados', valores: serie2, cor: '#3a9cca' },
            { nome: 'Desertos', valores: serie3, cor: '#9fd1e7' }
        ],
    
        onClick: async (grupo, legenda, valor) => {
            if(legenda == 'Habilitados'){ 
                await paginacao_filtro_grafico ( `AND realizacao_para = 'ATENÇÃO BÁSICA' AND preco is not null AND ano = '${grupo}'` )
            }
            if(legenda == 'Fracassados'){ 
                await paginacao_filtro_grafico ( `AND realizacao_para = 'ATENÇÃO BÁSICA' AND statuss = 'FRACASSADO' AND ano = '${grupo}'` )
            }
            if(legenda == 'Desertos'){ 
                await paginacao_filtro_grafico ( `AND realizacao_para = 'ATENÇÃO BÁSICA' AND statuss = 'DESERTO' AND ano = '${grupo}'` )
            }
        }
    })
}

async function pagina_itens2_grafico_rede_hospitalar(){
    let dados = await request_api({
        fluxo: 'obter_estatisticas_itens_gam_rede_hospitalar'
    })
    dados = dados.dados
    
    let grupos = ["2023", "2024", "2025"]
    
    let serie1 = [
        parseInt(dados[0]['h1']),
        parseInt(dados[0]['h2']),
        parseInt(dados[0]['h3'])
    ]
    
    let serie2 = [
        parseInt(dados[0]['f1']),
        parseInt(dados[0]['f2']),
        parseInt(dados[0]['f3'])
    ]
    
    let serie3 = [
        parseInt(dados[0]['d1']),
        parseInt(dados[0]['d2']),
        parseInt(dados[0]['d3'])
    ]

    
    const soma1 = somatorio(serie1)
    const soma2 = somatorio(serie2)
    const soma3 = somatorio(serie3)
    const soma = soma1 + soma2 + soma3
    
    elem('div',['id','grafico_2c'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_2'],'', ['grafico_2c'], 'f w-100 h-100')
    
    grafico_grupo_barras({
        id: 'grafico_2',
        titulo: `Rede Hospitalar (${soma})`,
        grupos: grupos,
    
        series: [
            { nome: 'Habilitados', valores: serie1, cor: '#27548A' },
            { nome: 'Fracassados', valores: serie2, cor: '#3a9cca' },
            { nome: 'Desertos', valores: serie3, cor: '#9fd1e7' }
        ],
    
        onClick: async (grupo, legenda, valor) => {
            if(legenda == 'Habilitados'){ 
                await paginacao_filtro_grafico ( `AND realizacao_para = 'REDE HOSPITALAR' AND preco is not null AND ano = '${grupo}'` )
            }
            if(legenda == 'Fracassados'){ 
                await paginacao_filtro_grafico ( `AND realizacao_para = 'REDE HOSPITALAR' AND statuss = 'FRACASSADO' AND ano = '${grupo}'` )
            }
            if(legenda == 'Desertos'){ 
                await paginacao_filtro_grafico ( `AND realizacao_para = 'REDE HOSPITALAR' AND statuss = 'DESERTO' AND ano = '${grupo}'` )
            }
        }
    })
}

async function pagina_itens2_grafico_rede_e_atencao_basica(){
    let dados = await request_api({
        fluxo: 'obter_estatisticas_itens_gam_rede_e_atencao_basica'
    })
    dados = dados.dados
    
    let grupos = ["2023", "2024", "2025"]
    
    let serie1 = [
        parseInt(dados[0]['h1']),
        parseInt(dados[0]['h2']),
        parseInt(dados[0]['h3'])
    ]
    
    let serie2 = [
        parseInt(dados[0]['f1']),
        parseInt(dados[0]['f2']),
        parseInt(dados[0]['f3'])
    ]
    
    let serie3 = [
        parseInt(dados[0]['d1']),
        parseInt(dados[0]['d2']),
        parseInt(dados[0]['d3'])
    ]

    
    const soma1 = somatorio(serie1)
    const soma2 = somatorio(serie2)
    const soma3 = somatorio(serie3)
    const soma = soma1 + soma2 + soma3
    
    elem('div',['id','grafico_3c'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_3'],'', ['grafico_3c'], 'f w-100 h-100')
    
    grafico_grupo_barras({
        id: 'grafico_3',
        titulo: `Rede e Atenção Básica (${soma})`,
        grupos: grupos,
    
        series: [
            { nome: 'Habilitados', valores: serie1, cor: '#27548A' },
            { nome: 'Fracassados', valores: serie2, cor: '#3a9cca' },
            { nome: 'Desertos', valores: serie3, cor: '#9fd1e7' }
        ],
    
        onClick: async (grupo, legenda, valor) => {
            if(legenda == 'Habilitados'){ 
                await paginacao_filtro_grafico ( `AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND preco is not null AND ano = '${grupo}'` )
            }
            if(legenda == 'Fracassados'){ 
                await paginacao_filtro_grafico ( `AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND statuss = 'FRACASSADO' AND ano = '${grupo}'` )
            }
            if(legenda == 'Desertos'){ 
                await paginacao_filtro_grafico ( `AND realizacao_para = 'REDE HOSPITALAR E ATENÇÃO BÁSICA' AND statuss = 'DESERTO' AND ano = '${grupo}'` )
            }
        }
    })
}

async function pagina_itens_prorrogadoss(){
    criar_conteudo()
    await pagina_itens_prorrogadoss_graficos()
    pagina_itens_prorrogadoss_cabecalho()
    await pagina_itens_prorrogadoss_dados()
    
}

async function pagina_itens_prorrogadoss_graficos(){
    criar_elemento({
        id: 'graficos',
        tipo: 'div',
        classes: 'f w-100 hr-30 mt-1 df-c-c',
        destino: ['conteudo']
    })   
    
    criar_elemento({
        id: 'total_de_resultados',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 texto-centralizado',
        texto: '? Resultados',
        destino: ['conteudo']
    })
    
    await pagina_itens_prorrogadoss_grafico_prorrogados()
    await pagina_itens_prorrogadoss_grafico_negativa()
    await pagina_itens_prorrogadoss_grafico_atas_prorrogadas()
}

async function pagina_itens_prorrogadoss_grafico_prorrogados(){
    
    let dados = await request_api({
        fluxo: 'obter_estatisticas_itens_prorrogados'
    })
    dados = dados.dados
    
    let legendas = ['Prorrogados','Não Prorrogados']
    let valores = []
    valores.push(parseInt(dados[0]['prorrogados']))
    valores.push(parseInt(dados[0]['nao_prorrogados']))
    let soma = somatorio(valores)
    
    elem('div',['id','grafico_prorrogadosc'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_prorrogados'],'', ['grafico_prorrogadosc'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_prorrogados',
        titulo: `Prorrogação de Itens (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            if(legenda == 'Prorrogados') {
                paginacao_filtro_grafico(`AND ( t1.prorrogacao_item_status in ('Prorrogado - Item Vigente','Empresa aceitou prorrogar o item','Item prorrogado em outra Ata') )`)
            }
            if(legenda == 'Não Prorrogados') {
                paginacao_filtro_grafico(`AND ( t1.prorrogacao_item_status not in ('Prorrogado - Item Vigente','Empresa aceitou prorrogar o item','Item prorrogado em outra Ata') )` )
            }
            
        } 
    })
}

async function pagina_itens_prorrogadoss_grafico_atas_prorrogadas(){ 
    
    let dados = await request_api({
        fluxo: 'obter_estatisticas_atas_prorrogadas'
    })
    dados = dados.dados
    
    let legendas = ['Prorrogados','Não Prorrogados']
    let valores = []
    valores.push(parseInt(dados[0]['prorrogados']))
    valores.push(parseInt(dados[0]['nao_prorrogados']))
    let soma = somatorio(valores)
    
    elem('div',['id','grafico_atas_prorrogadasc'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_atas_prorrogadas'],'', ['grafico_atas_prorrogadasc'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_atas_prorrogadas',
        titulo: `Atas Prorrogadas (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            if(legenda == 'Prorrogados') {
                await paginacao_filtro_grafico(`AND ( t1.prorrogacao_item_status in ('Prorrogado - Item Vigente','Empresa aceitou prorrogar o item','Item prorrogado em outra Ata') )`)
                await paginacao_agrupamento('GROUP BY t2.ata')
                // kiii
            }
            if(legenda == 'Não Prorrogados') {
                paginacao_filtro_grafico(`AND ( t1.prorrogacao_item_status not in ('Prorrogado - Item Vigente','Empresa aceitou prorrogar o item','Item prorrogado em outra Ata') )` )
                await paginacao_agrupamento('GROUP BY t2.ata')
            }
            
        } 
    })
}

async function pagina_itens_prorrogadoss_grafico_negativa(){
    let dados = await request_api({
        fluxo: 'obter_estatisticas_negativas'
    })
    dados = dados.dados
    
    let legendas = ['Prorrogado','Não Prorrogado','Negativa da Empresa', 'Negativa da PG/PADM','Sem Informação']
    let valores = [0,0,0,0,0]
    for(let c1 = 0; c1 < dados.length; c1 ++){
        let registro = dados[c1]
        let status = registro['prorrogacao_item_status']
        let quantidade = registro['quantidade']
        if(['Prorrogado - Item vigente','Empresa aceitou prorrogar o item','Item prorrogado em outra Ata'].includes(status)){
            valores[0] += quantidade
        }
        if(['Item não prorrogado','Item não prorrogado - homologado em outro pregão','Não prorrogado - item licitado','Não prorrogado- Cota ME/EPP','Reserva de COTA','Saldo zerado- ata extinta'].includes(status)){
            valores[1] += quantidade
        }
        if(['A  empresa não respondeu a prorrogação','Empresa não aceitou prorrogar esse item','Negativa de prorrogação- Empresa declinou'].includes(status)){
            valores[2] += quantidade
        }
        if(['NEGATIVA DE PRORROGAÇÃO PG/PADM'].includes(status)){
            valores[3] += quantidade
        }
        if(['','-'].includes(status)){
            valores[4] += quantidade
        }
    }
    let soma = somatorio(valores)

    elem('div',['id','grafico_negativasc'],'', ['graficos'], 'f w-40 h-100 graphics')
    
    elem('canvas',['id','grafico_negativas'],'', ['grafico_negativasc'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'grafico_negativas',
        titulo: `Situação dos Itens (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            if(legenda == 'Prorrogado') { 
                paginacao_filtro_grafico(`AND ( t1.prorrogacao_item_status in ('Prorrogado - Item Vigente','Empresa aceitou prorrogar o item','Item prorrogado em outra Ata') )` )
            }
            if(legenda == 'Não Prorrogado') {
                paginacao_filtro_grafico(`
                    AND ( t1.prorrogacao_item_status in (
                    'Item não prorrogado',
                    'Item não prorrogado - homologado em outro pregão',
                    'Não prorrogado - item licitado',
                    'Não prorrogado- Cota ME/EPP',
                    'Reserva de COTA',
                    'Saldo zerado- ata extinta'
                    ) )
                `)
            }
            if(legenda == 'Negativa da Empresa') {
                paginacao_filtro_grafico(`
                    AND ( t1.prorrogacao_item_status in (
                        'A  empresa não respondeu a prorrogação',
                        'Empresa não aceitou prorrogar esse item',
                        'Negativa de prorrogação- Empresa declinou'
                    ) )
                `)
            }
            if(legenda == 'Negativa da PG/PADM') {
                paginacao_filtro_grafico(
                    `AND ( t1.prorrogacao_item_status in (
                        'NEGATIVA DE PRORROGAÇÃO PG/PADM'
                    ) )`
                )
            }
            if(legenda == 'Sem Informação') {
                paginacao_filtro_grafico(
                    `AND ( t1.prorrogacao_item_status in (
                        '',
                        '-'
                    ) )`
                )
            }
            
        } 
    })
}

function pagina_itens_prorrogadoss_cabecalho(){
    
    criar_elemento({
        id: 'filtro_item',
        tipo: 'input',
        classes: 'f w-14 ml-1 hr-2 texto-centralizado borda-radius',
        placeholder: 'Item',
        destino: ['conteudo'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let item = document.getElementById('filtro_item').value
                paginacao_filtro_1(`AND t1.especificacao LIKE '%${item}%'`)
            }
        }
    })   
    
    criar_elemento({
        id: 'filtro_ata',
        tipo: 'input',
        classes: 'f w-14 ml-1 hr-2 texto-centralizado borda-radius',
        placeholder: 'ATA',
        destino: ['conteudo'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let ata = document.getElementById('filtro_ata').value
                paginacao_filtro_2(`AND t1.ata LIKE '%${ata}%'`)
            }
        }
    })   
    
    criar_elemento({
        id: 'filtro_licitatorio',
        tipo: 'input',
        classes: 'f w-14 ml-1 hr-2 texto-centralizado borda-radius',
        placeholder: 'Licitatório',
        destino: ['conteudo'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let licitatorio = document.getElementById('filtro_licitatorio').value
                paginacao_filtro_3(`AND t1.processo_andamento1 LIKE '%${licitatorio}%'`)
            }
        }
    })   
    
    criar_elemento({
        id: 'filtro_prorrogacao',
        tipo: 'input',
        classes: 'f w-14 ml-1 hr-2 texto-centralizado borda-radius',
        placeholder: 'Prorrogação',
        destino: ['conteudo'],
        onKeyUp: (event) =>{
            let tecla = event.key
            if(tecla == 'Enter'){
                let prorrogacao = document.getElementById('filtro_prorrogacao').value
                paginacao_filtro_4(`AND t1.prorrogacao_processo LIKE '%${prorrogacao}%'`)
            }
        }
    })    

    
    criar_elemento({
        id: 'cabecalho',
        tipo: 'div',
        classes: 'f w-98 ml-1 hr-2 bg-27548A cor-white mt-1 font-07 df-c-c scroll-y scroll-f9fafb',
        destino: ['conteudo']
    })
    
    criar_elemento({
        id: 'registros',
        tipo: 'div',
        classes: 'f w-98 ml-1 hr-40 font-07 scroll-y',
        destino: ['conteudo'],
        onScroll: () => {
            paginacao_carregar_mais_registros()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: 'GERÊNCIA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-28 h-100 df-c-c texto-centralizado',
        texto: 'ITEM',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: 'PREGÃO',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: 'ATA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: 'PROCESSO<br>(LICITATÓRIO)',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: 'PROCESSO<br>(PRORROGAÇÃO)',
        destino: ['cabecalho']
    })
    
    // Submenu ( Status das Negativas ) =============================================================================================
    
    criar_elemento({
        id: 'cabecalho_status',
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado relative',
        texto: 'STATUS',
        destino: ['cabecalho'],
        onMouseEnter: () => { 
            document.getElementById('cabecalho_status_submenu').style.display = 'block'
        },
        onMouseLeave: () => {
            document.getElementById('cabecalho_status_submenu').style.display = 'none'   
        }
    })
    
    criar_elemento({
        id: 'cabecalho_status_submenu',
        tipo: 'div',
        classes: 'w-100 hr-20 bg-9fd1e7 absolute abaixo none scroll-y-invisivel',
        destino: ['cabecalho_status']
    })
    
    let listagem_status = [
        'Item não prorrogado',
        'Empresa não aceitou prorrogar esse item',
        'A  empresa não respondeu a prorrogação',
        'Negativa de prorrogação- Empresa declinou',
        'NEGATIVA DE PRORROGAÇÃO PG/PADM',
        'Não prorrogado- Cota ME/EPP',
        'Saldo zerado- ata extinta',
        'Reserva de COTA',
        'Item não prorrogado - homologado em outro pregão',
        'Não prorrogado - item licitado',
        '-',
        'Prorrogado - Item vigente',
        'Empresa aceitou prorrogar o item',
        'Item prorrogado em outra Ata'
    ]
    
    for(let c1 = 0; c1 < listagem_status.length; c1++){
        let status = listagem_status[c1]
        criar_elemento({
            tipo: 'div',
            classes: 'f df-c-c bg-3484ac w-100 hr-2 bg-9fd1e7 pointer mt-05',
            texto: status,
            destino: ['cabecalho_status_submenu'],
            onClick: async() => {
                await paginacao_filtro_5(`AND prorrogacao_item_status = '${status}'`)   
            }
        })
    }
    
    // =============================================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: 'VIGÊNCIA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: 'QUANTIDADE<br>PRORROGADA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: 'VALOR<br>UNITÁRIO',
        destino: ['cabecalho']
    })

}

async function pagina_itens_prorrogadoss_dados(){
    
    let dados = {
        destino: 'Página de Itens',
        
        atributos: `        
            t1.id,
			t2.gerencia,
			t1.especificacao,
			t1.pregao,
			t1.ata,
            t1.prorrogacao_processo,
            t1.processo_andamento1,
            t1.prorrogacao_item_status,
            t1.item_vigencia,
            t1.quantidade AS quantidade_prorrogada,
            t1.preco AS valor_unitario
        `,
        
        base:`
        FROM itens t1
        JOIN cla_processos t2
        	ON t1.id_processo_prorrogacao = t2.id
        WHERE t1.id > 0
        `,
        
        ordenacao: `ORDER BY prorrogacao_processo ASC`
        
        ,funcao_de_inserir: pagina_itens_prorrogadoss_inserir_registro
    }
    
    // Update
    await paginacao_iniciar(dados)

    /*
    for(let c1 = 0; c1 < registros.length; c1 ++){
        let registro = registros[c1]
        pagina_itens_prorrogadoss_inserir_registro(registro,c1)
    }
    */
}

function pagina_itens_prorrogadoss_inserir_registro(registro){
    let id = registro['id']
    let gerencia = registro['gerencia']
    let item = registro['especificacao']
    let pregao = registro['pregao']
    let ata = registro['ata']
    let processo_prorrogacao = registro['prorrogacao_processo']
    let processo_licitatorio = registro['processo_andamento1']
    
    let item_status = app.utilidades.texto_maiusculo(registro['prorrogacao_item_status'])
    let item_vigencia = app.utilidades.texto_maiusculo(registro['item_vigencia'])
    let quantidade_prorrogada = registro['quantidade_prorrogada']
    let valor_unitario = registro['valor_unitario']
    
    let indice = paginacao['registros_adicionados']

    criar_elemento({
        id: `Registro${indice}`,
        tipo: 'div',
        classes: 'f w-100 bg-F1EFEC display-flex mt-02 pt-05 register',
        destino: ['registros']
    })
    
    
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: gerencia,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-28 h-100 df-c-c texto-centralizado',
        texto: item,
        destino: [`Registro${indice}`],
        onClick: () => {
            historico_adicionar_pagina( 
                () => {
                    pagina_item(id)
                }
            )
            
            pagina_item(id)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: pregao,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: ata,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado pointer',
        texto: processo_licitatorio,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(processo_licitatorio)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado pointer',
        texto: processo_prorrogacao,
        destino: [`Registro${indice}`],
        onClick: async () => {
            await processoDados(processo_prorrogacao)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: item_status,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: item_vigencia,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: quantidade_prorrogada,
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-8 h-100 df-c-c texto-centralizado',
        texto: valor_unitario,
        destino: [`Registro${indice}`]
    })
    
}

function criar_menu_mobile(){
    let cor_fundo = 'f0f0f0'
    let cor_botao = '2c3e50'
    let cor_botao_secundario = '3a9cca'
    
    criar_elemento({
        id: 'menu_mobile',
        tipo: 'div',
        classes: `absolute bg-${cor_fundo} w-100 h-100`,
        destino: ['janela']
    })
    
    criar_elemento({
        id: 'menu_mobile_menu',
        tipo: 'div',
        classes: `f bg-${cor_botao} w-100 h-8`,
        destino: ['menu_mobile']
    })
    
    criar_elemento({
         tipo: 'div',
         classes: 'fr cor-white w-20 h-100 pointer font-2 df-c-c',
         texto: '≣',
         destino: ['menu_mobile_menu'],
         onClick: () => {
            remover_elemento('menu_mobile') 
         }
     })
    
    criar_elemento({
        id: 'menu_mobile_conteudo',
        tipo: 'div',
        classes: `f bg-${cor_fundo} w-100 h-92 scroll-y-invisivel`,
        destino: ['menu_mobile']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Catálogo de Itens',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('catalogo','')
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Geral',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('geral','')
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Licitatórios',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            mostrar_submenu('licitatorios')
        }
    })
    
    criar_elemento({
        id: 'submenu_licitatorios_1',
        tipo: 'div',
        classes: `f bg-${cor_botao_secundario} cor-white hr-205 w-96 pl-2 ml-1 pointer font-102 mt-1 borda-radius none`,
        texto: 'Geral',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('licitatorios','')
        }
    })
    
    criar_elemento({
        id: 'submenu_licitatorios_2',
        tipo: 'div',
        classes: `f bg-${cor_botao_secundario} cor-white hr-205 w-96 pl-2 ml-1 pointer font-102 mt-1 borda-radius none`,
        texto: 'Atrasados',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('atrasados','licitatorios')
        }
    })
    
    criar_elemento({
        id: 'submenu_licitatorios_3',
        tipo: 'div',
        classes: `f bg-${cor_botao_secundario} cor-white hr-205 w-96 pl-2 ml-1 pointer font-102 mt-1 borda-radius none`,
        texto: 'Finalizados',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('finalizados','licitatorios')
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Prorrogações',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            mostrar_submenu('prorrogacoes')
        }
    })
    
    criar_elemento({
        id: 'submenu_prorrogacoes_1',
        tipo: 'div',
        classes: `f bg-${cor_botao_secundario} cor-white hr-205 w-96 pl-2 ml-1 pointer font-102 mt-1 borda-radius none`,
        texto: 'Geral',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('prorrogacao','')
        }
    })
    
    criar_elemento({
        id: 'submenu_prorrogacoes_2',
        tipo: 'div',
        classes: `f bg-${cor_botao_secundario} cor-white hr-205 w-96 pl-2 ml-1 pointer font-102 mt-1 borda-radius none`,
        texto: 'Atrasados',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('atrasados','prorrogacao')
        }
    })
    
    criar_elemento({
        id: 'submenu_prorrogacoes_3',
        tipo: 'div',
        classes: `f bg-${cor_botao_secundario} cor-white hr-205 w-96 pl-2 ml-1 pointer font-102 mt-1 borda-radius none`,
        texto: 'Finalizados',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('finalizados','prorrogacao')
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Contratações',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('contratacoes','')
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Individual',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('individual','')
        }
    })

    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Etapas',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('etapas','')
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Registros',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            remover_elemento('menu_mobile')
            mudarConteudo('registros','')
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Backup ( Alerta )',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            backup_alerta()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Atualizar Planilhas',
        destino: ['menu_mobile_conteudo'],
        onClick: async () => {
            atualizar_planilhas_main()
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f bg-${cor_botao} cor-white hr-205 w-96 pl-2 ml-1 df-c-e pointer font-102 mt-1 borda-radius`,
        texto: 'Sair',
        destino: ['menu_mobile_conteudo'],
        onClick: () => {
            atualizar_pagina()
        }
    })
    
}



function mostrar_submenu(elemento){
    if(elemento == 'licitatorios'){
        document.getElementById('submenu_licitatorios_1').style.display = 'flex'
        document.getElementById('submenu_licitatorios_2').style.display = 'flex'
        document.getElementById('submenu_licitatorios_3').style.display = 'flex'
    }
    if(elemento == 'prorrogacoes'){
        document.getElementById('submenu_prorrogacoes_1').style.display = 'flex'
        document.getElementById('submenu_prorrogacoes_2').style.display = 'flex'
        document.getElementById('submenu_prorrogacoes_3').style.display = 'flex'
    }
}

async function planilha_geral(){
    
    let cabecalho = [
        'TIPO',
        'PCA',
        'GERÊNCIA',
        'PROCESSO',
        'OBJETO',
        'ETAPA',
        'DESCRITIVO ETAPA',
        'TEMPO ESTIMADO',
        'TEMPO DECORRIDO',
        'CARGA',
        'DESDE',
        'ITENS NO MAPA',
        'TOTAL ESTIMADO',
        'TEMPO RESTANTE PARA CONCLUSÃO',
        'ANO DE CONCLUSÃO',
        'PRORROGAÇÃO'
    ]
     
    let dados = []
    
    let consulta = paginacao_ultima_consulta()
        consulta = consulta.split('LIMIT')[0]
    
    let registros = await database('select', consulta)
    
    for(let c1 = 0; c1 < registros.length; c1++){
        let atributos = []
        let registro = registros[c1]
        atributos.push(sistema_tipo(registro['sistema']))
        atributos.push(registro['pca'])
        atributos.push(registro['gerencia'])
        atributos.push(registro['numero'])
        atributos.push(registro['objeto'])
        atributos.push(registro['etapa_atual'])
        atributos.push(registro['descricao_da_etapa'])
        atributos.push(registro['tempo_estimado'])
        atributos.push(registro['tempo_decorrido'])
        atributos.push(registro['carga'])
        atributos.push(converter_data_database_para_normal(registro['ultima_movimentacao']))
        atributos.push(registro['quantidade_itens_mapa'])
        atributos.push(registro['valor_total_estimado'])
        atributos.push(registro['tempo_restante'])
        atributos.push(registro['processo_prorrogacao'])

        let ano_de_conclusao = ''
        let primeira_homologacao2 = registro['primeira_homologacao2']
        if(['undefined','','0000-00-00',null].includes(primeira_homologacao2) == false){
            ano_de_conclusao = primeira_homologacao2.split('-')[0]
        }
        atributos.push(ano_de_conclusao)
        
        dados.push(atributos)
    }

    gerar_planilha('SIMP','Registros',cabecalho,dados,15)
}

function inserir_cargas(){
  for (let c1 = 0; c1 < lista_de_cargas.length; c1++) {
    elem('option', ['class',''], lista_de_cargas[c1], ['carga_select_pesquisa'], 'bg-3484ac cor-white');
    elem('option', ['class',''], lista_de_cargas[c1], ['container_cargas'], 'carga_opcao bg-F1EFEC w-97 ml-1 pd-1 hr-2 df-c-e mt-02 pointer');
    
    document.getElementsByClassName('carga_opcao')[c1].addEventListener('click', function() {
      document.getElementById('carga_select_pesquisa').value = lista_de_cargas[c1];
      document.getElementById('carga_input_pesquisa').value = ''
      ocultar_cargas_geral()
      filtrar_cargas_geral()
    });
  }
}

function ocultar_cargas_geral(){
 for(c1 = 0; c1 < lista_de_cargas.length; c1++){
  document.getElementsByClassName('carga_opcao')[c1].style.display = 'none'
 }
}

function pesquisar_cargas(){
    var pesquisa = app.utilidades.texto_maiusculo(document.getElementById('carga_input_pesquisa').value)
    ocultar_cargas_geral()
    for(c1 = 0; c1 < lista_de_cargas.length; c1++){
        if(lista_de_cargas[c1].includes(pesquisa) && pesquisa != ''){
            document.getElementsByClassName('carga_opcao')[c1].style.display = 'flex'
        }
    }
}

function filtrar_cargas_geral(){
    let setor = document.getElementById('carga_select_pesquisa').value
    
    if(['geral','licitatorios','prorrogacao'].includes(pagina_selecionada) == true){ 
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
    } 

    if(pagina_selecionada == 'contratacoes'){ visao_dispensa_pesquisar() }  // OK
    if(pagina_selecionada == 'etapas'){ visao_etapas_pesquisar() } // OK
    if(pagina_selecionada == 'atrasados'){ pagina_atrasados_pesquisar() }
}

function get_cores_gerencias(){
    return ['#40b4e6','#27548A','#7965C1','#FB9E3A','#46A4A5']
}

function get_cores_cargas(){
    return ['#CF0F47','#FF9898','#40b4e6','#27548A','#FB9E3A','#46A4A5','#7965C1','#FFD586']
}

function get_cores_pca(){
    return ['#205781','#4F959D','#98D2C0','#222831','#3D90D7','yellow','orange','gray', 'purple']
}

function get_cores_atraso(){
    return ['#CF0F47','#FF9898']
}

function sistema_tipo(tipo){
    if(tipo == 'S'){
     tipo = 'Licitatório'
    }
    if(tipo == '2'){
     tipo = 'Dispensa'
    }
    if(tipo == '3'){
     tipo = 'Inexigibilidade'
    }
    if(tipo == 'N'){
     tipo = 'Prorrogação'
    }
    if(tipo == 'E'){
     tipo = 'Emergencial'
    }
    if(tipo == 'ADESÃO'){
     tipo = 'ADESÃO'
    }
    return tipo
}

function consultar_registros_mostrados(processos){
 registros_mostrados = []
 
 for(let c1 in processos){
  var registro = processos[c1]
  var numero = registro['numero']
  registros_mostrados.push(numero)
 }

}

function pagina_geral_grafico_gerencia(){
    const dataY = [
        parseInt(resultados_sql[0]['andamento']),
        parseInt(resultados_sql[0]['finalizados'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_gerenciac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_gerencia'],'', ['grafico_gerenciac'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_gerencia',
        titulo: `Processos ${setor_logado} (${soma})`,
        legendas: ['Em Andamento','Finalizados'],
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: (indice, legenda,valor) => {
            if(legenda == 'Em Andamento') {
                paginacao_filtro_grafico(`AND finalizado = 'N' and gerencia = '${setor_logado}'`)
            }
            if(legenda == 'Finalizados') {
                paginacao_filtro_grafico(`AND finalizado = 'S' and gerencia = '${setor_logado}'`)
            }
        } 
    })
}

function pagina_geral_grafico_carga_gerencial(){
    const dataY = [
        parseInt(resultados_sql[0]['andamento']),
        parseInt(resultados_sql[0]['finalizados'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_gerenciac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_gerencia'],'', ['grafico_gerenciac'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_gerencia',
        titulo: `Processos ${setor_logado} (${soma})`,
        legendas: ['Em Andamento','Finalizados'],
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: (indice, legenda,valor) => {
            if(legenda == 'Em Andamento') {
                paginacao_filtro_grafico(`AND finalizado = 'N' and carga = '${carga_logado[setor_logado]}'`)
            }
            if(legenda == 'Finalizados') {
                paginacao_filtro_grafico(`AND finalizado = 'S' and carga = '${carga_logado[setor_logado]}'`)
            }
        } 
    })
}

function pagina_geral_grafico_carga(){
    const dataY = [ parseInt(resultados_sql[0]['processos_na_gerencia']) ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_cargac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_carga'],'', ['grafico_cargac'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'grafico_carga',
        titulo: `Processos na Gerência (${soma})`,
        legendas: [setor_logado],
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            let setor = carga_logado[legenda]
            await paginacao_filtro_grafico(`AND finalizado = 'N' and carga = '${setor}'`)
        } 
    })
}

function pagina_geral_grafico_andamento(){
    const dataY = [
        parseInt(resultados_sql[0]['andamento_gam']),
        parseInt(resultados_sql[0]['andamento_gamc']),
        parseInt(resultados_sql[0]['andamento_gamj']),
        parseInt(resultados_sql[0]['andamento_gamp']),
        parseInt(resultados_sql[0]['andamento_gas'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_andamento_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_andamento'],'', ['pagina_geral_grafico_andamento_container'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'pagina_geral_grafico_andamento',
        titulo: `Processos em Andamento (${soma})`,
        legendas: gerenciasX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            await paginacao_filtro_grafico(`AND finalizado = 'N' and gerencia = '${legenda}'`)
        } 
    })
}

function pagina_geral_grafico_cargas(){
    const dataY = [
        parseInt(resultados_sql[0]['carga_cla']),
        parseInt(resultados_sql[0]['carga_ca']),
        parseInt(resultados_sql[0]['carga_gam']),
        parseInt(resultados_sql[0]['carga_gamc']),
        parseInt(resultados_sql[0]['carga_gamp']),
        parseInt(resultados_sql[0]['carga_gas']),
        parseInt(resultados_sql[0]['carga_gamj']),
        parseInt(resultados_sql[0]['carga_gl'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_cargas_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_cargas'],'', ['pagina_geral_grafico_cargas_container'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'pagina_geral_grafico_cargas',
        titulo: `Processos nas Gerências (${soma})`,
        legendas: cargasX,
        orientacao: 'y',
        valores: dataY,
        cores: get_cores_cargas(),
        onClick: async (indice, legenda,valor) => {
            await paginacao_filtro_grafico(`AND finalizado = 'N' and carga = '${legenda}'`)
        } 
    })
}

function pagina_geral_grafico_finalizados(){
    const dataY = [
        parseInt(resultados_sql[0]['finalizado_gam']),
        parseInt(resultados_sql[0]['finalizado_gamc']),
        parseInt(resultados_sql[0]['finalizado_gamj']),
        parseInt(resultados_sql[0]['finalizado_gamp']),
        parseInt(resultados_sql[0]['finalizado_gas'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_finalizados_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_finalizados'],'', ['pagina_geral_grafico_finalizados_container'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'pagina_geral_grafico_finalizados',
        titulo: `Processos Finalizados (${soma})`,
        legendas: gerenciasX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            await paginacao_filtro_grafico(`AND finalizado = 'S' and gerencia = '${legenda}'`)
        } 
    })
}

function pagina_geral_grafico_pca(){
    
    let grupos = []
    let serie1 = []
    let serie2 = []
    let serie3 = []
    
    if(resultados_sql[0]['pca2027_andamento'] != 0 || resultados_sql[0]['pca2026_andamento'] != 0 || resultados_sql[0]['pca2025_andamento'] != 0){
        grupos.push('Em Andamento')
        serie1.push(resultados_sql[0]['pca2027_andamento'])
        serie2.push(resultados_sql[0]['pca2026_andamento'])
        serie3.push(resultados_sql[0]['pca2025_andamento'])
    }
    
    if(resultados_sql[0]['pca2025_concluido_parcialmente'] != 0 || resultados_sql[0]['pca2026_concluido_parcialmente'] != 0 || resultados_sql[0]['pca2027_concluido_parcialmente'] != 0 ){
        grupos.push('Concluído Parcialmente')
        serie1.push(resultados_sql[0]['pca2027_concluido_parcialmente'])
        serie2.push(resultados_sql[0]['pca2026_concluido_parcialmente'])
        serie3.push(resultados_sql[0]['pca2025_concluido_parcialmente'])
    }
    
    if(resultados_sql[0]['pca2025_concluido_total'] != 0 || resultados_sql[0]['pca2026_concluido_total'] != 0 || resultados_sql[0]['pca2027_concluido_total'] != 0 ){
        grupos.push('Concluído Total')
        serie1.push(resultados_sql[0]['pca2027_concluido_total'])
        serie2.push(resultados_sql[0]['pca2026_concluido_total'])
        serie3.push(resultados_sql[0]['pca2025_concluido_total'])
    }
    
    if(resultados_sql[0]['pca2025_arquivado'] != 0 || resultados_sql[0]['pca2026_arquivado'] != 0 || resultados_sql[0]['pca2027_arquivado'] != 0 ){
        grupos.push('Arquivado')
        serie1.push(resultados_sql[0]['pca2027_arquivado'])
        serie2.push(resultados_sql[0]['pca2026_arquivado'])
        serie3.push(resultados_sql[0]['pca2025_arquivado'])
    }
    
    if(resultados_sql[0]['pca2025_sobrestado'] != 0 || resultados_sql[0]['pca2026_sobrestado'] != 0 || resultados_sql[0]['pca2027_sobrestado'] != 0 ){
        grupos.push('Sobrestado')
        serie1.push(resultados_sql[0]['pca2027_sobrestado'])
        serie2.push(resultados_sql[0]['pca2026_sobrestado'])
        serie3.push(resultados_sql[0]['pca2025_sobrestado'])
    }
    
    serie1 = converter_lista_para_numeros_inteiros(serie1)
    serie2 = converter_lista_para_numeros_inteiros(serie2)
    serie3 = converter_lista_para_numeros_inteiros(serie3)
    let soma = somatorio(serie1) + somatorio(serie2) + somatorio(serie3)
    
    elem('div',['id','grafico_pcac'],'', ['graficos'], 'f w-30 h-100 graphics')
    
    elem('canvas',['id','grafico_pca'],'', ['grafico_pcac'], 'f w-100 h-100')
    
    grafico_grupo_barras({
        id: 'grafico_pca',
        titulo: `Processos no PCA (${soma})`,
        grupos: grupos,
        tamanho_minimo: 30,
    
        series: [
            { nome: '2027', valores: serie1, cor: '#123458' },
            { nome: '2026', valores: serie2, cor: '#3a9cca' },
            { nome: '2025', valores: serie3, cor: '#046d6c' }
        ],
    
        onClick: async (grupo, legenda, valor) => {
            await paginacao_filtro_grafico(`AND status_processo = '${grupo}' AND pca = ${legenda}`);
        }
    })
    
}

function pagina_geral_grafico_pca2025(){
    const dataY = [
        parseInt(resultados_sql[0]['pca2025_andamento']),
        parseInt(resultados_sql[0]['pca2025_concluido']),
        parseInt(resultados_sql[0]['pca2025_concluido_parcialmente']),
        parseInt(resultados_sql[0]['pca2025_arquivado']),
        parseInt(resultados_sql[0]['pca2025_suspenso']),
        parseInt(resultados_sql[0]['pca2025_cancelado']),
        parseInt(resultados_sql[0]['pca2025_sobrestado'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_pca2025_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_pca2025'],'', ['pagina_geral_grafico_pca2025_container'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'pagina_geral_grafico_pca2025',
        titulo: `PCA 2025 (${soma})`,
        orientacao: 'x',
        legendas: pcaX,
        valores: dataY,
        cores: get_cores_pca(),
        onClick: async (indice, legenda,valor) => {
            let tipo = 'PCA 2025'
            tipo = tipo.replace('PCA ', '')
            if(elemento == 'Em andamento'){
                paginacao_filtro_grafico(`AND finalizado = 'N' AND pca = '${tipo}'`)
            }
            if(elemento != 'Em andamento'){
                paginacao_filtro_grafico(`AND finalizado = 'S' AND pca = '${tipo}' AND etapa_atual = '${legenda}'`)
            }
        }
    }) 
}

function pagina_geral_grafico_pca2026(){
    const dataY = [
        parseInt(resultados_sql[0]['pca2026_andamento']),
        parseInt(resultados_sql[0]['pca2026_concluido']),
        parseInt(resultados_sql[0]['pca2026_concluido_parcialmente']),
        parseInt(resultados_sql[0]['pca2026_arquivado']),
        parseInt(resultados_sql[0]['pca2026_suspenso']),
        parseInt(resultados_sql[0]['pca2026_cancelado']),
        parseInt(resultados_sql[0]['pca2026_sobrestado'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_pca2026_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_pca2026'],'', ['pagina_geral_grafico_pca2026_container'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'pagina_geral_grafico_pca2026',
        titulo: `PCA 2026 (${soma})`,
        orientacao: 'x',
        legendas: pcaX,
        valores: dataY,
        cores: get_cores_pca(),
        onClick: async (indice, legenda,valor) => {
            let tipo = 'PCA 2026'
            tipo = tipo.replace('PCA ', '')
            if(elemento == 'Em andamento'){
                paginacao_filtro_grafico(`AND finalizado = 'N' AND pca = '${tipo}'`)
            }
            if(elemento != 'Em andamento'){
                paginacao_filtro_grafico(`AND finalizado = 'S' AND pca = '${tipo}' AND etapa_atual = '${legenda}'`)
            }
        }
    }) 
}

function somatorio(lista){
 soma = 0
 for(c1 = 0; c1 < lista.length; c1 ++){
  soma += lista[c1]
 }
 return soma
}

function converter_lista_para_numeros_inteiros(lista){
 for(c1 = 0; c1 < lista.length; c1 ++){
  lista[c1] = parseInt(lista[c1])
 }
 return lista
}

async function atualizar_etapa_tempo_anterior(){
    let processos = await database('select','numero, etapa_atual, sistema FROM cla_processos ORDER BY sistema DESC, gerencia ASC, numero ASC')
    
    let prazos = await database('select', 'etapa, prazo_fluxo_geral, prazo_fluxo_prorrogacao FROM cla_fluxo')
    let prazos_json = {}
    for(let c1 = 0; c1 < prazos.length; c1 ++){
        let registro = prazos[c1]
        let etapa = registro['etapa']
        let prazo_fluxo_geral = registro['prazo_fluxo_geral']
        let prazo_fluxo_prorrogacao = registro['prazo_fluxo_prorrogacao']
        prazos_json[etapa] = {
            'S': prazo_fluxo_geral, 
            'N': prazo_fluxo_prorrogacao 
        }
    }
    
    let etapas = await database('select', 'key_processo, key_etapa, DATEDIFF(COALESCE(data_fim, CURRENT_DATE),data_inicio) AS dias FROM cla_processo_etapas ORDER BY data_inicio DESC')
    let etapas_json = {}
    for(let c1 = 0; c1 < etapas.length; c1 ++){
        let registro = etapas[c1]
        let processo = registro['key_processo']
        let etapa = registro['key_etapa']
        let dias = registro['dias']
        
        if (!etapas_json[processo]) {
            etapas_json[processo] = {}
        }

        if (!etapas_json[processo][etapa]) {
            etapas_json[processo][etapa] = []
        }

        etapas_json[processo][etapa].push(dias)
    }
    for(let chave in etapas_json){
        let registro = etapas_json[chave]
    
        for (let etapa in registro) {
            let diasArray = registro[etapa]
    
            if (diasArray.length === 1) {
                // Se o array tem apenas 1 elemento, seta como 0
                diasArray[0] = 0
            } else {
                // Caso contrário, exclui o primeiro elemento e calcula o somatório
                diasArray.shift()  // Exclui o primeiro valor do array
                let somaDias = diasArray.reduce((acc, dias) => acc + dias, 0)  // Soma os valores restantes
                registro[etapa] = [somaDias]  // Atualiza a etapa com o somatório
            }
        }
    }

    // Zera os prazos
    await database('update',`cla_processos SET etapa_tempo_anterior = 0`)

    for(let c1 = 0; c1 < processos.length; c1 ++){
        let registro = processos[c1]
        let numero = registro['numero']
        let etapa_atual = registro['etapa_atual']
 
        if (etapas_json[numero] && etapas_json[numero][etapa_atual]) {
            let etapa_tempo_anterior = etapas_json[numero][etapa_atual][0]
            if(etapa_tempo_anterior){
                await database('update',`cla_processos SET etapa_tempo_anterior = ${etapa_tempo_anterior} WHERE numero = '${numero}'`)
            }
        }
    }
}

function pagina_licitatorios_inserir_processo(registr){
    let registro = registr
    let indice = paginacao['registros_adicionados']
    let pca = app.utilidades.texto_maiusculo( registro['pca'] )
    let gerencia = app.utilidades.texto_maiusculo( registro['gerencia'] )
    let carga = app.utilidades.texto_maiusculo( registro['carga'] )
    let numero = app.utilidades.texto_maiusculo( registro['numero'] )
    let etapa = app.utilidades.texto_maiusculo( registro['etapa_atual'] )
    let tempo_decorrido = registro['tempo_decorrido']
    let tempo_estimado = registro['tempo_estimado']
    let tipo = app.utilidades.texto_maiusculo( sistema_tipo( registro['sistema'] ) )
    let objeto = app.utilidades.texto_maiusculo( registro['objeto'] )
    let ultima_movimentacao = registro['ultima_movimentacao']
        ultima_movimentacao = converter_data_database_para_normal(ultima_movimentacao)
    let tempo_restante = registro['tempo_restante']
    let finalizado = registro['finalizado']
    if(finalizado == 'S'){
        tempo_restante = 'FINALIZADO'
    }

    let descricao_da_etapa = app.utilidades.texto_maiusculo(registro['descricao_da_etapa'])
    
    let ano_de_conclusao = ''
    let primeira_homologacao2 = registro['primeira_homologacao2']
    if(['undefined','','0000-00-00',null].includes(primeira_homologacao2) == false){
        ano_de_conclusao = primeira_homologacao2.split('-')[0]
    }
    // aqui
    
    criar_elemento({
        id: `Registro${indice}`,
        tipo: 'div',
        classes: `visao_geral_registro register df align-items-center f bg-F1EFEC w-100 font-07 mt-02 texto-centralizado pt-05`,
        destino: ['registros']
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'TIPO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-8 pointer atributo_valor`,
        texto: tipo,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'PCA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-5 pointer atributo_valor`,
        texto: pca,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'GERÊNCIA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-8 pointer atributo_valor`,
        texto: gerencia,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    
    criar_elemento({
        id: `Copy${indice}`,
        tipo: 'div',
        classes: 'visao_geral_copy_container f bg-F1EFEC w-1 h-100 texto-centralizado pointer',
        destino: [`Registro${indice}`],
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `visao_geral_copy f w-75 hr-1 pointer`,
        destino: [`Copy${indice}`],
        imagem:['imagens/copy','png'],
        onClick: () => {
            copiar(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'PROCESSO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-9 h-100 pointer atributo_valor`,
        texto: numero,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })

    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'OBJETO',
        destino: [`Registro${indice}`]
    })

    criar_elemento({
        tipo: 'div',
        classes: `f w-13 h-100 pointer atributo_valor`,
        texto: objeto,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })   
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'ETAPA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-8 h-100 pointer atributo_valor`,
        texto: etapa,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'DESCRIÇÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-10 h-100 pointer atributo_valor`,
        texto: descricao_da_etapa,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'TEMPO ESTIMADO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-5 h-100 pointer atributo_valor`,
        texto: tempo_estimado,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'TEMPO DECORRIDO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-5 h-100 pointer atributo_valor`,
        texto: tempo_decorrido,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'CARGA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-10 h-100 pointer atributo_valor`,
        texto: carga,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'ÚLTIMA MOVIMENTAÇÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-5 h-100 pointer atributo_valor`,
        texto: ultima_movimentacao,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'TEMPO RESTANTE',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-7 h-100 pointer atributo_valor`,
        texto: tempo_restante,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-5 h-100 pointer atributo_valor`,
        texto: ano_de_conclusao,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })   
}

async function get_itens_sem_id(){
    let dados = await database('select',`
            gerencia, 
            count(*) as quantidade
        from itens
        where id_sistema = ''
        group by gerencia
    `)
}

async function numerar_itens_sem_id(quantidade){
    get_itens_sem_id()
    
    let maximo = await database('select',`max(id_sistema) AS maximo from itens`)
    maximo = maximo[0]['maximo']
    let resultado = ''
    for(let c1 = 0 ; c1 < quantidade; c1++){
        resultado += `${maximo + c1 + 1}\n`
    }
}

function pagina_prorrogacao_inserir_processo(registr){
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
    if(finalizado == 'S'){
        tempo_restante = 'FINALIZADO'
    }

    let descricao_da_etapa = app.utilidades.texto_maiusculo(registro['descricao_da_etapa'])
    
    let ano_de_conclusao = ''
    let primeira_homologacao2 = registro['primeira_homologacao2']
    if(['undefined','','0000-00-00',null].includes(primeira_homologacao2) == false){
        ano_de_conclusao = primeira_homologacao2.split('-')[0]
    }
    // aqui
    
    criar_elemento({
        id: `Registro${indice}`,
        tipo: 'div',
        classes: `visao_geral_registro register df align-items-center f bg-F1EFEC w-100 font-07 mt-02 texto-centralizado pt-05`,
        destino: ['registros']
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'TIPO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-8 pointer atributo_valor`,
        texto: tipo,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'GERÊNCIA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-8 pointer atributo_valor`,
        texto: gerencia,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    criar_elemento({
        id: `Copy${indice}`,
        tipo: 'div',
        classes: 'visao_geral_copy_container f bg-F1EFEC w-1 h-100 texto-centralizado pointer}',
        destino: [`Registro${indice}`],
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `visao_geral_copy f w-75 hr-1 pointer`,
        destino: [`Copy${indice}`],
        imagem:['imagens/copy','png'],
        onClick: () => {
            copiar(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'PROCESSO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-9 h-100 pointer atributo_valor`,
        texto: numero,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    objeto = limitar_texto(objeto,155)
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'OBJETO',
        destino: [`Registro${indice}`]
    })

    criar_elemento({
        tipo: 'div',
        classes: `f w-18 h-100 pointer atributo_valor`,
        texto: objeto,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })   
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'ETAPA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-8 h-100 pointer atributo_valor`,
        texto: etapa,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'DESCRIÇÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-10 h-100 pointer atributo_valor`,
        texto: descricao_da_etapa,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'TEMPO ESTIMADO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-5 h-100 pointer atributo_valor`,
        texto: tempo_estimado,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'TEMPO DECORRIDO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-5 h-100 pointer atributo_valor`,
        texto: tempo_decorrido,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'CARGA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-10 h-100 pointer atributo_valor`,
        texto: carga,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'ÚLTIMA MOVIMENTAÇÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-5 h-100 pointer atributo_valor`,
        texto: ultima_movimentacao,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'TEMPO RESTANTE',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-7 h-100 pointer atributo_valor`,
        texto: tempo_restante,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f w-5 h-100 pointer atributo_valor df-c-c`,
        texto: ano_de_conclusao,
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    }) 
}

function ocultar_processos_geral(){
 let quantidade = 0
 for(let c1 in processosTot){
    document.getElementsByClassName('visao_geral_registro')[c1].style.display = 'none'
 }
 document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSO</b>`
}

function visao_geral_mostrar_processos(indice){
    document.getElementsByClassName('visao_geral_registro')[indice].style.display = 'flex'
}

async function mostrar_alteracao(atributo){
    let processo = document.getElementById('name').innerHTML
    let registro = await database(`select`,`usuario, dataa, hora FROM cla_processo_modificacoes WHERE key_processo = '${processo}' AND atributo_nome = '${atributo}' ORDER BY id DESC`)
    if(registro != ''){
        registro = registro[0]
        let mensagem_final = `${atributo}\n\n`
            mensagem_final += `• Usuário = ${registro['usuario']}\n`
            mensagem_final += `• Data = ${converter_data_database_para_normal(registro['dataa'])}\n`
            mensagem_final += `• Hora = ${registro['hora'].slice(0,5)}\n`
        alert(mensagem_final)   
    }
}


async function mostrar_itens_do_processo(processo, gerencia){
    let dados = {}
    
    let tipo = item_processo_tipo
    let finalizado = item_processo_finalizado
    
    if(tipo == 'N'){
        dados = {
            
            destino: `Página de Itens do Processo`,
            
            atributos: `        
                id,
                codigo_sigma,
                gerencia,
                especificacao,
                pregao,
                ata,
                processo,
                processo_andamento1,
                processo_andamento2,
                prorrogacao_processo,
                prorrogacao_item_status,
                item_vigencia,
                ata_termino,
                quantidade,
                quantidade_tr2,
                preco,
                empresa
            `,
            
            base:`
                FROM itens
                WHERE gerencia = '${gerencia}' 
                AND prorrogacao_processo = '${processo}'
            `,
            
            ordenacao: ``,
            
            funcao_de_inserir: inserir_registro_item_do_processo
        }
    }
    
    if(tipo == 'S'){
        dados = {
            
            destino: `Página de Itens do Processo`,
            
            atributos: `        
                id,
                codigo_sigma,
                gerencia,
                especificacao,
                pregao,
                ata,
                processo_andamento1,
                processo_andamento2,
                prorrogacao_processo,
                prorrogacao_item_status,
                item_vigencia,
                ata_termino,
                quantidade,
                quantidade_tr2,
                preco,
                empresa,
                processo
            `,
            
            base:`
                FROM itens
                WHERE gerencia = '${gerencia}' 
                AND ( 
                    processo LIKE '%${processo}%'
                    OR processo_andamento1 LIKE '%${processo}%'
                    OR processo_andamento2 LIKE '%${processo}%'   
                    OR processo_andamento3 LIKE '%${processo}%'  
                    OR processo_pca_2026 LIKE '%${processo}%' 
                )
                
            `,
            
            ordenacao: ``,
            
            funcao_de_inserir: inserir_registro_item_do_processo
        }
    }
    
    if(dados != []){
        criar_conteudo()
        
        let complemento = ''
        if(item_processo_tipo == 'S' && item_processo_finalizado == 'S'){
            complemento = '(Finalizado)'    
        }
        if(item_processo_tipo == 'S' && item_processo_finalizado == 'N'){
            complemento = '(Andamento)'    
        }
        if(item_processo_tipo == 'N'){
            complemento = '(Prorrogação)'    
        }
        
        let nome = `Itens do Processo ${item_processo_numero} ${complemento}`
        
        criar_elemento({
            tipo: 'div',
            classes: 'f df-c-c w-100 hr-2 texto-centralizado negrito',
            texto: nome,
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
            classes: 'f df-c-c w-98 ml-1 hr-2 texto-centralizado',
            destino: ['conteudo']
        })
        
        criar_filtros_item_individual()
        
        itens_do_processo_cabecalho(tipo,finalizado)

        criar_elemento({
            id: 'registros',
            tipo: 'div',
            classes: 'f w-98 ml-1 hr-35 font-07 scroll-y-invisivel',
            destino: ['conteudo']
        })
        
        await paginacao_iniciar(dados)
        
        // heii
        // await itens_do_processo_mostrar(itens,dados)
    }
}

function criar_filtros_item_individual(){
    criar_elemento({
        id: 'pesquisa_codigo',
        tipo: 'input',
        classes: 'f w-20 h-100 borda-gray borda-radius texto-centralizado filtross',
        placeholder: 'Código Sigma',
        destino: ['filtros'],
        onFiltro: async() => {
            let elemento = document.getElementById('pesquisa_codigo').value
            if(elemento == ''){
                await paginacao_filtro_1('') 
            }
            if(elemento != ''){
                await paginacao_filtro_1(`AND codigo_sigma LIKE '%${elemento}%'`) 
            }
        }
    })
    
    criar_elemento({
        id: 'pesquisa_especificacao',
        tipo: 'input',
        classes: 'f w-20 h-100 borda-gray borda-radius texto-centralizado filtross',
        placeholder: 'Especificação',
        destino: ['filtros'],
        onFiltro: async() => {
            let elemento = document.getElementById('pesquisa_especificacao').value
            if(elemento == ''){
                await paginacao_filtro_2('') 
            }
            if(elemento != ''){
                await paginacao_filtro_2(`AND especificacao LIKE '%${elemento}%'`) 
            }
        }
    })
    
    criar_elemento({
        id: 'pesquisa_ata',
        tipo: 'input',
        classes: 'f w-20 h-100 borda-gray borda-radius texto-centralizado filtross',
        placeholder: 'ATA',
        destino: ['filtros'],
        onFiltro: async() => {
            let elemento = document.getElementById('pesquisa_ata').value
            if(elemento == ''){
                await paginacao_filtro_3('') 
            }
            if(elemento != ''){
                await paginacao_filtro_3(`AND ata LIKE '%${elemento}%'`) 
            }
        }
    })
    
    criar_elemento({
        id: 'pesquisa_pregao',
        tipo: 'input',
        classes: 'f w-20 h-100 borda-gray borda-radius texto-centralizado filtross',
        placeholder: 'Pregão',
        destino: ['filtros'],
        onFiltro: async() => {
            let elemento = document.getElementById('pesquisa_pregao').value
            if(elemento == ''){
                await paginacao_filtro_4('') 
            }
            if(elemento != ''){
                await paginacao_filtro_4(`AND pregao LIKE '%${elemento}%'`) 
            }
        }
    })
    
    criar_elemento({
        id: 'pdf',
        tipo: 'div',
        classes: 'f display-flex bg-3484ac cor-white w-20 h-100 texto-centralizado borda-radius pointer',
        texto: 'Gerar PDF',
        destino: ['filtros'],
        onClick: async () => {
            print()
        }
    })
}

function inserir_registro_item_do_processo(registro){
    let indice = paginacao['registros_adicionados']
    let indices_item = [0,1,2,3,8,9,10,11]
    let indices_processo = [4,5,6,7]
    let id = registro['id']
    
    let atributos = []
    if(item_processo_tipo == 'S' && item_processo_finalizado == 'S'){
        atributos = [
            registro['gerencia'],
            registro['codigo_sigma'],
            registro['especificacao'],
            registro['pregao'],
            registro['ata'],
    
            item_processo_numero,
            app.utilidades.texto_maiusculo(item_processo_etapa),
            registro['processo_andamento1'],
            registro['prorrogacao_processo'],
            
            converter_data_database_para_normal(registro['ata_termino']),
            registro['quantidade'],
            registro['preco'],
            app.utilidades.texto_maiusculo(registro['empresa'])
        ]
    }
    
    if(item_processo_tipo == 'S' && item_processo_finalizado == 'N'){
        atributos = [
            registro['gerencia'],
            registro['codigo_sigma'],
            registro['especificacao'],
            '',
            '',
    
            registro['processo'],
            item_processo_numero,
            app.utilidades.texto_maiusculo(item_processo_etapa),
            registro['prorrogacao_processo'],
            
            '',
            '',
            '',
            ''
        ]
    }
    if(item_processo_tipo == 'N'){
        atributos = [
            registro['gerencia'],
            registro['codigo_sigma'],
            registro['especificacao'],
            registro['pregao'],
            registro['ata'],
    
            registro['processo'],
            registro['processo_andamento1'],
            item_processo_numero,
            registro['prorrogacao_item_status'],
            
            converter_data_database_para_normal(registro['ata_termino']),
            registro['quantidade'],
            registro['preco'],
            app.utilidades.texto_maiusculo(registro['empresa'])
        ]
    }

    criar_elemento({
        id: `Registro${indice}`,
        tipo: 'div',
        classes: 'register f bg-F1EFEC w-100 mt-02 font-07 pt-05 d-flex ai-center texto-centralizado',
        destino: ['registros']
    })
    
    for (let c1 = 0; c1 < atributos.length; c1++) {
        let atributo = atributos[c1];
    
        let onClick = null; // padrão sem ação
    
        if (indices_item.includes(c1)) {
            onClick = async () => {
                historico_adicionar_pagina( 
                    () => {
                        pagina_item(id) 
                    }
                )
                historico_pagina_atual()
            }
        } else if (indices_processo.includes(c1)) {
            onClick = async () => {
                processoDados(atributo) 
            }
        }
    
        criar_elemento({
            tipo: 'div',
            classes: 'f w-10 pointer',
            texto: atributo,
            onClick: onClick,
            destino: [`Registro${indice}`]
        });
    }

}

async function mostrar_historico_usuarios(){
    let processo = document.getElementById('name').innerHTML
    let registros = await database( 'select', `
       nome, 
       dataa
    FROM cla_processo_usuarios
    where key_processo = '${processo}' 
    order by 
    	dataa DESC,
        id DESC
    `)
    let resultado_final = ''
    if(registros){
        for(let c1 = 0; c1 < registros.length; c1++){
            let registro = registros[c1]
            let nome = registro['nome']
            let data = registro['dataa']
                data = converter_data_database_para_normal(data)
            resultado_final += `- ${data}: ${nome} \n`
        }
    }
    alert(resultado_final)
}

async function mostrar_historico_usuarios2(processo){
    let registros = await database( 'select', `
       nome, 
       dataa
    FROM cla_processo_usuarios
    where key_processo = '${processo}' 
    order by 
    	dataa DESC,
        id DESC
    `)
    let resultado_final = ''
    if(registros){
        for(let c1 = 0; c1 < registros.length; c1++){
            let registro = registros[c1]
            let nome = registro['nome']
            let data = registro['dataa']
                data = converter_data_database_para_normal(data)
            resultado_final += `- ${data}: ${nome} \n`
        }
    }
    alert(resultado_final)
}

async function pagina_itens_do_processo(dadoss){
}

async function remover_ata(){
    let processo = document.getElementById('name').innerHTML
    let ata = document.getElementById('processo_ata_select').value
    ata = ata.trim()
    
    let escolha = await my_confirm(`Você confirma a exclusão da ATA ${ata} no processo ${processo} ?`,'Confirmar','Cancelar')

    if(escolha == true){
        await database('delete',`FROM cla_processo_atas WHERE key_processo = '${processo}' AND ata LIKE '%${ata}%'`)
        alert('Ata removida com sucesso !')
        processoDados(processo)
    }
}

async function adicionar_ata(){
    let processo = document.getElementById('name').innerHTML
    let nova_ata = prompt('Informe o número da ATA')
    let extrato = document.getElementById('processo_ata_extrato_data').value
    
    if(extrato){
    let escolha = await my_confirm(`Você confirma a inclusão da ATA ${nova_ata} no processo ${processo} ?`,'Confirmar','Cancelar')
    
    if(escolha == true){
        
        let data_extrato = converter_data_database_para_normal(extrato)
        
        let escolha2 = await my_confirm(`A data do extrato da ATA é ${data_extrato} ?`,'Sim','Não')
        
        if(escolha2 == false){
            extrato = ''
        }
        
        if(nova_ata.includes(',') == false){
            await database('insert',`into cla_processo_atas (key_processo,ata,extrato, usuario) VALUES ('${processo}','${nova_ata}','${extrato}', '${usuario_logado}')`)
            criar_elemento({
                tipo: 'option',
                texto: nova_ata,
                destino: ['processo_ata_select']
            })
        }
        if(nova_ata.includes(',') == true){
            nova_ata = nova_ata.split(',')   
            for(let c1 = 0; c1 < nova_ata.length; c1++){
                let ata = nova_ata[c1]
                await database('insert',`into cla_processo_atas (key_processo,ata,extrato, usuario) VALUES ('${processo}','${ata}','${extrato}', '${usuario_logado}')`)
                criar_elemento({
                    tipo: 'option',
                    texto: ata,
                    destino: ['processo_ata_select']
                })
            }
        }
        alert('Ata adicionada com sucesso !')
    }
    }
    else{
      alert('Informe uma data')
    }

}

async function processoDados(processo, push = true){
    
    if(push == true){
        historico_adicionar_pagina( 
            async() => {
                await processoDados(processo, false)
            }
        )   
    }

    let consulta_sql = ''
    mudarConteudo('individual','')
    
    let dados = await database('select',`
    t1.id,
    numero, 
    anotacoes, 
    sistema, 
    artigo, 
    fluxo, 
    pe, 
    ata, 
    itens_quantidade, 
    itens_prorrogados, 
    objeto,
    data_autuacao, 
    data_prevista2, 
    gerencia, 
    pca, 
    pesquisa_finalizada, 
    passou_pg, 
    etapa_atual, 
    descricao_licitatorio,
    descricao_prorrogacao,
    carga, 
    desde2,
    DATEDIFF(CURRENT_DATE,desde2) AS etapa_tempo_atual,
    etapa_tempo_anterior,
    ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior) AS etapa_tempo_total,
    licitacao_realizacao2, 
    primeira_homologacao2, 
    usuario, 
    t1.etapa AS etapas, 
    finalizado, 
    id_etapa, 
    DATEDIFF(licitacao_realizacao2, data_autuacao) AS fase_interna,
    DATEDIFF(data_conclusao_total, licitacao_realizacao2) AS fase_externa,
    DATEDIFF(data_prevista2, CURRENT_DATE) AS prazo_contratacao, 
    t2.prazo_fluxo_geral, 
    t2.prazo_fluxo_a, 
    t2.prazo_fluxo_b, 
    t2.prazo_fluxo_c, 
    t2.prazo_fluxo_d, 
    t2.prazo_fluxo_prorrogacao,
    t1.data_conclusao_total,
    cadastro_usuario,
    cadastro_data,
    ultima_atualizacao,
    analista_responsavel,
    analista_revisao,
    processo_prorrogacao,
    quantidade_itens_mapa,
    valor_total_estimado,
    t1.migradoSei
    
    FROM cla_processos t1     
    LEFT JOIN cla_fluxo t2 
        ON t1.etapa_atual = t2.etapa 
    WHERE numero = '${processo}'
    `)
    
    if(dados == ''){
        
        alert('Processo não encontrado !')
        return
    }
    
    item_processo_numero = dados[0]['numero']
    item_processo_etapa = dados[0]['etapa_atual']
    item_processo_tipo = dados[0]['sistema']
    item_processo_finalizado = dados[0]['finalizado']
    
    if(dados != ''){
        
    }
    
    if(dados == ''){
        alert('Processo não encontrado !')
    }
    
    let registro = dados[0]
    let numero = registro['numero']
    let fluxo = registro['fluxo']
    let desde = registro['desde2']
    let etapa_atual = registro['etapa_atual']
    let finalizado = registro['finalizado']
    let id_etapa = registro['id_etapa']
    etapas_registradas = registro['etapas']
    
    let sql_complemento = ''
    if(fluxo == 'A'){ sql_complemento += `,SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa <= 61 THEN t2.prazo_fluxo_a ELSE 0 END) AS fase_interna_a` }
    if(fluxo == 'B'){ sql_complemento += `,SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa <= 61 THEN t2.prazo_fluxo_b ELSE 0 END) AS fase_interna_b` }
    if(fluxo == 'C'){ sql_complemento += `,SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa <= 61 THEN t2.prazo_fluxo_c ELSE 0 END) AS fase_interna_c` }
    if(fluxo == 'D'){ sql_complemento += `,SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa <= 61 THEN t2.prazo_fluxo_d ELSE 0 END) AS fase_interna_d` }
    if(finalizado == 'N' && fluxo == 'Geral'){ sql_complemento += `,SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa > '${id_etapa}' AND t2.id_etapa <= 80 THEN t2.prazo_fluxo_geral ELSE 0 END) AS tempo_restante_etapas` }
    if(finalizado == 'N' && fluxo == 'A'){ sql_complemento += `,SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa > '${id_etapa}' AND t2.id_etapa <= 80 THEN t2.prazo_fluxo_a ELSE 0 END) AS tempo_restante_etapas` }
    if(finalizado == 'N' && fluxo == 'B'){ sql_complemento += `,SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa > '${id_etapa}' AND t2.id_etapa <= 80 THEN t2.prazo_fluxo_b ELSE 0 END) AS tempo_restante_etapas` }
    if(finalizado == 'N' && fluxo == 'C'){ sql_complemento += `,SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa > '${id_etapa}' AND t2.id_etapa <= 80 THEN t2.prazo_fluxo_c ELSE 0 END) AS tempo_restante_etapas` }
    if(finalizado == 'N' && fluxo == 'D'){ sql_complemento += `,SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa > '${id_etapa}' AND t2.id_etapa <= 80 THEN t2.prazo_fluxo_d ELSE 0 END) AS tempo_restante_etapas` }
    
    resultados_sql = await database('select',`
        SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa >= 62 AND t2.id_etapa <= 80 THEN t2.prazo_fluxo_geral ELSE 0 END) AS fase_externa,
        SUM(CASE WHEN t2.finalizado = 'N' AND t2.id_etapa <= 61 THEN t2.prazo_fluxo_geral ELSE 0 END) AS fase_interna
        ${sql_complemento}
        FROM cla_fluxo t2
    `)
    
    registros_total2 = await database('select',`
        key_processo, key_etapa, DATEDIFF(COALESCE(data_fim, CURDATE()), data_inicio) AS tempo
        FROM cla_processo_etapas
        WHERE key_processo = '${processo}'
        AND key_etapa <> '${etapa_atual}'
        AND DATEDIFF(COALESCE(data_fim, CURDATE()), data_inicio) > 0
        ORDER BY data_inicio DESC;
    `)
    let etapas_registradas_legendas = []
    let etapas_registradas_valores = []
    for(let c1 = 0; c1 < registros_total2.length; c1++){
        let registro = registros_total2[c1]
        let etapa = registro['key_etapa']
        let tempo = registro['tempo']
        let data_inicio = registro['data_inicio']
        if(etapas_registradas_legendas.includes(etapa) == false){
            etapas_registradas_legendas.push(etapa)
            etapas_registradas_valores.push(tempo)
        }
        else{
            for(let c2 = 0; c2 < etapas_registradas_legendas.length; c2++){
                let legenda = etapas_registradas_legendas[c2]
                let tempo_registrado = etapas_registradas_valores[c2]
                if(legenda == etapa){
                    etapas_registradas_valores[c2] += tempo
                }
            }
        }
    }

    resultados_sql[0]['etapas_registradas_legendas'] = etapas_registradas_legendas
    resultados_sql[0]['etapas_registradas_valores'] = etapas_registradas_valores
    
    consulta_sql = await database('select', `
        SUM(tempo) AS etapa_tempo_anterior 
        FROM (
        	SELECT DATEDIFF(COALESCE(data_fim, CURDATE()), data_inicio) AS tempo
        	FROM cla_processo_etapas
        	WHERE key_processo = '${numero}' 
        	AND key_etapa = '${etapa_atual}'
        	ORDER BY data_inicio DESC
        	LIMIT 999 OFFSET 1
        ) AS sub;
    `)
    
    resultados_sql[0]['historico_de_etapas'] = await database('select', `
            data_inicio,
            data_fim,
	        key_etapa,
            DATEDIFF(COALESCE(data_fim, CURDATE()), data_inicio) as tempo
        FROM cla_processo_etapas
        WHERE key_processo = '${processo}'
        ORDER BY data_inicio DESC
    `)

    await processoInfo(dados)
    
    grafico_fase_interna(dados)
    grafico_fase_externa(dados)
    grafico_prazo_contratacao(dados)
    grafico_panorama_etapas(dados)
    grafico_etapa_atual(dados)
    grafico_etapas_registradas(dados)
    
    
}

function itens_do_processo_cabecalho(tipo,finalizado){
    criar_elemento({
        id: 'cabecalho',
        tipo: 'div',
        classes: 'f w-98 ml-1 hr-2 bg-3484ac cor-white mt-1 font-07 d-flex ai-center',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'GERÊNCIA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'CÓDIGO SIGMA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'ITEM',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'PREGÃO',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'ATA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'PROCESSO<br>(MÃE)',
        destino: ['cabecalho']
    })
    
    if(tipo == 'S' && finalizado == 'S'){
        criar_elemento({
            id: 'cabecalho_status',
            tipo: 'div',
            classes: 'f w-10 h-100 df-c-c texto-centralizado relative',
            texto: 'STATUS',
            destino: ['cabecalho']
        })
    }
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'PROCESSO<br>(ANDAMENTO)',
        destino: ['cabecalho']
    })
    
    if(tipo == 'S' && finalizado == 'N'){
        criar_elemento({
            id: 'cabecalho_status',
            tipo: 'div',
            classes: 'f w-10 h-100 df-c-c texto-centralizado relative',
            texto: 'STATUS',
            destino: ['cabecalho']
        })
    }
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'PROCESSO<br>(PRORROGAÇÃO)',
        destino: ['cabecalho']
    })
    
    if(tipo == 'N'){
        criar_elemento({
            id: 'cabecalho_status',
            tipo: 'div',
            classes: 'f w-10 h-100 df-c-c texto-centralizado relative',
            texto: 'STATUS',
            destino: ['cabecalho']
        })
    }
    
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'FIM DA VIGÊNCIA',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        id: 'itens_do_processo_quantidade',
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'QUANTIDADE',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'VALOR<br>UNITÁRIO',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f w-10 h-100 df-c-c texto-centralizado',
        texto: 'EMPRESA',
        destino: ['cabecalho']
    })
}

async function itens_do_processo_mostrar(itens,dadoss){
    let registro = dadoss[0]
    let tipo = registro['sistema']
    let finalizado = registro['finalizado']
    let processo = registro['numero']
    let processo_status = ''
    
    let andamento = ''
    
    let result = await database('select',`
            descricao_licitatorio
        FROM cla_processos t1     
        LEFT JOIN cla_fluxo t2 
            ON t1.etapa_atual = t2.etapa 
        WHERE numero = '${processo}'
    `)
    if(result != []){
        processo_status = app.utilidades.texto_maiusculo(result[0]['descricao_licitatorio'])
    }
    
    if(tipo == 'S' && finalizado == 'S'){
        andamento = `( Finalizado )`
    }
    if(tipo == 'S' && finalizado == 'N'){
        andamento = `( Andamento )`
        // processo_status = app.utilidades.texto_maiusculo(result[0]['processo_andamento_status1'])
    }
    if(tipo == 'N'){
        andamento = `( Prorrogação )`
    }
    
    // document.getElementById('itens_do_processoo').innerHTML = `Itens do Processo ( ${processo} ) ${andamento}`
    
    for(let c1 = 0; c1 < itens.length; c1++){
        let registro = itens[c1]
        let indice = c1
        let id = registro['id']
        let gerencia = registro['gerencia']
        let item = app.utilidades.texto_maiusculo(registro['especificacao'])
        let pregao = registro['pregao']
        let ata = registro['ata']
        let processo_mae = registro['processo']
        let processo_andamento1 = registro['processo_andamento1']
        let processo_andamento2 = registro['processo_andamento2']
        let quantidade_tr2 = registro['quantidade_tr2']
        
        let processo_licitatorio = ''
        if( ( tipo == 'S' && finalizado == 'S' ) || ( tipo == 'N' ) ){
            processo_licitatorio = registro['processo_andamento1'].split(' ')[0]
            if(processo_licitatorio == processo_mae){
                processo_licitatorio = registro['processo_andamento2'].split(' ')[0]
            }
            if(processo_licitatorio == processo_mae){
                processo_licitatorio = ''
            }
        }
        
        let processo_prorrogacao = registro['prorrogacao_processo']
        
        if(tipo == 'N'){
            processo_status = app.utilidades.texto_maiusculo(registro['prorrogacao_item_status'])
        }
        
        let ata_termino = registro['ata_termino']
            ata_termino = converter_data_database_para_normal(ata_termino)
            if(ata_termino == '00/00/0000'){
                ata_termino = ''
            }
            
        let quantidade = registro['quantidade']
        if( tipo == 'S' && finalizado == 'N' ){
            if(processo == processo_andamento2){
                quantidade = quantidade_tr2
            }
        }

        
        let preco = registro['preco']
        let empresa = app.utilidades.texto_maiusculo(registro['empresa'])
        
        if(tipo == 'S' && finalizado == 'N'){
            document.getElementById('itens_do_processo_quantidade').innerHTML = `QUANTIDADE TR`
            pregao = ''
            ata = ''
            // quantidade = ''
            preco = ''
            empresa = ''
            ata_termino = ''
            processo_licitatorio = processo
        }

        criar_elemento({
            id: `Registro${indice}`,
            tipo: 'div',
            classes: 'f bg-F1EFEC w-100 font-07 mt-02 pt-05 display-flex',
            destino: ['registros']
        })
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-8 h-100 df-c-c texto-centralizado',
            texto: gerencia,
            destino: [`Registro${indice}`]
        })
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-16 h-100 df-c-c texto-centralizado pointer',
            texto: item,
            destino: [`Registro${indice}`],
            onClick: () => {

                historico_adicionar_pagina( 
                    () => {
                        pagina_item(id) 
                    }
                )
                historico_pagina_atual()
            }
        })
        
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-8 h-100 df-c-c texto-centralizado',
            texto: pregao,
            destino: [`Registro${indice}`]
        })
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-8 h-100 df-c-c texto-centralizado',
            texto: ata,
            destino: [`Registro${indice}`]
        })
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-8 h-100 df-c-c texto-centralizado',
            texto: processo_mae,
            destino: [`Registro${indice}`],
            onClick: () => {
                processoDados(processo_mae)
            }
        })
        
        if(tipo == 'S' && finalizado == 'S'){
            criar_elemento({
                id: 'cabecalho_status',
                tipo: 'div',
                classes: 'f w-8 h-100 df-c-c texto-centralizado relative',
                texto: processo_status,
                destino: [`Registro${indice}`]
            })
        }
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-8 h-100 df-c-c texto-centralizado pointer',
            texto: processo_licitatorio,
            destino: [`Registro${indice}`],
            onClick: () => {
                processoDados(processo_licitatorio)
            }
        })
        
        if(tipo == 'S' && finalizado == 'N'){
            criar_elemento({
                id: 'cabecalho_status',
                tipo: 'div',
                classes: 'f w-8 h-100 df-c-c texto-centralizado relative',
                texto: processo_status,
                destino: [`Registro${indice}`]
            })
        }
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-8 h-100 df-c-c texto-centralizado pointer',
            texto: processo_prorrogacao,
            destino: [`Registro${indice}`],
            onClick: () => {
                processoDados(processo_prorrogacao)
            }
        })
        
        if(tipo == 'N'){
            criar_elemento({
                id: 'cabecalho_status',
                tipo: 'div',
                classes: 'f w-8 h-100 df-c-c texto-centralizado relative',
                texto: processo_status,
                destino: [`Registro${indice}`]
            })
        }

        criar_elemento({
            tipo: 'div',
            classes: 'f w-8 h-100 df-c-c texto-centralizado',
            texto: ata_termino,
            destino: [`Registro${indice}`]
        })
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-8 h-100 df-c-c texto-centralizado',
            texto: quantidade,
            destino: [`Registro${indice}`]
        })
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-8 h-100 df-c-c texto-centralizado',
            texto: preco,
            destino: [`Registro${indice}`]
        })
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-8 h-100 df-c-c texto-centralizado',
            texto: empresa,
            destino: [`Registro${indice}`]
        })
    
    /*

    
    

    */
    
    }
}

async function planilha_itens_novo_processo_de_prorrogacao(gerencia,processo,ata){
    
    let sql = `INSERT INTO cla_processo_atas (key_processo, ata, usuario) VALUES ('${processo}', '${ata}', '${usuario_logado}')`
    await database('sql',sql)
    
    let planilha_id = '1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ'
    let planilha_aba = `${gerencia} - Monitoramento de itens`
    
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R', planilha_id, planilha_aba, '','')
    
    let cabecalho = dados.dados[0]

    let indice_ata = cabecalho.indexOf('Número da ATA')    
    let indice_processo_de_prorrogacao = cabecalho.indexOf('Processo de Prorrogação')

    
    for(let c1 = 0; c1 < dados.dados.length ; c1 ++){
        let planilha_linha = c1 + 1
        let registro = dados.dados[c1]
        let ata_planilha = registro[indice_ata]
        if(ata == ata_planilha){
            registro[indice_processo_de_prorrogacao] = processo

            mostrar_aviso(aviso_google_sheets)
            return
            let resultado = await planilha_google('U',planilha_id,planilha_aba,registro,planilha_linha)
        }
    }

}

async function processoInfo(dados){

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
    
    let atas = await database('select',`ata FROM cla_processo_atas WHERE key_processo = '${numero}'`)
    for(let c1 = 0; c1 < atas.length; c1++){
        let registro = atas[c1]
        let ata = registro['ata']
        
        criar_elemento({
            tipo: 'option',
            texto: ata,
            destino: ['processo_ata_select']
        })
    }
    
    consultar_extrato_da_ata()
    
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

async function consultar_extrato_da_ata(){
    let ata_selecionada = document.getElementById('processo_ata_select').value
    let processo = document.getElementById('name').innerHTML
    if(ata_selecionada != ''){
        let extrato = await database('select',`extrato FROM cla_processo_atas WHERE key_processo = '${processo}' AND ata = '${ata_selecionada}'`)
        let valor = ''
        if(extrato != ''){
            valor = extrato[0]['extrato']
        }
        if(extrato == ''){
            valor = ''
        }
        document.getElementById('processo_ata_extrato_data').value = valor
    }
}

async function atualizar_extrato_da_data(){
    let ata_selecionada = document.getElementById('processo_ata_select').value
    let processo = document.getElementById('name').innerHTML
    let extrato = document.getElementById('processo_ata_extrato_data').value
    if(ata_selecionada != '' && processo != ''){
        await database('update',`cla_processo_atas SET extrato = '${extrato}' WHERE key_processo = '${processo}' AND ata = '${ata_selecionada}'`)
        alert('Extrato da ATA atualizado !')
    }
}

function grafico_fluxo_licitatorio(dados){
    
    let registro = dados[0]
    let tipo = sistema_tipo(registro['sistema'])
    let etapa_atual = registro['etapa_atual']
    let data_autuacao = registro['data_autuacao']
    let data_da_ultima_etapa = registro['etapas']
        data_da_ultima_etapa = data_da_ultima_etapa.split('\n')[0]
        
    if(['','0000-00-00','null'].includes(data_autuacao) == false){
        total_fase_interna = parseInt(resultados_sql[0]['fase_interna'])
        total_fase_externa = parseInt(resultados_sql[0]['fase_externa'])
        const prazoTotal = total_fase_interna + total_fase_externa
    
        let d1 = new Date()
        const d2 = new Date(data_autuacao)
        if(etapa_atual.includes('Concluído')){
            d1 = new Date ( data_da_ultima_etapa.split('=')[1] )
        }
        const tempo_decorrido = Math.floor( (d1 - d2) / (1000 * 60 * 60 * 24) )
    
        let tempo_restante = prazoTotal - tempo_decorrido
        if(tempo_restante < 0){
            tempo_restante = 0
        }

        if(tipo == 'Licitatório'){
            var titulo = `Fluxo Licitatório (${prazoTotal})`
        }
        if(tipo == 'Prorrogação'){
            var titulo = 'Fluxo Prorrogação'
        }   
        if(tipo == 'Dispensa'){
            var titulo = 'Fluxo Dispensa'
        }
        if(tipo == 'Inexigibilidade'){
            var titulo = 'Fluxo Inexigibilidade'
        }

        var dataY = [tempo_decorrido,tempo_restante]
        let cores = ['#27548A','#40b4e6']

        if( (tempo_decorrido / tempo_restante) >= 0.8){
            cores = ['orange','yellow']
        }
        if( (tempo_decorrido / tempo_restante) > 1){
            cores = ['#CF0F47']
        }
        var dataX = [`Tempo Utilizado`, `Tempo Restante`]
    
        elem('div',['id','g1'],'', ['graficos'], 'f w-15 h-100')
        elem('canvas',['id','grafico1'],'', ['g1'], 'f w-100 h-100')

        grafico_donutss({
            id: 'grafico1',
            titulo: titulo,
            legendas: dataX,
            valores: dataY,
            cores: cores
        })
    }
        
}

function grafico_fase_interna(dados){
    
    let registro = dados[0]
    let tipo = sistema_tipo(registro['sistema'])
    let fluxo = registro['fluxo']
    let etapa_atual = registro['etapa_atual']
    let data_autuacao = registro['data_autuacao']
    let licitacao_realizacao = registro['licitacao_realizacao2']
    let total_fase_interna = ''
    
    if(tipo == 'Licitatório' && ['','0000-00-00',null].includes(data_autuacao) == false && ['','0000-00-00',,null].includes(licitacao_realizacao) == false){
        if(fluxo == 'Geral') { total_fase_interna = parseInt(resultados_sql[0]['fase_interna']) }
        if(fluxo == 'A') { total_fase_interna = parseInt(resultados_sql[0]['fase_interna_a']) }
        if(fluxo == 'B') { total_fase_interna = parseInt(resultados_sql[0]['fase_interna_b']) }
        if(fluxo == 'C') { total_fase_interna = parseInt(resultados_sql[0]['fase_interna_c']) }
        if(fluxo == 'D') { total_fase_interna = parseInt(resultados_sql[0]['fase_interna_d']) }
        
        const d1 = new Date(licitacao_realizacao)
        const d2 = new Date(data_autuacao)
        const tempo_decorrido = Math.floor( (d1 - d2) / (1000 * 60 * 60 * 24) )
        
        let tempo_restante = total_fase_interna - tempo_decorrido
        if(tempo_restante < 0){
            tempo_restante = 0
        }

        var dataY = [tempo_decorrido,tempo_restante]
        let cores = ['#27548A','#40b4e6']

        if( (tempo_decorrido / total_fase_interna) >= 0.8){
            cores = ['orange','yellow']
        }
        
        if( (tempo_decorrido / total_fase_interna) > 1){
            cores = ['#CF0F47']
        }
        
        var dataX = [`Tempo Utilizado`, `Tempo Restante`]
    
        elem('div',['id','g24'],'', ['graficos'], 'f w-15 h-100 graphics')
        elem('canvas',['id','grafico24'],'', ['g24'], 'f w-100 h-100')

        grafico_donutss({
            id: 'grafico24',
            titulo: `Fase Interna (${total_fase_interna})`,
            legendas: dataX,
            valores: dataY,
            cores: cores
        })
    }

}

function grafico_fase_externa(dados){
    
    let registro = dados[0]
    let tipo = sistema_tipo(registro['sistema'])
    let licitacao_realizacao = registro['licitacao_realizacao2']
    let data_conclusao_total = registro['data_conclusao_total']

    if(tipo == 'Licitatório' && ['','0000-00-00',null].includes(licitacao_realizacao) == false && ['','0000-00-00',,null].includes(data_conclusao_total) == false){
        let total_fase_externa = parseInt(resultados_sql[0]['fase_externa'])
        

        const d1 = new Date(data_conclusao_total)
        const d2 = new Date(licitacao_realizacao)
        const tempo_decorrido = Math.floor( (d1 - d2) / (1000 * 60 * 60 * 24) )
        
        let tempo_restante = total_fase_externa - tempo_decorrido
        if(tempo_restante < 0){
            tempo_restante = 0
        }

        var dataY = [tempo_decorrido,tempo_restante]
        let cores = ['#27548A','#40b4e6']

        if( (tempo_decorrido / total_fase_externa) >= 0.8){
            cores = ['orange','yellow']
        }
        
        if( (tempo_decorrido / total_fase_externa) > 1){
            cores = ['#CF0F47']
        }
        
        var dataX = [`Tempo Utilizado`, `Tempo Restante`]
    
        elem('div',['id','g25'],'', ['graficos'], 'f w-15 h-100 graphics')
        elem('canvas',['id','grafico25'],'', ['g25'], 'f w-100 h-100')

        grafico_donutss({
            id: 'grafico25',
            titulo: `Fase Externa (${total_fase_externa})`,
            legendas: dataX,
            valores: dataY,
            cores: cores
        })
    }
}

function grafico_prazo_contratacao(dados){
    let registro = dados[0]
    let tipo = sistema_tipo(registro['sistema'])
    let data_autuacao = registro['data_autuacao']
    let data_prevista = registro['data_prevista2']

    if(['Licitatório','Prorrogação'].includes(tipo) && ['','0000-00-00',null].includes(data_autuacao) == false && ['','0000-00-00',,null].includes(data_prevista) == false){

        let d1 = new Date(data_prevista)
        let d2 = new Date(data_autuacao)
        const tempo_estimado = Math.floor( (d1 - d2) / (1000 * 60 * 60 * 24) )
        
        d1 = new Date()
        d2 = new Date(data_autuacao)
        const tempo_decorrido = Math.floor( (d1 - d2) / (1000 * 60 * 60 * 24) )
        
        let tempo_restante = tempo_estimado - tempo_decorrido
        if(tempo_restante < 0){
            tempo_restante = 0
        }

        var dataY = [tempo_decorrido,tempo_restante]
        let cores = ['#27548A','#40b4e6']

        if( (tempo_decorrido / tempo_estimado) >= 0.8){
            cores = ['orange','yellow']
        }
        
        if( (tempo_decorrido / tempo_estimado) > 1){
            cores = ['#CF0F47']
        }
        
        var dataX = [`Tempo Utilizado`, `Tempo Restante`]
    
        elem('div',['id','g2'],'', ['graficos'], 'f w-15 h-100 graphics')
        elem('canvas',['id','grafico2'],'', ['g2'], 'f w-100 h-100')

        grafico_donutss({
            id: 'grafico2',
            titulo: `Prazo de Execução (${tempo_estimado})`,
            legendas: dataX,
            valores: dataY,
            cores: cores
        })
    }

}

function grafico_panorama_etapas(dados){
    
    let registro = dados[0]
    let tipo = sistema_tipo(registro['sistema'])
    let finalizado = registro['finalizado']
    let etapa_atual = registro['etapa_atual']
    let etapas_completas = ''
    let etapas_restantes = ''
    let tempo_restante_contratacao = ''
    let tempo_restante_etapas = ''
    let data_prevista = registro['data_prevista2']
 
    if(tipo == 'Licitatório' && ['',undefined,'0000-00-00'].includes(data_prevista) == false){

        if(finalizado == 'S'){
            etapas_completas = 44
            etapas_restantes = 0
            tempo_restante_etapas = 0
            tempo_restante_contratacao = 0
        }
        
        if(finalizado == 'N'){
            etapas_completas = etapa_atual.replace('Etapa ','')
            etapas_completas = etapas_completas.trim()
            etapas_completas = parseInt(etapas_completas)
            etapas_restantes = 44 - etapas_completas
            
            tempo_restante_etapas = resultados_sql[0]['tempo_restante_etapas']
            tempo_restante_contratacao = registro['prazo_contratacao']
        }
        
        var dataY = [ etapas_completas, tempo_restante_etapas ]
        var dataX = [`Etapas Concluídas`, `Tempo Restante`]
        var cores = ['#27548A','#40b4e6']
        
        if(tempo_restante_etapas > tempo_restante_contratacao){
            cores[1] = '#CF0F47'
        }
        
        elem('div',['id','g4'],'', ['graficos'], 'f w-15 h-100 graphics')
        elem('canvas',['id','grafico4'],'', ['g4'], 'f w-100 h-100')

        grafico_donutss({
            id: 'grafico4',
            titulo: `Panorama das Etapas (44)`,
            orientacao: 'x',
            legendas: dataX,
            valores: dataY,
            cores: cores
        })
    }

}

async function atualizar_processo(){
    let data_atual = app.utilidades.obter_data_atual()
    ()
  var numero = document.getElementById('name').innerHTML

  var anotacoes = document.getElementById('processo_anotacoes').value

  var tipo = document.getElementById('processo_tipo').value
  tipo = tipo_sistema(tipo)

  var fluxo = document.getElementById('processo_fluxo').value
  var objeto = document.getElementById('processo_objeto').value
  var data_autuacao = document.getElementById('processo_data_autuacao').value
  var data_prevista = document.getElementById('processo_data_prevista').value
  var gerencia = document.getElementById('processo_gerencia').value

  var pca = document.getElementById('processo_pca').value
  var pesquisa = document.getElementById('processo_pesquisa').value
  var pg = document.getElementById('processo_pg').value
  var etapa = document.getElementById('processo_etapa').value
 
  if(etapas_registradas){
   etapa_anterior = etapas_registradas
   etapa_anterior = etapa_anterior.split('\n')[0]
   etapa_anterior = etapa_anterior.split('=')[0]
   etapa_anterior = etapa_anterior.trim()
   if(etapa != etapa_anterior){
    etapas_registradas = `${etapa} = ${data_atual}\n${etapas_registradas}`
   }
  }

  if(etapas_registradas == ''){
   etapas_registradas = `${etapa} = ${data_atual}`
  }

  var carga = document.getElementById('processo_carga').value
  var desde = document.getElementById('processo_desde_data').value
  var pregao = document.getElementById('processo_pregao').value

  
  var realizacao = document.getElementById('processo_realizacao_data').value
  var fase_interna = document.getElementById('processo_fase_interna').value
  var primeira_homologacao = document.getElementById('processo_primeira_homologacao_data').value
  var fase_externa = document.getElementById('processo_fase_externa').value
  var artigo = document.getElementById('processo_artigo').value
  var usuario = document.getElementById('processo_usuario_atual').value
    let analista_responsavel = document.getElementById('processo_analista_responsavel').value
    let analista_revisor = document.getElementById('processo_analista_revisor').value

  var itens_quantidade = document.getElementById('processo_itens_quantidade').value
  var itens_prorrogados = document.getElementById('processo_itens_prorrogados').value
  
  let data_conclusao_total = document.getElementById('processo_data_conclusao_total').value
   let processo_prorrogacao = document.getElementById('processo_prorrogacao').value
   
    let quantidade_itens_mapa = document.getElementById('itens_no_mapa').value
    let valor_total_estimado = document.getElementById('valor_total_estimado').value
  
  
    let processo_dados_novos = {}
    
    processo_dados_novos['Anotações'] = anotacoes
    processo_dados_novos['Tipo'] = document.getElementById('processo_tipo').value
    processo_dados_novos['Artigo'] = artigo
    processo_dados_novos['Fluxo'] = fluxo
    processo_dados_novos['Pregao'] = pregao
    processo_dados_novos['Quantidade de Itens'] = itens_quantidade
    processo_dados_novos['Objeto'] = objeto
    processo_dados_novos['Data Autuação'] = data_autuacao
    processo_dados_novos['Data Prevista'] = data_prevista
    processo_dados_novos['Gerencia'] = gerencia
    processo_dados_novos['PCA'] = pca
    processo_dados_novos['Pesquisa'] = pesquisa
    processo_dados_novos['PG'] = pg
    processo_dados_novos['Etapa'] = etapa
    processo_dados_novos['Carga'] = carga
    processo_dados_novos['Despacho'] = desde
    processo_dados_novos['Realização da Licitação'] = realizacao
    processo_dados_novos['Primeira Homologação'] = primeira_homologacao
    processo_dados_novos['Data Conclusão Total'] = data_conclusao_total
    processo_dados_novos['Usuário'] = usuario
    
    let detalhamento = await verificar_mudancas(processo_dados_originais,processo_dados_novos)
  
    await request_api({
        fluxo: 'atualizar_processo',
        processo: numero,
        
        anotacoes: anotacoes,
        tipo: tipo,
        fluxo_processo: fluxo,
        objeto: objeto,
        data_autuacao: data_autuacao,
        data_prevista: data_prevista,
        gerencia: gerencia,
        pca: pca,
        pesquisa: pesquisa,
        passou_pg: pg,
        etapa: etapa,
        carga: carga,
        desde: desde,
        pregao: pregao,
        realizacao: realizacao,
        fase_interna: fase_interna,
        primeira_homologacao: primeira_homologacao,
        fase_externa: fase_externa,
        etapas_registradas: etapas_registradas,
        artigo: artigo,
        usuario: usuario,
        analista_responsavel: analista_responsavel,
        analista_revisor: analista_revisor,
        itens_quantidade: itens_quantidade,
        itens_prorrogados: itens_prorrogados,
        data_conclusao_total: data_conclusao_total,
        processo_prorrogacao: processo_prorrogacao,
        quantidade_itens_mapa: quantidade_itens_mapa,
        valor_total_estimado: valor_total_estimado
    })
  
    var hora = hora_atual()
    
    let processo = numero
    await database('update',`cla_processo_etapas SET data_fim = '${data_atual}' WHERE key_processo = '${processo}' AND data_fim is NULL`)
    await database('insert',`into cla_processo_etapas(key_processo,key_etapa,data_inicio,data_fim) VALUES ('${processo}','${etapa}','${data_atual}', NULL)`)
    await database('insert',`into cla_processo_modificacoes (dataa,hora,key_processo,usuario,atributo_nome,atributo_valor) VALUES ('${data_atual}','${hora_atual()}','${processo}','SIMP','Etapa','${etapa}')`)
    
    await request_api({
        fluxo: 'log_atualizacao_processo',
        usuario: usuario_logado,
        proceso: numero
        
    })

    
    processoDados(numero)
}

async function verificar_mudancas(processo_dados_originais,processo_dados_novos){
    let data_atual = app.utilidades.obter_data_atual()
    let detalhamento = ''

    for(let chave in processo_dados_originais){
        let atributo1 = processo_dados_originais[chave]
            if(atributo1 == '0000-00-00'){
                atributo1 = ''
            }
        let atributo2 = processo_dados_novos[chave]
            if(atributo2 == '0000-00-00'){
                atributo2 = ''
            }
        if(atributo1 != atributo2){
            let processo = document.getElementById('name').innerHTML
            let hora = hora_atual()
            await database('insert',`into cla_processo_modificacoes (dataa,hora,key_processo,usuario,atributo_nome,atributo_valor) VALUES ('${data_atual}','${hora}','${processo}','${usuario_logado}','${chave}','${atributo2}')`)
            
            detalhamento += `<br><b>${chave}</b><br>${atributo1} => ${atributo2}<br>`
            // adicionar atributo
        }
    }
    return detalhamento
}

function grafico_etapa_atual(dados){
    
    let registro = dados[0]
    let fluxo = registro['fluxo']
    
    let tipo = sistema_tipo(registro['sistema'])
    
    let prazo = ''
    if(['Licitatório','Dispensa','Prorrogação'].includes(tipo)){
        prazo = {
            '': registro['prazo_fluxo_geral'],
            'Geral': registro['prazo_fluxo_geral'],
            'A': registro['prazo_fluxo_a'],
            'B': registro['prazo_fluxo_b'],
            'C': registro['prazo_fluxo_c'],
            'D': registro['prazo_fluxo_d'],
        }[fluxo]
    }
    if(tipo == 'Prorrogação'){
        prazo = registro['prazo_fluxo_prorrogacao']
    }
    
    let etapa_atual = registro['etapa_atual']
    let etapa_tempo_atual = registro['etapa_tempo_atual']
    let etapa_tempo_anterior = registro['etapa_tempo_anterior']
    let etapa_tempo_total = registro['etapa_tempo_total']
    let desde = registro['desde2']
    let finalizado = registro['finalizado']

    var dataX = ['Decorrido', 'Estimado']
    var dataY = [ etapa_tempo_total, prazo ]
    var cores = ['#27548A','#40b4e6']

    if( (dataY[0] / dataY[1] >= 0.8) && prazo > 0 ) {
         cores = ['orange','yellow']
    }

    if( (dataY[0] / dataY[1] > 1) && prazo > 0){
         cores = ['#CF0F47','#FF0B55']
    }

    if(finalizado == 'S'){
        cores = ['#27548A','#40b4e6']
    }

    elem('div',['id','g3'],'', ['graficos'], 'f w-15 h-100 graphics')
    elem('canvas',['id','grafico3'],'', ['g3'], 'f w-100 h-100')

    grafico_barras({
        id: 'grafico3',
        titulo: `Etapa Atual (${etapa_atual})`,
        orientacao: 'x',
        legendas: dataX,
        valores: dataY,
        cores: cores,
        onClick: () => {
            alert(
`Tempo Total ( ${etapa_tempo_total} Dias )
- Último Despacho = ${etapa_tempo_atual} Dias
- Utilizado Anteriormente = ${etapa_tempo_anterior} Dias

Tempo Estimado ( ${prazo} Dias )`
                )
        }
    })
}

function grafico_etapas_registradas(dados){
    
    if(resultados_sql[0]['etapas_registradas_legendas'] != ''){
        elem('div',['id','g5'],'', ['graficos'], 'f w-15 h-100 graphics')
        elem('canvas',['id','grafico5'],'', ['g5'], 'f w-100 h-100')
     
        grafico_barras({
            id: 'grafico5',
            titulo: `Etapas Anteriores`,
            orientacao: 'x',
            legendas: resultados_sql[0]['etapas_registradas_legendas'],
            valores: resultados_sql[0]['etapas_registradas_valores'],
            cores: ['#27548A'],
            onClick: () => {
                pagina_historico()
            }
        })   
    }
}

function pagina_historico(){

    criar_elemento({
        tipo: 'div',
        id: 'historico',
        classes: 'w-100 h-100 camada2 absolute bg-white',
        destino: ['janela']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: 'Voltar',
        classes: 'w-10 hr-3 fr mr-1 mt-1 bg-27548A cor-white df-c-c borda-radius pointer',
        destino: ['historico'],
        onClick: () => {
            remover_elemento('historico')
        }
    })
    
    pagina_historico_cabecalho()
    pagina_historico_registros()
}

function pagina_historico_cabecalho(){
    criar_elemento({
        tipo: 'div',
        id: 'cabecalho',
        classes: 'f w-98 ml-1 hr-3 mt-1 bg-27548A',
        destino: ['historico']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: 'ETAPA',
        classes: 'f w-40 h-100 cor-white df-c-c',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: 'TEMPO',
        classes: 'f w-20 h-100 cor-white df-c-c',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: 'INICIO',
        classes: 'f w-20 h-100 cor-white df-c-c',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: 'FIM',
        classes: 'f w-20 h-100 cor-white df-c-c',
        destino: ['cabecalho']
    })
    
}

function pagina_historico_registros(){
    
    let historico_de_etapas = resultados_sql[0]['historico_de_etapas']
    for(let c1 = 0; c1 < historico_de_etapas.length; c1 ++){
        let registro = historico_de_etapas[c1]
        let etapa = registro['key_etapa'] 
        let inicio = converter_data_database_para_normal(registro['data_inicio'])
        let fim = converter_data_database_para_normal(registro['data_fim'])
        let tempo = registro['tempo']

        criar_elemento({
            tipo: 'div',
            id: `registro${c1}`,
            classes: 'f w-98 ml-1 hr-3 mt-02 bg-F1EFEC',
            destino: ['historico']
        })
        
        criar_elemento({
            tipo: 'div',
            texto: etapa,
            classes: 'f w-40 h-100 df-c-c',
            destino: [`registro${c1}`]
        })
        
        criar_elemento({
            tipo: 'div',
            texto: tempo,
            classes: 'f w-20 h-100 df-c-c',
            destino: [`registro${c1}`]
        })
        
        criar_elemento({
            tipo: 'div',
            texto: inicio,
            classes: 'f w-20 h-100 df-c-c',
            destino: [`registro${c1}`]
        })
        
        criar_elemento({
            tipo: 'div',
            texto: fim,
            classes: 'f w-20 h-100 df-c-c',
            destino: [`registro${c1}`]
        })
        
    }
    
}

function pesquisarProcesso(){
    var pesquisa = app.utilidades.texto_maiusculo(document.getElementById('processo').value)
    if(pesquisa != ''){
       document.getElementById('processoResultados').style.display = 'block'
    }
    if(pesquisa == ''){
       document.getElementById('processoResultados').style.display = 'none'
    }
    for(var c1 = 0; c1 < processosTot.length; c1++){
        let r = processosTot[c1]

        var numero = app.utilidades.texto_maiusculo(processosTot[c1].numero)

        var tipo = app.utilidades.texto_maiusculo(sistema_tipo(processosTot[c1].sistema))

        var pca = app.utilidades.texto_maiusculo(processosTot[c1].pca)

        var objeto = app.utilidades.texto_maiusculo(processosTot[c1].objeto)

        var gerencia = app.utilidades.texto_maiusculo(processosTot[c1].gerencia)

        var carga = app.utilidades.texto_maiusculo(processosTot[c1].carga)

        var etapa = app.utilidades.texto_maiusculo(processosTot[c1].etapa)

        var pregao = app.utilidades.texto_maiusculo(processosTot[c1].pe)

        if(numero.includes(pesquisa) || tipo.includes(pesquisa) || pca.includes(pesquisa) || objeto.includes(pesquisa)  || gerencia == pesquisa || etapa == pesquisa || pregao.includes(pesquisa)  || carga.includes(pesquisa)  ) {
            document.getElementsByClassName('opcao')[c1].style.display = 'block'
        }
        else{
            document.getElementsByClassName('opcao')[c1].style.display = 'none'
        }
    }
}

function inserirProcesso(indice,processo){
     elem('div',['class',''],processo, ['processoResultados'], 'opcao f none bg-F1EFEC w-98 ml-1 pt-05 mt-02 pointer')
     document.getElementsByClassName('opcao')[indice].addEventListener('click',function(){
        document.getElementById('processo').value = document.getElementsByClassName('opcao')[indice].innerHTML
        document.getElementById('processoResultados').style.display = 'none'
        processoDados(processo)
     })
}

async function ajustar_data_fim(){
    let processos = await database('select',`
            key_processo
        FROM cla_processo_etapas
        GROUP BY key_processo, data_fim
        HAVING COUNT(*) > 1
    `)

    for(let c2 = 0; c2 < processos.length; c2++){
        let processo = processos[c2]['key_processo']
        let registros = await database('select',`
                id,
                data_inicio,
                data_fim,
    	        key_etapa,
                datediff(data_fim,data_inicio) as tempo
            FROM cla_processo_etapas
            WHERE key_processo = '${processo}'
            ORDER BY data_inicio DESC;
        `)
        let novos_registros = []
        for(let c1 = 0; c1 < registros.length - 1; c1 ++){
            let indice_atual = c1 + 1
            let indice_anterior = c1
            let data_fim_anterior = registros[indice_anterior]['data_inicio']
            let id_atual = registros[indice_atual]['id']
            registros[indice_atual]['data_fim'] = data_fim_anterior
            
            await database('update',`cla_processo_etapas SET data_fim = '${data_fim_anterior}' WHERE id = '${id_atual}'`)

        }

    }

}

async function calcular_etapa_tempo_anterior(){
     await database('update',`
        cla_processos
        SET etapa_tempo_anterior = 0
    `)
    
    let processos = await database('select',`
            numero,etapa_atual
        FROM cla_processos
    `)
    
    for(let c1 = 0; c1 < processos.length; c1 ++){
        let registro = processos[c1]
        let processo = registro['numero']
        let etapa = registro['etapa_atual']
        
        let quantidade = await database('select',`
                SUM(DATEDIFF(data_fim, data_inicio)) AS etapa_tempo_anterior 
            from cla_processo_etapas 
            where key_processo = '${processo}' 
            AND key_etapa = '${etapa}' 
            AND data_fim is not NULL
        `)
        quantidade = quantidade[0]['etapa_tempo_anterior']
        if(quantidade == null){
            quantidade = 0
        }
        
        await database('update',`
            cla_processos SET
            etapa_tempo_anterior = '${quantidade}'
            WHERE numero = '${processo}'
        `)

    }
    
}

async function inserir_atas(){
    let atas = await database('select',`numero,ata FROM cla_processos WHERE ata <> ''`)
    for(let c1 = 0; c1 < atas.length; c1++){
        let registro = atas[c1]
        let ata = registro['ata']
        ata = ata.trim()
        let processo = registro['numero']
        if(ata.includes(',') == false ){
            // await database('insert', `into cla_processo_atas (key_processo,ata) VALUES ('${processo}','${ata}' )`)   
        }
        if(ata.includes(',') == true){
        }
    }
}

async function pagina_licitatorios(){
    criar_conteudo()
 
    let restricao_de_registros = ''
    let restricao_somatorios = ''
    
    if(acessos['gerencia'].includes(setor_logado)){
        restricao_de_registros = ` AND gerencia = '${setor_logado}'`
        
        restricao_somatorios = `
            ,SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.gerencia = '${setor_logado}' THEN 1 ELSE 0 END) AS andamento,
            SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'S' AND t1.gerencia = '${setor_logado}' THEN 1 ELSE 0 END) AS finalizados,
            SUM(CASE WHEN  t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.gerencia = '${setor_logado}' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS processos_na_gerencia
        `
    }
    
    if(acessos['carga'].includes(setor_logado)){
        let carga = carga_logado[setor_logado]
        restricao_de_registros = ` AND carga = '${carga}'`
        
        restricao_somatorios = `
            ,SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS andamento,
            SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'S' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS finalizados,
            SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS processos_na_gerencia
        `
    }
    
    let dados = {
        
        destino: `Página Licitatórios`,
        
        atributos: `        
            pca, 
            gerencia, 
            carga, 
            numero, 
            etapa_atual, 
            DATEDIFF(CURRENT_DATE,desde2) as tempo_decorrido, 
            IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
            IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
            sistema, 
            objeto, 
            pe, 
            finalizado, 
            desde2 as ultima_movimentacao,
            ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante,
            primeira_homologacao2
        `,
        
        base:`
            FROM cla_processos t1
            JOIN cla_fluxo as t2
                ON t1.etapa_atual = t2.etapa
            WHERE sistema = 'S'
            ${restricao_de_registros}
        `,
        
        ordenacao: `ORDER BY t2.finalizado ASC, ( DATEDIFF(data_prevista2,CURRENT_DATE) ) ASC`,
        
        funcao_de_inserir: pagina_licitatorios_inserir_processo
    }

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
        
    resultados_sql = await database('select',`
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.gerencia = 'GAM' THEN 1 ELSE 0 END) AS andamento_gam,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.gerencia = 'GAMP' THEN 1 ELSE 0 END) AS andamento_gamp,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.gerencia = 'GAMC' THEN 1 ELSE 0 END) AS andamento_gamc,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.gerencia = 'GAMJ' THEN 1 ELSE 0 END) AS andamento_gamj,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.gerencia = 'GAS' THEN 1 ELSE 0 END) AS andamento_gas,
        
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA' THEN 1 ELSE 0 END) AS carga_cla,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA' THEN 1 ELSE 0 END) AS carga_ca,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAM' THEN 1 ELSE 0 END) AS carga_gam,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAMC' THEN 1 ELSE 0 END) AS carga_gamc,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAMP' THEN 1 ELSE 0 END) AS carga_gamp,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAS' THEN 1 ELSE 0 END) AS carga_gas,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/GAMJ' THEN 1 ELSE 0 END) AS carga_gamj,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/GL' THEN 1 ELSE 0 END) AS carga_gl,
            
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'S' AND t1.gerencia = 'GAM' THEN 1 ELSE 0 END) AS finalizado_gam,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'S' AND t1.gerencia = 'GAMP' THEN 1 ELSE 0 END) AS finalizado_gamp,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'S' AND t1.gerencia = 'GAMC' THEN 1 ELSE 0 END) AS finalizado_gamc,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'S' AND t1.gerencia = 'GAMJ' THEN 1 ELSE 0 END) AS finalizado_gamj,
        SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'S' AND t1.gerencia = 'GAS' THEN 1 ELSE 0 END) AS finalizado_gas,
            
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2025' AND t2.finalizado = 'N' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_andamento,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2025' AND t1.etapa_atual = 'Concluído' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_concluido,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2025' AND t2.etapa = 'Concluído parcialmente' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_concluido_parcialmente,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2025' AND t2.etapa = 'Arquivado' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_arquivado,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2025' AND t2.etapa = 'Suspenso' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_suspenso,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2025' AND t2.etapa = 'Cancelado' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_cancelado,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2025' AND t2.etapa = 'Sobrestado' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2025_sobrestado,
            
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2026' AND t2.finalizado = 'N' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_andamento,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2026' AND t2.etapa = 'Concluído' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_concluido,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2026' AND t2.etapa = 'Concluído parcialmente' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_concluido_parcialmente,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2026' AND t2.etapa = 'Arquivado' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_arquivado,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2026' AND t2.etapa = 'Suspenso' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_suspenso,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2026' AND t2.etapa = 'Cancelado' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_cancelado,
        SUM(CASE WHEN t1.sistema = 'S' AND t1.pca = '2026' AND t2.etapa = 'Sobrestado' ${restricao_de_registros} THEN 1 ELSE 0 END) AS pca2026_sobrestado
        
        ${restricao_somatorios}
            
        FROM cla_processos t1
        JOIN cla_fluxo t2 
        ON t1.etapa_atual = t2.etapa
    `)
    
    consultar_registros_mostrados(processosTot)
    
    elem('div',['id','graficos'],'', ['conteudo'], 'f display-flex w-100 hr-25 mt-1')
    
    pagina_licitatorios_graficos()
    
    criar_elemento({
        id: 'total_de_resultados',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 texto-centralizado',
        texto: '? Resultados',
        destino: ['conteudo']
    })
    
    elem('div',['id','licitatorios_container1'],'', ['conteudo'], 'f w-100 hr-2 pt-05')

    elem('input',['id','carga_input_pesquisa'],'', ['licitatorios_container1'], 'f df-c-c ml-1 w-10 h-100 texto-centralizado borda-radius')
    document.getElementById('carga_input_pesquisa').placeholder = 'Pesquise um Setor' 
    document.getElementById('carga_input_pesquisa').addEventListener('keyup',function(){
        pesquisar_cargas()
    })
    elem('select',['id','carga_select_pesquisa'],'', ['licitatorios_container1'], 'f bg-3484ac cor-white df-c-c ml-1 w-10 h-100 texto-centralizado borda-radius')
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
    
    elem('input',['id','conteudo_pesquisa'],'', ['licitatorios_container1'], 'f display-flex ml-1 w-27 h-100 texto-centralizado borda-radius')
    document.getElementById('conteudo_pesquisa').placeholder = 'Pesquise um processo'
    document.getElementById('conteudo_pesquisa').addEventListener('keyup',function(){
        let tecla = tecla_pressionada ( event )
        let pesquisa = document.getElementById('conteudo_pesquisa').value
        if ( tecla == 'Enter' || tecla == 'v' || pesquisa == '') {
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
        classes: 'f display-flex bg-3484ac cor-white ml-1 w-15 h-100 texto-centralizado borda-radius pointer',
        texto: 'Gerar PDF',
        destino: ['licitatorios_container1'],
        onClick: async () => {
            await paginacao_carregar_todos()
            
            print()
            
        }
    })

    criar_elemento({
        id: 'excel',
        tipo: 'div',
        classes: 'f display-flex bg-3484ac cor-white ml-1 w-15 h-100 texto-centralizado borda-radius pointer',
        texto: 'Gerar Excel',
        destino: ['licitatorios_container1'],
        onClick: async () => {
            let registros = await request_api({
                fluxo: 'obter_processos_licitatorios'
            })            

            let cabecalho = [
                'PCA',
                'Gerência',
                'Processo',
                'Objeto',
                'Etapa',
                'Descritivo Etapa',
                'Tempo Estimado',
                'Tempo Decorrido',
                'Carga',
                'Desde',
                'Tempo Restante para Conclusão',
                'Ano de Conclusão'
            ]
            
            let dados = []
    
            for(let c1 = 0; c1 < registros.dados.length; c1++){
                let r = registros.dados[c1]
                dados.push([
                    r['pca'],
                    r['gerencia'],
                    r['processo'],
                    r['objeto'],
                    r['etapa_atual'],
                    r['descricao_da_etapa'],
                    r['tempo_estimado'],
                    r['tempo_decorrido'],
                    r['carga'],
                    converter_data_database_para_normal( r['ultima_movimentacao'] ),
                    r['tempo_restante'],
                    converter_data_database_para_normal(r['primeira_homologacao'])
                ])
            }
        
            gerar_planilha('Processos Licitatórios','Registros',cabecalho, dados, 15)

            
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
        classes: `f bg-3484ac df w-100 texto-centralizado scroll-y-invisivel pt-05 font-07`,
        destino: ['tabela']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'registros',
        classes: 'f w-100 scroll-y-invisivel hr-30',
        destino: ['tabela'],
        onScroll: () => {
            paginacao_carregar_mais_registros()
        }
    })
    
    pagina_licitatorios_cabecalho()
    await paginacao_iniciar(dados)
    
    
}

function pagina_licitatorios_cabecalho(){
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8`,
        texto: '<b>TIPO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>PCA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8`,
        texto: '<b>GERÊNCIA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        id: 'cabecalho_processo',
        tipo: 'div',
        classes: `visao_geral_processo f df-c-c bg-3484ac cor-white w-10`,
        texto: `<b>PROCESSO</b>`,
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-13`,
        texto: '<b>OBJETO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8`,
        texto: '<b>ETAPA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10`,
        texto: '<b>DESCRITIVO<br>ETAPA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>TEMPO ESTIMADO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>TEMPO DECORRIDO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10`,
        texto: '<b>CARGA</b>',
        destino: ['cabecalho']
    })
    

    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>DESDE</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-7`,
        texto: '<b>TEMPO RESTANTE<br>PARA CONCLUSÃO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>ANO DE CONCLUSÃO</b>',
        destino: ['cabecalho']
    })
}

function pagina_licitatorios_grafico_pca2026(){
    const dataY = [
        parseInt(resultados_sql[0]['pca2026_andamento']),
        parseInt(resultados_sql[0]['pca2026_concluido']),
        parseInt(resultados_sql[0]['pca2026_concluido_parcialmente']),
        parseInt(resultados_sql[0]['pca2026_arquivado']),
        parseInt(resultados_sql[0]['pca2026_suspenso']),
        parseInt(resultados_sql[0]['pca2026_cancelado']),
        parseInt(resultados_sql[0]['pca2026_sobrestado'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_pca2026_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_pca2026'],'', ['pagina_geral_grafico_pca2026_container'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'pagina_geral_grafico_pca2026',
        titulo: `PCA 2026 (${soma})`,
        orientacao: 'x',
        legendas: pcaX,
        valores: dataY,
        cores: get_cores_pca(),
        onClick: async (indice, legenda,valor) => {
            let tipo = 'PCA 2026'
            tipo = tipo.replace('PCA ', '')
            if(elemento == 'Em andamento'){
                paginacao_filtro_grafico(`AND finalizado = 'N' AND pca = '${tipo}'`)
            }
            if(elemento != 'Em andamento'){
                paginacao_filtro_grafico(`AND finalizado = 'S' AND pca = '${tipo}' AND etapa_atual = '${legenda}'`)
            }
        }
    }) 
}

function pagina_licitatorios_grafico_andamento(){
    const dataY = [
        parseInt(resultados_sql[0]['andamento_gam']),
        parseInt(resultados_sql[0]['andamento_gamc']),
        parseInt(resultados_sql[0]['andamento_gamj']),
        parseInt(resultados_sql[0]['andamento_gamp']),
        parseInt(resultados_sql[0]['andamento_gas'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_andamento_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_andamento'],'', ['pagina_geral_grafico_andamento_container'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'pagina_geral_grafico_andamento',
        titulo: `Processos em Andamento (${soma})`,
        legendas: gerenciasX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            await paginacao_filtro_grafico(`AND finalizado = 'N' and gerencia = '${legenda}'`)
        } 
        // mark
    })
}

function pagina_licitatorios_grafico_finalizados(){
    const dataY = [
        parseInt(resultados_sql[0]['finalizado_gam']),
        parseInt(resultados_sql[0]['finalizado_gamc']),
        parseInt(resultados_sql[0]['finalizado_gamj']),
        parseInt(resultados_sql[0]['finalizado_gamp']),
        parseInt(resultados_sql[0]['finalizado_gas'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_finalizados_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_finalizados'],'', ['pagina_geral_grafico_finalizados_container'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'pagina_geral_grafico_finalizados',
        titulo: `Processos Finalizados (${soma})`,
        legendas: gerenciasX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            await paginacao_filtro_grafico(`AND finalizado = 'S' and gerencia = '${legenda}'`)
        } 
    })
}

function pagina_licitatorios_grafico_cargas(){
    const dataY = [
        parseInt(resultados_sql[0]['carga_cla']),
        parseInt(resultados_sql[0]['carga_ca']),
        parseInt(resultados_sql[0]['carga_gam']),
        parseInt(resultados_sql[0]['carga_gamc']),
        parseInt(resultados_sql[0]['carga_gamp']),
        parseInt(resultados_sql[0]['carga_gas']),
        parseInt(resultados_sql[0]['carga_gamj']),
        parseInt(resultados_sql[0]['carga_gl'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_cargas_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_cargas'],'', ['pagina_geral_grafico_cargas_container'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'pagina_geral_grafico_cargas',
        titulo: `Processos nas Gerências (${soma})`,
        legendas: cargasX,
        orientacao: 'y',
        valores: dataY,
        cores: get_cores_cargas(),
        onClick: async (indice, legenda,valor) => {
            await paginacao_filtro_grafico(`AND finalizado = 'N' and carga = '${legenda}'`)
        } 
    })
}

async function gerar_planilha(nome, aba, cabecalho, dados, largura_coluna) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(aba);

  const allData = [cabecalho, ...dados];

  allData.forEach((row, rowIndex) => {
    const excelRow = worksheet.getRow(rowIndex + 1);
    row.forEach((val, colIndex) => {
      const cell = excelRow.getCell(colIndex + 1);
      cell.value = val;

      // Estilo geral para todas as células: alinhamento ao centro + bordas
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };

      // Cabeçalho em negrito
      if (rowIndex === 0) {
        cell.font = { bold: true, size: 11 };
      }
    });
    excelRow.commit();
  });

  worksheet.columns.forEach(col => {
    col.width = largura_coluna;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nome}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

function pagina_licitatorios_graficos(){

    if(acessos['adm'].includes(setor_logado)){
        pagina_licitatorios_grafico_andamento()
        pagina_licitatorios_grafico_cargas()
        pagina_licitatorios_grafico_finalizados()
        // pagina_licitatorios_grafico_pca2025()
        // pagina_licitatorios_grafico_pca2026()
    }
    if(acessos['gerencia'].includes(setor_logado)){
        pagina_licitatorios_grafico_gerencia()
        pagina_licitatorios_grafico_carga()
        // pagina_licitatorios_grafico_pca2025()
        // pagina_licitatorios_grafico_pca2026()
    }
    
    if(acessos['carga'].includes(setor_logado)){
        pagina_licitatorios_grafico_carga_gerencial()
        pagina_licitatorios_grafico_carga()
        // pagina_licitatorios_grafico_pca2025()
        // pagina_licitatorios_grafico_pca2026()
    }
    pagina_geral_grafico_pca()
}

function pagina_licitatorios_grafico_gerencia(){
    const dataY = [
        parseInt(resultados_sql[0]['andamento']),
        parseInt(resultados_sql[0]['finalizados'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_gerenciac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_gerencia'],'', ['grafico_gerenciac'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_gerencia',
        titulo: `Processos ${setor_logado} (${soma})`,
        legendas: ['Em Andamento','Finalizados'],
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            if(legenda == 'Em Andamento') {
                paginacao_filtro_grafico(`AND finalizado = 'N' and gerencia = '${setor_logado}'`)
            }
            if(legenda == 'Finalizados') {
                paginacao_filtro_grafico(`AND finalizado = 'S' and gerencia = '${setor_logado}'`)
            }
        } 
    })
}

function pagina_licitatorios_grafico_carga_gerencial(){
    const dataY = [
        parseInt(resultados_sql[0]['andamento']),
        parseInt(resultados_sql[0]['finalizados'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_gerenciac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_gerencia'],'', ['grafico_gerenciac'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_gerencia',
        titulo: `Processos ${setor_logado} (${soma})`,
        legendas: ['Em Andamento','Finalizados'],
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            if(legenda == 'Em Andamento') {
                paginacao_filtro_grafico(`AND finalizado = 'N' and carga = '${carga_logado[setor_logado]}'`)
            }
            if(legenda == 'Finalizados') {
                paginacao_filtro_grafico(`AND finalizado = 'S' and carga = '${carga_logado[setor_logado]}'`)
            }
        } 
    })
}

function pagina_licitatorios_grafico_carga(){
    const dataY = [ parseInt(resultados_sql[0]['processos_na_gerencia']) ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_cargac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_carga'],'', ['grafico_cargac'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'grafico_carga',
        titulo: `Processos na Gerência (${soma})`,
        legendas: [setor_logado],
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            let setor = carga_logado[legenda]
            await paginacao_filtro_grafico(`AND finalizado = 'N' and carga = '${setor}'`)
        } 
    })
}

function pagina_licitatorios_grafico_pca2025(){
    const dataY = [
        parseInt(resultados_sql[0]['pca2025_andamento']),
        parseInt(resultados_sql[0]['pca2025_concluido']),
        parseInt(resultados_sql[0]['pca2025_concluido_parcialmente']),
        parseInt(resultados_sql[0]['pca2025_arquivado']),
        parseInt(resultados_sql[0]['pca2025_suspenso']),
        parseInt(resultados_sql[0]['pca2025_cancelado']),
        parseInt(resultados_sql[0]['pca2025_sobrestado'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_pca2025_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_pca2025'],'', ['pagina_geral_grafico_pca2025_container'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'pagina_geral_grafico_pca2025',
        titulo: `PCA 2025 (${soma})`,
        orientacao: 'x',
        legendas: pcaX,
        valores: dataY,
        cores: get_cores_pca(),
        onClick: async (indice, legenda,valor) => {
            let tipo = 'PCA 2025'
            tipo = tipo.replace('PCA ', '')
            if(elemento == 'Em andamento'){
                paginacao_filtro_grafico(`AND finalizado = 'N' AND pca = '${tipo}'`)
            }
            if(elemento != 'Em andamento'){
                paginacao_filtro_grafico(`AND finalizado = 'S' AND pca = '${tipo}' AND etapa_atual = '${legenda}'`)
            }
        }
    }) 
}

function visao_licitatorios_reexibir_processos(){
 var quantidade = 0
 registros_mostrados = []
 for(var c1 = 0; c1 < processos.length; c1++){
  mostrar_processo_licitatorio(c1)
  registros_mostrados.push(processos[c1].get('numero'))
  quantidade += 1
 }
 document.getElementById('conteudo_pesquisa').value = ''
 document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSO</b>`
}

function ocultar_processos_licitatorios(){
    for(let c1 = 0; c1 < processosTot.length; c1++){
        document.getElementsByClassName('visao_geral_registro')[c1].style.display = 'none'
    }
}

function mostrar_processo_licitatorio(indice){
    document.getElementsByClassName('visao_geral_registro')[indice].style.display = 'flex'
}

function filtrarProcessos2(gerencia){

    registros_mostrados = []
    ocultar_processos_licitatorios()

    var quantidade = 0

    for(var c1 = 0; c1 < processos.length; c1++){
     var etapa_atual = processos[c1].get('etapa_atual')
     var gerencia2 = processos[c1].get('carga')

     if(etapas_finalizadas.includes(etapa_atual) == false ){
      if(gerencia == gerencia2){
       registros_mostrados.push(processos[c1].get('numero'))
       mostrar_processo_licitatorio(c1)
       acabou = 's'
       quantidade += 1
      }
     }
    }

    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSO</b>`
}

function filtrarProcessos4(gerencia){
  
    registros_mostrados = []
    ocultar_processos_licitatorios()

    var quantidade = 0

    for(var c1 = 0; c1 < processos.length; c1++){
     var etapa_atual = processos[c1].get('etapa_atual')
     var pca = processos[c1].get('pca')
     if(pca == '2025'){
      if(gerencia == 'Em andamento'){
       if(etapa_atual.includes('Etapa') || etapa_atual == ''){
        registros_mostrados.push(processos[c1].get('numero'))
        mostrar_processo_licitatorio(c1)
        quantidade += 1
       }
      }
      if(gerencia != 'Em andamento'){
       if(gerencia == etapa_atual){
        registros_mostrados.push(processos[c1].get('numero'))
        mostrar_processo_licitatorio(c1)
        quantidade += 1
       }
      }
     }

    }

    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSO</b>`
}

function filtrar_visao_licitatorios_andamento(gerencia){

 registros_mostrados = []
 ocultar_processos_licitatorios()

 var quantidade = 0
 for(var c1 = 0; c1 < processosTot.length; c1++){
  if(gerencia == processosTot[c1].get('gerencia') &&  etapas_finalizadas.includes(processosTot[c1].get('etapa_atual')) == false ){
   mostrar_processo_licitatorio(c1)
   registros_mostrados.push(processosTot[c1].get('numero'))
   quantidade += 1
  }
 }
 document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSO</b>`
}

function filtrar_visao_licitatorios_concluidos(gerencia){

 ocultar_processos_licitatorios()
 registros_mostrados = []

 var quantidade = 0
 for(var c1 = 0; c1 < processosTot.length; c1++){
  if(gerencia == processosTot[c1].get('gerencia') && etapas_finalizadas.includes(processosTot[c1].get('etapa_atual')) ){
   mostrar_processo_licitatorio(c1)
   registros_mostrados.push(processosTot[c1].get('numero'))
   quantidade += 1
  }
 }
 document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSO</b>`
}

async function pagina_prorrogacao(){
    criar_conteudo()
    
    let restricao_de_registros = ''
    let restricao_somatorios = ''
    
    if(acessos['gerencia'].includes(setor_logado)){
        restricao_de_registros = ` AND gerencia = '${setor_logado}'`
        
        restricao_somatorios = `
            ,SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.gerencia = '${setor_logado}' THEN 1 ELSE 0 END) AS andamento,
            SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'S' AND t1.gerencia = '${setor_logado}' THEN 1 ELSE 0 END) AS finalizados,
            SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.gerencia = '${setor_logado}' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS processos_na_gerencia
        `
    }
    
    if(acessos['carga'].includes(setor_logado)){
        let carga = carga_logado[setor_logado]
        restricao_de_registros = ` AND carga = '${carga}'`
        
        restricao_somatorios = `
            ,SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS andamento,
            SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'S' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS finalizados,
            SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS processos_na_gerencia
        `
    }
    
    let dados = {
        
        destino: 'Página Prorrogação',
        
        atributos: `        
            data_upload,
            numero,
            objeto,
            data_autuacao,
            data_prevista2,
            gerencia,
            statuss,
            pca,
            pesquisa_finalizada,
            passou_pg,
            t1.etapa,
            etapa_atual,
            etapa_status,
            tempo_estimado,
            tempo_decorrido,
            carga,
            desde2 AS ultima_movimentacao,
            pe,
            licitacao_realizacao2,
            fase_interna,
            primeira_homologacao2,
            fase_externa,
            prazo, 
            etapa_atual,
            sistema ,
            finalizado, 
            sistema,
            ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) as tempo_decorrido, 
            IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
            IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
            ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante
        `,
        
        base:`
            FROM cla_processos t1
            JOIN cla_fluxo t2
                ON t1.etapa_atual = t2.etapa
            WHERE t1.sistema = 'N'
            ${restricao_de_registros}   
        `,
        
        ordenacao: `ORDER BY t2.finalizado ASC, ( DATEDIFF(data_prevista2,CURRENT_DATE) ) ASC`,
        
        funcao_de_inserir: pagina_prorrogacao_inserir_processo
    }
    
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
        
    resultados_sql = await database('select',`
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.gerencia = 'GAM' THEN 1 ELSE 0 END) AS andamento_gam,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.gerencia = 'GAMP' THEN 1 ELSE 0 END) AS andamento_gamp,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.gerencia = 'GAMC' THEN 1 ELSE 0 END) AS andamento_gamc,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.gerencia = 'GAMJ' THEN 1 ELSE 0 END) AS andamento_gamj,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.gerencia = 'GAS' THEN 1 ELSE 0 END) AS andamento_gas,
            
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA' THEN 1 ELSE 0 END) AS carga_cla,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA' THEN 1 ELSE 0 END) AS carga_ca,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAM' THEN 1 ELSE 0 END) AS carga_gam,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAMC' THEN 1 ELSE 0 END) AS carga_gamc,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAMP' THEN 1 ELSE 0 END) AS carga_gamp,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAS' THEN 1 ELSE 0 END) AS carga_gas,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/GAMJ' THEN 1 ELSE 0 END) AS carga_gamj,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/GL' THEN 1 ELSE 0 END) AS carga_gl,
            
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'S' AND t1.gerencia = 'GAM' THEN 1 ELSE 0 END) AS finalizado_gam,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'S' AND t1.gerencia = 'GAMP' THEN 1 ELSE 0 END) AS finalizado_gamp,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'S' AND t1.gerencia = 'GAMC' THEN 1 ELSE 0 END) AS finalizado_gamc,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'S' AND t1.gerencia = 'GAMJ' THEN 1 ELSE 0 END) AS finalizado_gamj,
        SUM(CASE WHEN t1.sistema = 'N' AND t2.finalizado = 'S' AND t1.gerencia = 'GAS' THEN 1 ELSE 0 END) AS finalizado_gas
        
        ${restricao_somatorios}
            
        FROM cla_processos t1
        LEFT JOIN cla_fluxo t2 
        ON t1.etapa_atual = t2.etapa
    `)
    
    consultar_registros_mostrados(processosTot)
    
    elem('div',['id','graficos'],'', ['conteudo'], 'f display-flex w-100 hr-25 mt-1')
    
    pagina_prorrogacao_graficos()
    
    criar_elemento({
        id: 'total_de_resultados',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 texto-centralizado',
        texto: '? Resultados',
        destino: ['conteudo']
    })

    elem('div',['id','geral_container1'],'', ['conteudo'], 'f w-100 hr-2 pt-05')

    elem('input',['id','carga_input_pesquisa'],'', ['geral_container1'], 'f df-c-c ml-1 w-10 h-100 texto-centralizado borda-radius')
    document.getElementById('carga_input_pesquisa').placeholder = 'Pesquise um Setor' 
    document.getElementById('carga_input_pesquisa').addEventListener('keyup',function(){
        pesquisar_cargas()
    })
    
    elem('select',['id','carga_select_pesquisa'],'', ['geral_container1'], 'f bg-3484ac cor-white df-c-c ml-1 w-10 h-100 texto-centralizado borda-radius')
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

    elem('input',['id','conteudo_pesquisa'],'', ['geral_container1'], 'f display-flex ml-1 w-44 h-100 texto-centralizado borda-radius')
    document.getElementById('conteudo_pesquisa').placeholder = 'Pesquise um processo'
    document.getElementById('conteudo_pesquisa').addEventListener('keyup',function(){
        let tecla = tecla_pressionada ( event )
        let pesquisa = document.getElementById('conteudo_pesquisa').value
        if ( tecla == 'Enter' || tecla == 'v' || pesquisa == '') {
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
        classes: 'f display-flex bg-3484ac cor-white ml-1 w-15 h-100 texto-centralizado borda-radius pointer',
        texto: 'Gerar PDF',
        destino: ['geral_container1'],
        onClick: async () => {
            await paginacao_carregar_todos()
            
            print()
            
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
        classes: `f bg-3484ac w-100 hr-2 texto-centralizado pt-05 font-07`,
        destino: ['tabela']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'registros',
        classes: 'f w-100 scroll-y-invisivel hr-30',
        destino: ['tabela'],
        onScroll: () => {
            paginacao_carregar_mais_registros()
        }
    })
    
    pagina_prorrogacao_cabecalho()
    
    await paginacao_iniciar(dados)
    
}

function pagina_prorrogacao_cabecalho(){
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8 h-100`,
        texto: '<b>TIPO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8 h-100`,
        texto: '<b>GERÊNCIA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        id: 'cabecalho_processo',
        tipo: 'div',
        classes: `visao_geral_processo f df-c-c bg-3484ac h-100 cor-white w-10`,
        texto: `<b>PROCESSO</b>`,
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-18 h-100`,
        texto: '<b>OBJETO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8 h-100`,
        texto: '<b>ETAPA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10 h-100`,
        texto: '<b>DESCRITIVO<br>ETAPA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5 h-100`,
        texto: '<b>TEMPO ESTIMADO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5 h-100`,
        texto: '<b>TEMPO DECORRIDO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10 h-100`,
        texto: '<b>CARGA</b>',
        destino: ['cabecalho']
    })
    

    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5 h-100`,
        texto: '<b>DESDE</b>',
        destino: ['cabecalho']
    })
    
    // TEMPO RESTANTE ============================================================================================
    
    criar_elemento({
        tipo: 'div',
        id: 'tempo_restante_container',
        classes: 'f bg-3484ac cor-white w-7 h-100 relative',
        destino: ['cabecalho'],
        onMouseEnter: () => {
            document.getElementById('tempo_restante_submenu').style.display = 'block'
        },
        onMouseLeave: () => {
            document.getElementById('tempo_restante_submenu').style.display = 'none'
        }
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'tempo_restante',
        classes: 'w-100 h-100 df-c-c absolute',
        texto: '<b>TEMPO RESTANTE PARA CONCLUSÃO</b>', 
        destino: ['tempo_restante_container']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'tempo_restante_submenu',
        classes: 'bg-9fd1e7 cor-white absolute w-100 abaixo none',
        destino: ['tempo_restante_container']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-100 pointer bg-3a9cca mt-05 pt-05',
        destino: ['tempo_restante_submenu'],
        texto: '<b>Todos</b>', 
        onClick: () => {
            paginacao_filtro_4('')
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-100 pointer bg-3a9cca mt-05 pt-05',
        destino: ['tempo_restante_submenu'],
        texto: '<b>Atrasados</b>', 
        onClick: () => {
            paginacao_filtro_4(`AND ( ( DATEDIFF(data_prevista2,CURRENT_DATE) ) <= 0 AND finalizado = 'N' )`)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-100 pointer bg-3a9cca mt-05 pt-05',
        destino: ['tempo_restante_submenu'],
        texto: '<b>Em dia</b>', 
        onClick: () => {
            paginacao_filtro_4(`AND ( ( DATEDIFF(data_prevista2,CURRENT_DATE) ) > 0 AND finalizado = 'N' )`)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-100 pointer bg-3a9cca mt-05 pt-05',
        destino: ['tempo_restante_submenu'],
        texto: 'Sem Registro', 
        onClick: () => {
            paginacao_filtro_4(`AND ( DATEDIFF(data_prevista2,CURRENT_DATE) ) is NULL AND finalizado = 'N'`)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-100 pointer bg-3a9cca mt-05 pt-05',
        destino: ['tempo_restante_submenu'],
        texto: 'Finalizados', 
        onClick: () => {
            paginacao_filtro_4(`AND finalizado = 'S'`)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>ANO DE CONCLUSÃO</b>',
        destino: ['cabecalho']
    })
    
}

function pagina_prorrogacao_grafico_andamento(){
    const dataY = [
        parseInt(resultados_sql[0]['andamento_gam']),
        parseInt(resultados_sql[0]['andamento_gamc']),
        parseInt(resultados_sql[0]['andamento_gamj']),
        parseInt(resultados_sql[0]['andamento_gamp']),
        parseInt(resultados_sql[0]['andamento_gas'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_andamento_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_andamento'],'', ['pagina_geral_grafico_andamento_container'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'pagina_geral_grafico_andamento',
        titulo: `Processos em Andamento (${soma})`,
        legendas: gerenciasX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_grafico(`AND finalizado = 'N' and gerencia = '${legenda}'`)
        } 
    })
}

function filtrar_processos_prorrogacao_andamento(elemento){
    var quantidade = 0
    registros_mostrados = []
    ocultar_processos_prorrogacao()
    for(let c1 = 0; c1 < processosTot.length; c1++){
        let registro = processosTot[c1]
        let gerencia = registro['gerencia']
        let etapa = registro['etapa_atual']
        let numero = registro['numero']
        let finalizado = registro['finalizado']
        if(elemento == gerencia && finalizado == 'N'){
            quantidade += 1
            mostrar_processo_prorrogacao(c1)
            registros_mostrados.push(numero)
        }
    }
    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSO</b>`
}

function pagina_prorrogacao_filtrar_finalizados(elemento){
    let quantidade = 0
    registros_mostrados = []
    ocultar_processos_prorrogacao()
    for(let c1 = 0; c1 < processosTot.length; c1++){
        let registro = processosTot[c1]
        let gerencia = registro['gerencia']
        let etapa = registro['etapa_atual']
        let numero = registro['numero']
        let finalizado = registro['finalizado']
        if(elemento == gerencia && finalizado == 'S' ){
            quantidade += 1
            mostrar_processo_prorrogacao(c1)
            registros_mostrados.push(numero)
         }
    }
    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSO</b>`
}

function pagina_prorrogacao_grafico_finalizados(){
    const dataY = [
        parseInt(resultados_sql[0]['finalizado_gam']),
        parseInt(resultados_sql[0]['finalizado_gamc']),
        parseInt(resultados_sql[0]['finalizado_gamj']),
        parseInt(resultados_sql[0]['finalizado_gamp']),
        parseInt(resultados_sql[0]['finalizado_gas'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_finalizados_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_finalizados'],'', ['pagina_geral_grafico_finalizados_container'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'pagina_geral_grafico_finalizados',
        titulo: `Processos Finalizados (${soma})`,
        legendas: gerenciasX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_grafico(`AND finalizado = 'S' and gerencia = '${legenda}'`)
        } 
    })
}

function pagina_prorrogacao_grafico_cargas(){
    const dataY = [
        parseInt(resultados_sql[0]['carga_cla']),
        parseInt(resultados_sql[0]['carga_ca']),
        parseInt(resultados_sql[0]['carga_gam']),
        parseInt(resultados_sql[0]['carga_gamc']),
        parseInt(resultados_sql[0]['carga_gamp']),
        parseInt(resultados_sql[0]['carga_gas']),
        parseInt(resultados_sql[0]['carga_gamj']),
        parseInt(resultados_sql[0]['carga_gl'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','pagina_geral_grafico_cargas_container'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','pagina_geral_grafico_cargas'],'', ['pagina_geral_grafico_cargas_container'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'pagina_geral_grafico_cargas',
        titulo: `Processos nas Gerências (${soma})`,
        legendas: cargasX,
        orientacao: 'y',
        valores: dataY,
        cores: get_cores_cargas(),
        onClick: async (indice, legenda,valor) => {
            await paginacao_filtro_grafico(`AND finalizado = 'N' and carga = '${legenda}'`)
        } 
    })
}

function pagina_prorrogacao_graficos(){
    
    if(acessos['adm'].includes(setor_logado)){
        pagina_prorrogacao_grafico_andamento()
        pagina_prorrogacao_grafico_cargas()
        pagina_prorrogacao_grafico_finalizados()
    }
    if(acessos['gerencia'].includes(setor_logado)){
        pagina_prorrogacao_grafico_gerencia()
        pagina_prorrogacao_grafico_carga()
    }
    if(acessos['carga'].includes(setor_logado)){
        pagina_prorrogacao_grafico_carga_gerencial()
        pagina_prorrogacao_grafico_carga()
    }
}

function pagina_prorrogacao_grafico_gerencia(){
    const dataY = [
        parseInt(resultados_sql[0]['andamento']),
        parseInt(resultados_sql[0]['finalizados'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_gerenciac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_gerencia'],'', ['grafico_gerenciac'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_gerencia',
        titulo: `Processos ${setor_logado} (${soma})`,
        legendas: ['Em Andamento','Finalizados'],
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: (indice, legenda,valor) => {
            if(legenda == 'Em Andamento') {
                paginacao_filtro_grafico(`AND finalizado = 'N' and gerencia = '${setor_logado}'`)
            }
            if(legenda == 'Finalizados') {
                paginacao_filtro_grafico(`AND finalizado = 'S' and gerencia = '${setor_logado}'`)
            }
        } 
    })
}

function pagina_prorrogacao_grafico_carga_gerencial(){
    const dataY = [
        parseInt(resultados_sql[0]['andamento']),
        parseInt(resultados_sql[0]['finalizados'])
    ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_gerenciac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_gerencia'],'', ['grafico_gerenciac'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_gerencia',
        titulo: `Processos ${setor_logado} (${soma})`,
        legendas: ['Em Andamento','Finalizados'],
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: (indice, legenda,valor) => {
            if(legenda == 'Em Andamento') {
                paginacao_filtro_grafico(`AND finalizado = 'N' and carga = '${carga_logado[setor_logado]}'`)
            }
            if(legenda == 'Finalizados') {
                paginacao_filtro_grafico(`AND finalizado = 'S' and carga = '${carga_logado[setor_logado]}'`)
            }
        } 
    })
}

function pagina_prorrogacao_grafico_carga(){
    const dataY = [ parseInt(resultados_sql[0]['processos_na_gerencia']) ] 
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_cargac'],'', ['graficos'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_carga'],'', ['grafico_cargac'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'grafico_carga',
        titulo: `Processos na Gerência (${soma})`,
        legendas: [setor_logado],
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async (indice, legenda,valor) => {
            let setor = carga_logado[legenda]
            await paginacao_filtro_grafico(`AND finalizado = 'N' and carga = '${setor}'`)
        } 
    })
}

function pagina_prorrogacao_filtro(filtro,elemento){
    registros_mostrados = []
    ocultar_processos_prorrogacao()

    let quantidade = 0
    for(let c1 = 0; c1 < processosTot.length; c1++){
        let mostrar = false
        let registro = processosTot[c1]
        let numero = registro['numero']
        let gerencia = registro['gerencia']
        let carga = registro['carga']
        let etapa_atual = registro['etapa_atual']
        let pca = registro['pca']
        let finalizado = registro['finalizado']
        if(filtro == 'gerencia'){
            if(elemento == 'Em Andamento' && finalizado == 'N'){
                mostrar = true
            }
            if(elemento == 'Finalizados' && finalizado == 'S'){
                mostrar = true
            }
        }
        if(filtro == 'carga'){
            if(elemento == gerencia && carga_logado[elemento] == carga && finalizado == 'N'){
                mostrar = true
            }
        }
        if(mostrar == true){
            registros_mostrados.push(numero)
            mostrar_processo_prorrogacao(c1)
            quantidade += 1
        }
    }
    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSO</b>`
}

function ocultar_processos_prorrogacao(){
 for(var c1 = 0; c1 < processosTot.length; c1++){
  ocultar_processo_prorrogacao(c1)
 }
}

function mostrar_processo_prorrogacao(indice){
 document.getElementsByClassName('visao_geral_registro')[indice].style.display = 'flex'
}

function ocultar_processo_prorrogacao(indice){
 document.getElementsByClassName('visao_geral_registro')[indice].style.display = 'none'
}

function visao_prorrogacao_pesquisar(){
    var pesquisa = app.utilidades.texto_maiusculo(document.getElementById('conteudo_pesquisa').value)
    let carga_selecionada = app.utilidades.texto_maiusculo(document.getElementById('carga_select_pesquisa').value)
    ocultar_processos_prorrogacao()
    var quantidade = 0
 
    var acabou = 'n'
    for(let c1 = 0; c1 < processosTot.length; c1++){
     
        let registro = processosTot[c1]
        let numero = app.utilidades.texto_maiusculo(registro['numero'])
        let tipo = app.utilidades.texto_maiusculo(sistema_tipo(registro['sistema']))
        let pca = app.utilidades.texto_maiusculo(registro['pca'])
        let objeto = app.utilidades.texto_maiusculo(registro['objeto'])
        let gerencia = app.utilidades.texto_maiusculo(registro['gerencia'])
        let carga = app.utilidades.texto_maiusculo(registro['carga'])
        let etapa_atual = app.utilidades.texto_maiusculo(registro['etapa_atual'])
        let pregao = app.utilidades.texto_maiusculo(registro['pe'])

        if( pesquisa == 'GAM' || pesquisa == 'GAMC' || pesquisa == 'GAMJ' || pesquisa == 'GAMP' ||  pesquisa == 'GAS' ){
            if(gerencia == pesquisa){
                if(registros_mostrados.findIndex(subarray => subarray.includes(numero)) != -1){
                    mostrar_processo_prorrogacao(c1)
                    quantidade += 1
                }
            }
            acabou = 's'
        }

        if( (numero.includes(pesquisa) || tipo.includes(pesquisa) || pca.includes(pesquisa) || objeto.includes(pesquisa) || carga.includes(pesquisa) || etapa_atual == pesquisa || pregao.includes(pesquisa)) && acabou == 'n'  ){
            if(registros_mostrados.findIndex(subarray => subarray.includes(numero)) != -1){
                if(carga_selecionada == 'TODOS' || carga_selecionada == carga){
                    mostrar_processo_prorrogacao(c1)
                    quantidade += 1
                }
            }
        }
    }
    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSO</b>`
}

async function pagina_contratacoes(){
    await pagina_contratacoes_dados()
    pagina_contratacoes_estrutura()
    pagina_contratacoes_tabela()
    pagina_contratacoes_graficos()
    
}

async function pagina_contratacoes_dados(){
    let consulta = ''
    let resultado = ''
    resultados_sql[0] = {}
    let restricao_de_registros = ''
    let restricao_somatorios = ''
    
    if(acessos['gerencia'].includes(setor_logado)){
        restricao_de_registros = ` AND gerencia = '${setor_logado}'`
        
        restricao_somatorios = `
            ,SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.gerencia = '${setor_logado}' THEN 1 ELSE 0 END) AS andamento,
            SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'S' AND t1.gerencia = '${setor_logado}' THEN 1 ELSE 0 END) AS finalizados,
            SUM(CASE WHEN  t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.gerencia = '${setor_logado}' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS processos_na_gerencia
        `
    }
    
    if(acessos['carga'].includes(setor_logado)){
        let carga = carga_logado[setor_logado]
        restricao_de_registros = ` AND carga = '${carga}'`
        
        restricao_somatorios = `
            ,SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS andamento,
            SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS finalizados,
            SUM(CASE WHEN t1.sistema = 'S' AND t2.finalizado = 'N' AND t2.finalizado = 'N' AND t1.carga = '${carga_logado[setor_logado]}' THEN 1 ELSE 0 END) AS processos_na_gerencia
        `
    }
  
    consulta = `
        pca, 
        gerencia, 
        carga, 
        numero, 
        etapa_atual, 
        artigo,
        DATEDIFF(CURRENT_DATE,desde2) as tempo_decorrido, 
        IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
        sistema, 
        objeto, 
        pe, 
        finalizado, 
        desde2 AS ultima_movimentacao,
        ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante
    FROM cla_processos t1
    JOIN cla_fluxo as t2
    ON t1.etapa_atual = t2.etapa
    WHERE sistema in ('2','3')
    ${restricao_de_registros}
    ORDER BY
        t2.finalizado ASC,
        ( DATEDIFF(data_prevista2,CURRENT_DATE) ) DESC
    `
    
    processosTot = await database('select',consulta)

    consultar_registros_mostrados(processosTot)
    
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
    
    resultado = await database('select',`
        SUM(CASE WHEN t1.sistema = '2' AND t2.finalizado = 'N' THEN 1 ELSE 0 END) AS dispensa_andamento,
        SUM(CASE WHEN t1.sistema = '2' AND t2.finalizado = 'S' THEN 1 ELSE 0 END) AS dispensa_finalizado,
        SUM(CASE WHEN t1.sistema = '3' AND t2.finalizado = 'N' THEN 1 ELSE 0 END) AS inex_andamento,
        SUM(CASE WHEN t1.sistema = '3' AND t2.finalizado = 'S' THEN 1 ELSE 0 END) AS inex_finalizado
        
        ${restricao_somatorios}
            
        FROM cla_processos t1
        JOIN cla_fluxo t2 
        ON t1.etapa_atual = t2.etapa
    `)
    resultados_sql[0]['dispensa_andamento'] = converter_para_inteiro(resultado[0]['dispensa_andamento'])
    resultados_sql[0]['dispensa_finalizado'] = converter_para_inteiro(resultado[0]['dispensa_finalizado'])
    resultados_sql[0]['inex_andamento'] = converter_para_inteiro(resultado[0]['inex_andamento'])
    resultados_sql[0]['inex_finalizado'] = converter_para_inteiro(resultado[0]['inex_finalizado'])
    
    resultado = await database('select',`
        artigo, count('*') as quantidade
        from cla_processos
        where sistema = '2'
        group by artigo
    `)
    resultados_sql[0]['dispensa_artigos'] = resultado
    
    resultado = await database('select',`
        artigo, count('*') as quantidade
        from cla_processos
        where sistema = '3'
        AND artigo <> ''
        group by artigo
    `)
    resultados_sql[0]['inex_artigos'] = resultado
}

function pagina_contratacoes_estrutura(){
    elem('div',['id','graficos'],'', ['conteudo'], 'f display-flex w-100 hr-20 mt-1') 
    
    elem('div',['id','geral_container1'],'', ['conteudo'], 'f w-100 hr-2 pt-05')

    elem('input',['id','carga_input_pesquisa'],'', ['geral_container1'], 'f df-c-c ml-1 w-10 h-100 texto-centralizado borda-radius')
    document.getElementById('carga_input_pesquisa').placeholder = 'Pesquise um Setor' 
    document.getElementById('carga_input_pesquisa').addEventListener('keyup',function(){
        pesquisar_cargas()
    })
    
    elem('select',['id','carga_select_pesquisa'],'', ['geral_container1'], 'f bg-3484ac cor-white df-c-c ml-1 w-10 h-100 texto-centralizado borda-radius')
    document.getElementById('carga_select_pesquisa').addEventListener('change',function(){
        visao_dispensa_pesquisar()
    })
    elem('option',['class',''],'Todos', ['carga_select_pesquisa'], 'bg-3484ac cor-white')
    elem('div',['id','container_cargas'],'', ['conteudo'], 'f w-100')
    inserir_cargas()
    ocultar_cargas_geral()

    elem('input',['id','conteudo_pesquisa'],'', ['geral_container1'], 'f display-flex ml-1 w-28 h-100 texto-centralizado borda-radius')
    document.getElementById('conteudo_pesquisa').placeholder = 'Pesquise um processo'
    document.getElementById('conteudo_pesquisa').addEventListener('keyup',function(){
        visao_dispensa_pesquisar()
    })
    
    elem('button',['id','processos_emergenciais'],'Processos Emergênciais', ['geral_container1'], 'f display-flex bg-3484ac cor-white ml-1 w-15 h-100 texto-centralizado borda-radius pointer')
    document.getElementById('processos_emergenciais').addEventListener('click',async function(){
        historico_adicionar_pagina( 
            async () => {
                await pagina_processos_emergenciais()
            }
        )
                            
        historico_pagina_atual()

    })

    elem('button',['id','pdf'],'Gerar PDF', ['geral_container1'], 'f display-flex bg-3484ac cor-white ml-1 w-15 h-100 texto-centralizado borda-radius pointer')
    document.getElementById('pdf').addEventListener('click',function(){
        print()
    })
}

async function pagina_processos_emergenciais(){
    criar_conteudo()
    
    
    criar_elemento({
        id: 'graficos7',
        tipo: 'div',
        classes: 'f w-100 hr-25 df-c-c',
        destino: ['conteudo']
    })

    criar_elemento({
        id: 'total_de_resultados',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 texto-centralizado',
        texto: '? Resultados',
        destino: ['conteudo']
    })
    
    // aquii
    app.utilidades.criar_card_filtros()
    
    criar_elemento({
        id: 'filtro_processo',
        tipo: 'input',
        classes: 'f w-15 h-100 borda-radius texto-centralizado borda-gray',
        placeholder: 'Processo',
        destino: ['filtros'],
        onFiltro: () =>{
            let elemento = document.getElementById('filtro_processo').value
            if(elemento == ''){
                paginacao_filtro_1(``)   
            }
            else{
                paginacao_filtro_1(`AND numero LIKE '%${elemento}%'`)
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_objeto',
        tipo: 'input',
        classes: 'f w-15 h-100 borda-radius texto-centralizado borda-gray',
        placeholder: 'Objeto',
        destino: ['filtros'],
        onFiltro: () =>{
            let elemento = document.getElementById('filtro_objeto').value
            if(elemento == ''){
                paginacao_filtro_2(``)   
            }
            else{
                paginacao_filtro_2(`AND objeto LIKE '%${elemento}%'`)
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_despesa',
        tipo: 'input',
        classes: 'f w-15 h-100 borda-radius texto-centralizado borda-gray',
        placeholder: 'Elemento da Despesa',
        destino: ['filtros'],
        onFiltro: () =>{
            let elemento = document.getElementById('filtro_despesa').value
            if(elemento == ''){
                paginacao_filtro_3(``)   
            }
            else{
                paginacao_filtro_3(`AND elemento_da_despesa LIKE '%${elemento}%'`)
            }
        }
    })

    criar_elemento({
        id: 'pdf',
        tipo: 'div',
        classes: 'f display-flex bg-3484ac cor-white w-15 h-100 texto-centralizado borda-radius pointer',
        texto: 'Gerar PDF',
        destino: ['filtros'],
        onClick: async () => {
            await paginacao_carregar_todos()
            
            print()
            
        }
    })

    criar_elemento({
        id: 'cabecalho',
        tipo: 'div',
        classes: 'f bg-3484ac cor-white w-98 ml-1 hr-2 d-flex font-07 mt-1',
        destino: ['conteudo']
    })
    
    let atributos = [
        'GERÊNCIA',
        'PROCESSO',
        'OBJETO',
        'ELEMENTO DA DESPESA',
        'VALOR',
        'ANO DA CONCLUSÃO'
    ]
    for(let c1 = 0; c1 < atributos.length; c1++){
        let atributo = atributos[c1]
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-20 df-c-c texto-centralizado',
            texto: atributo,
            destino: ['cabecalho']
        })

        criar_elemento({
            id: 'registros',
            tipo: 'div',
            classes: 'f w-98 ml-1 hr-35 bg-gray scroll-y-invisivel',
            destino: ['conteudo'],
            onScroll: () => {
                paginacao_carregar_mais_registros()
            }
        })
    }
    
    let dados = {
        destino: 'Catálogo',
        
        atributos: `
            gerencia,
            numero,
            objeto,
            elemento_da_despesa,
            emergencial_valor,
            ano_de_conclusao,
            emergencial_valor_total
        `,
        
        base: `
            FROM cla_processos
            WHERE sistema = 'E'
        `,
        
        ordenacao: '',
        
        funcao_de_inserir: inserir_registro_emergencial
    }

    await paginacao_iniciar(dados)
    
    await grafico_emergencial_anos()
    await grafico_emergencial_valor_anos()
    await grafico_emergencial_gerencias()
    await grafico_emergencial_gerencia()
}

async function grafico_emergencial_anos(){
    let dados = await database('select',`
            ano_de_conclusao,
            count(*) AS quantidade
        from cla_processos
        WHERE sistema = 'E'
        group by ano_de_conclusao
    `)
    
    const dataY = [] 
    let dataX = []
    
    for(let c1 = 0; c1 < dados.length; c1++){
        let registro = dados[c1]
        let ano = registro['ano_de_conclusao']
        let quantidade = registro['quantidade']
        dataX.push(ano)
        dataY.push(quantidade)
    }


    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_categoriac'],'', ['graficos7'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_categoria'],'', ['grafico_categoriac'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'grafico_categoria',
        titulo: `Conclusão por Ano (${soma})`,
        legendas: dataX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_grafico ( `AND ano_de_conclusao = '${legenda}'` )
        } 
    })
}

async function grafico_emergencial_valor_anos(){
    let dados = await database('select',`
            ano_de_conclusao,
            emergencial_valor_total
        from cla_processos
        WHERE sistema = 'E'
        group by ano_de_conclusao
    `)
    
    const dataY = [] 
    let dataX = []
    
    for(let c1 = 0; c1 < dados.length; c1++){
        let registro = dados[c1]
        let ano = registro['ano_de_conclusao']
        let quantidade = parseFloat(registro['emergencial_valor_total'])
        dataX.push(ano)
        dataY.push(quantidade)
    }
    
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_valoresc'],'', ['graficos7'], 'f w-30 h-100 graphics')
    
    elem('canvas',['id','grafico_valores'],'', ['grafico_valoresc'], 'f w-100 h-100')
    
    grafico_linhas({
        id: 'grafico_valores',
        titulo: `Valor Total Anual`,
        legendas: dataX,
        valores: dataY,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_grafico ( `AND emergencial_valor_total = '${valor}'` )
        } 
    })
}

async function grafico_emergencial_gerencias(){
    let dados = await database('select',`
            gerencia, 
            sum(emergencial_valor) as valor
        FROM cla_processos
        WHERE sistema = 'e'
        group BY gerencia
    `)
    
    const dataY = [] 
    let dataX = []
    
    for(let c1 = 0; c1 < dados.length; c1++){
        let registro = dados[c1]
        let gerencia = registro['gerencia']
        let quantidade = parseFloat(registro['valor'])
        quantidade = parseFloat(quantidade.toFixed(2))
        dataX.push(gerencia)
        dataY.push(quantidade)
    }
    
    const soma = somatorio(dataY)
    
    elem('div',['id','grafico_gerenciasc'],'', ['graficos7'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_gerencias'],'', ['grafico_gerenciasc'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_gerencias',
        titulo: `Valor por Gerência`,
        legendas: dataX,
        valores: dataY,
        orientacao: 'y',
        cores: get_cores_gerencias(),
        financeiro: true,
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_grafico ( `AND gerencia = '${legenda}'` )
            gerencia_selecionada = legenda
            await grafico_emergencial_gerencia()
        } 
    })
}


async function grafico_emergencial_gerencia(){
    let dados = await database('select',`
            ano_de_conclusao, 
            sum(emergencial_valor) as valor
        FROM cla_processos
        WHERE sistema = 'e'
        and gerencia = '${gerencia_selecionada}'
        group BY ano_de_conclusao
        ORDER BY ano_de_conclusao DESC
    `)
    
    const dataY = [] 
    let dataX = []
    let valoresTexto = []
    
    for(let c1 = 0; c1 < dados.length; c1++){
        let registro = dados[c1]
        let ano = registro['ano_de_conclusao']
        let quantidade = parseFloat(registro['valor']).toFixed(2)
        dataX.push(ano)
        dataY.push(quantidade)
    }
    
    for(let c1 = 0; c1 < dataY.length; c1++){
        valoresTexto.push(converter_valor_para_real(dataY[c1]))
    }
    
    
    const soma = somatorio(dataY)
    
    remover_elemento('grafico_gerenciac')
    elem('div',['id','grafico_gerenciac'],'', ['graficos7'], 'f w-20 h-100 graphics')
    
    elem('canvas',['id','grafico_gerencia'],'', ['grafico_gerenciac'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'grafico_gerencia',
        titulo: `Histórico de Valores da ${gerencia_selecionada}`,
        legendas: dataX,
        valores: dataY,
        orientacao: 'y',
        valoresTexto: valoresTexto,
        valores_externos: true,
        cores: get_cores_gerencias(),
        onClick: async(indice, legenda,valor) => {
            await paginacao_filtro_grafico ( `AND gerencia = '${gerencia_selecionada}' AND ano_de_conclusao = '${legenda}'` )
        } 
    })
}


function inserir_registro_emergencial(registro){
    let indice = paginacao['registros_adicionados']

    let gerencia = registro['gerencia']
    let numero = registro['numero']
    let objeto = texto_maiusculo(registro['objeto'])
    let elemento_da_despesa = registro['elemento_da_despesa']
    let emergencial_valor = registro['emergencial_valor']
    let ano_de_conclusao = registro['ano_de_conclusao']

    criar_elemento({
        id: `Registro${indice}`,
        tipo: 'div',
        classes: 'register f bg-F1EFEC w-100 mt-02 font-07 pt-05 d-flex ai-center',
        destino: ['registros']
    })

    let atributos = [
        gerencia,
        numero,
        objeto,
        elemento_da_despesa,
        emergencial_valor,
        ano_de_conclusao
    ]
    for(let c1 = 0; c1 < atributos.length; c1++){
        let atributo = atributos[c1]
        
        criar_elemento({
            tipo: 'div',
            classes: 'f w-20 texto-centralizado pointer',
            texto: atributo,
            destino: [`Registro${indice}`],
            onClickEsquerdo: () => {
                processoDados(numero)
            },
            onClickDireito: (e) => {
                copiar_texto(atributo)
                criar_balao_aviso("Texto copiado!", e.clientX + 10, e.clientY - 30, 1000, e);
            }
        })
    }

}

function pagina_contratacoes_tabela(){
    
    criar_elemento({
        tipo: 'div',
        id: 'tabela',
        classes: 'f w-98 mt-02 ml-1 mr-1',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'cabecalho',
        classes: `f bg-3484ac df w-100 texto-centralizado scroll-y-invisivel pt-05 font-07`,
        destino: ['tabela']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'registros',
        classes: 'f w-100 scroll-y-invisivel hr-30',
        destino: ['tabela']
    })
    
    pagina_contratacoes_cabecalho()
    pagina_contratacoes_inserir_processos()
}

function pagina_contratacoes_cabecalho(){
        criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8`,
        texto: '<b>TIPO</b>',
        destino: ['cabecalho']
    })

    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-9`,
        texto: '<b>ARTIGO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8`,
        texto: '<b>GERÊNCIA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `visao_geral_processo f df-c-c bg-3484ac cor-white w-10`,
        texto: `<b>PROCESSOS (${processosTot.length})</b>`,
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-14`,
        texto: '<b>OBJETO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8`,
        texto: '<b>ETAPA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10`,
        texto: '<b>DESCRITIVO<br>ETAPA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>TEMPO ESTIMADO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>TEMPO DECORRIDO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10`,
        texto: '<b>CARGA</b>',
        destino: ['cabecalho']
    })
    

    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>DESDE</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-7`,
        texto: '<b>TEMPO RESTANTE<br>PARA CONCLUSÃO</b>',
        destino: ['cabecalho']
    })
}

function pagina_contratacoes_inserir_processos(){
    
    let cor_fundo = 'F1EFEC'
    
    for(let c1 = 0; c1 < processosTot.length; c1++){
        let registro = processosTot[c1]
        let artigo = app.utilidades.texto_maiusculo(registro['artigo'])
        let pca = app.utilidades.texto_maiusculo( registro['pca'] )
        let gerencia = app.utilidades.texto_maiusculo( registro['gerencia'] )
        let carga = app.utilidades.texto_maiusculo( registro['carga'] )
        let numero = app.utilidades.texto_maiusculo( registro['numero'] )
        let etapa = app.utilidades.texto_maiusculo( registro['etapa_atual'] )
        let tempo_decorrido = registro['tempo_decorrido']
        let tempo_estimado = registro['tempo_estimado']
        let tipo = app.utilidades.texto_maiusculo( sistema_tipo( registro['sistema'] ) )
        let objeto = app.utilidades.texto_maiusculo( registro['objeto'] )
        let ultima_movimentacao = registro['ultima_movimentacao']
            ultima_movimentacao = converter_data_database_para_normal(ultima_movimentacao)
        let tempo_restante = registro['tempo_restante']
        let finalizado = registro['finalizado']
        if (finalizado == 'S'){
           tempo_restante = 'FINALIZADO' 
        }
        let descricao_da_etapa = app.utilidades.texto_maiusculo(registro['descricao_da_etapa'])

        
        elem2({
            id: `Registro${c1}`,
            tipo: 'div',
            classes: `visao_geral_registro df align-items-center f bg-${cor_fundo} w-100 font-07 mt-02 texto-centralizado pt-05 font-07 register`,
            destino: ['registros']
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'TIPO',
            destino: [`Registro${c1}`]
        })
            

        elem2({
            tipo: 'div',
            classes: `f w-8 pointer atributo_valor`,
            texto: tipo,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'ARTIGO',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-9 h-100 pointer atributo_valor`,
            texto: artigo,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })   
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'GERÊNCIA',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-8 pointer atributo_valor`,
            texto: gerencia,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        elem2({
            tipo: 'div',
            classes: 'visao_geral_copy_container f bg-F1EFEC w-1 h-100 texto-centralizado pointer}',
            destino: ['visao_geral_registro',c1],
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'PROCESSO',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-9 h-100 pointer atributo_valor`,
            texto: numero,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        elem2({
            tipo: 'div',
            classes: `visao_geral_copy f w-75 hr-1 pointer`,
            destino: ['visao_geral_copy_container',c1],
            imagem:['imagens/copy','png'],
            onClick: () => {
                copiar(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'OBJETO',
            destino: [`Registro${c1}`]
        })
 
        elem2({
            tipo: 'div',
            classes: `f w-14 h-100 pointer atributo_valor`,
            texto: objeto,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })   
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'ETAPA',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-8 h-100 pointer atributo_valor`,
            texto: etapa,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'DESCRIÇÃO',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-10 h-100 pointer atributo_valor`,
            texto: descricao_da_etapa,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'TEMPO ESTIMADO',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-5 h-100 pointer atributo_valor`,
            texto: tempo_estimado,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'TEMPO DECORRIDO',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-5 h-100 pointer atributo_valor`,
            texto: tempo_decorrido,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'CARGA',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-10 h-100 pointer atributo_valor`,
            texto: carga,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'ÚLTIMA MOVIMENTAÇÃO',
            destino: [`Registro${c1}`]
        })

        elem2({
            tipo: 'div',
            classes: `f w-5 h-100 pointer atributo_valor`,
            texto: ultima_movimentacao,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'TEMPO RESTANTE',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-7 h-100 pointer atributo_valor`,
            texto: tempo_restante,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
     
    }
}

function ocultar_processos_dispensa(){
    for(var c1 = 0; c1 < processosTot.length; c1++){
      document.getElementsByClassName('visao_geral_registro')[c1].style.display = 'none'
    }
}

function mostrar_processo_dispensa(indice){
    document.getElementsByClassName('visao_geral_registro')[indice].style.display = 'flex'
}

function visao_dispensa_pesquisar(){
    let pesquisa = document.getElementById('conteudo_pesquisa').value
    let carga_selecionada = app.utilidades.texto_maiusculo( document.getElementById('carga_select_pesquisa').value )
    pesquisa = app.utilidades.texto_maiusculo(pesquisa)
    ocultar_processos_dispensa()
    let quantidade = 0

    let acabou = 'n'
    for(let c1 = 0; c1 < processosTot.length; c1++){
        let registro = processosTot[c1]
        var numero = registro['numero']
        var tipo = app.utilidades.texto_maiusculo(sistema_tipo(registro['sistema']))
        var pca = app.utilidades.texto_maiusculo(registro['pca'])
        var objeto = app.utilidades.texto_maiusculo(registro['objeto'])
        var gerencia = app.utilidades.texto_maiusculo(registro['gerencia'])
        var carga = app.utilidades.texto_maiusculo(registro['carga'])
        var etapa_atual = app.utilidades.texto_maiusculo(registro['etapa_atual'])
        var pregao = app.utilidades.texto_maiusculo(registro['pe'])

        if( pesquisa == 'GAM' || pesquisa == 'GAMC' || pesquisa == 'GAMJ' || pesquisa == 'GAMP' ||  pesquisa == 'GAS' ){
            if(gerencia == pesquisa){
                if(registros_mostrados.findIndex(subarray => subarray.includes(numero)) != -1){
                    mostrar_processo_dispensa(c1)
                    quantidade += 1
                    acabou = 's'
                }
            }
        }  

        if( (numero.includes(pesquisa) || tipo.includes(pesquisa) || pca.includes(pesquisa) || objeto.includes(pesquisa) || carga.includes(pesquisa) || etapa_atual == pesquisa || pregao.includes(pesquisa)) && acabou == 'n'  ){
            if(registros_mostrados.findIndex(subarray => subarray.includes(numero)) != -1){
               if(carga_selecionada == 'TODOS' || carga_selecionada == carga){
                    mostrar_processo_dispensa(c1)
                    quantidade += 1   
                }
            }
        }
    }
    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSOS ( ${quantidade} )</b>`
}

function pagina_contratacoes_graficos(){
    if(acessos['adm'].includes(setor_logado) ){
        pagina_contratacoes_grafico_andamento()
        pagina_contratacoes_grafico_finalizados()
        pagina_contratacoes_grafico_artigos_dispensa()
        pagina_contratacoes_grafico_artigos_inex()   
    }
    else{
        document.getElementById('graficos').style.display = 'none'
    }
}

function pagina_contratacoes_grafico_andamento(){
    elem('div',['id','grafico_andamentoc'],'', ['graficos'], 'f w-20 h-100 graphics')
    elem('canvas',['id','grafico_andamento'],'', ['grafico_andamentoc'], 'f w-100 h-100')
    
    let valores = [ resultados_sql[0]['dispensa_andamento'] , resultados_sql[0]['inex_andamento'] ]
    let legendas = [ `Dispensa` , `Inexigibilidade` ]
    let soma = somatorio(valores)
  
    grafico11 = grafico_donutss({
        id: 'grafico_andamento',
        titulo: `Contratações Diretas em Andamento (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: ['#27548A','#3a9cca'],
        onClick: async (indice, legenda,valor) => {
            let tipo = tipo_sistema(legenda)
            await paginacao_filtro_grafico(`AND finalizado = 'N' and sistema = '${tipo}'`)
        } 
    })
}

function pagina_contratacoes_grafico_finalizados(){
    elem('div',['id','grafico_finalizadosc'],'', ['graficos'], 'f w-20 h-100 graphics')
    elem('canvas',['id','grafico_finalizados'],'', ['grafico_finalizadosc'], 'f w-100 h-100')
    
    let valores = [ resultados_sql[0]['dispensa_finalizado'] , resultados_sql[0]['inex_finalizado'] ]
    let legendas = [ `Dispensa` , `Inexigibilidade` ]
    let soma = somatorio(valores)
  
    grafico11 = grafico_donutss({
        id: 'grafico_finalizados',
        titulo: `Contratações Diretas Finalizadas (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: ['#27548A','#3a9cca'],
        onClick: async(indice, legenda,valor) => {
            let tipo = tipo_sistema(legenda)
            await paginacao_filtro_grafico(`AND finalizado = 'S' and sistema = '${tipo}'`)
        } 
    })
}

function pagina_contratacoes_grafico_artigos_dispensa(){
    elem('div',['id','grafico_artigos_dispensac'],'', ['graficos'], 'f w-20 h-100 graphics')
    elem('canvas',['id','grafico_artigos_dispensa'],'', ['grafico_artigos_dispensac'], 'f w-100 h-100')
    
    let valores = []
    let legendas = []
    for(let c1 = 0; c1 < resultados_sql[0]['dispensa_artigos'].length; c1++){
        let registro = resultados_sql[0]['dispensa_artigos'][c1]
        valores.push(registro['quantidade'])
        legendas.push(registro['artigo'])
    }
    let soma = somatorio(valores)
  
    grafico11 = grafico_donutss({
        id: 'grafico_artigos_dispensa',
        titulo: `Dispensas de Licitação (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: get_cores_gerencias(),
        onClick: (indice, legenda,valor) => {
            pagina_contratacoes_filtro('Artigo de Dispensa',legenda)
        } 
    })
}

function pagina_contratacoes_grafico_artigos_inex(){
    elem('div',['id','grafico_artigos_inexc'],'', ['graficos'], 'f w-20 h-100 graphics')
    elem('canvas',['id','grafico_artigos_inex'],'', ['grafico_artigos_inexc'], 'f w-100 h-100')
    
    let valores = []
    let legendas = []
    for(let c1 = 0; c1 < resultados_sql[0]['inex_artigos'].length; c1++){
        let registro = resultados_sql[0]['inex_artigos'][c1]
        valores.push(registro['quantidade'])
        legendas.push(registro['artigo'])
    }
    let soma = somatorio(valores)
  
    grafico11 = grafico_donutss({
        id: 'grafico_artigos_inex',
        titulo: `Inexigibilidade (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: get_cores_gerencias(),
        onClick: (indice, legenda,valor) => {
            pagina_contratacoes_filtro('Artigo de Inex',legenda)
        } 
    })
}

function pagina_contratacoes_filtro(filtro,elemento){
    registros_mostrados = []
    ocultar_processos_dispensa()
    let quantidade = 0
    for(let c1 = 0; c1 < processosTot.length; c1 ++){
        let mostrar = false
        let registro = processosTot[c1]
        let tipo = sistema_tipo(registro['sistema'])
        let numero = registro['numero']
        let artigo = registro['artigo']
        let finalizado = registro['finalizado']
        
        if(filtro == 'Andamento'){
            if(elemento == tipo && finalizado == 'N'){
                mostrar = true
            }
        }
        
        if(filtro == 'Finalizado'){
            if(elemento == tipo && finalizado == 'S'){
                mostrar = true
            }
        }
        
        if(filtro == 'Artigo de Dispensa'){
            if(elemento == artigo){
                mostrar = true
            }
        }
        
        if(filtro == 'Artigo de Inex'){
            if(elemento == artigo){
                mostrar = true
            }
        }
        
        if(mostrar == true){
            registros_mostrados.push(numero)
            mostrar_processo_dispensa(c1)
            quantidade += 1
        }
    }
    
    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSOS ( ${quantidade} ) </b>`
}

async function pagina_etapas(){
    criar_conteudo()

    if(grafico_etapas_tipo == 'Licitatório ( Fase Interna e Externa )'){
        processosTot = await database('select',`
                pca, 
                gerencia, 
                carga, 
                numero, 
                etapa_atual, 
                DATEDIFF(CURRENT_DATE,desde2) as tempo_decorrido, 
                IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
                sistema, 
                objeto, 
                pe, 
                finalizado, 
                desde2 AS ultima_movimentacao,
                IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
                ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante
            FROM cla_processos t1
            JOIN cla_fluxo as t2
                ON t1.etapa_atual = t2.etapa
            WHERE sistema = 'S'
        `)
    }
    if(grafico_etapas_tipo == 'Licitatório ( Fase Pré Contratual )'){
        processosTot = await database('select',`
                    pca, 
                    gerencia, 
                    carga, 
                    numero, 
                    etapa_atual, 
                    DATEDIFF(CURRENT_DATE,desde2) as tempo_decorrido, 
                    IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
                    sistema, 
                    objeto, 
                    pe, 
                    finalizado, 
                    desde2 AS ultima_movimentacao,
                    IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
                    ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante
                FROM cla_processos t1
                JOIN cla_fluxo as t2
                    ON t1.etapa_atual = t2.etapa
                WHERE sistema = 'S'
                AND finalizado = 'S'
        `)
    }
    if(grafico_etapas_tipo == 'Prorrogação'){
        processosTot = await database('select',`
                pca, 
                gerencia, 
                carga, 
                numero, 
                etapa_atual, 
                DATEDIFF(CURRENT_DATE,desde2) as tempo_decorrido, 
                IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
                sistema, 
                objeto, 
                pe, 
                finalizado, 
                desde2 AS ultima_movimentacao,
                IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
                ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante
            FROM cla_processos t1
                JOIN cla_fluxo as t2
            ON t1.etapa_atual = t2.etapa
            WHERE sistema = 'N'
        `)
    }
    
    // Cria o Container do Gráfico
    elem('div',['id','graficos'],'', ['conteudo'], 'f display-flex w-100 hr-30 mt-1')
    
    elem('div',['id','geral_container1'],'', ['conteudo'], 'f w-100 hr-2 pt-05')

    elem('select',['id','grafico_etapas_type'],'', ['geral_container1'], 'f bg-3484ac cor-white df-c-c ml-1 w-15 h-100 texto-centralizado borda-radius')
    elem('option',['class',''],'Licitatório ( Fase Interna e Externa )', ['grafico_etapas_type'], 'cor-white')
    elem('option',['class',''],'Licitatório ( Fase Pré Contratual )', ['grafico_etapas_type'], 'cor-white')
    elem('option',['class',''],'Prorrogação', ['grafico_etapas_type'], 'cor-white')
    document.getElementById('grafico_etapas_type').value = grafico_etapas_tipo 
    document.getElementById('grafico_etapas_type').addEventListener('change',function(){
        grafico_etapas_tipo = document.getElementById('grafico_etapas_type').value
        pagina_etapas()
    })

    elem('input',['id','carga_input_pesquisa'],'', ['geral_container1'], 'f df-c-c ml-1 w-10 h-100 texto-centralizado borda-radius')
    document.getElementById('carga_input_pesquisa').placeholder = 'Pesquise um Setor' 
    document.getElementById('carga_input_pesquisa').addEventListener('keyup',function(){
        pesquisar_cargas()
    })
    
    elem('select',['id','carga_select_pesquisa'],'', ['geral_container1'], 'f bg-3484ac cor-white df-c-c ml-1 w-10 h-100 texto-centralizado borda-radius')
    document.getElementById('carga_select_pesquisa').addEventListener('change',function(){
        visao_etapas_pesquisar()
    })
    elem('option',['class',''],'Todos', ['carga_select_pesquisa'], 'bg-3484ac cor-white')
    elem('div',['id','container_cargas'],'', ['conteudo'], 'f w-100')
    inserir_cargas()
    ocultar_cargas_geral()

    elem('input',['id','conteudo_pesquisa'],'', ['geral_container1'], 'f display-flex ml-1 w-28 h-100 texto-centralizado borda-radius')
    document.getElementById('conteudo_pesquisa').placeholder = 'Pesquise um processo'
    document.getElementById('conteudo_pesquisa').addEventListener('keyup',function(){
        visao_etapas_pesquisar()
    })
    
    elem('button',['id','pdf'],'Gerar PDF', ['geral_container1'], 'f display-flex bg-3484ac cor-white ml-1 w-15 h-100 texto-centralizado borda-radius pointer')
    document.getElementById('pdf').addEventListener('click',function(){
        print()
    })
    
    pagina_etapas_tabela()
    
    pagina_etapas_grafico()
    
}

function pagina_etapas_tabela(){
    
    criar_elemento({
        tipo: 'div',
        id: 'tabela',
        classes: 'f w-98 mt-02 ml-1 mr-1',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'cabecalho',
        classes: `f bg-3484ac df w-100 texto-centralizado scroll-y-invisivel pt-05`,
        destino: ['tabela']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'registros',
        classes: 'f w-100 scroll-y-invisivel hr-30',
        destino: ['tabela']
    })
    
    pagina_etapas_cabecalho()
    pagina_etapas_inserir_processos()
}

function pagina_etapas_cabecalho(){
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8 font-07`,
        texto: '<b>TIPO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5 font-07`,
        texto: '<b>PCA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8 font-07`,
        texto: '<b>GERÊNCIA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `visao_geral_processo f df-c-c bg-3484ac cor-white w-10 font-07`,
        texto: `<b>PROCESSOS (${processosTot.length})</b>`,
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-18 font-07`,
        texto: '<b>OBJETO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8 font-07`,
        texto: '<b>ETAPA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10 font-07`,
        texto: '<b>DESCRITIVO<br>ETAPA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5 font-07`,
        texto: '<b>TEMPO ESTIMADO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5 font-07`,
        texto: '<b>TEMPO DECORRIDO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10 font-07`,
        texto: '<b>CARGA</b>',
        destino: ['cabecalho']
    })
    

    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5 font-07`,
        texto: '<b>DESDE</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-7 font-07`,
        texto: '<b>TEMPO RESTANTE<br>PARA CONCLUSÃO</b>',
        destino: ['cabecalho']
    })
    
}

function pagina_etapas_inserir_processos(){
    
    let cor_fundo = 'F1EFEC'
    
    for(let c1 = 0; c1 < processosTot.length; c1++){
        let registro = processosTot[c1]
        let pca = app.utilidades.texto_maiusculo( registro['pca'] )
        let gerencia = app.utilidades.texto_maiusculo( registro['gerencia'] )
        let carga = app.utilidades.texto_maiusculo( registro['carga'] )
        let numero = app.utilidades.texto_maiusculo( registro['numero'] )
        let etapa = app.utilidades.texto_maiusculo( registro['etapa_atual'] )
        let tempo_decorrido = registro['tempo_decorrido']
        let tempo_estimado = registro['tempo_estimado']
        let tipo = app.utilidades.texto_maiusculo( sistema_tipo( registro['sistema'] ) )
        let objeto = app.utilidades.texto_maiusculo( registro['objeto'] )
        let ultima_movimentacao = registro['ultima_movimentacao']
            ultima_movimentacao = converter_data_database_para_normal(ultima_movimentacao)
        let tempo_restante = registro['tempo_restante']
        let descricao_da_etapa = app.utilidades.texto_maiusculo(registro['descricao_da_etapa'])

        elem2({
            id: `Registro${c1}`,
            tipo: 'div',
            classes: `visao_geral_registro df align-items-center f bg-${cor_fundo} w-100 font-07 mt-02 texto-centralizado pt-05 register`,
            destino: ['registros']
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'TIPO',
            destino: [`Registro${c1}`]
        })
        

        elem2({
            tipo: 'div',
            classes: `f w-8 pointer atributo_valor`,
            texto: tipo,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'PCA',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-5 pointer atributo_valor`,
            texto: pca,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'GERÊNCIA',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-8 pointer atributo_valor`,
            texto: gerencia,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        elem2({
            tipo: 'div',
            classes: 'visao_geral_copy_container f bg-F1EFEC w-1 h-100 texto-centralizado pointer}',
            destino: ['visao_geral_registro',c1],
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'PROCESSO',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-9 h-100 pointer atributo_valor`,
            texto: numero,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        elem2({
            tipo: 'div',
            classes: `visao_geral_copy f w-75 hr-1 pointer`,
            destino: ['visao_geral_copy_container',c1],
            imagem:['imagens/copy','png'],
            onClick: () => {
                copiar(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'OBJETO',
            destino: [`Registro${c1}`]
        })
 
        elem2({
            tipo: 'div',
            classes: `f w-18 h-100 pointer atributo_valor`,
            texto: objeto,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })   
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'ETAPA',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-8 h-100 pointer atributo_valor`,
            texto: etapa,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'DESCRIÇÃO',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-10 h-100 pointer atributo_valor`,
            texto: descricao_da_etapa,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'TEMPO ESTIMADO',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-5 h-100 pointer atributo_valor`,
            texto: tempo_estimado,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'TEMPO DECORRIDO',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-5 h-100 pointer atributo_valor`,
            texto: tempo_decorrido,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'CARGA',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-10 h-100 pointer atributo_valor`,
            texto: carga,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'ÚLTIMA MOVIMENTAÇÃO',
            destino: [`Registro${c1}`]
        })

        elem2({
            tipo: 'div',
            classes: `f w-5 h-100 pointer atributo_valor`,
            texto: ultima_movimentacao,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'TEMPO RESTANTE',
            destino: [`Registro${c1}`]
        })
        
        elem2({
            tipo: 'div',
            classes: `f w-7 h-100 pointer atributo_valor`,
            texto: tempo_restante,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
     
    }
}

function ocultar_processos_etapas(){
    for(var c1 = 0; c1 < processosTot.length; c1++){
      document.getElementsByClassName('visao_geral_registro')[c1].style.display = 'none'
    }
}

function mostrar_processo_etapas(indice){
    document.getElementsByClassName('visao_geral_registro')[indice].style.display = 'flex'
}

function visao_etapas_pesquisar(){
    var pesquisa = app.utilidades.texto_maiusculo(document.getElementById('conteudo_pesquisa').value)
    let carga_selecionada = app.utilidades.texto_maiusculo(document.getElementById('carga_select_pesquisa').value)
    ocultar_processos_etapas()

    quantidade = 0

    acabou = 'n'
    for(var c1 = 0; c1 < processosTot.length; c1++){
        let registro = processosTot[c1]
        var numero = registro['numero']
        var tipo = app.utilidades.texto_maiusculo(sistema_tipo(registro['sistema']))
        var pca = app.utilidades.texto_maiusculo(registro['pca'])
        var objeto = app.utilidades.texto_maiusculo(registro['objeto'])
        var gerencia = app.utilidades.texto_maiusculo(registro['gerencia'])
        var carga = app.utilidades.texto_maiusculo(registro['carga'])
        var etapa_atual = app.utilidades.texto_maiusculo(registro['etapa_atual'])
        var pregao = app.utilidades.texto_maiusculo(registro['pe'])

        if( pesquisa == 'GAM' || pesquisa == 'GAMC' || pesquisa == 'GAMJ' || pesquisa == 'GAMP' ||  pesquisa == 'GAS' ){
            if(gerencia == pesquisa){
                if(registros_mostrados.findIndex(subarray => subarray.includes(numero)) != -1){
                    mostrar_processo_etapas(c1)
                    quantidade += 1
                }
            }
            acabou = 's'
        }

        if( (numero.includes(pesquisa) || tipo.includes(pesquisa) || pca.includes(pesquisa) || objeto.includes(pesquisa) || carga.includes(pesquisa) || etapa_atual == pesquisa || pregao.includes(pesquisa)) && acabou == 'n'  ){
            if(registros_mostrados.findIndex(subarray => subarray.includes(numero)) != -1){
                if(carga_selecionada == 'TODOS' || carga_selecionada == carga){
                    mostrar_processo_etapas(c1)
                    quantidade += 1
                }
            }
        }
    }

    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSOS ( ${quantidade} )</b>`

}

async function pagina_etapas_grafico(){

    if(grafico_etapas_tipo == 'Licitatório ( Fase Interna e Externa )'){
        var result = await database('select',`
            etapa_atual,count(*)
            FROM cla_processos t1
            JOIN cla_fluxo t2
            ON t1.etapa_atual = t2.etapa
            WHERE finalizado = 'N'
            AND sistema = 'S'
            GROUP BY etapa_atual
            ORDER BY 
                count(*) DESC,
                t2.finalizado ASC,
                ( DATEDIFF(data_prevista2,CURRENT_DATE) ) DESC
        `)

        var result2 = await database('select',`
            count(*)
            FROM cla_processos t1
            JOIN cla_fluxo t2
            ON t1.etapa_atual = t2.etapa
            WHERE finalizado = 'S'
            AND sistema = 'S'
        `)
    }

    if(grafico_etapas_tipo == 'Licitatório ( Fase Pré Contratual )'){
        var result = await database('select',`
            etapa_atual,count(*)
            FROM cla_processos t1
            JOIN cla_fluxo t2
            ON t1.etapa_atual = t2.etapa
            WHERE finalizado = 'S'
            AND sistema = 'S'
            GROUP BY etapa_atual
            
            ORDER BY 
                count(*) DESC,
                t2.finalizado ASC,
                ( DATEDIFF(data_prevista2,CURRENT_DATE) ) DESC
        `)
    }

    if(grafico_etapas_tipo == 'Prorrogação'){
        var result = await database('select',`
            etapa_atual,count(*)
            FROM cla_processos t1
            JOIN cla_fluxo t2
            ON t1.etapa_atual = t2.etapa
            WHERE finalizado = 'N'
            AND sistema = 'N'
            GROUP BY etapa_atual
            ORDER BY 
                count(*) DESC,
                t2.finalizado ASC,
                ( DATEDIFF(data_prevista2,CURRENT_DATE) ) DESC
        `)
    }
        
    etapas_lista = []
    etapas_lista.push('Etapa 1')
    etapas_lista.push('Etapa 1.1')
    etapas_lista.push('Etapa 1.2')
    etapas_lista.push('Etapa 1.3')
    etapas_lista.push('Etapa 2')
    etapas_lista.push('Etapa 3')
    etapas_lista.push('Etapa 4')
    etapas_lista.push('Etapa 5')
    etapas_lista.push('Etapa 6')
    etapas_lista.push('Etapa 6.1')
    etapas_lista.push('Etapa 6.2')
    etapas_lista.push('Etapa 7')
    etapas_lista.push('Etapa 8')
    etapas_lista.push('Etapa 9')
    etapas_lista.push('Etapa 10')
    etapas_lista.push('Etapa 11')
    etapas_lista.push('Etapa 12')
    etapas_lista.push('Etapa 13')
    etapas_lista.push('Etapa 14')
    etapas_lista.push('Etapa 14.1')
    etapas_lista.push('Etapa 14.2')
    etapas_lista.push('Etapa 14.3')
    etapas_lista.push('Etapa 14.4')
    etapas_lista.push('Etapa 14.5')
    etapas_lista.push('Etapa 14.6')
    etapas_lista.push('Etapa 14.7')
    etapas_lista.push('Etapa 15')
    etapas_lista.push('Etapa 16')
    etapas_lista.push('Etapa 17')
    etapas_lista.push('Etapa 18')
    etapas_lista.push('Etapa 19')
    etapas_lista.push('Etapa 20')
    etapas_lista.push('Etapa 21')
    etapas_lista.push('Etapa 22')
    etapas_lista.push('Etapa 23')
    etapas_lista.push('Etapa 24')
    etapas_lista.push('Etapa 25')
    etapas_lista.push('Etapa 26')
    etapas_lista.push('Etapa 27')
    etapas_lista.push('Etapa 28')
    etapas_lista.push('Etapa 29')
    etapas_lista.push('Etapa 30')
    etapas_lista.push('Etapa 31')
    etapas_lista.push('Etapa 31.1')
    etapas_lista.push('Etapa 31.2')
    etapas_lista.push('Etapa 31.3')
    etapas_lista.push('Etapa 31.4')
    etapas_lista.push('Etapa 31.5')
    etapas_lista.push('Etapa 31.6')
    etapas_lista.push('Etapa 31.7')
    etapas_lista.push('Etapa 31.8')
    etapas_lista.push('Etapa 31.9')
    etapas_lista.push('Etapa 31.10')
    etapas_lista.push('Etapa 31.11')
    etapas_lista.push('Etapa 31.12')
    etapas_lista.push('Etapa 31.13')
    etapas_lista.push('Etapa 31.14')
    etapas_lista.push('Etapa 32')
    etapas_lista.push('Etapa 33')
    etapas_lista.push('Etapa 34')
    etapas_lista.push('Etapa 35')
    etapas_lista.push('Etapa 36')
    etapas_lista.push('Etapa 37')
    etapas_lista.push('Etapa 37.1')
    etapas_lista.push('Etapa 37.2')
    etapas_lista.push('Etapa 37.3')
    etapas_lista.push('Etapa 37.4')
    etapas_lista.push('Etapa 37.5')
    etapas_lista.push('Etapa 37.6')
    etapas_lista.push('Etapa 37.7')
    etapas_lista.push('Etapa 37.8')
    etapas_lista.push('Etapa 37.9')
    etapas_lista.push('Etapa 37.10')
    etapas_lista.push('Etapa 37.11')
    etapas_lista.push('Etapa 37.12')
    etapas_lista.push('Etapa 38')
    etapas_lista.push('Etapa 39')
    etapas_lista.push('Etapa 40')
    etapas_lista.push('Etapa 41')
    etapas_lista.push('Etapa 42')
    etapas_lista.push('Etapa 43')
    etapas_lista.push('Etapa 43.1')
    etapas_lista.push('Etapa 44')
    etapas_lista.push('Etapa 45')
    etapas_lista.push('Etapa 45.1')
    etapas_lista.push('Etapa 45.2')
    etapas_lista.push('Etapa 46')
    etapas_lista.push('Etapa 47')
    etapas_lista.push('Etapa 48')
    etapas_lista.push('Etapa 48.1')
    etapas_lista.push('Etapa 48.2')
    etapas_lista.push('Etapa 49')
    etapas_lista.push('Etapa 50')
    etapas_lista.push('Etapa 51')
    etapas_lista.push('Etapa 52')
    etapas_lista.push('Etapa 53')
    etapas_lista.push('Etapa 54')
    etapas_lista.push('Etapa 55')
    etapas_lista.push('Concluído')
    etapas_lista.push('Concluído parcialmente')
    etapas_lista.push('Arquivado')
    etapas_lista.push('Sugerido arquivamento')
    etapas_lista.push('Suspenso')
    etapas_lista.push('Cancelado')
    etapas_lista.push('Sobrestado')
    if(grafico_etapas_tipo == 'Prorrogação'){
        etapas_lista.push('Finalizado 01')
        etapas_lista.push('Finalizado 02')
        etapas_lista.push('Finalizado 03')
        etapas_lista.push('Finalizado 04')
        etapas_lista.push('Finalizado 05')
        etapas_lista.push('Finalizado 06')
    }
    etapas_lista.push('')

    grafico10x = []
    dataX = []
    dataY = []
        
    dataX2 = []
    dataY2 = []

    var soma = 0

    for(var c1 = 0; c1 < result.length; c1 ++){
        var etapa = result[c1]['etapa_atual']
        dataX.push(etapa)
        dataY.push(parseInt(result[c1]['count(*)']))
        soma += parseInt(result[c1]['count(*)'])
    }

    if(grafico_etapas_tipo == 'Licitatório ( Fase Interna e Externa )'){
        dataX.push('Concluído')
        dataY.push(parseInt(result2[0]['count(*)']))
    }

    for(var c1 = 0; c1 < etapas_lista.length; c1++){
        for(var c2 = 0; c2 < etapas_lista.length; c2++){
            if(etapas_lista[c1] == dataX[c2]){
                grafico10x.push(etapas_lista[c1])
                dataX2.push(etapas_lista[c1])
                dataY2.push(dataY[c2])
            }
        }
    }
    dataX = dataX2
    dataY = dataY2
        
    elem('div',['id','g10'],'', ['graficos'], 'f w-100 h-100 graphics2')
    elem('canvas',['id','grafico10'],'', ['g10'], 'f w-100 h-100')

    grafico10 = grafico_barras({
        id: 'grafico10',
        titulo: 'Etapas Registradas',
        orientacao: 'x',
        legendas: dataX,
        valores: dataY,
        cores: ['#27548A','#004ea2','#40b4e6', '#3484ac'],
        onClick: (indice, legenda,valor) => { pagina_etapas_filtrar_processos(legenda) }
    }) 

}

function pagina_etapas_filtrar_processos(etapa){
    ocultar_processos_etapas()
    let quantidade = 0
    registros_mostrados = []
    
    document.getElementById('carga_select_pesquisa').value = 'Todos'
    
    for(let c1 = 0; c1 < processosTot.length; c1++){
        let registro = processosTot[c1]
        let etapa_atual = registro['etapa_atual']
        let finalizado = registro['finalizado']
        let numero = registro['numero']

        if( etapa == 'Concluído') {
            if(finalizado == 'S' && grafico_etapas_tipo == 'Licitatório ( Fase Interna e Externa )'){
                registros_mostrados.push(numero)
                mostrar_processo_etapas(c1)
                quantidade += 1
            }
            if(grafico_etapas_tipo != 'Licitatório ( Fase Interna e Externa )' && etapa == etapa_atual){
                registros_mostrados.push(numero)
                mostrar_processo_etapas(c1)
                quantidade += 1
            }
        }

        if( etapa != 'Concluído' ) {
            if(etapa == etapa_atual){
                registros_mostrados.push(numero)
                mostrar_processo_etapas(c1)
                quantidade += 1
            }
        }
    }

    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSOS ( ${quantidade} )</b>`
}

async function pagina_alerta(subpagina){
    let data_atual = app.utilidades.obter_data_atual()
    ()
    criar_conteudo()

    elem('div',['id','impressao'],'', ['janela'], 'f w-100 h-90')

    elem('div',['id','container_1'],'', ['conteudo'], 'f w-100 mt-1 hr-2')

    elem('button',['id','alerta_geral'],'ALERTA GERAL', ['container_1'], 'fr bg-3484ac cor-white w-15 h-100 borda-radius borda-gray texto-centralizado pointer negrito mr-2')

    elem('button',['id','alerta_pdf'],'Gerar PDF', ['container_1'], 'fr bg-3484ac cor-white w-10 h-100 borda-radius borda-gray texto-centralizado pointer mr-1')
    document.getElementById('alerta_pdf').addEventListener('click',function(){
        print()
    })

    elem('input',['id','data_alerta_anterior'],'', ['container_1'], 'fr w-10 h-100 borda-radius borda-gray texto-centralizado pointer mr-1')
    document.getElementById('data_alerta_anterior').addEventListener('change',function(){
        var tipo = document.getElementById('lista_tipo').value
        var data = document.getElementById('data_alerta_anterior').value
        if(data != ''){
            alerta_anterior(tipo,data)
        }
    })

    elem('input',['id','pesquisa_setor'],'', ['container_1'], 'f w-31 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer')
    document.getElementById('pesquisa_setor').placeholder = 'Pesquise um setor'
    document.getElementById('pesquisa_setor').addEventListener('keyup',function(){
        var pesquisa = app.utilidades.texto_maiusculo(document.getElementById('pesquisa_setor').value)

        document.getElementById('cargas_opcoes').style.display = 'block'
        for(c1 = 0; c1 < cargas_opcoes_tamanho; c1++){
            var carga = document.getElementsByClassName('cargaopcao')[c1].innerHTML
            if(carga.includes(pesquisa)){
                document.getElementsByClassName('cargaopcao')[c1].style.display = 'block'
            }
            if(carga.includes(pesquisa) == false || pesquisa == ''){
                document.getElementsByClassName('cargaopcao')[c1].style.display = 'none'
            }
        }
    })

    elem('select',['id','cargas_lista'],'', ['container_1'], 'f bg-3484ac cor-white w-10 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer')
    elem('option',['class',''],'Todos',['cargas_lista'], '')

    elem('select',['id','lista_tipo'],'', ['container_1'], 'f bg-3484ac cor-white w-10 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer')
    elem('option',['class',''],'Licitatório',['lista_tipo'], '')
    elem('option',['class',''],'Prorrogação',['lista_tipo'], '')
    document.getElementById('lista_tipo').addEventListener('change',function(){
        mostrar_processos_atrasados()
    })

    if(subpagina == 'licitatorios'){
        document.getElementById('lista_tipo').value = 'Licitatório'
    }
    if(subpagina == 'prorrogacao'){
        document.getElementById('lista_tipo').value = 'Prorrogação'
    }

    elem('div',['id','cargas_opcoes'],'', ['conteudo'], 'f w-100 mt-05 none')

    elem('div',['id','container_3'],'', ['conteudo'], 'f w-100 mt-1 hr-2')

    elem('input',['id','carga_email'],'', ['container_3'], 'f w-31 ml-1 h-100 borda-radius borda-gray texto-centralizado alerta_filtros2')
    document.getElementById('carga_email').placeholder = 'Informe o email do setor'

    elem('button',['id','adicionar_email'],'+', ['container_3'], 'f bg-3484ac cor-white w-405 ml-1 h-100 borda-radius borda-gray pointer alerta_filtros2')
    document.getElementById('adicionar_email').addEventListener('click',async function(){
        var carga = document.getElementById('cargas_lista').value

        var email_novo = document.getElementById('carga_email').value

        if(carga != 'Todos'){
            email = lista_de_emails
            if(email != ''){
                lista_de_emails  += ` ${email_novo}`
            }
            if(email == ''){
                lista_de_emails = email_novo
            }

            email = lista_de_emails 
            
            await request_api({
                fluxo: 'atualizar_email_carga',
                usuario: usuario_logado,
                email: email,
                carga: carga,
                valor: email_novo
            })
            
            alert('Emails atualizado !')
            let resultados = await request_api({
                fluxo: 'obter_emails'
            })
            
            for(var c1 = 0; c1 < resultados.dados.length; c1++){
                let r = resultados.dados[c1]
                let carga = r.cargo
                let emaill = r.email
                emails[carga] = emaill
            }
        }
    })

    elem('button',['id','remover_email'],'X', ['container_3'], 'f bg-3484ac cor-white w-405 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer alerta_filtros2')
    document.getElementById('remover_email').addEventListener('click',async function(){
        var carga = document.getElementById('cargas_lista').value
        var email_excluir = document.getElementById('carga_email').value
        var email_atualizado = []
        var cadastrados = lista_de_emails.split(' ')
        for(c1 = 0; c1 < cadastrados.length; c1 ++){
            if(cadastrados[c1] != email_excluir ){
                email_atualizado += cadastrados[c1]
            }
            if(c1 != cadastrados.length - 1){
                email_atualizado += ' '
            }
        }
        
        await request_api({
            fluxo: 'apagar_email',
            usuario: usuario_logado,
            email: email_atualizado,
            carga: carga,
            valor: email_excluir
        })
        
        alert('Email atualizado !')
    })

    elem('button',['id','mostrar_emails'],'Emails Cadastrados', ['container_3'], 'f bg-3484ac cor-white w-10 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer alerta_filtros2')
    document.getElementById('mostrar_emails').addEventListener('click',function(){
        var conteudo = `Emails cadastrados:\n\n`
        var cadastrados = lista_de_emails.split(' ')
        for(c1 = 0; c1 < cadastrados.length; c1 ++){
            conteudo += `- ${cadastrados[c1]}\n`
        }
        alert(conteudo)
    })

    elem('div',['id','container_4'],'', ['conteudo'], 'f w-100 mt-1 hr-2')

    elem('input',['id','emails_enviados_data_inicio'],'', ['container_4'], 'f w-15 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer alerta_filtros3')
    document.getElementById('emails_enviados_data_inicio').value = data_atual

    elem('input',['id','emails_enviados_data_fim'],'', ['container_4'], 'f w-15 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer alerta_filtros3')
    document.getElementById('emails_enviados_data_fim').value = data_atual

    elem('button',['id','emails_enviados'],'Emails Enviados', ['container_4'], 'f bg-3484ac cor-white w-10 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer alerta_filtros3')
    document.getElementById('emails_enviados').addEventListener('click',function(){
        relatorio_emails_enviados()
    })
    
    criar_elemento({
        id: 'container_5',
        tipo: 'div',
        classes: 'f w-100 mt-1 hr-2',
        destino: ['conteudo']
    })
    
    criar_elemento({
        id: 'periodo_minimo',
        tipo: 'input',
        placeholder: atraso_minimo,
        classes: 'f w-15 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer alerta_filtros3',
        destino: ['container_5'],
        onEnter: async() => {
            await pesquisar_atraso()
        }
    })

    criar_elemento({
        id: 'periodo_maximo',
        tipo: 'input',
        placeholder: atraso_maximo,
        classes: 'f w-15 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer alerta_filtros3',
        destino: ['container_5'],
        onEnter: async() => {
            await pesquisar_atraso()
        }
    })
    
    criar_elemento({
        id: 'definir_periodo',
        tipo: 'div',
        texto: 'Pesquisar Atraso',
        classes: 'f w-10 ml-1 h-100 borda-radius borda-gray texto-centralizado pointer alerta_filtros3 df-c-c bg-3484ac cor-white',
        destino: ['container_5'],
        onClick: async() => {
            await pesquisar_atraso()
        }
    })

    let cargas = await request_api({
        fluxo: 'obter_lista_cargas'
    })

    document.getElementById('cargas_lista').addEventListener('change',function(){
        pesquisar_carga()
    })



    document.getElementById('alerta_geral').addEventListener('click',function(){
        pagina_alerta_mensagem_mensagem_geral()
    })

    if( document.body.contains ( document.getElementsByClassName('atraso4')[0]) == false ){

    for(var c1 = 0; c1 < lista_de_cargas.length; c1++){
        inserir_carga(lista_de_cargas[c1],c1)
        novo_elemento ( 'option', ['class', 'opcao37'], lista_de_cargas[c1], ['cargas_lista'] )
    }
    cargas_opcoes_tamanho = lista_de_cargas.length

    elem('div',['class',''],'<b>TIPO</b>',['conteudo'], 'tipo4 f display-flex cor-white bg-3484ac ml-1 w-10 hr-2 texto-centralizado mt-1 font-07 cabecalho')
    elem('div',['class',''],'<b>PCA</b>',['conteudo'], 'pca4 f display-flex cor-white bg-3484ac w-10 hr-2 texto-centralizado mt-1 font-07 cabecalho')
    elem('div',['class',''],'<b>PROCESSOS</b>',['conteudo'], 'numero4 f display-flex cor-white bg-3484ac w-10 hr-2 texto-centralizado mt-1 font-07 cabecalho')
    elem('div',['class',''],'<b>ETAPA ATUAL</b>',['conteudo'], 'etapa4 f display-flex cor-white bg-3484ac w-10 hr-2 texto-centralizado mt-1 font-07 cabecalho')
    elem('div',['class',''],'<b>DIAS EM ATRASO</b>',['conteudo'], 'atraso4 f display-flex cor-white bg-3484ac w-10 hr-2 texto-centralizado mt-1 font-07 cabecalho')
    elem('div',['class',''],'<b>RISCO</b>',['conteudo'], 'risco f display-flex cor-white bg-3484ac w-10 hr-2 texto-centralizado mt-1 font-07 cabecalho')
    elem('div',['class',''],'<b>CARGA ATUAL</b>',['conteudo'], 'setor4 f display-flex cor-white bg-3484ac w-10 hr-2 texto-centralizado mt-1 font-07 cabecalho')
    elem('div',['class',''],'<b>ANALISTA RESPONSÁVEL</b>',['conteudo'], 'usuario4 f display-flex cor-white bg-3484ac w-10 hr-2 texto-centralizado mt-1 font-07 limitar cabecalho')
    elem('div',['class',''],'<b>ALERTA</b>',['conteudo'], 'alerta4 f display-flex cor-white bg-3484ac w-18 hr-2 texto-centralizado mt-1 pointer font-07 cabecalho')
 
    var quantidade = 0
    var inicio = 1
    
    processos_atrasados = []
    
    let type = ''
    let prazo = ''
    let restricao_de_registros = ''
    
    if(subpagina == 'licitatorios'){
        type = 'S'
        prazo = 'prazo_fluxo_geral'

    }
    if(subpagina == 'prorrogacao'){
        type = 'N'
        prazo = 'prazo_fluxo_prorrogacao'
    }
    
    if(acessos['gerencia'].includes(setor_logado)){
        restricao_de_registros = ` AND gerencia = '${setor_logado}'`
    }
    
    processos_atrasados = await database('select',`
        sistema, pca, gerencia, carga, numero, etapa_atual, ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior - ${prazo}) AS atraso, objeto, usuario, risco
        FROM cla_processos t1
        JOIN cla_fluxo t2
        ON t1.etapa_atual = t2.etapa
        WHERE ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior )  > ${prazo}
        AND ${prazo} > 0
        AND finalizado = 'N'
        AND sistema = '${type}'
        ${restricao_de_registros}
        ORDER BY ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior - ${prazo}) DESC
    `)
    
    for(let c1 = 0; c1 < processos_atrasados.length; c1++){
        inserirProcess4(c1)
        quantidade += 1
    }
    document.getElementsByClassName('numero4')[processos_atrasados.length].addEventListener('click',function(){
        let processo = document.getElementsByClassName('numero4')[processos_atrasados.length].innerHTML
        processoDados(processo)
    })

    mostrar_processos_atrasados()
 
    }
    
}

async function pesquisar_atraso(){
    let minimo = document.getElementById('periodo_minimo').value
    if(minimo == ''){
        minimo = 0
    }
    
    let maximo = document.getElementById('periodo_maximo').value
    if(maximo == ''){
        maximo = 9999
    }
    
    atraso_minimo = minimo
    atraso_maximo = maximo
    // await historico_pagina_atual()
    
    mostrar_processos_atrasados()
}

function pagina_alerta_mensagem_mensagem_geral(){
    let carga = document.getElementById('cargas_lista').value

    if(acessos['adm'].includes(setor_logado) || carga == carga_logado[setor_logado] ){
        if(carga != 'Todos'){
            pagina_alerta_mensagem_mensagem_geral_setor(carga)
            alert('Emails enviados !')
        }
        if(carga == 'Todos'){
            pagina_alerta_mensagem_mensagem_geral_todos()
        }
    }
}

async function pagina_alerta_mensagem_mensagem_geral_setor(setor){
    let data_atual = app.utilidades.obter_data_atual()
    let tipo = document.getElementById('lista_tipo').value
    let mensagem = ''

    for(var c1 = 0; c1 < processos_atrasados.length; c1++){
        visivel = document.getElementsByClassName('setor4')[c1+1].style.display
    
        if(visivel == 'flex'){
            let numero = document.getElementsByClassName('numero4')[c1+1].innerHTML
            let etapa = document.getElementsByClassName('etapa4')[c1+1].innerHTML
            let atraso = document.getElementsByClassName('atraso4')[c1+1].innerHTML 
            let risco = document.getElementsByClassName('risco')[c1+1].innerHTML 
            
            // \n• https://acesso.processo.rio/sigaex/app/expediente/doc/exibir?sigla=${numero}

            mensagem += `${numero}\n• Etapa atual = ${etapa}\n• Dias em atraso = ${atraso}\n• Risco = ${risco}\n\n`
        }
    }  

    let destino = lista_de_emails
    destino = destino.split(' ')
    
    if(mensagem != '' && destino != ''){
        for(c1 = 0; c1 < destino.length; c1++){
            let mensagem_total = enviar_email(tipo, destino[c1],'Processos em atraso',mensagem)
        }
        let hora = hora_atual()
        await request_api({
            fluxo: 'log_alerta_geral',
            usuario: usuario_logado,
            tipo: tipo,
            setor: setor,
            mensagem: mensagem
        })
    }
}

async function pagina_alerta_mensagem_mensagem_geral_todos(){
    for(let c1 = 0; c1 < lista_de_cargas.length; c1++){
        let carga_atual = lista_de_cargas[c1]
        document.getElementById('cargas_lista').value = carga_atual
        await sleep(50)
        await pesquisar_carga()
        await pagina_alerta_mensagem_mensagem_geral_setor(carga_atual)
    }
    alert('Emails enviados !')
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function mostrar_processos_atrasados(){
    
    let emails = await request_api({
        fluxo: 'obter_emails'
    })
    
    quantidade = 0;

    var tipo_selecionado = document.getElementById('lista_tipo').value

    ocultar_processos_alerta()
    
    for (let c1 = 0; c1 < processos_atrasados.length; c1++) {

        var registro = processos_atrasados[c1]

        var pca = registro['pca']

        var tipo = sistema_tipo(registro['sistema'])

        var numero = registro['numero']
        var carga = registro['carga']
        var usuario = app.utilidades.texto_maiusculo(registro['usuario'])
        var etapa_atual = registro['etapa_atual']
        var atraso = registro['atraso']
        let risco = app.utilidades.texto_maiusculo(registro['risco']) || '.'

        document.getElementsByClassName('pca4')[c1 + 1].innerHTML = pca;
        document.getElementsByClassName('tipo4')[c1 + 1].innerHTML = app.utilidades.texto_maiusculo(tipo);
        document.getElementsByClassName('numero4')[c1 + 1].innerHTML = numero;
        document.getElementsByClassName('setor4')[c1 + 1].innerHTML = carga;
        document.getElementsByClassName('usuario4')[c1 + 1].innerHTML = usuario;
        document.getElementsByClassName('etapa4')[c1 + 1].innerHTML = app.utilidades.texto_maiusculo(etapa_atual)
        document.getElementsByClassName('atraso4')[c1 + 1].innerHTML = atraso;
        document.getElementsByClassName('risco')[c1 + 1].innerHTML = risco;

        let carga_selecionada = document.getElementById('cargas_lista').value
        let tipo_selecionado = document.getElementById('lista_tipo').value
        
        // ajustar
        

        let mostrar = false
        if(lista_de_cargas_geral.includes(carga_selecionada)){
            if(carga.includes(carga_selecionada) && tipo == tipo_selecionado ){
                mostrar = true
            }
        }
        else if( (lista_de_cargas_geral.includes(carga_selecionada) == false) && tipo == tipo_selecionado && carga == carga_selecionada){
            mostrar = true
        }
        else if(carga_selecionada == 'Todos'){
            mostrar = true
        }

        if( mostrar == true ){
            if(atraso >= atraso_minimo && atraso <= atraso_maximo){
                mostrar_processos_alerta(c1)
                quantidade += 1
            }
        }
        
    }
    document.getElementsByClassName('numero4')[0].innerHTML = `<b>PROCESSOS ( ${quantidade} )</b>`

}

function ocultar_processos_alerta(){

 for (let c1 = 0; c1 < processos_atrasados.length; c1++) {

      document.getElementsByClassName('numero4')[c1 + 1].innerHTML = ''
      document.getElementsByClassName('setor4')[c1 + 1].innerHTML = ''
      document.getElementsByClassName('usuario4')[c1 + 1].innerHTML = ''
      document.getElementsByClassName('etapa4')[c1 + 1].innerHTML = ''
      document.getElementsByClassName('atraso4')[c1 + 1].innerHTML = ''
      
      document.getElementsByClassName('pca4')[c1 + 1].style.display = 'none'
      document.getElementsByClassName('tipo4')[c1 + 1].style.display = 'none'
      document.getElementsByClassName('numero4')[c1 + 1].style.display = 'none'
      document.getElementsByClassName('copy_container')[c1].style.display = 'none'
      document.getElementsByClassName('setor4')[c1 + 1].style.display = 'none'
      document.getElementsByClassName('usuario4')[c1 + 1].style.display = 'none'
      document.getElementsByClassName('etapa4')[c1 + 1].style.display = 'none'
      document.getElementsByClassName('atraso4')[c1 + 1].style.display = 'none'
      document.getElementsByClassName('alerta4')[c1 + 1].style.display = 'none'
      document.getElementsByClassName('risco')[c1 + 1].style.display = 'none'
 }

}

function mostrar_processos_alerta(indice){
       document.getElementsByClassName('pca4')[indice + 1].style.display = 'flex'
       document.getElementsByClassName('tipo4')[indice + 1].style.display = 'flex'
       document.getElementsByClassName('numero4')[indice + 1].style.display = 'flex'
       document.getElementsByClassName('copy_container')[indice].style.display = 'flex'
       document.getElementsByClassName('setor4')[indice + 1].style.display = 'flex'
       document.getElementsByClassName('usuario4')[indice + 1].style.display = 'flex'
       document.getElementsByClassName('etapa4')[indice + 1].style.display = 'flex'
       document.getElementsByClassName('atraso4')[indice + 1].style.display = 'flex'
       document.getElementsByClassName('alerta4')[indice + 1].style.display = 'flex'
       document.getElementsByClassName('risco')[indice + 1].style.display = 'flex'
}

function ocultar_processo_alerta(indice){
    document.getElementsByClassName('pca4')[indice+1].style.display = 'none'
    document.getElementsByClassName('tipo4')[indice+1].style.display = 'none'
    document.getElementsByClassName('numero4')[indice+1].style.display = 'none'
    document.getElementsByClassName('copy_container')[indice].style.display = 'none'
    document.getElementsByClassName('setor4')[indice+1].style.display = 'none'
    document.getElementsByClassName('usuario4')[indice+1].style.display = 'none'
    document.getElementsByClassName('etapa4')[indice+1].style.display = 'none'
    document.getElementsByClassName('atraso4')[indice+1].style.display = 'none'
    document.getElementsByClassName('alerta4')[indice+1].style.display = 'none'
    document.getElementsByClassName('risco')[indice+1].style.display = 'none'
}

async function pesquisar_carga(){
  var tipo_selecionado = document.getElementById('lista_tipo').value
  var valor = document.getElementById('cargas_lista').value

  if(valor == 'Todos'){
      subpagina = tipo_selecionado.replace('Licitatório','licitatorios').replace('Prorrogação','prorrogacao')
   pagina_alerta(subpagina)
  }

  if(valor != 'Todos'){
      
      let r = await request_api({
          fluxo: 'obter_emails',
          carga: valor
      })
   
   lista_de_emails  = r.dados[0].email
   document.getElementById('carga_email').value = ''


  var quantidade_nova = 0
  for(let c1 = 0; c1 < processos_atrasados.length; c1++){
   var tipo = sistema_tipo(processos_atrasados[c1]['sistema'])
   var carga = document.getElementsByClassName('setor4')[c1+1].innerHTML
   var acabou = 'n'
   if(lista_de_cargas_geral.includes(valor)){
    if(carga.includes(valor) && tipo == tipo_selecionado ){
     mostrar_processos_alerta(c1)
     quantidade_nova += 1
     acabou = 's'
    }
   }
   if( (lista_de_cargas_geral.includes(valor) == false) && tipo == tipo_selecionado){
    if(carga == valor){
     mostrar_processos_alerta(c1)
     quantidade_nova += 1
     acabou = 's'
    }
   }
   if(acabou == 'n'){
     ocultar_processo_alerta(c1)
    }
   }
   document.getElementsByClassName('numero4')[0].innerHTML = `<b>PROCESSOS ( ${quantidade_nova} )</b>`
  }
}

async function relatorio_emails_enviados(){
 document.getElementById('impressao').style.display = 'block'
 
 var inicio = document.getElementById('emails_enviados_data_inicio').value
 var fim = document.getElementById('emails_enviados_data_fim').value

 if(inicio != fim){
  var dados = await database('select', `* from cla_alerta WHERE data >= '${inicio}' AND data <= '${fim}'  AND destino <>'gabrieloazemvieira@gmail.com' AND destino <>'gabrieloazemvieira2@gmail.com' ORDER BY data DESC`)
 }

 if(inicio == fim){
  var dados = await database('select', `* from cla_alerta WHERE data = '${inicio}' AND destino <>'gabrieloazemvieira@gmail.com' AND destino <>'gabrieloazemvieira2@gmail.com'`)
 }

 var conteudo = ''
 var conteudo_inicio = texto_para_html(`Informamos que, conforme a RESOLUÇÃO SMS nº 6172/2024, que estabelece prazos no fluxograma dos processos licitatórios no âmbito da Secretaria Municipal de Saúde, todas as unidades e setores envolvidos deverão observar estritamente os prazos estipulados, visando aprimorar o monitoramento, controle e eficiência na tramitação.

A referida resolução tem como finalidade assegurar maior celeridade, transparência e previsibilidade na condução dos procedimentos licitatórios, evitando atrasos e promovendo a gestão eficiente dos recursos públicos.

A Gerência/Subsecretaria responsável deverá tramitar os processos e inserir corretamente as etapas correspondentes.

Orientamos que ao receberem os processos, seja realizada a conferência quanto ao correto registro e preenchimento da etapa registrada. Caso seja identificada a ausência de registro ou o preenchimento incorreto das informações, os autos deverão ser devolvidos, de forma imediata, ao setor responsável para que sejam adotadas as devidas providências visando à regularização.

Alertamos que o não cumprimento das diretrizes poderá comprometer o andamento adequado dos processos.

<strong>Observações:</strong>

&nbsp; &nbsp; &nbsp; &nbsp; • Caso os referidos processos já tenham sido devidamente movimentados, solicitamos a gentileza de desconsiderar a presente comunicação.

&nbsp; &nbsp; &nbsp; &nbsp; • Caso os processos apresentem ausência de etapas ou contenham informações inadequadas ou não pertinentes às etapas previstas, solicitamos a gentileza de nos comunicar para que sejam adotadas as providências cabíveis.

&nbsp; &nbsp; &nbsp; &nbsp; •  Na hipótese de o processo administrativo deixar de tramitar por qualquer motivo: suspensão, cancelamento, arquivamento ou sobrestamento, deverá ser formalmente registrado a motivação em despacho fundamentado, acompanhada da respectiva “anotação” nos autos, conforme <a href='https://docs.google.com/document/d/1e8kT6LuzK4kJxW4HiWJfR5qtjBxuva74/edit?usp=sharing&ouid=107315532518608697534&rtpof=true&sd=true' target='_blank'>Tabela de Atividades</a>.

&nbsp; &nbsp; &nbsp; &nbsp; O processo deverá ser encaminhado à CLA para ciência e providência quanto ao registro no sistema.

Segue a relação dos processos sob responsabilidade deste setor que requerem atenção:

`)
 var conteudo_fim = 'Por fim, Contamos com o compromisso de todos para assegurar o cumprimento da normativa vigente e o aprimoramento contínuo dos serviços prestados à população.'

 for(c1 = 0; c1 < dados.length; c1++){
  var registro = dados[c1]
  var destino = registro['destino']
  var data = registro['data']
  var mensagem = registro['mensagem']
  conteudo += `<b>Destino: </b>${destino}<br><b>Data: </b>${converter_data_database_para_normal(data)}<br><b>Mensagem: </b><br><br>${conteudo_inicio}<br>${texto_para_html(mensagem)}<br><br>${conteudo_fim}<br>____________________________________________________________________________________________________________________________________________________________________________________<br><br>`
 }
 document.getElementById('conteudo').style.display = 'none'
 document.getElementById('impressao').innerHTML = conteudo
 print()
 document.getElementById('conteudo').style.display = 'block'
 document.getElementById('impressao').style.display = 'none'
}

function enviar_email(tipo, destinatario, assunto, mensagem){
    let data_atual = app.utilidades.obter_data_atual()
     $.ajax({
       url: 'https://jeyoredfield.online/00_modulos/gmail/cla/index.php',
       type: 'POST',
       async: false,
       data: { 
         tipo: tipo,
         destinatario: destinatario,
         // destinatario: 'gabrieloazemvieira@gmail.com',
         assunto: assunto,
         mensagem: mensagem
       },
       success: function (resultado) {
        if(destinatario != 'gabrieloazemvieira@gmail.com' && destinatario != 'gabrieloazemvieira2@gmail.com'){
         var untitled = database('insert',`into cla_alerta(destino,data,mensagem)VALUES('${destinatario}','${data_atual}','${mensagem}')`)
        }
        return resultado
       },
       error: function (xhr, status, error) {
       }
    });
}

function enviar_email_cla(destinatario, assunto, mensagem){
    let data_atual = app.utilidades.obter_data_atual()
     $.ajax({
       url: 'https://jeyoredfield.online/00_modulos/gmail/cla2/index.php',
       type: 'POST',
       async: false,
       data: { 
         destinatario: destinatario,
         assunto: assunto,
         mensagem: mensagem
       },
       success: function (resultado) {
        if(destinatario != 'gabrieloazemvieira@gmail.com' && destinatario != 'gabrieloazemvieira2@gmail.com'){
         var untitled = database('insert',`into cla_alerta(destino,data,mensagem)VALUES('${destinatario}','${data_atual}','${mensagem}')`)
        }
        return resultado
       },
       error: function (xhr, status, error) {
       }
    });
}

function inserirProcess4(indice){
    let data_atual = app.utilidades.obter_data_atual()
 
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda2 none`,
        texto: 'TIPO',
        destino: ['conteudo']
    })

 elem('div',['class',''],'',['conteudo'], 'tipo4 f display-flex bg-F1EFEC w-10 hr-2 ml-1 texto-centralizado mt-02 font-07 atributo_valor')
 
     criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda2 none`,
        texto: 'PCA',
        destino: ['conteudo']
    })
 
 elem('div',['class',''],'',['conteudo'], 'pca4 f display-flex bg-F1EFEC w-10 hr-2 texto-centralizado mt-02 font-07 atributo_valor')
 elem('div',['class',''],'', ['conteudo'], 'copy_container f display-flex bg-F1EFEC w-1 hr-2 font-07 texto-centralizado mt-02 pointer')
 elem('div',['class',''],'', ['copy_container',indice], 'copy f w-75 h-40')
 imagem2('imagens/copy','png','copy',indice)
  document.getElementsByClassName('copy_container')[indice].addEventListener('click',function(){
  var processo = document.getElementsByClassName('numero4')[indice + 1].innerHTML
  copiar(processo)
 })
 
     criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda2 none`,
        texto: 'PROCESSO',
        destino: ['conteudo']
    })
 
 elem('div',['class',''],'',['conteudo'], 'numero4 f display-flex bg-F1EFEC w-9 hr-2 texto-centralizado mt-02 font-07 pointer atributo_valor')
 
     criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda2 none`,
        texto: 'ETAPA',
        destino: ['conteudo']
    })
 
 elem('div',['class',''],'',['conteudo'], 'etapa4 f display-flex bg-F1EFEC w-10 hr-2 texto-centralizado mt-02 font-07 atributo_valor')
 
     criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda2 none`,
        texto: 'ATRASO',
        destino: ['conteudo']
    })
 
 elem('div',['class',''],'',['conteudo'], 'atraso4 f display-flex bg-F1EFEC w-10 hr-2 texto-centralizado mt-02 font-07 atributo_valor')
 
 elem('div',['class',''],'',['conteudo'], 'risco f display-flex bg-F1EFEC w-10 hr-2 texto-centralizado mt-02 font-07 atributo_valor')
 
     criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda2 none`,
        texto: 'SETOR',
        destino: ['conteudo']
    })
 
 elem('div',['class',''],'',['conteudo'], 'setor4 f display-flex bg-F1EFEC w-10 hr-2 texto-centralizado mt-02 font-07 atributo_valor')
 
     criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda2 none`,
        texto: 'USUARIO',
        destino: ['conteudo']
    })
 
 elem('div',['class',''],'',['conteudo'], 'usuario4 f display-flex bg-F1EFEC w-10 hr-2 texto-centralizado mt-02 font-07 atributo_valor')
 
     criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda2 none`,
        texto: 'ALERTA',
        destino: ['conteudo']
    })
 
 elem('div',['class',''],'<b>ALERTA</b>',['conteudo'], 'alerta4 f cor-white display-flex bg-D4C9BE w-18 hr-2 texto-centralizado pointer mt-02 font-07 atributo_valor')



 document.getElementsByClassName('numero4')[indice].addEventListener('click',function(){
  var processo = document.getElementsByClassName('numero4')[indice].innerHTML
  processoDados(processo)
 })

 document.getElementsByClassName('alerta4')[indice].addEventListener('click',async function(){
  var carga = document.getElementById('cargas_lista').value
  var tipo = document.getElementById('lista_tipo').value
  if(acessos['adm'].includes(setor_logado) || carga == carga_logado[setor_logado] ){
   var processo = document.getElementsByClassName('numero4')[indice].innerHTML
   var etapa = document.getElementsByClassName('etapa4')[indice].innerHTML
   var atraso = document.getElementsByClassName('atraso4')[indice].innerHTML
   var risco = document.getElementsByClassName('risco')[indice].innerHTML
   var destino = lista_de_emails
   if(destino != ''){
    var mensagem = ''
    
    // \n• https://acesso.processo.rio/sigaex/app/expediente/doc/exibir?sigla=${processo}
    
    mensagem += `${processo}\n• Etapa atual = ${etapa}\n• Dias em atraso = ${atraso}\n• Risco = ${risco}`

    destino = destino.split(' ')
    for(c1 = 0; c1 < destino.length; c1++){
        var mensagem_total = enviar_email(tipo, destino[c1],'Processos em atraso',mensagem)
    }
    var hora = hora_atual()
    
    await request_api({
        fluxo: 'log_alerta_individual',
        usuario: usuario_logado,
        tipo: tipo,
        carga: carga,
        mensagem: mensagem
    })
    
    alert('Emails enviados para o setor !')
   }
   if(destino == ''){
    alert('Destinatário não cadastrado!')
   }
  }
 })
}

function mostrar_email(){
  for(var c1 = 0; c1 < processos_atrasados.length; c1++){
   var carga = document.getElementsByClassName('setor4')[c1+1].innerHTML
   var mail = emails[carga]
   if(mail == undefined){
    mail = ''
   }
  }
}

async function backup_alerta(){
    let data_atual = app.utilidades.obter_data_atual()
    await database('delete',`FROM cla_alerta_dia WHERE dia = '${data_atual}'`)
    
    processosTot = await database('select',`
        'S' AS tipo, pca, gerencia, carga, numero, etapa_atual AS etapa, DATEDIFF(CURRENT_DATE,desde2) AS atraso, objeto, usuario, data_prevista2
        FROM cla_processos t1
        JOIN cla_fluxo t2
        ON t1.etapa_atual = t2.etapa
        WHERE  ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) > prazo_fluxo_geral
        AND prazo_fluxo_geral > 0
        AND finalizado = 'N'
        AND sistema = 'S'
        ORDER BY DATEDIFF(CURRENT_DATE,desde2) DESC
    `)
    
    processosTot2 = await database('select',`
        'N' AS tipo, pca, gerencia, carga, numero, etapa_atual AS etapa, DATEDIFF(CURRENT_DATE,desde2) AS atraso, objeto, usuario, data_prevista2
        FROM cla_processos t1
        JOIN cla_fluxo t2
        ON t1.etapa_atual = t2.etapa
        WHERE ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) > prazo_fluxo_prorrogacao
        AND prazo_fluxo_prorrogacao > 0
        AND finalizado = 'N'
        AND sistema = 'N'
        ORDER BY DATEDIFF(CURRENT_DATE,desde2) DESC
    `)
    pagina_atrasados_concatenar_processos(processosTot2)
    
    var json = prepararJsonParaSQL(processosTot)

    var unt = await database(
        'insert',
        `cla_alerta_dia(dia,processos) VALUES ('${data_atual}','${json}')`
    )
    
    alert('Backup realizado com sucesso !')
    
}

async function pagina_atrasados(subpagina){
    criar_conteudo()
    
    let type = ''
    let prazo = ''
    let restricao_de_registros = ''
    if(subpagina == 'licitatorios'){ 
        type = 'S' 
        prazo = 'prazo_fluxo_geral'
    }
    if(subpagina == 'prorrogacao'){ 
        type = 'N' 
        prazo = 'prazo_fluxo_prorrogacao'
    }
    
    if(acessos['gerencia'].includes(setor_logado)){
        restricao_de_registros = ` AND gerencia = '${setor_logado}'`
    }
    
    if(acessos['carga'].includes(setor_logado)){
        let carga = carga_logado[setor_logado]
        restricao_de_registros = ` AND carga = '${carga}'`
    }
    
    processosTot = await database('select',` 
            sistema, 
            pca, 
            gerencia, 
            carga, 
            numero, 
            etapa_atual, 
            ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) AS atraso, 
            IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
            IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
            ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante,
            objeto, 
            usuario, 
            data_prevista2, 
            'Etapa' AS atraso_tipo,
            t1.desde2 AS ultima_movimentacao
        FROM cla_processos t1
        JOIN cla_fluxo t2
            ON t1.etapa_atual = t2.etapa
        WHERE ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) > ${prazo}
        AND ${prazo} > 0
        AND finalizado = 'N'
        AND sistema = '${type}'
        ${restricao_de_registros}
        ORDER BY DATEDIFF(CURRENT_DATE,desde2) DESC
    `)
    
    let processosTot2 = await database('select',` 
            sistema, 
            pca, 
            gerencia, 
            carga, 
            numero, 
            etapa_atual, 
            IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
            IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
            ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante,
            DATEDIFF(CURRENT_DATE,data_prevista2) AS atraso, 
            objeto, 
            usuario, 
            data_prevista2, 
            'Contratação' AS atraso_tipo,
            t1.desde2 AS ultima_movimentacao
        FROM cla_processos t1
        JOIN cla_fluxo t2
            ON t1.etapa_atual = t2.etapa
        WHERE CURRENT_DATE > t1.data_prevista2 AND data_prevista2 <> '0000-00-00'
        AND sistema = '${type}'
        AND finalizado = 'N'
        ${restricao_de_registros}
        ORDER BY ( DATEDIFF(data_prevista2,CURRENT_DATE) ) DESC
    `)
    pagina_atrasados_concatenar_processos(processosTot2,'Contratação')
    
    let processosTot3 = await database('select',` 
            sistema, 
            pca, 
            gerencia, 
            carga, 
            numero, 
            etapa_atual, 
            IF(sistema = 'S', prazo_fluxo_geral, prazo_fluxo_prorrogacao) AS tempo_estimado, 
            IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
            ( DATEDIFF(data_prevista2,CURRENT_DATE) ) as tempo_restante,
            DATEDIFF(CURRENT_DATE,data_autuacao) AS atraso, 
            objeto, 
            usuario, 
            data_prevista2, 
            'Fluxo' AS atraso_tipo,
            t1.desde2 AS ultima_movimentacao
        FROM cla_processos t1
        JOIN cla_fluxo t2
            ON t1.etapa_atual = t2.etapa
        WHERE DATEDIFF(CURRENT_DATE,data_autuacao) > 363
        AND sistema = '${type}'
        AND finalizado = 'N'
        ${restricao_de_registros}
        ORDER BY ( DATEDIFF(data_prevista2,CURRENT_DATE) ) DESC
    `)
    pagina_atrasados_concatenar_processos(processosTot3, 'Fluxo')
    
    somatorios = await database('select',` 
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' THEN 1 ELSE 0  END) AS processos_total,
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND ( DATEDIFF(CURRENT_DATE,desde2) + etapa_tempo_anterior ) > ${prazo} AND ${prazo} > 0 THEN 1 ELSE 0 END) AS atrasados_etapa,
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND CURRENT_DATE > t1.data_prevista2 AND data_prevista2 <> '0000-00-00' THEN 1 ELSE 0  END) AS atrasados_contratacao,
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND DATEDIFF(CURRENT_DATE,data_autuacao) > 363 THEN 1 ELSE 0  END) AS atrasados_fluxo,
        
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA' AND ((DATEDIFF(CURRENT_DATE, desde2) > prazo_fluxo_geral AND prazo_fluxo_geral > 0) OR (CURRENT_DATE > t1.data_prevista2 AND data_prevista2 <> '0000-00-00') OR (DATEDIFF(CURRENT_DATE, data_autuacao) > 363)) THEN 1 ELSE 0 END) AS atrasado_cla,
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA' AND ((DATEDIFF(CURRENT_DATE, desde2) > prazo_fluxo_geral AND prazo_fluxo_geral > 0) OR (CURRENT_DATE > t1.data_prevista2 AND data_prevista2 <> '0000-00-00') OR (DATEDIFF(CURRENT_DATE, data_autuacao) > 363)) THEN 1 ELSE 0 END) AS atrasado_ca,
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAM' AND ((DATEDIFF(CURRENT_DATE, desde2) > prazo_fluxo_geral AND prazo_fluxo_geral > 0) OR (CURRENT_DATE > t1.data_prevista2 AND data_prevista2 <> '0000-00-00') OR (DATEDIFF(CURRENT_DATE, data_autuacao) > 363)) THEN 1 ELSE 0 END) AS atrasado_gam,
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAMC' AND ((DATEDIFF(CURRENT_DATE, desde2) > prazo_fluxo_geral AND prazo_fluxo_geral > 0) OR (CURRENT_DATE > t1.data_prevista2 AND data_prevista2 <> '0000-00-00') OR (DATEDIFF(CURRENT_DATE, data_autuacao) > 363)) THEN 1 ELSE 0 END) AS atrasado_gamc,
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAMP' AND ((DATEDIFF(CURRENT_DATE, desde2) > prazo_fluxo_geral AND prazo_fluxo_geral > 0) OR (CURRENT_DATE > t1.data_prevista2 AND data_prevista2 <> '0000-00-00') OR (DATEDIFF(CURRENT_DATE, data_autuacao) > 363)) THEN 1 ELSE 0 END) AS atrasado_gamp,
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/CA/GAS' AND ((DATEDIFF(CURRENT_DATE, desde2) > prazo_fluxo_geral AND prazo_fluxo_geral > 0) OR (CURRENT_DATE > t1.data_prevista2 AND data_prevista2 <> '0000-00-00') OR (DATEDIFF(CURRENT_DATE, data_autuacao) > 363)) THEN 1 ELSE 0 END) AS atrasado_gas,
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/GAMJ' AND ((DATEDIFF(CURRENT_DATE, desde2) > prazo_fluxo_geral AND prazo_fluxo_geral > 0) OR (CURRENT_DATE > t1.data_prevista2 AND data_prevista2 <> '0000-00-00') OR (DATEDIFF(CURRENT_DATE, data_autuacao) > 363)) THEN 1 ELSE 0 END) AS atrasado_gamj,
        SUM(CASE WHEN t1.sistema = '${type}' ${restricao_de_registros} AND t2.finalizado = 'N' AND t1.carga = 'S/SUBG/CLA/GL' AND ((DATEDIFF(CURRENT_DATE, desde2) > prazo_fluxo_geral AND prazo_fluxo_geral > 0) OR (CURRENT_DATE > t1.data_prevista2 AND data_prevista2 <> '0000-00-00') OR (DATEDIFF(CURRENT_DATE, data_autuacao) > 363)) THEN 1 ELSE 0 END) AS atrasado_gl
            
        FROM cla_processos t1
        JOIN cla_fluxo t2
        ON t1.etapa_atual = t2.etapa
    `)
    
    registros_mostrados = []
    
    // processosTot.sort((a, b) => a.tempo_restante - b.tempo_restante);
    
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
    
    elem('div',['id','graficos'],'', ['conteudo'], 'f df-c-c w-98 hr-25 ml-1 mt-1')
    
    elem('div',['id','atrasados_linha'],'', ['conteudo'], 'f w-100 hr-2 mt-05')

    elem('input',['id','carga_input_pesquisa'],'', ['atrasados_linha'], 'f df-c-c ml-1 w-10 h-100 texto-centralizado borda-radius')
    document.getElementById('carga_input_pesquisa').placeholder = 'Pesquise um Setor' 
    document.getElementById('carga_input_pesquisa').addEventListener('keyup',function(){
        pesquisar_cargas()
    })
    
    elem('select',['id','carga_select_pesquisa'],'', ['atrasados_linha'], 'f bg-3484ac cor-white df-c-c ml-1 w-10 h-100 texto-centralizado borda-radius')
    document.getElementById('carga_select_pesquisa').addEventListener('change',function(){
        pagina_atrasados_pesquisar()
    })
    
    elem('option',['class',''],'Todos', ['carga_select_pesquisa'], 'bg-3484ac cor-white')
    elem('div',['id','container_cargas'],'', ['conteudo'], 'f w-100')
    inserir_cargas()
    ocultar_cargas_geral()

    elem('input',['id','conteudo16_pesquisa'],'', ['atrasados_linha'], 'f ml-1 w-44 h-100 texto-centralizado borda-radius')
    document.getElementById('conteudo16_pesquisa').placeholder = 'Pesquise um processo'
    document.getElementById('conteudo16_pesquisa').addEventListener('keyup',function(){
        pagina_atrasados_pesquisar()
    })

    elem('button',['id','pdf'],'Gerar PDF', ['atrasados_linha'], 'f bg-3484ac cor-white ml-1 w-15 h-100 texto-centralizado borda-radius pointer')
    document.getElementById('pdf').addEventListener('click',function(){
        print()
    })

    pagina_atrasados_tabela()
    
    pagina_atrasados_graficos()
    
}

function pagina_atrasados_tabela(){
    
    criar_elemento({
        tipo: 'div',
        id: 'tabela',
        classes: 'f w-98 mt-02 ml-1 mr-1',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'cabecalho',
        classes: `f bg-3484ac df w-100 texto-centralizado scroll-y-invisivel pt-05 font-07`,
        destino: ['tabela']
    })
    
    criar_elemento({
        tipo: 'div',
        id: 'registros',
        classes: 'f w-100 scroll-y-invisivel hr-30',
        destino: ['tabela']
    })
    
    pagina_atrasados_cabecalho()
    pagina_atrasados_inserir_processos()
}

function pagina_atrasados_cabecalho(){
        criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8`,
        texto: '<b>TIPO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>PCA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8`,
        texto: '<b>GERÊNCIA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `visao_geral_processo f df-c-c bg-3484ac cor-white w-10`,
        texto: `<b>PROCESSOS (${processosTot.length})</b>`,
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-13`,
        texto: '<b>OBJETO</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-8`,
        texto: '<b>ETAPA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10`,
        texto: '<b>DESCRITIVO<br>ETAPA</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>DIAS EM ATRASO</b>',
        destino: ['cabecalho']
    })
    

    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10`,
        texto: '<b>ANALISTA RESPONSÁVEL</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-10`,
        texto: '<b>CARGA</b>',
        destino: ['cabecalho']
    })
    

    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-5`,
        texto: '<b>DESDE</b>',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f df-c-c bg-3484ac cor-white w-7`,
        texto: '<b>TEMPO RESTANTE<br>PARA CONCLUSÃO</b>',
        destino: ['cabecalho']
    })
}

function pagina_atrasados_inserir_processos(){
    
    let cor_fundo = 'F1EFEC'
    
    for(let c1 = 0; c1 < processosTot.length; c1++){
        let registro = processosTot[c1]
        let pca = app.utilidades.texto_maiusculo( registro['pca'] )
        let gerencia = app.utilidades.texto_maiusculo( registro['gerencia'] )
        let carga = app.utilidades.texto_maiusculo( registro['carga'] )
        let numero = app.utilidades.texto_maiusculo( registro['numero'] )
        let etapa = app.utilidades.texto_maiusculo( registro['etapa_atual'] )
        let tempo_decorrido = registro['tempo_decorrido']
        let tempo_estimado = registro['tempo_estimado']
        let tipo = app.utilidades.texto_maiusculo( sistema_tipo( registro['sistema'] ) )
        let objeto = app.utilidades.texto_maiusculo( registro['objeto'] )
        let ultima_movimentacao = registro['ultima_movimentacao']
            ultima_movimentacao = converter_data_database_para_normal(ultima_movimentacao)
        let tempo_restante = registro['tempo_restante']
        let descricao_da_etapa = app.utilidades.texto_maiusculo(registro['descricao_da_etapa'])
        let atraso = registro['atraso']
        let analista = app.utilidades.texto_maiusculo(registro['usuario'])

        elem2({
            id: `Registro${c1}`,
            tipo: 'div',
            classes: `visao_geral_registro df align-items-center f bg-${cor_fundo} w-100 font-07 mt-02 texto-centralizado pt-05 font-07 register`,
            destino: ['registros']
        })
        
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'TIPO',
            destino: [`Registro${c1}`]
        })
            

        elem2({
            tipo: 'div',
            classes: `f w-8 pointer atributo_valor`,
            texto: tipo,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'PCA',
            destino: [`Registro${c1}`]
        })
            
        
        elem2({
            tipo: 'div',
            classes: `f w-5 pointer atributo_valor`,
            texto: pca,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'GERÊNCIA',
            destino: [`Registro${c1}`]
        })
            
        
        elem2({
            tipo: 'div',
            classes: `f w-8 pointer atributo_valor`,
            texto: gerencia,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        elem2({
            tipo: 'div',
            classes: 'visao_geral_copy_container f bg-F1EFEC w-1 h-100 texto-centralizado pointer}',
            destino: ['visao_geral_registro',c1],
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'PROCESSO',
            destino: [`Registro${c1}`]
        })
            
        
        elem2({
            tipo: 'div',
            classes: `f w-9 h-100 pointer atributo_valor`,
            texto: numero,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        elem2({
            tipo: 'div',
            classes: `visao_geral_copy f w-75 hr-1 pointer`,
            destino: ['visao_geral_copy_container',c1],
            imagem:['imagens/copy','png'],
            onClick: () => {
                copiar(numero)
            }
        })
 
         // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'OBJETO',
            destino: [`Registro${c1}`]
        })
            
 
        elem2({
            tipo: 'div',
            classes: `f w-13 h-100 pointer atributo_valor`,
            texto: objeto,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })   
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'ETAPA',
            destino: [`Registro${c1}`]
        })
            
        
        elem2({
            tipo: 'div',
            classes: `f w-8 h-100 pointer atributo_valor`,
            texto: etapa,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'DESCRIÇÃO',
            destino: [`Registro${c1}`]
        })
            
        
        elem2({
            tipo: 'div',
            classes: `f w-10 h-100 pointer atributo_valor`,
            texto: descricao_da_etapa,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'ATRASO',
            destino: [`Registro${c1}`]
        })
            
        
        elem2({
            tipo: 'div',
            classes: `f w-5 h-100 pointer atributo_valor`,
            texto: atraso,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'ANALISTA',
            destino: [`Registro${c1}`]
        })
            
        
        elem2({
            tipo: 'div',
            classes: `f w-10 h-100 pointer atributo_valor`,
            texto: analista,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'CARGA',
            destino: [`Registro${c1}`]
        })
            
        
        elem2({
            tipo: 'div',
            classes: `f w-10 h-100 pointer atributo_valor`,
            texto: carga,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })
        
        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'ÚLTIMA MOVIMENTAÇÃO',
            destino: [`Registro${c1}`]
        })
            

        elem2({
            tipo: 'div',
            classes: `f w-5 h-100 pointer atributo_valor`,
            texto: ultima_movimentacao,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            }
        })

        // ==============================================================================
        
        criar_elemento({
            tipo: 'div',
            classes: `f atributo_legenda none`,
            texto: 'TEMPO RESTANTE',
            destino: [`Registro${c1}`]
        })
            
        
        elem2({
            tipo: 'div',
            classes: `f w-7 h-100 pointer atributo_valor`,
            texto: tempo_restante,
            destino: ['visao_geral_registro',c1],
            onClick: () => {
                processoDados(numero)
            } 
        })
     
    }
}

function limitar_texto(texto,limite){
    let tamanho = texto.length
    if(tamanho > limite){
        texto = `${texto.slice(0,limite)} ...`
    }
    return texto
}

function pagina_atrasados_concatenar_processos(listagem,atributo){
    for(let c1 = 0; c1 < listagem.length; c1++){
        let registro = listagem[c1]
        let numero = registro['numero']
        let existe = processosTot.findIndex(x => x.numero === numero)
        if(existe == -1){
            processosTot.push(registro)
        }
        if(existe != -1){
            processosTot[existe].atraso_tipo += ` ${atributo}`
        }
    }
}

function ocultar_processos_atraso(){
 for(c1 = 0; c1 < processosTot.length; c1++){
  document.getElementsByClassName('visao_geral_registro')[c1].style.display = 'none'
 }
}

function mostrar_processo_atrasado(indice){
 document.getElementsByClassName('visao_geral_registro')[indice].style.display = 'flex'
}

function pagina_atrasados_pesquisar(){
    let pesquisa = app.utilidades.texto_maiusculo(document.getElementById('conteudo16_pesquisa').value)
    let carga_selecionada = app.utilidades.texto_maiusculo(document.getElementById('carga_select_pesquisa').value)
    ocultar_processos_atraso()

    let quantidade = 0
 
    let acabou = 'n'
    for(let c1 = 0; c1 < processosTot.length; c1++){
        let registro = processosTot[c1]
        let numero = app.utilidades.texto_maiusculo(registro['numero'])
        let objeto = app.utilidades.texto_maiusculo(registro['objeto'])
        let gerencia = app.utilidades.texto_maiusculo(registro['gerencia'])
        let carga = app.utilidades.texto_maiusculo(registro['carga'])
        let etapa_atual = app.utilidades.texto_maiusculo(registro['etapa_atual'])

        if( pesquisa == 'GAM' || pesquisa == 'GAMC' || pesquisa == 'GAMJ' || pesquisa == 'GAMP' ||  pesquisa == 'GAS' ){
            if(gerencia == pesquisa){
                if(registros_mostrados.findIndex(subarray => subarray.includes(numero)) != -1){
                    mostrar_processo_atrasado(c1)
                    quantidade += 1
                }
            }
            acabou = 's'
        }

        if( (numero.includes(pesquisa) || objeto.includes(pesquisa) || carga.includes(pesquisa) || etapa_atual == pesquisa) && acabou == 'n'  ){
            if(registros_mostrados.findIndex(subarray => subarray.includes(numero)) != -1){
                if(carga_selecionada == 'TODOS' || carga_selecionada == carga){
                    mostrar_processo_atrasado(c1)
                    quantidade += 1
                }
            }
        }
    }
    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSOS ( ${quantidade} )</b>`
}

function pagina_atrasados_graficos(){
    pagina_atrasados_grafico_etapa()
    pagina_atrasados_grafico_contratacao()
    pagina_atrasados_grafico_fluxo()
    pagina_atrasados_grafico_cargas_quantidade()
    pagina_atrasados_grafico_cargas_porcentagem()
}

function pagina_atrasados_grafico_etapa(){
    let em_atraso = parseInt(somatorios[0]['atrasados_etapa'] )
    let em_dia =  parseInt(somatorios[0]['processos_total']) - em_atraso
    let valores = [em_atraso,em_dia]
    let soma = somatorio(valores)
    let legendas = ['Em Atraso','Em Dia']
    
    elem('div',['id','grafico_etapac'],'', ['graficos'], 'f w-15 h-100 graphics')
    elem('canvas',['id','grafico_etapa'],'', ['grafico_etapac'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_etapa',
        titulo: `Etapas em Atraso (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: get_cores_atraso(),
        onClick: (indice, legenda,valor) => { 
            if (indice === 0) { 
                pagina_atrasados_filtro('Etapa','Etapa') 
                
            }
        } 
    })
}

function pagina_atrasados_filtro(filtro, elemento){
    ocultar_processos_atraso()
    registros_mostrados = []
    let quantidade = 0
    for(let c1 = 0; c1 < processosTot.length; c1++){
        let mostrar = false
        let registro = processosTot[c1]
        let numero = registro['numero']
        let carga = registro['carga']
        let atraso_tipo = registro['atraso_tipo']
        
        if(['Etapa','Contratação','Fluxo'].includes(filtro) && atraso_tipo.includes(elemento)){
            mostrar = true
        }
            
        if(filtro == 'Cargas' && carga == elemento){
            mostrar = true
        }
            
        if(mostrar == true){
            mostrar_processo_atrasado(c1)
            registros_mostrados.push(numero)
            quantidade += 1
        }
    }
    document.getElementsByClassName('visao_geral_processo')[0].innerHTML = `<b>PROCESSOS (${quantidade})</b>`
}

function pagina_atrasados_grafico_contratacao(){
    
    let em_atraso = parseInt(somatorios[0]['atrasados_contratacao'] )
    let em_dia =  parseInt(somatorios[0]['processos_total']) - em_atraso
    let valores = [em_atraso,em_dia]
    let soma = somatorio(valores)
    let legendas = ['Em Atraso','Em Dia']
    
    elem('div',['id','grafico_contratacaoc'],'', ['graficos'], 'f w-15 h-100 graphics')
    elem('canvas',['id','grafico_contratacao'],'', ['grafico_contratacaoc'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_contratacao',
        titulo: `Contratações em Atraso (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: get_cores_atraso(),
        onClick: (indice, legenda,valor) => { 
            if(indice == 0){
                pagina_atrasados_filtro('Contratação','Contratação')
            }
        } 
    })
}

function pagina_atrasados_grafico_fluxo(){
    
    let em_atraso = parseInt(somatorios[0]['atrasados_fluxo'] )
    let em_dia =  parseInt(somatorios[0]['processos_total']) - em_atraso
    let valores = [em_atraso,em_dia]
    let soma = somatorio(valores)
    let legendas = ['Em Atraso','Em Dia']
    
    elem('div',['id','grafico_fluxoc'],'', ['graficos'], 'f w-15 h-100 graphics')
    elem('canvas',['id','grafico_fluxo'],'', ['grafico_fluxoc'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_fluxo',
        titulo: `Fluxos em Atraso (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: get_cores_atraso(),
        onClick: (indice, legenda,valor) => { 
            if(indice == 0){
                pagina_atrasados_filtro('Fluxo','Fluxo')
            }
        } 
    })
}

function pagina_atrasados_grafico_cargas_quantidade(){
    
    let em_atraso = parseInt(somatorios[0]['atrasados_fluxo'] )
    let em_dia =  parseInt(somatorios[0]['processos_total']) - em_atraso
    let valores = [
        parseInt(somatorios[0]['atrasado_cla']),
        parseInt(somatorios[0]['atrasado_ca']),
        parseInt(somatorios[0]['atrasado_gam']),
        parseInt(somatorios[0]['atrasado_gamc']),
        parseInt(somatorios[0]['atrasado_gamp']),
        parseInt(somatorios[0]['atrasado_gas']),
        parseInt(somatorios[0]['atrasado_gamj']),
        parseInt(somatorios[0]['atrasado_gl'])
    ]
    let soma = somatorio(valores)
    let legendas = cargasX
    
    elem('div',['id','grafico_cargas_quantidadec'],'', ['graficos'], 'f w-20 h-100 graphics')
    elem('canvas',['id','grafico_cargas_quantidade'],'', ['grafico_cargas_quantidadec'], 'f w-100 h-100')
    
    grafico_barras({
        id: 'grafico_cargas_quantidade',
        titulo: `Quantitativo de Processos por Gerência (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: get_cores_cargas(),
        orientacao: 'y',
        onClick: (indice, legenda,valor) => { 
            pagina_atrasados_filtro('Cargas',legenda)
        } 
    })
}

function pagina_atrasados_grafico_cargas_porcentagem(){
    
    let em_atraso = parseInt(somatorios[0]['atrasados_fluxo'] )
    let em_dia =  parseInt(somatorios[0]['processos_total']) - em_atraso
    let valores = [
        parseInt(somatorios[0]['atrasado_cla']),
        parseInt(somatorios[0]['atrasado_ca']),
        parseInt(somatorios[0]['atrasado_gam']),
        parseInt(somatorios[0]['atrasado_gamc']),
        parseInt(somatorios[0]['atrasado_gamp']),
        parseInt(somatorios[0]['atrasado_gas']),
        parseInt(somatorios[0]['atrasado_gamj']),
        parseInt(somatorios[0]['atrasado_gl'])
    ]
    let soma = somatorio(valores)
    let legendas = cargasX
    
    elem('div',['id','grafico_cargas_porcentagemc'],'', ['graficos'], 'f w-30 h-100 graphics')
    elem('canvas',['id','grafico_cargas_porcentagem'],'', ['grafico_cargas_porcentagemc'], 'f w-100 h-100')
    
    grafico_donutss({
        id: 'grafico_cargas_porcentagem',
        titulo: `Taxa Percentual de Processos por Gerência (${soma})`,
        legendas: legendas,
        valores: valores,
        cores: get_cores_cargas(),
        onClick: (indice, legenda,valor) => { } 
    })
}

async function pagina_finalizados(subpagina){
    pagina_finalizados_janela()
    
    await pagina_finalizados_consultar_processos(subpagina)
    
    
}

function pagina_finalizados_janela(){
    criar_conteudo()
}

async function pagina_finalizados_consultar_processos(subpagina){
    let type = ''
    let restricao_de_registros = ''
    
    criar_elemento({
        id: 'total_de_resultados',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 texto-centralizado',
        texto: '? Resultados',
        destino: ['conteudo']
    })
    
    criar_elemento({
        id: 'filtro_gerencia',
        tipo: 'select',
        classes: 'f df-c-c w-15 ml-1 hr-2 texto-centralizado mt-1 borda-radius',
        opcoes: ['Todas as Gerências','GAMC','GAM','GAMP','GAMJ','GAS'],
        destino: ['conteudo'],
        onChange: () => {
            let elemento = document.getElementById('filtro_gerencia').value
            if(elemento == 'Todas as Gerências'){
                paginacao_filtro_1(``)    
            }
            if(elemento != 'Todas as Gerências'){
                paginacao_filtro_1(`AND gerencia = '${elemento}'` )   
            }
        }
    })
    
    criar_elemento({
        id: 'filtro_ano',
        tipo: 'select',
        classes: 'f df-c-c w-15 ml-1 hr-2 texto-centralizado mt-1 borda-radius',
        opcoes: ['Todos os Anos','2025','2024'],
        destino: ['conteudo'],
        onChange: () => {
            let elemento = document.getElementById('filtro_ano').value
            if(elemento == 'Todos os Anos'){
                paginacao_filtro_2(``)    
            }
            if(elemento != 'Todos os Anos'){
                paginacao_filtro_2(`AND primeira_homologacao2 LIKE '%${elemento}%'` )   
            }
        }
    })
    
    if(subpagina == 'licitatorios'){
        pagina_finalizados_cabecalho_licitatorio()
        type = 'S'
    }
    if(subpagina == 'prorrogacao'){
        pagina_finalizados_cabecalho_prorrogacao()
        type = 'N'
    }
    
    criar_elemento({
        tipo: 'div',
        id: 'registros',
        classes: 'f w-100 scroll-y-invisivel hr-50',
        destino: ['conteudo'],
        onScroll: () => {
            paginacao_carregar_mais_registros()
        }
    })

    if(acessos['gerencia'].includes(setor_logado)){
        restricao_de_registros = ` AND gerencia = '${setor_logado}'`
    }
    
    let dados = {
        
        destino: `Finalizado ${subpagina}`,
        
        atributos: `        
            licitacao_realizacao2,
            primeira_homologacao2, 
            DATEDIFF(licitacao_realizacao2,data_autuacao) AS fase_interna,
            DATEDIFF(data_conclusao_total,licitacao_realizacao2) AS fase_externa,
            DATEDIFF(data_conclusao_total,data_autuacao) AS tempo_conclusao_total,
            IF(sistema = 'N', descricao_prorrogacao, descricao_licitatorio) AS descricao_da_etapa,
            data_conclusao_total,
            carga, 
            numero, 
            etapa_atual, 
            objeto,
            gerencia
        `,
        
        base:`
            FROM cla_processos t1
            JOIN cla_fluxo t2
                ON t1.etapa_atual = t2.etapa
            WHERE finalizado = 'S' 
            AND sistema = '${type}'
            ${restricao_de_registros}
        `
    }
    
    if(subpagina == 'licitatorios'){
        dados['funcao_de_inserir'] = pagina_finalizados_processos_licitatorio
    }
    if(subpagina == 'prorrogacao'){
        dados['funcao_de_inserir'] = pagina_finalizados_processos_prorrogacao
    }
    
    await paginacao_iniciar(dados)
}

function pagina_finalizados_cabecalho_licitatorio(){
    criar_elemento({
        tipo: 'div',
        id: 'cabecalho',
        classes: 'df f bg-3484ac w-98 ml-1 hr-3 bg-black align-items-center texto-centralizado mt-1 font-07',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>GERÊNCIA</b>`,
        classes: 'f bg-3484ac cor-white w-5',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        id: 'cabecalho_processo',
        tipo: 'div',
        texto: `<b>PROCESSOS ( )</b>`,
        classes: 'f bg-3484ac cor-white w-10',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>OBJETO</b>`,
        classes: 'f bg-3484ac cor-white w-7',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>ETAPA</b>`,
        classes: 'f bg-3484ac cor-white w-9',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>DESCRITIVO<BR>ETAPA</b>`,
        classes: 'f bg-3484ac cor-white w-9',
        destino: ['cabecalho']
    })
    
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>CARGA</b>`,
        classes: 'f bg-3484ac cor-white w-10',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>PRIMEIRA<br>HOMOLOGAÇÃO</b>`,
        classes: 'f bg-3484ac cor-white w-9',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>ANO DA CONCLUSÃO</b>`,
        classes: 'f bg-3484ac cor-white w-9',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>FASE INTERNA</b>`,
        classes: 'f bg-3484ac cor-white w-9',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>FASE EXTERNA</b>`,
        classes: 'f bg-3484ac cor-white w-9',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>TEMPO TOTAL<br>DE CONCLUSÃO</b>`,
        classes: 'f bg-3484ac cor-white w-10',
        destino: ['cabecalho']
    })
}

function pagina_finalizados_processos_licitatorio (registro){

    let indice = paginacao['registros_adicionados']
    var ano = '-'
    let gerencia = registro['gerencia']
    let carga = registro['carga']
    let numero = registro['numero']
    let etapa = app.utilidades.texto_maiusculo(registro['etapa_atual'])
    let descricao_da_etapa = app.utilidades.texto_maiusculo(registro['descricao_da_etapa'])

    let objeto = app.utilidades.texto_maiusculo(registro['objeto'])
    let data_autuacao = registro['data_autuacao']
    let primeira_homologacao = registro['primeira_homologacao2']
    let realizacao_da_licitacao = registro['licitacao_realizacao2']
    let realizacao_da_licitacao_ano = ''
    let data_conclusao_total = registro['data_conclusao_total']
    let ano_da_conclusao = '?'
    
    let fase_interna = registro['fase_interna']
    let fase_externa = registro['fase_externa']
    let tempo_conclusao = '?'
    
    if(['','0000-00-00',null].includes(primeira_homologacao) == false){
        primeira_homologacao = converter_data_database_para_normal(primeira_homologacao)
    }
    
    if(['','0000-00-00',null].includes(primeira_homologacao) == true){
        primeira_homologacao = '?'
    }

    if(['','0000-00-00',null].includes(data_conclusao_total) == false){
        ano_da_conclusao = data_conclusao_total.split('-')[0]
    }
    
    if(['',null].includes(fase_interna) == false && ['',null].includes(fase_externa) == false){
        tempo_conclusao = fase_interna + fase_externa
    }
    
    criar_elemento({
        id: `Registro${indice}`,
        classes: 'register df f bg-F1EFEC w-98 ml-1 align-items-center texto-centralizado mt-02 pt-05 font-07',
        destino: ['registros']
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        texto: gerencia,
        classes: 'f w-5 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'PROCESSO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: numero,
        classes: 'f w-10 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'OBJETO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: objeto,
        classes: 'f w-7 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'ETAPA',
        destino: [`Registro${indice}`]
    })

    criar_elemento({
        tipo: 'div',
        texto: etapa,
        classes: 'f w-9 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'DESCRIÇÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: descricao_da_etapa,
        classes: 'f w-9 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'CARGA',
        destino: [`Registro${indice}`]
    })

    criar_elemento({
        tipo: 'div',
        texto: carga,
        classes: 'f w-10 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'PRIMEIRA HOMOLOGAÇÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: primeira_homologacao,
        classes: 'f w-9 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'ANO DA CONCLUSÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: ano_da_conclusao,
        classes: 'f w-9 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'FASE INTERNA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: fase_interna,
        classes: 'f w-9 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'FASE EXTERNA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: fase_externa,
        classes: 'f w-9 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'TEMPO DE CONCLUSÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: tempo_conclusao,
        classes: 'f w-10 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })

}

function pagina_finalizados_cabecalho_prorrogacao(){
    criar_elemento({
        tipo: 'div',
        id: 'cabecalho',
        classes: 'df f bg-3484ac w-98 ml-1 hr-3 bg-black align-items-center texto-centralizado mt-1 font-07',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>GERÊNCIA</b>`,
        classes: 'f bg-3484ac cor-white w-5',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        id: 'cabecalho_processo',
        tipo: 'div',
        texto: `<b>PROCESSOS ( ${processosTot.length} )</b>`,
        classes: 'f bg-3484ac cor-white w-10',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>OBJETO</b>`,
        classes: 'f bg-3484ac cor-white w-33',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>ETAPA</b>`,
        classes: 'f bg-3484ac cor-white w-9',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>DESCRITIVO<BR>ETAPA</b>`,
        classes: 'f bg-3484ac cor-white w-9',
        destino: ['cabecalho']
    })
    
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>CARGA</b>`,
        classes: 'f bg-3484ac cor-white w-10',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>DATA DA CONCLUSÃO</b>`,
        classes: 'f bg-3484ac cor-white w-10',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        texto: `<b>TEMPO TOTAL<br>DE CONCLUSÃO</b>`,
        classes: 'f bg-3484ac cor-white w-10',
        destino: ['cabecalho']
    })
}

function pagina_finalizados_processos_prorrogacao(registro){

    let indice = paginacao['registros_adicionados']
    var ano = '-'
    let carga = registro['carga']
    let gerencia = registro['gerencia']
    let numero = registro['numero']
    let etapa = app.utilidades.texto_maiusculo(registro['etapa_atual'])
    let descricao_da_etapa = app.utilidades.texto_maiusculo(registro['descricao_da_etapa'])

    let objeto = app.utilidades.texto_maiusculo(registro['objeto'])
    let data_autuacao = registro['data_autuacao']
    let primeira_homologacao = registro['primeira_homologacao2']
    let realizacao_da_licitacao = registro['licitacao_realizacao2']
    let realizacao_da_licitacao_ano = ''
    
    let fase_interna = registro['fase_interna']
    let fase_externa = registro['fase_externa']
    let tempo_conclusao_total = registro['tempo_conclusao_total']
    let data_conclusao_total = registro['data_conclusao_total']
    let ano_da_conclusao = '?'
    
    criar_elemento({
        id: `Registro${indice}`,
        classes: 'df register f bg-F1EFEC w-98 ml-1 align-items-center texto-centralizado mt-02 pt-05 font-07',
        destino: ['registros']
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        texto: gerencia,
        classes: 'f w-5 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'PROCESSO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: numero,
        classes: 'f w-10 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'OBJETO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: objeto,
        classes: 'f w-33 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'ETAPA',
        destino: [`Registro${indice}`]
    })

    criar_elemento({
        tipo: 'div',
        texto: etapa,
        classes: 'f w-9 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'DESCRIÇÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: descricao_da_etapa,
        classes: 'f w-9 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })

    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'CARGA',
        destino: [`Registro${indice}`]
    })

    criar_elemento({
        tipo: 'div',
        texto: carga,
        classes: 'f w-10 pointer atributo_valor',
        destino: [`Registro${indice}`], 
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'DATA CONCLUSÃO TOTAL',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: data_conclusao_total,
        classes: 'f w-10 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'TEMPO CONCLUSÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        texto: tempo_conclusao_total,
        classes: 'f w-10 pointer atributo_valor',
        destino: [`Registro${indice}`],
        onClick: () => {
            processoDados(numero)
        }
    })
}

async function pagina_registros(){
    criar_conteudo()
    
    criar_elemento({
        id: 'total_de_resultados',
        tipo: 'div',
        classes: 'f df-c-c w-100 hr-2 texto-centralizado',
        texto: '? Resultados',
        destino: ['conteudo']
    })
    
    elem('select',['id','filtro_usuario'],'', ['conteudo'], 'fl w-20 hr-2 borda-radius borda-gray texto-centralizado pointer ml-1 mt-1 registros_filtros')
    elem('option',['id',''],'Todos os Usuários', ['filtro_usuario'], '')
    document.getElementById('filtro_usuario').addEventListener('change',function(){
        let elemento = document.getElementById('filtro_usuario').value
        if(elemento == 'Todos os Usuários'){
            paginacao_filtro_1('')
        }
        if(elemento != 'Todos os Usuários'){
            paginacao_filtro_1(`AND pessoa = '${elemento}'`)
        }
    })
    
    elem('select',['id','filtro_acao'],'', ['conteudo'], 'fl w-20 hr-2 borda-radius borda-gray texto-centralizado pointer ml-1 mt-1 registros_filtros')
    elem('option',['id',''],'Todas as Ações', ['filtro_acao'], '')
    elem('option',['id',''],'Cadastro', ['filtro_acao'], '')
    elem('option',['id',''],'Aceitou o Termo de Privacidade', ['filtro_acao'], '')
    elem('option',['id',''],'Acessou o Sistema', ['filtro_acao'], '')
    elem('option',['id',''],'Atualizou', ['filtro_acao'], '')
    elem('option',['id',''],'Adicionou', ['filtro_acao'], '')
    elem('option',['id',''],'Apagou', ['filtro_acao'], '')
    elem('option',['id',''],'Alerta', ['filtro_acao'], '')
    document.getElementById('filtro_acao').addEventListener('change',function(){
        let elemento = document.getElementById('filtro_acao').value
        if(elemento == 'Todas as Ações'){
            paginacao_filtro_2('')
        }
        if(elemento != 'Todas as Ações'){
            paginacao_filtro_2(`AND acao LIKE '%${elemento}%'`)
        }
    })
    
    elem('button',['id','alerta_pdf'],'Gerar PDF', ['conteudo'], 'fr bg-3484ac cor-white w-10 hr-2 borda-radius borda-gray texto-centralizado pointer mr-1 mt-1 registros_filtros')
    document.getElementById('alerta_pdf').addEventListener('click',function(){
        print()
    })
    
    elem('div',['id','registros_cabecalho'],'', ['conteudo'], 'f w-98 ml-1 mt-1 hr-2 font-07 cabecalho')
    elem('div',['id','cabecalho_data'],'DATA', ['registros_cabecalho'], 'f df-c-c bg-3484ac cor-white w-10 h-100')
    elem('div',['id','cabecalho_hora'],'HORA', ['registros_cabecalho'], 'f df-c-c bg-3484ac cor-white w-10 h-100')
    elem('div',['id','cabecalho_pessoa'],'PESSOA', ['registros_cabecalho'], 'f df-c-c bg-3484ac cor-white w-20 h-100')
    elem('div',['id','cabecalho_hora'],'SETOR', ['registros_cabecalho'], 'f df-c-c bg-3484ac cor-white w-10 h-100')
    elem('div',['id','cabecalho_hora'],'CARGO', ['registros_cabecalho'], 'f df-c-c bg-3484ac cor-white w-10 h-100')
    elem('div',['id','cabecalho_acao'],'AÇÃO', ['registros_cabecalho'], 'f df-c-c bg-3484ac cor-white w-40 h-100')
    
    let dados = {
        destino: 'Página Registros',
        
        atributos: `        
        	t1.dataa,
            t1.hora,
            t1.pessoa, 
            t1.acao, 
            t1.alerta,
            t2.setor,
            t2.cargo,
            t1.detalhamento
        `,
        
        base:`
            FROM cla_registros t1
            JOIN usuarios t2
            	ON t1.pessoa = t2.login
            WHERE sistema = 'SIMP'
            AND t2.teste = 'N' 
            AND permissao = 'S'
        `,

        
        ordenacao: `        
            ORDER BY 
        	    dataa DESC, 
                hora DESC
        `,
        
        funcao_de_inserir: pagina_registros_inserir_registro
    }
    
    acoes = processosTot

    let registros = await request_api({
        fluxo: 'lista_usuarios'
    })

    for(c1 = 0; c1 < registros.dados.length; c1++){
        var r = registros.dados[c1]
        var usuario = app.utilidades.texto_maiusculo(r.login)
        var setor = r.setor
        var cargo = r.cargo

        if(setor != ''){
            elem('option',['id',''],usuario, ['filtro_usuario'], '')
        }
    }
    
    criar_elemento({
        id: `registros`,
        tipo: 'div',
        classes: 'w-98 ml-1 hr-40 scroll-y-invisivel',
        destino: ['conteudo'],
        onScroll: () => {
            paginacao_carregar_mais_registros()
        }
    })
    
    await paginacao_iniciar(dados)

    
}

function pagina_registros_inserir_registro(registr){
    var registro = registr
    let indice = paginacao['registros_adicionados']

    let data = converter_data_database_para_normal(registro['dataa'])
    let hora = registro['hora'].slice(0,5)
    var pessoa = app.utilidades.texto_maiusculo(registro['pessoa'])
    let setor = app.utilidades.texto_maiusculo(registro['setor'])
    var cargo = app.utilidades.texto_maiusculo(registro['cargo'])
    let acao = app.utilidades.texto_maiusculo(registro['acao'])
    let alerta_mensagem = registro['alerta']
    let detalhamento = registro['detalhamento']

    criar_elemento({
        id: `Registro${indice}`,
        tipo: 'div',
        classes: 'register f bg-F1EFEC w-100 mt-02 hr-2 font-07 pt-05',
        destino: ['registros']
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'DATA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f registro_data df-c-c w-10 h-100 atributo_valor',
        texto: data,
        destino: [`Registro${indice}`]
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'HORA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f registro_hora df-c-c w-10 h-100 atributo_valor',
        texto: hora,
        destino: [`Registro${indice}`]
    })
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'PESSOA',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f registro_pesoa df-c-c w-20 h-100 atributo_valor',
        texto: pessoa,
        destino: [`Registro${indice}`]
    })    
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'SETOR',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f registro_setor df-c-c w-10 h-100 atributo_valor',
        texto: setor,
        destino: [`Registro${indice}`]
    })    
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'CARGO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f registro_cargo df-c-c w-10 h-100 atributo_valor',
        texto: cargo,
        destino: [`Registro${indice}`]
    })    
    
    // ==============================================================================
    
    criar_elemento({
        tipo: 'div',
        classes: `f atributo_legenda none`,
        texto: 'AÇÃO',
        destino: [`Registro${indice}`]
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'f registro_acao df-c-c w-40 h-100 pointer atributo_valor texto-centralizado',
        texto: acao,
        destino: [`Registro${indice}`],
        onClick: () => {
            if(['',undefined,null].includes(alerta_mensagem) == false){
                pagina_email(setor, data, hora, acao, alerta_mensagem)
            }
            if(['',undefined,null].includes(detalhamento) == false){
                pagina_alteracoes(pessoa, data, hora, acao, detalhamento)
            }
        }
    })    

}

function pesquisar_registros(){
    var usuario = app.utilidades.texto_maiusculo(document.getElementById('filtro_usuario').value)
    var acao = app.utilidades.texto_maiusculo(document.getElementById('filtro_acao').value)
    for(let c1 = 0; c1 < acoes.length; c1 ++){
        var exibir = 'S'
        document.getElementsByClassName('registros_linha')[c1].style.display = 'block'
        var registro = acoes[c1]
        var acao2 = app.utilidades.texto_maiusculo(registro['acao'])
        var usuario2 = app.utilidades.texto_maiusculo(registro['pessoa'])
        
        if( acao != 'TODAS AS AÇÕES'){
            if(['CADASTRO','ACEITOU O TERMO DE PRIVACIDADE','ACESSOU O SISTEMA'].includes(acao)){
                if(acao != acao2){
                    exibir = 'N'   
                }
            }
            else{
                if(acao2.includes(acao) == false){
                    exibir = 'N'
                }
            }
        }
        
        if( usuario != usuario2 && usuario != 'TODOS OS USUÁRIOS'){
            exibir = 'N'
        }
        
        if(exibir == 'N'){
            document.getElementsByClassName('registros_linha')[c1].style.display = 'none'
        }
    }
}

async function alerta_anterior(tipo, data){
    var dados = await database('select', `* FROM cla_alerta_dia WHERE dia = '${data}'`)
    
    if(dados == ''){
        alert ('Nenhum registro encontrado !')
    }
    
    if(dados != ''){
        
        elem('div', ['id', 'pagina_email'], '', ['janela'], 'absolute bg-white w-100 h-100 scroll-y')
    
        elem('button', ['id', 'pagina_email_voltar'], 'Voltar', ['pagina_email'], 'fr df1 bg-3484ac cor-white hr-2 w-10 mr-1 mt-1 borda-radius pointer')
        document.getElementById('pagina_email_voltar').addEventListener('click', function() {
            remover_elemento('pagina_email')
        })
    
        elem('button', ['id', 'pagina_email_pdf'], 'Gerar PDF', ['pagina_email'], 'fr df1 bg-3484ac cor-white hr-2 w-10 mr-1 mt-1 borda-radius pointer')
        document.getElementById('pagina_email_pdf').addEventListener('click', function() {
            print()
        })
        
        elem('DIV', ['id', 'dia'], `Relatório do dia ${converter_data_database_para_normal(data)}`, ['pagina_email'], 'f df-c-e hr-2 w-20 ml-1 mt-1 borda-radius pointer')
        
        elem('div', ['id', 'cabecalho'], '', ['pagina_email'], 'f w-100 hr-2')
        elem('div', ['class', ''], '<b>PCA</b>', ['cabecalho'], 'f df-c-c bg-3484ac cor-white w-14 h-100 mt-1 ml-1 font-07')
        elem('div', ['class', ''], '<b>TIPO</b>', ['cabecalho'], 'f df-c-c bg-3484ac cor-white w-14 h-100 mt-1 font-07')
        elem('div', ['id', 'alerta_anterior_processos'], '<b>PROCESSOS</b>', ['cabecalho'], 'f df-c-c bg-3484ac cor-white w-14 h-100 mt-1 font-07')
        elem('div', ['class', ''], '<b>CARGA ATUAL</b>', ['cabecalho'], 'f df-c-c bg-3484ac cor-white w-14 h-100 mt-1 font-07')
        elem('div', ['class', ''], '<b>ANALISTA RESPONSÁVEL</b>', ['cabecalho'], 'f df-c-c bg-3484ac cor-white w-14 h-100 mt-1 font-07')
        elem('div', ['class', ''], '<b>ETAPA ATUAL</b>', ['cabecalho'], 'f df-c-c bg-3484ac cor-white w-14 h-100 mt-1 font-07')
        elem('div', ['class', ''], '<b>DIAS EM ATRASO</b>', ['cabecalho'], 'f df-c-c bg-3484ac cor-white w-14 h-100 mt-1 font-07')
        
        for (let item of dados) {
        
            let jsonString = item.processos.trim();
            jsonString = jsonString.replace(/[\r\n\t]/g, '');
    
            let processos = JSON.parse(jsonString);
        
            // transforma a string em array
            processos = JSON.parse(item.processos); 
    
            let quantidade = 0
            for (let processo of processos) {
                if(sistema_tipo(processo.tipo) == tipo){
                    elem('div', ['class', ''], processo.pca , ['cabecalho'], 'f df-c-c bg-F1EFEC w-14 hr-2 mt-02 ml-1')
                    elem('div', ['class', ''], app.utilidades.texto_maiusculo(sistema_tipo(processo.tipo)) , ['cabecalho'], 'f df-c-c bg-F1EFEC w-14 hr-2 mt-02 font-07')
                    elem('div', ['class', ''], processo.numero, ['cabecalho'], 'f df-c-c bg-F1EFEC w-14 hr-2 mt-02 font-07')
                    elem('div', ['class', ''], processo.carga , ['cabecalho'], 'f df-c-c bg-F1EFEC w-14 hr-2 mt-02 font-07')
                    elem('div', ['class', ''], processo.usuario, ['cabecalho'], 'f df-c-c bg-F1EFEC w-14 hr-2 mt-02 font-07')
                    elem('div', ['class', ''], app.utilidades.texto_maiusculo(processo.etapa_atual), ['cabecalho'], 'f df-c-c bg-F1EFEC w-14 hr-2 mt-02 font-07')
                    elem('div', ['class', ''], processo.atraso, ['cabecalho'], 'f df-c-c bg-F1EFEC w-14 hr-2 mt-02 font-07')   
                    quantidade += 1
                }
            }
            document.getElementById('alerta_anterior_processos').innerHTML = `<b>PROCESSOS (${quantidade})</b>`
        }
    }
    
}

function prepararJsonParaSQL(obj) {
  return JSON.stringify(obj)
    .replace(/\\/g, '\\\\')    // escapa \ como \\
    .replace(/'/g, "''")       // escapa aspas simples como duas aspas simples
    .replace(/\n/g, '\\n')     // escapa quebra de linha
    .replace(/\r/g, '')        // remove carriage return
    .replace(/\t/g, ' ');      // troca tab por espaço
}

function pagina_alteracoes(usuario, data, hora, acao, alteracoes){
    criar_elemento({
        id: 'pagina_alteracoes',
        tipo: 'div',
        classes: 'absolute bg-white w-100 h-100',
        destino: ['janela']
    })
    
    criar_elemento({
        id: 'voltar',
        tipo: 'div',
        classes: 'fr df1 bg-3484ac cor-white hr-2 w-10 mr-1 mt-1 borda-radius pointer',
        texto: 'Voltar',
        destino: ['pagina_alteracoes'],
        onClick: () => {
            remover_elemento('pagina_alteracoes')
        }
    })
    
    criar_elemento({
        id: 'voltar',
        tipo: 'div',
        classes: 'fr df1 bg-3484ac cor-white hr-2 w-10 mr-1 mt-1 borda-radius pointer',
        texto: 'Gerar PDF',
        destino: ['pagina_alteracoes'],
        onClick: () => {
            print()
        }
    })
    
    let mensagem_final = ''
    
    mensagem_final += `<img src='https://jeyoredfield.online/simp/imagens/assinatura_cla.jpg' alt='Assinatura' style='width:400px;'>` 
    
        mensagem_final += `<br><br><strong>Usuário: </strong>${usuario}<br>
    <strong>Data: </strong>${data}<br>
    <strong>Hora: </strong>${hora} <br><br>`
    
        mensagem_final += alteracoes

    
    criar_elemento({
        id: 'content',
        tipo: 'div',
        classes: 'w-70 ml-1 mt-1 f',
        texto: mensagem_final,
        destino: ['pagina_alteracoes']
    })
    
    
    // document.getElementById('pagina_alteracoes').innerHTML = alteracoes
}

function pagina_email(setor, data, hora, acao, mensagem){
    elem('div', ['id', 'pagina_email'], '', ['janela'], 'absolute bg-white w-100 h-100')
    
    elem('button', ['id', 'pagina_email_voltar'], 'Voltar', ['pagina_email'], 'fr df1 bg-3484ac cor-white hr-2 w-10 mr-1 mt-1 borda-radius pointer')
    document.getElementById('pagina_email_voltar').addEventListener('click', function() {
        remover_elemento('pagina_email')
    })
    
    elem('button', ['id', 'pagina_email_pdf'], 'Gerar PDF', ['pagina_email'], 'fr df1 bg-3484ac cor-white hr-2 w-10 mr-1 mt-1 borda-radius pointer')
    document.getElementById('pagina_email_pdf').addEventListener('click', function() {
        print()
    })
    
    let destino = acao.replace('ALERTA (LICITATÓRIO) (','')
        .replace('ALERTA (PRORROGAÇÃO) (','')
        .replace(')','')
    
    let mensagem_final = `<strong>De: </strong> coordenadoriadeaquisicoes2025@gmail.com <br>
    <strong>Para: </strong>${destino}<br>
    <strong>Data: </strong>${data}<br>
    <strong>Hora: </strong>${hora} <br><br>`
    
    if(acao.includes('LICITATÓRIO')){
        mensagem_final += alerta_mensagem_licitatorio()
    }
    
    if(acao.includes('PRORROGAÇÃO')){
        mensagem_final += alerta_mensagem_prorrogacao()
    }
    
    mensagem_final += texto_para_html(mensagem)
    
    mensagem_final += texto_para_html(`
    
Por fim, Contamos com o compromisso de todos para assegurar o cumprimento da normativa vigente e o aprimoramento contínuo dos serviços prestados à população.

Atenciosamente,

`)

    mensagem_final += `<img src='https://jeyoredfield.online/00_Imagens/assinatura_cla.jpg' alt='Assinatura' style='width:400px;'>`
    
    
    elem('div', ['id', 'pagina_email_mensagem'], mensagem_final, ['pagina_email'], 'f  w-98 ml-1 mt-1')
}

// PÁGINA DE ITENS PRORROGADOS ( LISTAGEM ) =========================================================================================================================

async function pagina_itens_prorrogados(processo){
    criar_conteudo()
    let itens = await pagina_itens_prorrogados_consultar(processo)
    pagina_itens_prorrogados_menu(processo)
    pagina_itens_prorrogados_inserir(itens)
}

function formatar_numero_real(numero){
    return parseFloat(numero).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })
}

function formatar_numero_inteiro(numero) {
    return parseInt(numero).toLocaleString('pt-BR');
}

function pagina_itens_prorrogados_inserir(itens){
    
    if(itens != ''){
        pagina_itens_prorrogados_cabecalho()
        
        for(let c1 = 0; c1 < itens.length; c1++){
            let registro = itens[c1]
            let id = registro['id']
            let nome = app.utilidades.texto_maiusculo(registro['item'])
            let processo = registro['key_processo']
            let quantidade = registro['quantidade']
            let valor_estimado = registro['valor_estimado']
            let valor_prorrogado = registro['valor']
            let diferenca = '?'
            
            if(quantidade != 0 && valor_estimado != 0 && valor_prorrogado != 0){
                diferenca = ( valor_estimado - valor_prorrogado ) * quantidade
                diferenca = formatar_numero_real(diferenca)
            }
            quantidade = formatar_numero_inteiro(quantidade)
            valor_estimado = formatar_numero_real(valor_estimado)
            valor_prorrogado = formatar_numero_real(valor_prorrogado)
            
            criar_elemento({
                tipo: 'div',
                id: `registro${c1}`,
                classes: 'display-flex bg-F1EFEC w-98 ml-1 mt-02 f pointer pt-05 font-07',
                destino: ['conteudo']
            })
            
            criar_elemento({
                tipo: 'div',
                classes: 'df-c-c w-10 f',
                texto: processo,
                destino: [`registro${c1}`]
            })
        
            criar_elemento({
                tipo: 'div',
                classes: 'df-c-c w-20 f texto-centralizado',
                texto: nome,
                destino: [`registro${c1}`],
                onClick: () => {
                    pagina_item_prorrogado_edicao(id)
                }
            })
            
            criar_elemento({
                tipo: 'div',
                classes: 'df-c-c w-20 f',
                texto: quantidade,
                destino: [`registro${c1}`]
            })
            
            criar_elemento({
                tipo: 'div',
                classes: 'df-c-c w-20 f',
                texto: valor_prorrogado,
                destino: [`registro${c1}`]
            })
            
            criar_elemento({
                tipo: 'div',
                classes: 'df-c-c w-20 f',
                texto: valor_estimado,
                destino: [`registro${c1}`]
            })
            
            criar_elemento({
                tipo: 'div',
                classes: 'df-c-c w-10 f',
                texto: diferenca,
                destino: [`registro${c1}`]
            })
            
        }
    }
}

function pagina_itens_prorrogados_cabecalho(){
    criar_elemento({
        tipo: 'div',
        id: 'cabecalho',
        classes: 'display-flex bg-27548A cor-white w-98 ml-1 mt-02 f pointer pt-05 font-07',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-10 f',
        texto: 'PROCESSO',
        destino: ['cabecalho']
    })

    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-20 f',
        texto: 'ITEM',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-20 f',
        texto: 'QUANTIDADE',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-20 f',
        texto: 'VALOR PRORROGADO',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-20 f',
        texto: 'VALOR ESTIMADO ATUAL',
        destino: ['cabecalho']
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'df-c-c w-10 f',
        texto: 'DIFERENÇA',
        destino: ['cabecalho']
    })
    
}

async function pagina_itens_prorrogados_consultar(processo){
    let itens = await database('select',`
            id,
            key_processo,
            item,
            valor,
            quantidade,
            valor_estimado
        FROM cla_item
        WHERE key_processo = '${processo}'
    `)
    return itens
}

function pagina_itens_prorrogados_menu(processo){
    criar_elemento({
        tipo: 'div',
        classes: 'bg-27548A cor-white df-c-c w-10 hr-2 mt-1 fr mr-1 pointer borda-radius',
        texto: 'Voltar',
        destino: ['conteudo'],
        onClick: () => {
            pagina_individual()
            processoDados(processo)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'bg-27548A cor-white df-c-c w-10 hr-2 mt-1 fr mr-1 pointer borda-radius',
        texto: 'Adicionar',
        destino: ['conteudo'],
        onClick: () => {
            pagina_item_prorrogado_novo(processo)
        }
    })
}

// PÁGINA DE ITENS PRORROGADOS ( NOVO ) =========================================================================================================================

function pagina_item_prorrogado_novo(processo){
    criar_conteudo()
    pagina_item_prorrogado_menu(processo)
}

function pagina_item_prorrogado_menu(processo){
    criar_elemento({
        tipo: 'div',
        classes: 'bg-27548A cor-white df-c-c w-10 hr-2 mt-1 fr mr-1 pointer borda-radius',
        texto: 'Voltar',
        destino: ['conteudo'],
        onClick: () => {
            pagina_itens_prorrogados(processo)
        } 
    })
    
    
    criar_elemento({
        tipo: 'div',
        classes: 'bg-27548A cor-white df-c-c w-10 hr-2 mt-1 fr mr-1 pointer borda-radius',
        texto: 'Salvar',
        destino: ['conteudo'],
        onClick: () => {
            adicionar_item_prorrogado(processo)
        }
    })
    
    criar_elemento({
        tipo: 'input',
        id: 'item',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        placeholder: 'Item',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'input',
        id: 'quantidade',
        placeholder: 'Quantidade',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'input',
        id: 'valor_estimado',
        placeholder: 'Valor Estimado Atual',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        destino: ['conteudo']
    }) 
    
    criar_elemento({
        tipo: 'input',
        id: 'valor',
        placeholder: 'Valor Prorrogado',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        destino: ['conteudo']
    })

}

async function adicionar_item_prorrogado(processo){
    let item = document.getElementById('item').value
    let valor = document.getElementById('valor').value
    let quantidade = document.getElementById('quantidade').value
    let valor_estimado = document.getElementById('valor_estimado').value
    await database('insert',`
        into cla_item(key_processo,item,valor,quantidade,valor_estimado) VALUES
        ('${processo}','${item}','${valor}','${quantidade}','${valor_estimado}')
    `)
    alert('Item Salvo')
    pagina_itens_prorrogados(processo)
}

// PÁGINA DE ITENS PRORROGADOS ( EDIÇÃO ) =========================================================================================================================

async function pagina_item_prorrogado_edicao(id){
    
    criar_conteudo()
    let dados = await pagina_item_prorrogado_edicao_consultar_item(id)
    pagina_item_prorrogado_edicao_estrutura(dados)
    pagina_item_prorrogado_edicao_dados(dados)
}

async function pagina_item_prorrogado_edicao_consultar_item(id){
    let dados = await database('select',`
            id,
            key_processo,
            item,
            valor,
            quantidade,
            valor_estimado,
            novo_processo_licitatorio,
            novo_processo_licitatorio_valor,
            negativa,
            negativa_motivo
        FROM cla_item
        WHERE id = '${id}'
    `)
    return dados
}

function pagina_item_prorrogado_edicao_estrutura(dados){
    let registro = dados[0]
    let id = registro['id']
    let processo = registro['key_processo']
    
    criar_elemento({
        tipo: 'div',
        classes: 'bg-27548A cor-white df-c-c w-10 hr-2 mt-1 fr mr-1 pointer borda-radius',
        texto: 'Voltar',
        destino: ['conteudo'],
        onClick: () => {
            pagina_itens_prorrogados(processo)
        } 
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'bg-27548A cor-white df-c-c w-10 hr-2 mt-1 fr mr-1 pointer borda-radius',
        texto: 'Salvar',
        destino: ['conteudo'],
        onClick: () => {
            pagina_item_prorrogado_edicao_salvar(dados)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        classes: 'bg-27548A cor-white df-c-c w-10 hr-2 mt-1 fr mr-1 pointer borda-radius',
        texto: 'Apagar',
        destino: ['conteudo'],
        onClick: () => {
            pagina_item_prorrogado_edicao_apagar(dados)
        }
    })
    
    criar_elemento({
        tipo: 'div',
        texto: 'Item',
        classes: 'f w-100 df-c-e',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'input',
        id: 'item',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        placeholder: 'Item',
        destino: ['conteudo']
    })
    
    // ==========================================
    
    criar_elemento({
        tipo: 'div',
        texto: 'Valor',
        classes: 'f w-100 df-c-e',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'input',
        id: 'valor',
        placeholder: 'Valor',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        destino: ['conteudo']
    })
    
    // ==========================================
    
    criar_elemento({
        tipo: 'div',
        texto: 'Quantidade',
        classes: 'f w-100 df-c-e',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'input',
        id: 'quantidade',
        placeholder: 'Quantidade',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        destino: ['conteudo']
    })
    
    // ==========================================
    
    criar_elemento({
        tipo: 'div',
        texto: 'Valor Estimado',
        classes: 'f w-100 df-c-e',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'input',
        id: 'valor_estimado',
        placeholder: 'Valor Estimado',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        destino: ['conteudo']
    })
    
    // ==========================================
    
    criar_elemento({
        tipo: 'div',
        texto: 'Novo Processo Licitatório',
        classes: 'f w-100 df-c-e',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'input',
        id: 'novo_processo_licitatorio',
        placeholder: 'Novo Processo Licitatório',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        destino: ['conteudo']
    })
    
    // ==========================================
    
    criar_elemento({
        tipo: 'div',
        texto: 'Novo Processo Licitatório ( Valor )',
        classes: 'f w-100 df-c-e',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'input',
        id: 'novo_processo_licitatorio_valor',
        placeholder: 'Novo Processo Licitatório ( Valor )',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        destino: ['conteudo']
    })
    
    // ==========================================
    
    criar_elemento({
        tipo: 'div',
        texto: 'Negativa',
        classes: 'f w-100 df-c-e',
        destino: ['conteudo']
    })
    
    let negativas = [
        '',
        'NEGATIVA DO SETOR DEMANDANTE',
        'NEGATIVA DA EMPRESA',
        'NEGATIVA PRORROGAÇÃO PG/PADM',
        'ARQUIVADO'
    ]
    
    criar_elemento({
        tipo: 'select',
        id: 'negativa',
        opcoes: negativas,
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        destino: ['conteudo']
    })
    
    // ==========================================
    
    criar_elemento({
        tipo: 'div',
        texto: 'Negativa ( Motivo )',
        classes: 'f w-100 df-c-e',
        destino: ['conteudo']
    })
    
    criar_elemento({
        tipo: 'input',
        id: 'negativa_motivo',
        classes: 'f df-c-c w-98 ml-1 hr-2 mt-1 borda-radius',
        placeholder: 'Negativa ( Motivo )',
        destino: ['conteudo']
    })
    
}

function pagina_item_prorrogado_edicao_dados(dados){
    let registro = dados[0]
    let item = registro['item']
    let valor = registro['valor']
    let quantidade = registro['quantidade']
    let valor_estimado = registro['valor_estimado']
    
    let novo_processo_licitatorio = registro['novo_processo_licitatorio']
    let novo_processo_licitatorio_valor = registro['novo_processo_licitatorio_valor']
    let negativa = registro['negativa']
    let negativa_motivo = registro['negativa_motivo']
    
    document.getElementById('item').value = item
    document.getElementById('valor').value = valor
    document.getElementById('quantidade').value = quantidade
    document.getElementById('valor_estimado').value = valor_estimado
    
    document.getElementById('novo_processo_licitatorio').value = novo_processo_licitatorio
    document.getElementById('novo_processo_licitatorio_valor').value = novo_processo_licitatorio_valor
    document.getElementById('negativa').value = negativa
    document.getElementById('negativa_motivo').value = negativa_motivo
}

async function pagina_item_prorrogado_edicao_apagar(dados){
    let registro = dados[0]
    let id = registro['id']
    let processo = registro['key_processo']
    
    await database('delete',`
        FROM cla_item
        WHERE id = '${id}'
    `)
    
    alert('Item Apagado !')
    pagina_itens_prorrogados(processo)
}

async function pagina_item_prorrogado_edicao_salvar(dados){
    let registro = dados[0]
    let id = registro['id']
    let processo = registro['key_processo']

    let item = document.getElementById('item').value
    let valor = document.getElementById('valor').value
    let quantidade = document.getElementById('quantidade').value
    let valor_estimado = document.getElementById('valor_estimado').value
    
    let novo_processo_licitatorio = document.getElementById('novo_processo_licitatorio').value
    let novo_processo_licitatorio_valor = document.getElementById('novo_processo_licitatorio_valor').value
    let negativa = document.getElementById('negativa').value
    let negativa_motivo = document.getElementById('negativa_motivo').value

    await database('update',`
        cla_item SET
            item = '${item}',
            valor = '${valor}',
            quantidade = '${quantidade}',
            valor_estimado = '${valor_estimado}',
            novo_processo_licitatorio = '${novo_processo_licitatorio}',
            novo_processo_licitatorio_valor = '${novo_processo_licitatorio_valor}',
            negativa = '${negativa}',
            negativa_motivo = '${negativa_motivo}'
        WHERE id = '${id}'
    `)
    alert('Item Atualizado !')
    pagina_itens_prorrogados(processo)
}

async function unti(){
    let registros = await database('select',` 
	    numero, t2.etapa
    from cla_processos t1
    join cla_fluxo t2
	    on t1.etapa_atual = t2.etapa
    WHERE finalizado = 'S'
    AND sistema = 'N'
    ORDER BY etapa ASC
    `)
    let result = ''
    for(let c1 = 0; c1 < registros.length; c1 ++){
        let registro = registros[c1]
        let numero = registro['numero']
        let negativa = registro['etapa']
        result += `${numero}\t${negativa}\n`
    }
}

function inserir_carga(carga,indice){ 
 elem('option',['class',''],carga, ['cargas_opcoes'], 'cargaopcao f bg-F1EFEC none w-98 ml-1 hr-2 mt-02')

 document.getElementsByClassName('cargaopcao')[indice].addEventListener('click',function(){
  var valor = document.getElementsByClassName('cargaopcao')[indice].innerHTML  
  document.getElementById('cargas_lista').value = valor
  // document.getElementById('carga_pesquisa').value = ''
  document.getElementById('cargas_opcoes').style.display = 'none'
  pesquisar_carga()
 })
}

async function consultar_processos_atrasados(){
    
    processos_atrasados_prorrogacao = []
    total_licitatorios  = 0
    total_prorrogacao = 0
    
    let processos_atrasados = []
    let quantidade = 0
    let  processos = await database('select',`
        numero, etapa_atual, DATEDIFF(CURRENT_DATE,desde2) AS atraso, risco
        FROM cla_processos t1
        JOIN cla_fluxo t2
        ON t1.etapa_atual = t2.etapa
        WHERE DATEDIFF(CURRENT_DATE,desde2)  > prazo_fluxo_geral
        AND prazo_fluxo_geral > 0
        AND finalizado = 'N'
        AND sistema = 'S'
    `)
}

function ordenar_pesado_leve(processos_atrasados) {
  // Ordena do maior para o menor atraso
  processos_atrasados.sort((a, b) => b.atraso - a.atraso);
  return processos_atrasados;
}

function inserirPrcesso(conteudo){
    document.getElementById('infoss2').innerHTML += processos[c1][0] + '<br>'
}

function ajustarData(dataInicial){
    dataInicial = dataInicial = dataInicial.split('/')
    var dia = parseInt(dataInicial [0])
    var mes = parseInt(dataInicial [1])
    var ano = dataInicial [2]
    if(dia < 10 ){
      dia = `0${dia}`
    }
    if(mes < 10 ){
      mes = `0${mes}`
    }
    dataInicial = `${ano}-${mes}-${dia}`
   return dataInicial 
}

function converter_para_inteiro(numero){
    let valor = parseInt(numero)
    if([NaN].includes(valor)){
        return 0
    }
    else{
        return valor
    }
}

function converterData(data) {
  if (data === '' || data == 'None') {
    return '';
  }

  const [dia, mes, ano] = data.split('/');

  // Se o ano tem 2 dígitos, completa com século apropriado
  const anoCompleto = ano.length === 2 
    ? (+ano < 50 ? '20' + ano : '19' + ano)
    : ano;

  return `${anoCompleto}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
}

function tipo_sistema(tipo){
    tipo = app.utilidades.texto_maiusculo(tipo)
    if(tipo == 'LICITATÓRIO'){
        return 'S'
    }
    if(tipo == 'DISPENSA'){
        return '2'
    }
    if(tipo == 'INEXIGIBILIDADE'){
        return '3'
    }
    if(tipo == 'PRORROGAÇÃO'){
        return 'N'
    }
    if(tipo == 'EMERGÊNCIAL'){
        return 'E'
    }
    if(tipo == 'ADESÃO'){
        return 'ADESÃO'
    }
}

function atualizar_pagina(){
 window.location.reload()
}

function copiar ( texto ) {
    navigator.clipboard.writeText(texto)
}

function data_diferenca(data){
   // Data atual
   const dataAtual = new Date();
   data = new Date(data)

  // Calcular a diferença em milissegundos
   const diferencaEmMilissegundos = dataAtual - data;

  // Converter a diferença de milissegundos para dias
   const diasPassados = Math.floor(diferencaEmMilissegundos / (1000 * 60 * 60 * 24));
   return diasPassados
}

function texto_para_html(texto){
    while ( texto.includes('\n') == true ){
        texto = texto.replace('\n','<br>')
    }
    return texto
}

function texto_para_html(texto){
 while(texto.includes('\n')){
  texto = texto.replace('\n','<br>')
 }
 return texto
}

async function tabela_etapas(){
    let dados = await database('select','numero, etapa FROM cla_processos')
    let quantidade = 0
    let codigo_sql_final = 'INSERT INTO cla_processo_etapas (key_processo, key_etapa, data_inicio, data_fim) VALUES\n\n'
    for(let c1 = 0; c1 < dados.length; c1++){
        let registro = dados[c1]
        let etapas = registro['etapa']
        let numero = registro['numero']
        if(etapas != ''){
            etapas = etapas.replace('None','')
            if(etapas != '' && etapas.includes('=')){
                let etapas_divididas = etapas.split('\n')
                for(let c2 = 0; c2 < etapas_divididas.length; c2++){
                    let registro2 = etapas_divididas[c2].split(' = ')
                    let etapa = registro2[0]
                    let data_inicio = registro2[1]
                    let data_fim = null
                    if(etapa != ''){
                        if(c2 > 0 && c2 < etapas_divididas.length - 1){
                            let registro3 = etapas_divididas[c2-1].split(' = ')
                            data_fim = registro3[1]
                        }
                        if(c2 == etapas_divididas.length - 1 ){
                            data_fim = data_inicio 
                        }
                        
                        codigo_sql_final += `('${numero}','${etapa}','${data_inicio}','${data_fim}'),\n`
                    }
                }
                quantidade += 1
            }
        }
    }
}

function alerta_mensagem_licitatorio(){
    let texto = `Informamos que, conforme a RESOLUÇÃO SMS nº 6172/2024, que estabelece prazos no fluxograma dos processos licitatórios no âmbito da Secretaria Municipal de Saúde, todas as unidades e setores envolvidos deverão observar estritamente os prazos estipulados, visando aprimorar o monitoramento, controle e eficiência na tramitação.
A referida resolução tem como finalidade assegurar maior celeridade, transparência e previsibilidade na condução dos procedimentos licitatórios, evitando atrasos e promovendo a gestão eficiente dos recursos públicos. 

A Gerência/Subsecretaria responsável deverá tramitar os processos e inserir corretamente as etapas correspondentes.
Orientamos que ao receberem os processos, seja realizada a conferência quanto a etapa registrada. Caso seja identificada a ausência de registro ou o preenchimento incorreto das informações, os autos deverão ser devolvidos, de forma imediata, ao setor responsável para que sejam adotadas as devidas providências visando à regularização.

Alertamos que o não cumprimento das diretrizes poderá comprometer o andamento adequado dos processos.

<strong>Observações:</strong>

&nbsp; &nbsp; &nbsp; &nbsp; • Caso os referidos processos já tenham sido devidamente movimentados, solicitamos a gentileza de desconsiderar a presente comunicação.

&nbsp; &nbsp; &nbsp; &nbsp; • Caso os processos apresentem ausência de etapas ou contenham informações inadequadas ou não pertinentes às etapas previstas, solicitamos a gentileza de nos comunicar para que sejam adotadas as providências cabíveis.

&nbsp; &nbsp; &nbsp; &nbsp; •  Na hipótese de o processo administrativo deixar de tramitar por qualquer motivo: suspensão, cancelamento, arquivamento ou sobrestamento, deverá ser formalmente registrado a motivação em despacho fundamentado, acompanhada da respectiva “anotação” nos autos, conforme <a href='https://docs.google.com/document/d/1e8kT6LuzK4kJxW4HiWJfR5qtjBxuva74/edit?usp=sharing&ouid=107315532518608697534&rtpof=true&sd=true' target='_blank'>Tabela de Atividades</a>. O processo deverá ser encaminhado à CLA para ciência e providência quanto ao registro no sistema.

Segue a relação dos processos sob responsabilidade deste setor que requerem atenção:

`
    texto = texto_para_html(texto) 
    return texto
}

function alerta_mensagem_prorrogacao(){
    let texto = `Informamos que, nos termos do disposto no art. 84 da Lei nº 14.133, de 1º de abril de 2021, in verbis:

&nbsp; &nbsp; &nbsp; &nbsp; <strong>Art. 84.</strong> O prazo de vigência da ata de registro de preços será de 1 (um) ano, podendo ser prorrogado por igual período, desde que comprovada a vantajosidade do preço.
&nbsp; &nbsp; &nbsp; &nbsp; <strong>Parágrafo único.</strong> O contrato decorrente da ata de registro de preços terá sua vigência estabelecida em conformidade com as disposições nela contidas.

Dessa forma, a Coordenadoria de Licitações e Aquisições (CLA), por meio do Sistema Interno de Monitoramento Processual, realiza o acompanhamento sistemático dos prazos e vigências dos processos administrativos que envolvem possíveis prorrogações de atas de registro de preços.

O objetivo desse monitoramento é garantir maior celeridade, previsibilidade e segurança na condução dos procedimentos de prorrogação, evitando atrasos e a perda de prazos que inviabilizem a formalização tempestiva das prorrogações.

Diante disso, informamos que a Gerência/Subsecretaria responsável deverá dar a devida tramitação aos processos sob sua competência, assegurando o correto registro das etapas correspondentes no respectivo fluxograma de prorrogação.

Reforçamos a importância de que, ao receber os processos, seja realizada conferência quanto ao adequado preenchimento e registro da etapa anterior. Caso seja constatada ausência de registros ou preenchimento incorreto das informações, os autos deverão ser devolvidos imediatamente ao setor responsável, a fim de que sejam adotadas as providências necessárias para regularização.

<strong>Alertamos que o descumprimento das diretrizes ora estabelecidas poderá comprometer o andamento regular dos processos administrativos.</strong>

<strong>Observações importantes:</strong>

&nbsp; &nbsp; &nbsp; &nbsp; • Caso os processos mencionados já tenham sido devidamente tramitados, solicitamos a gentileza de desconsiderar esta comunicação.

&nbsp; &nbsp; &nbsp; &nbsp; • Na hipótese de ausência de etapas ou de lançamento de informações inadequadas ou em desconformidade com o fluxograma previsto, solicitamos que o fato seja comunicado à CLA para que sejam adotadas as providências cabíveis.

&nbsp; &nbsp; &nbsp; &nbsp; • Em caso de interrupção da tramitação do processo administrativo por qualquer motivo — tais como: suspensão, cancelamento, arquivamento, sobrestamento, ausência de tempo hábil, não vantajosidade, negativa de prorrogação pela PG/PADM, recusa do setor demandante, recusa da empresa contratada ou inércia por parte desta —, deverá ser formalmente registrada a motivação correspondente, mediante despacho fundamentado. Esse despacho deverá estar acompanhado da respectiva anotação nos autos, com a devida especificação da situação processual, em conformidade com a Tabela de Atividades aplicável, e posterior encaminhamento à CLA para ciência e providências quanto ao registro no sistema.

Por fim, segue anexa a relação dos processos sob responsabilidade deste setor que demandam atenção imediata:

`
    texto = texto_para_html(texto) 
    return texto
}

async function adicionar_processo(){
    let data_atual = app.utilidades.obter_data_atual()
   var processo = app.utilidades.texto_maiusculo(document.getElementById('novo_numero').value);
   var objeto = app.utilidades.texto_maiusculo(document.getElementById('novo_objeto').value);
   let tipo_original = document.getElementById('novo_tipo').value
   var tipo = tipo_sistema(document.getElementById('novo_tipo').value);
   var gerencia = document.getElementById('novo_gerencia').value;
   var pca = document.getElementById('novo_pca').value;
   let ata = document.getElementById('novo_ata').value
   
    let existe = await database('select',`numero FROM cla_processos WHERE numero = '${processo}'`)
    if(existe != ''){
        alert('O processo já existe no sistema !')
    }
    if(existe == ''){
            await request_api({
                fluxo: 'adicionar_processo',
                processo: processo,
                usuario: usuario_logado,
                objeto: objeto,
                tipo: tipo,
                gerencia: gerencia,
                pca: pca
            })
        
           remover_elemento('pagina_novo_processo')

        processoDados(processo);
        
        
        
        /*
        if(tipo_original == 'Prorrogação'){
            planilha_itens_novo_processo_de_prorrogacao(gerencia,processo,ata)
        }
        */
    }
   


}

async function coletar_itens(){
    let registros = await database('select', `
        	t1.numero, 
        	t1.gerencia,
            t2.especificacao AS item,
            t2.quantidade,
            t2.preco AS valor_prorrogado,
            t2.prorrogacao_item_status,
            t2.processo_andamento1 AS processo_licitatorio
        FROM cla_processos t1
        LEFT JOIN itens t2
        ON t1.numero = t2.prorrogacao_processo
        WHERE sistema = 'N'
        ORDER BY numero ASC, especificacao ASC
    `)
    let conteudo = ''
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let processo = registro['numero']
        let gerencia = registro['gerencia']
        let item = registro['item']
        let quantidade = registro['quantidade']
        let valor_prorrogado = formatar_numero_real(registro['valor_prorrogado'])
        let prorrogacao_item_status = registro['prorrogacao_item_status']
        let processo_licitatorio = registro['processo_licitatorio']
        conteudo +=`${processo}\t${gerencia}\t${item}\t${quantidade}\t${valor_prorrogado}\t${prorrogacao_item_status}\t${processo_licitatorio}\n`
    }
}

async function processos_duplicados(){
    let dados = await database('select',`
        numero, count(*)
        from cla_processos
        group by numero
        having COUNT(*) > 1;
    `)
}

async function itens_valores(){
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1gazuZ8RyUUn0eUVtoO4Oi3ipiz7mAKd8n4wcfJYbVn0','DADOS','','')
    for(let c1 = 1; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]
        let item = registro[3]
        let quantidade = registro[5]
        
        let valor_prorrogacao = registro[7]
            valor_prorrogacao = valor_prorrogacao.replace('R$ ','')
            valor_prorrogacao = valor_prorrogacao.replace(',','.')
            
        let valor_licitatorio = registro[8]
            valor_licitatorio = valor_licitatorio.replace('R$ ','')
            valor_licitatorio = valor_licitatorio.replace(',','.')
        
        await database('update',`itens SET valor_prorrogacao = '${valor_prorrogacao}', valor_licitatorio = '${valor_licitatorio}' WHERE especificacao = '${item}' AND quantidade = '${quantidade}'`)
    }
}

async function brunno(aba){
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1gWaVhfBpntwdldBjT8X6O9wMN1c3EwFiqtEegQpmVB8',aba,'','')
    let consulta_sql = `INSERT INTO cla_itens2 (
        categoria,
        codigo_sigma,
        codigo_br,
        nome,
        uc,
        processo_licitatorio,
        item,
        cota,
        quantidade,
        ccon,
        pregao,
        preco,
        empresa,
        marca,
        fabricante,
        ata,
        vencimento_ata_date,
        statuss,
        realizacao_para,
        observacao
    ) VALUES \n`
    
        // markadorrrrr
        // cabecalho.indexOf('N° PROCESSO')
        let cabecalho = dados.dados[0]
        
        let codigo_sigma_indice = cabecalho.indexOf('CÓDIGO SMA')
        let codigo_br_indice = cabecalho.indexOf('CÓDIGO BR')
        let nome_indice = cabecalho.indexOf('NOME PADRONIZADO')
        let uc_indice = cabecalho.indexOf('U / C')
        let processo_licitatorio_indice = cabecalho.indexOf('PROCESSO LICITATÓRIO')
        let item_indice = cabecalho.indexOf('ITEM')
        let cota_indice = cabecalho.indexOf('COTA')
        let quantidade_indice = cabecalho.indexOf('QUANTITATIVO')
        let ccon_indice = cabecalho.indexOf('NÚMERO AUTOMÁTICO CCON')
        let pregao_indice = cabecalho.indexOf('PREGÃO RP')
        let preco_indice = cabecalho.indexOf('PREÇO REGISTRADO')
        let empresa_indice = cabecalho.indexOf('EMPRESA VENCEDORA')
        let marca_indice = cabecalho.indexOf('MARCA REGISTRADA') 
        let fabricante_indice = cabecalho.indexOf('FABRICANTE')
        let ata_indice = cabecalho.indexOf('ATA')
        let vencimento_ata_indice = cabecalho.indexOf('VENCIMENTO DA ATA')
        let status_indice = cabecalho.indexOf('STATUS')
        let realizacao_para_indice = cabecalho.indexOf('LICITAÇÃO REALIZADA PARA')
        let observacao_indice = cabecalho.indexOf('OBSERVAÇÃO')
    
    for(let c1 = 1; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]
        
        let categoria = aba
        let codigo_sigma = registro[codigo_sigma_indice]
        let codigo_br = registro[codigo_br_indice]
        let nome = registro[nome_indice]
        let uc = registro[uc_indice]
        let processo_licitatorio = registro[processo_licitatorio_indice]
        let item = registro[item_indice]
        let cota = registro[cota_indice]
        let quantidade = registro[quantidade_indice]
        let ccon = registro[ccon_indice]
        let pregao = registro[pregao_indice]
        let preco = registro[preco_indice]
        let empresa = registro[empresa_indice]
        let marca = registro[marca_indice] 
        let fabricante = registro[fabricante_indice]
        let ata = registro[ata_indice]
        let vencimento_ata = converter_data_normal_para_database( registro[vencimento_ata_indice] )
        let status = registro[status_indice]
        let realizacao_para = registro[realizacao_para_indice]
        let observacao = registro[observacao_indice]

        consulta_sql += `(
                '${categoria}',
                '${codigo_sigma}',
                '${codigo_br}',
                '${nome}',
                '${uc}',
                '${processo_licitatorio}',
                '${item}',
                '${cota}',
                '${quantidade}',
                '${ccon}',
                '${pregao}',
                '${preco}',
                '${empresa}',
                '${marca}',
                '${fabricante}',
                '${ata}',
                ${vencimento_ata},
                '${status}',
                '${realizacao_para}',
                '${observacao}'
        )`
        
        if(c1 < dados.dados.length - 1 ){
            consulta_sql += ',\n'
        }

    }
    await database('sql',consulta_sql)
}

async function listagem(){
    let registros = await database('select',`
	    key_processo
        FROM cla_processo_modificacoes
        where usuario = 'SIMP'
        AND atributo_nome = 'Etapa'
        AND dataa = '2025-08-19'
        order by id desc
    `)
    let resultado = ''
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let processo = registro['key_processo']
        resultado += `${processo}\n`
    }
}

function ajustar_numero(numero){
    numero = parseInt(numero)
    if(numero < 10){
        numero = `0${numero}`
    }
    return numero
}

async function planilha_gl(){
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1Gf1jxiZ06XY4UugMIeVQLBzXpqYBSJN3SzO0g82UWKg','AGENDA PREGÕES','','')
    
    let meses = [
        'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL',
        'MAIO', 'JUNHO', 'JULHO', 'AGOSTO',
        'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'
    ]
    
    let meses_numero = {
        'JANEIRO': '01', 
        'FEVEREIRO': '02', 
        'MARÇO': '03',
        'ABRIL': '04',
        'MAIO': '05', 
        'JUNHO': '06', 
        'JULHO': '07', 
        'AGOSTO': '08',
        'SETEMBRO': '09', 
        'OUTUBRO': '10', 
        'NOVEMBRO': '11', 
        'DEZEMBRO': '12'
    }
    
    let mes1 = ''
    let dia1 = ''
            
    let mes2 = ''
    let dia2 = ''
            
    let mes3 = ''
    let dia3 = ''
    
    let mes4 = ''
    let dia4 = ''
        
    let mes5 = ''
    let dia5 = ''
    
    for(let c1 = 0; c1 < dados.dados.length; c1 ++){
        let registro = dados.dados[c1]
        if(registro != ''){
            while(registro.length < 15){
                registro.push('')
            }
            
            let d1 = registro[1]
            let d2 = registro[4]
            let d3 = registro[7]
            let d4 = registro[10]
            let d5 = registro[13]
            
            if(meses.includes(registro[0])){
                mes1 = registro[0]
                dia1 = registro[1]
                dia1 = ajustar_numero(dia1)
            }
            
            if(meses.includes(registro[3])){
                mes2 = registro[3]
                dia2 = registro[4]
                dia2 = ajustar_numero(dia2)
            }
            
            if(meses.includes(registro[6])){
                mes3 = registro[6]
                dia3 = registro[7]
                dia3 = ajustar_numero(dia3)
            }
            
            if(meses.includes(registro[9])){
                mes4 = registro[9]
                dia4 = registro[10]
                dia4 = ajustar_numero(dia4)
            }
            
            if(meses.includes(registro[12])){
                mes5 = registro[12]
                dia5 = registro[13]
                dia5 = ajustar_numero(dia5)
            }

            if(d1 != undefined || d2 != undefined || d3 != undefined || d4 != undefined || d5 != undefined){
                if(d1.includes('SMS-') || d2.includes('SMS-') || d3.includes('SMS-') || d4.includes('SMS-') || d5.includes('SMS-')){
                    
                    let dia = ''
                    let mes = ''
                    let ano = '2025'
                    
                    if( d1.includes('SMS-') ){
                        d1 = d1.split(' ')[1]
                        let data = `${ano}-${meses_numero[mes1]}-${dia1}`
                        await database('update',`cla_processos SET licitacao_realizacao2 = '${data}' WHERE numero = '${d1}'`)
                    }
                    
                    if( d2.includes('SMS-') ){
                        d2 = d2.split(' ')[1]
                        let data = `${ano}-${meses_numero[mes2]}-${dia2}`
                        await database('update',`cla_processos SET licitacao_realizacao2 = '${data}' WHERE numero = '${d2}'`)
                    }
                    
                    if( d3.includes('SMS-') ){
                        d3 = d3.split(' ')[1]
                        let data = `${ano}-${meses_numero[mes3]}-${dia3}`
                        await database('update',`cla_processos SET licitacao_realizacao2 = '${data}' WHERE numero = '${d3}'`)
                    }
                    
                    if( d4.includes('SMS-') ){
                        d4 = d4.split(' ')[1]
                        let data = `${ano}-${meses_numero[mes4]}-${dia4}`
                        await database('update',`cla_processos SET licitacao_realizacao2 = '${data}' WHERE numero = '${d4}'`)
                    }
                    
                    if( d5.includes('SMS-') ){
                        d5 = d5.split(' ')[1]
                        let data = `${ano}-${meses_numero[mes5]}-${dia5}`
                        await database('update',`cla_processos SET licitacao_realizacao2 = '${data}' WHERE numero = '${d5}'`)
                    }
                    
                }
            }
        }
    }
    alert()
}

async function atualizar_id_item_prorrogacao(){
    let sql = `
        itens t1
        JOIN cla_processos t2
        ON t1.prorrogacao_processo = t2.numero
        SET t1.id_processo_prorrogacao = t2.id
    `
    await database('update',sql)
}

async function new_item_planilha(gerencia,dados){
    
    let linha_adicionada = ''
    let id_planilha = '1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ'
    let aba = `${gerencia} - Monitoramento de itens`
    
    mostrar_aviso(aviso_google_sheets)
    return
    linha_adicionada = await planilha_google('C', id_planilha, aba,dados,'')
}

async function planilha_itens_atualizar(gerencia,id,dados){
    let id_planilha = '1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ'
    let aba = `${gerencia} - Monitoramento de itens`
    
    let cabecalho = await get_planilha_itens_linha_dados(gerencia,1)
        cabecalho = cabecalho.dados
    
    let linha = await get_planilha_itens_linha_indice(gerencia,id)
    
    let registro = await get_planilha_itens_linha_dados(gerencia,linha)
        registro = registro.dados
    
    // Garante que a quantidade de colunas do Registro seja igual ao do Cacabeçalho
    while(registro.length < cabecalho.length){
        registro.push('')
    }
}

async function get_planilha_itens_linha_dados(gerencia,linha){
    let dados = ''
    
    let id_planilha = '1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ'
    let aba = `${gerencia} - Monitoramento de itens`
    
    mostrar_aviso(aviso_google_sheets)
    return
    dados = await planilha_google('Read Line', id_planilha, aba, '',linha)

    return dados
}

async function get_planilha_itens_linha_indice(gerencia,id){
    let dados = ''
    
    let id_planilha = '1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ'
    let aba = `${gerencia} - Monitoramento de itens`
    
    mostrar_aviso(aviso_google_sheets)
    return
    dados = await planilha_google('RC', id_planilha, aba,'ID ( SISTEMA )','')

    let mapa = {};
    for (let c1 = 0; c1 < dados.dados.length; c1++) {
        let id_sistema = dados.dados[c1][0]; // primeira (e única) coluna retornada
            id_sistema = id_sistema.replace('.','')
        let numero_linha = c1 + 2; // +2 porque começa na linha 2 da planilha
        mapa[id_sistema] = numero_linha;
    }
    
    let linha = mapa[id]

    return linha
}

async function itens2_ano(){
    let dados = await database('select','id, processo_licitatorio FROM cla_itens2')
    let ano_2026 = []
    let ano_2025 = []
    let ano_2024 = []
    let ano_2023 = []
    let ano_2022 = []
    let ano_2021 = []
    let ano_nao_licitado = []
    for(let c1 = 0; c1 < dados.length; c1++){
        let ano = ''
        
        let registro = dados[c1]
        let id = registro['id']
        let processo_licitatorio = registro['processo_licitatorio']
        let processo_licitatorio_original = processo_licitatorio
        
        let acabou = 'n'
        
        processo_licitatorio = processo_licitatorio.replace('\n','')
        processo_licitatorio = processo_licitatorio.replace('\n','')
        processo_licitatorio = processo_licitatorio.replace('\n','')
        
        
        if(processo_licitatorio.includes('SUBPROCESSO')){
            processo_licitatorio = processo_licitatorio.split('SUBPROCESSO')
            processo_licitatorio = processo_licitatorio[0]
            processo_licitatorio = processo_licitatorio.trim()
            if(processo_licitatorio.includes(' ')){
                processo_licitatorio = processo_licitatorio.split(' ')[1]
            }
        }
        
        if(processo_licitatorio.includes(' ') && processo_licitatorio != 'NÃO LICITADO'){
            processo_licitatorio = processo_licitatorio.split(' ')
            let tamanho = processo_licitatorio.length
            
            tamanho = processo_licitatorio.length
            processo_licitatorio = processo_licitatorio[tamanho - 1]
        }
        
        if(processo_licitatorio.includes('/2026') || processo_licitatorio.includes('-2026') ){
            ano = 2026
            ano_2026.push(id)
        }
        
        if(processo_licitatorio.includes('/2025') || processo_licitatorio.includes('-2025') ){
            ano = 2025
            ano_2025.push(id)
        }
        
        if(processo_licitatorio.includes('/2024') || processo_licitatorio.includes('-2024') ){
            ano = 2024
            ano_2024.push(id)
        }
        
        if(processo_licitatorio.includes('/2023') || processo_licitatorio.includes('-2023') ){
            ano = 2023
            ano_2023.push(id)
        }

        if(processo_licitatorio.includes('/2022') || processo_licitatorio.includes('-2022') ){
            ano = 2022
            ano_2022.push(id)
        }
        
        if(processo_licitatorio.includes('/2021') || processo_licitatorio.includes('-2021') ){
            ano = 2021
            ano_2021.push(id)
        }
        
        if(processo_licitatorio.includes('NÃO LICITADO') ){
            ano = 'NÃO LICITADO'
            ano_nao_licitado.push(id)
        }
    

    }
    await database('update',`cla_itens2 SET ano = 2026 WHERE id in ( ${ano_2026.join(',')} )`)
    await database('update',`cla_itens2 SET ano = 2025 WHERE id in ( ${ano_2025.join(',')} )`)
    await database('update',`cla_itens2 SET ano = 2024 WHERE id in ( ${ano_2024.join(',')} )`)
    await database('update',`cla_itens2 SET ano = 2023 WHERE id in ( ${ano_2023.join(',')} )`)
    await database('update',`cla_itens2 SET ano = 2022 WHERE id in ( ${ano_2022.join(',')} )`)
    await database('update',`cla_itens2 SET ano = 2021 WHERE id in ( ${ano_2021.join(',')} )`)
    

    
    // await database('update',`cla_itens2 SET ano = 'NÃO LICITADO' WHERE id in ( ${ano_nao_licitado.join(',')} )`)
    // let sql = `cla_itens2 SET ano = 'NÃO LICITADO' WHERE id in ( ${ano_nao_licitado.join(',')} )`

    alert('fim')
}

async function planilha_de_prorrogacao(){

    let id_planilha = '1XfcCQmsDWeONnUlXOUB7tfPVCaXWcDQtWye4yjdLVKA'
    let aba = `PROCESSOS DE PRORROGAÇÃO`
    
    mostrar_aviso(aviso_google_sheets)
    return
    dados = await planilha_google('R', id_planilha, aba, '','')
    
    for(let c1 = 571; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]
        let processo = registro[0]
        let pregao = registro[3]
        let data_prevista = registro[16]
            data_prevista = converter_data_normal_para_database(data_prevista)
        let ata = registro[2]
        // await database('insert',`into cla_processo_atas (key_processo,ata,usuario) VALUES ('${processo}','${ata}','Planilha')`)
        // await database('update',`cla_processos SET data_prevista2 = '${data_prevista}' WHERE numero = '${processo}'`)
        // await database('insert',`into cla_processo_modificacoes (dataa,hora,key_processo,usuario,atributo_nome,atributo_valor) VALUES ('${data_atual}','${hora_atual()}','${processo}','Planilha','Data Prevista','${data_prevista}')`)
    }

}




async function atualizar_planilhas_main(){
    let mensagem_final = []
    let planilha_prorrogacao = ['1XfcCQmsDWeONnUlXOUB7tfPVCaXWcDQtWye4yjdLVKA', 'PROCESSOS DE PRORROGAÇÃO']
    let planilha_dispensa = ['1AhPbUE83Spq5Wo2pSK7upGB8I9bPgsFD-RzP5aQxGhI', 'DISPENSA']
    let planilha_licitacorio = ['1AhPbUE83Spq5Wo2pSK7upGB8I9bPgsFD-RzP5aQxGhI', 'BASE PROCESSOS LICITATÓRIOS 2025']
    
    let planilhas = [
        planilha_dispensa,
        planilha_licitacorio
    ]
    
    let processos = await database('select',`
            numero,
            etapa_atual,
            carga,
            desde2,
            objeto,
            data_autuacao,
            data_prevista2 AS data_prevista,
            sistema AS tipo,
            gerencia,
            pca,
            pe AS pregao,
            primeira_homologacao2,
            licitacao_realizacao2,
            pesquisa_finalizada,
            passou_pg,
            ata
        FROM cla_processos
    `)
    
    mensagem_final.push( await atualizar_planilhas_novo_processo(planilha_prorrogacao,processos) )
    
    for(let c1 = 0; c1 < planilhas.length; c1 ++){
        mensagem_final.push ( await atualizar_planilhas_atualizar_dados(planilhas[c1],processos) )
    }
    
    alert(mensagem_final)
    
    // Obter tudo da planilha
    // Comparar
    // Lista de atualizações
    // Atualizar Linha em lote
}

async function atualizar_planilhas_novo_processo(planilha,processos){
    let planilha_id = planilha[0]
    let planilha_aba = planilha[1]

    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R',planilha_id,planilha_aba,'','')
    
    let cabecalho = dados.dados[1]
    let atributos = {
        processo: cabecalho.indexOf('N° PROCESSO')
    }
    
    let processos_novos = 0
    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]
        let processo = registro[atributos['processo']]
            processo = app.utilidades.texto_maiusculo(processo)
            processo = processo.trim()
        let processo_no_sistema = processos.some(x => x.numero == processo) // True or False
        if(processo_no_sistema == false && processo.includes('SMS')){
            processos_novos += 1
        }
    }
    return `- Prorrogação: ${processos_novos}\n\n`
}

async function atualizar_planilhas_atualizar_dados(planilha,processos){

    let planilha_id = planilha[0]
    let planilha_aba = planilha[1]
    let planilha_nome = {
        'PROCESSOS DE PRORROGAÇÃO': 'Prorrogação',
        'DISPENSA': 'Dispensa',
        'BASE PROCESSOS LICITATÓRIOS 2025': 'Licitatórios'
    }[planilha_aba]
    
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R',planilha_id,planilha_aba,'','')
    
    let lista_de_atualizacoes = []

    let cabecalho = dados.dados[1]
    let atributos = {
        processo: cabecalho.indexOf('N° PROCESSO'),
        etapa: cabecalho.indexOf('ETAPA'),
        carga_atual: cabecalho.indexOf('CARGA ATUAL'),
        ultima_movimentacao: cabecalho.indexOf('DESDE'),
        objeto: cabecalho.indexOf('OBJETO'),
        data_autuacao: cabecalho.indexOf('DATA DA AUTUAÇÃO'),
        data_prevista: cabecalho.indexOf('DATA PREVISTA DA CONTRATAÇÃO'),
        vencimento_da_ata: cabecalho.indexOf('DATA DO VENCIMENTO DA ATA'),
        tipo: cabecalho.indexOf('TIPO'),
        gerencia: cabecalho.indexOf('GERÊNCIA'),
        pca: cabecalho.indexOf('PCA'),
        pregao: cabecalho.indexOf('N° DO PE'),
        primeira_homologacao: cabecalho.indexOf('DATA DA PRIMEIRA HOMOLOGAÇÃO'),
        realizacao_da_licitacao: cabecalho.indexOf('DATA DA REALIZAÇÃO DA LICITAÇÃO'),
        pesquisa_finalizada: cabecalho.indexOf('PESQUISA FINALIZADA'),
        passou_pg: cabecalho.indexOf('PASSOU PELA PG'),
        ata: cabecalho.indexOf('N° DA ATA')
    }
    
    let total_de_atualizacoes = 0
    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let atualizacoes = 'N'
        let planilha_linha = c1 + 1
        let linha = dados.dados[c1]
        let processo = linha[atributos['processo']]
            processo = app.utilidades.texto_maiusculo(processo)
        let processo_no_sistema = processos.find(x => x.numero == processo) // Obtem a lista caso exista
        if(processo_no_sistema){
            
            /*
              - Etapa Atual *****
              - Carga Atual *****
              - Data da Última Movimentação *****
              - Nome do Objeto *****
              - Data da Autuação *****
              - Data Prevista *****
              
              - Tipo do Processo *****
              - Gerência *****
              - PCA *****
              - Pregão ***** 
              - Data da Primeira Homologação *****
              - Data da Realização da Licitação
              - Pesquisa
              - PG
              - ATA
              
            */
            
            // Atualizar ( Etapa )
            if(processo_no_sistema['etapa_atual'] != linha[atributos['etapa']]){
                linha[atributos['etapa']] = processo_no_sistema['etapa_atual'] 
                atualizacoes = 'S'
            }
            
            // Atualizar ( Carga )
            if(processo_no_sistema['carga'] != linha[atributos['carga_atual']]){
                linha[atributos['carga_atual']] = processo_no_sistema['carga'] 
                atualizacoes = 'S'
            }
        
            // Atualizar ( Carga )
            if(processo_no_sistema['ata'] != linha[atributos['ata']] && processo_no_sistema['ata'] != null && processo_no_sistema['ata'] != ''){
                if(linha[atributos['ata']] == '' || linha[atributos['ata']] == undefined ){
                    linha[atributos['ata']] = processo_no_sistema['ata'] 
                    atualizacoes = 'S'   
                }
            }
            
            // Atualizar ( Data do Último Despacho )
            let ultima_movimentacao1 = converter_data_database_para_normal(processo_no_sistema['desde2'])
            let ultima_movimentacao2 = linha[atributos['ultima_movimentacao']]
            if( ultima_movimentacao1 != ultima_movimentacao2 ){
                linha[atributos['ultima_movimentacao']] = ultima_movimentacao1
                atualizacoes = 'S'
            }
            
            // Atualizar ( Objeto )
            let objeto1 = processo_no_sistema['objeto']
            let objeto2 = linha[atributos['objeto']]
            if( objeto1 != objeto2 ){
                linha[atributos['objeto']] = objeto1
                atualizacoes = 'S'
            }
            
            // Atualizar ( Data da Autuação )
            let data_autuacao1 = converter_data_database_para_normal(processo_no_sistema['data_autuacao'])
            let data_autuacao2 = linha[atributos['data_autuacao']]
            if( data_autuacao1 != data_autuacao2 ){
                linha[atributos['data_autuacao']] = data_autuacao1
                atualizacoes = 'S'
            }
            
            // Atualizar ( Data Prevista )
            let data_prevista1 = converter_data_database_para_normal(processo_no_sistema['data_prevista'])
                data_prevista1 = data_prevista1.replace('00/00/0000','')
                data_prevista1 = data_prevista1.replace('-','')
            let data_prevista2 = ''
            if(['PROCESSOS DE PRORROGAÇÃO'].includes(planilha_aba) == true){
                data_prevista2 = linha[atributos['vencimento_da_ata']]
            }
            else{
                data_prevista2 = linha[atributos['data_prevista']]
            }
            if( data_prevista1 != data_prevista2 && data_prevista1 != ''){
                if(['PROCESSOS DE PRORROGAÇÃO'].includes(planilha_aba) == true){
                    linha[atributos['vencimento_da_ata']] = data_prevista1
                }
                else{
                    linha[atributos['data_prevista']] = data_prevista1
                }
                atualizacoes = 'S'
            }
            
            // Atualizar ( Tipo )
            let tipo1 = sistema_tipo(processo_no_sistema['tipo'])
            let tipo2 = (linha[atributos['tipo']] || '').trim()
            if( tipo1 != tipo2 ){
                linha[atributos['tipo']] = tipo1
                atualizacoes = 'S'
            }
            
            // Atualizar ( Gerência )
            let gerencia1 = processo_no_sistema['gerencia']
            let gerencia2 = linha[atributos['gerencia']]
            if( gerencia1 != gerencia2 ){
                linha[atributos['gerencia']] = gerencia1
                atualizacoes = 'S'
            }
            
            // Atualizar ( PCA )
            let pca1 = (processo_no_sistema['pca'] ?? '').toString().trim()
            let pca2 = (linha[atributos['pca']] ?? '').toString().trim()
            if( pca1 != pca2){
                linha[atributos['pca']] = pca1
                atualizacoes = 'S'
            }
            
            // Atualizar ( Pregão )
            let pregao1 = (processo_no_sistema['pregao'] ?? '').toString().trim()
            let pregao2 = (linha[atributos['pregao']] ?? '').toString().trim()
            if( pregao1 != pregao2){
                /*
                if(pregao2 != undefined){
                    let sql = `UPDATE cla_processos SET pe = '${pregao2}' WHERE numero = '${processo}'`
                    await database('sql',sql)
                }
                */
                linha[atributos['pregao']] = pregao1
                atualizacoes = 'S'
            }
            
            // Atualizar ( Primeira Homologação )
            let primeira_homologacao1 = (processo_no_sistema['primeira_homologacao'] ?? '').toString().trim()
            let primeira_homologacao2 = (linha[atributos['primeira_homologacao']] ?? '').toString().trim()
            if( primeira_homologacao1 != '' && primeira_homologacao1 != primeira_homologacao2 ){
                linha[atributos['primeira_homologacao']] = primeira_homologacao1
                atualizacoes = 'S'
            }
            
            // Atualizar ( Realização da Licitação )
            let realizacao_da_licitacao1 = (processo_no_sistema['realizacao_da_licitacao'] ?? '').toString().trim()
            let realizacao_da_licitacao2 = (linha[atributos['realizacao_da_licitacao']] ?? '').toString().trim()
            if( realizacao_da_licitacao1 != '' && realizacao_da_licitacao1 != realizacao_da_licitacao2 ){
                linha[atributos['realizacao_da_licitacao']] = realizacao_da_licitacao1
                atualizacoes = 'S'
            }
    
            // Atualizar ( Pesquisa Finalizada )
            let pesquisa_finalizada1 = (processo_no_sistema['pesquisa_finalizada'] ?? '').toString().trim()
            let pesquisa_finalizada2 = (linha[atributos['pesquisa_finalizada']] ?? '').toString().trim()
            if( pesquisa_finalizada1 != '' && pesquisa_finalizada1 != pesquisa_finalizada2 ){
                linha[atributos['pesquisa_finalizada']] = pesquisa_finalizada1
                atualizacoes = 'S'
            }
    
            // Atualizar ( Passou Pela PG )
            let passou_pg1 = (processo_no_sistema['passou_pg'] ?? '').toString().trim()
            let passou_pg2 = (linha[atributos['passou_pg']] ?? '').toString().trim()
            if( passou_pg1 != '' && passou_pg1 != passou_pg2 ){
                linha[atributos['passou_pg']] = passou_pg1
                atualizacoes = 'S'
            }
    
            // Aplica Atualizações
            if(atualizacoes == 'S'){
                lista_de_atualizacoes.push({
                    linha: planilha_linha,
                    valores: linha
                })
                    
                total_de_atualizacoes += 1   
            }
        }
    }
    if(lista_de_atualizacoes.length > 0){
        mostrar_aviso(aviso_google_sheets)
        return
        let resultado = await planilha_google('atualizacao_multipla', planilha_id, planilha_aba, lista_de_atualizacoes, '')
    }
    return `- ${planilha_nome}: ${total_de_atualizacoes}\n`
}

async function quantidade_tr(){
    let resultado_final = ''
    let sql = `
            t1.gerencia,
        	t1.numero,
        	t2.codigo_br,
        	t2.codigo_sigma,
            t2.especificacao,
            t2.ata,
            t2.quantidade_tr,
            t2.id_sistema
        FROM cla_processos t1
        JOIN itens t2
        	ON t1.numero LIKE t2.processo_andamento1 or t1.numero LIKE t2.processo_andamento2
        JOIN cla_fluxo t3
        	ON t1.etapa_atual = t3.etapa
        WHERE finalizado = 'N'
        AND sistema = 'S'
        ORDER BY 
        	t1.numero ASC,
            t2.especificacao ASC
    `
    let registros = await database('select',sql)
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let gerencia = registro['gerencia']
        let processo = registro['numero']
        let codigo_sigma = registro['codigo_sigma']
        let codigo_br = registro['codigo_br']
        let especificacao = registro['especificacao']
        let ata = registro['ata']
        let id_sistema = registro['id_sistema']
        let quantidade_tr = registro['quantidade_tr']
            if(quantidade_tr == null){
                quantidade_tr = ''
            }
        
        resultado_final += `${gerencia}\t${processo}\t${codigo_br}\t${codigo_sigma}\t${especificacao}\t${ata}\t${id_sistema}\t${quantidade_tr}\n`
    }
}

async function atualizar_tr(){
    let sql = ``
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1k76w27Ep4PZbw_bSUz0WP-7Vwcp8dkVGjuR3Xt1WCG4','DADOS','','')
    for(let c1 = 1; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]
        while(registro.length < 8){
            registro.push('')
        }
        let id_sistema = registro[6]
        let quantidade_tr = registro[7]
        sql += `UPDATE itens SET quantidade_tr = '${quantidade_tr}' WHERE id_sistema = '${id_sistema}'; `
    }
    await database('sql',sql)
    alert('As Quantidades TR foram atualizadas !')
}

async function untitled(){
    let registros = await database('select','numero, usuario FROM cla_processos')
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let processo = registro['numero']
        let usuario = registro['usuario']
        if(['',null,'-','None'].includes(usuario) == false){
            await database('sql',`INSERT INTO cla_processo_usuarios(key_processo,nome,dataa) VALUES ('${processo}','${usuario}','${data_atual}')`)
        }
    }
}

async function planilha_itens_prorrogados(){
    let atualizacoes = []
    let sql = ``
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1gazuZ8RyUUn0eUVtoO4Oi3ipiz7mAKd8n4wcfJYbVn0','BACKUP','','')
    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]
        while(registro.length < 9){
            registro.push('')
        }
        let processo_prorrogacao = registro[2]
        let especificacao = registro[4]
        let valor_estimado = registro[8]
            valor_estimado = valor_estimado.replace('R$ ','')
            valor_estimado = valor_estimado.replace('.','')
            valor_estimado = valor_estimado.replace('.','')
            valor_estimado = valor_estimado.replace(',','.')
            
            sql = `UPDATE itens SET valor_estimado = '${valor_estimado}' WHERE especificacao = '${especificacao}' AND prorrogacao_processo = '${processo_prorrogacao}'`
            atualizacoes.push(sql)
    }
    sql = atualizacoes.join(";")
    await database('sql',sql)
}

async function planilha_itens_prorrogados2(){
    let registros = await database('select',`
                t2.id_sistema,
                t2.gerencia,
                t2.prorrogacao_processo,
                t2.processo_andamento1,
                t2.codigo_sigma,
                t2.especificacao,
                t2.prorrogacao_item_status,
                t2.quantidade,
                t2.preco as valor_prorrogado,
                t2.valor_estimado
        from cla_processos t1
        JOIN itens t2
        on t1.numero = t2.prorrogacao_processo
        ORDER BY prorrogacao_processo ASC
    `)
    let resultado = ''
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let id_sistema = registro['id_sistema']
        let gerencia = registro['gerencia']
        let prorrogacao_processo = registro['prorrogacao_processo']
        let processo_andamento1 = registro['processo_andamento1']
        let codigo_sigma = registro['codigo_sigma']
    
        let especificacao = registro['especificacao']
        let prorrogacao_item_status = registro['prorrogacao_item_status']
        let quantidade = registro['quantidade']
        
        let valor_prorrogado = String(registro['valor_prorrogado'])
            valor_prorrogado = valor_prorrogado.replace('.',',')
        
        let valor_estimado = String(registro['valor_estimado'])
            valor_estimado = valor_estimado.replace('.',',')
        
        resultado += `${id_sistema}\t${gerencia}\t${prorrogacao_processo}\t${processo_andamento1}\t${codigo_sigma}\t${especificacao}\t${prorrogacao_item_status}\t${quantidade}\t${valor_prorrogado}\t${valor_estimado}\n`
    }
}

async function cla_funcionarios(){
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1ANEEiEqUwvEjoAS3_vXDONSLnQkDDR5iH4-76XjyMek','Dados','','')
    let sql = ``
    let adicionar = []
    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]
        let nome = registro[1]
        let gerencia = registro[2]
        let email = registro[3]
        let telefone = registro[4]
        let nascimento = converter_data_normal_para_database(registro[5])
        adicionar.push(`INSERT INTO cla_funcionarios (nome, gerencia, email, telefone, data_nascimento) VALUES ('${nome}','${gerencia}','${email}','${telefone}','${nascimento}')` )
    }
    sql = adicionar.join(";")
    await database('sql',sql)
}

async function aniversariantes(){
    let registros = await database('select',`* FROM cla_funcionarios WHERE data_nascimento LIKE '%${data_atual.slice(4,10)}%' AND mensagem_de_aniversario = 'N'`)
    for(let c1 = 0; c1 < registros.length; c1 ++){
        let registro = registros[c1]
        let nome = registro['nome']
        let endereco_de_email = registro['email']
        let mensagem = `Hoje celebramos mais um ano de vida e conquistas de um integrante muito especial da nossa equipe.
Em nome de toda a Coordenadoria de Licitações e Aquisições, desejamos a você muita saúde, felicidade, sucesso e realizações.

Que este novo ciclo seja repleto de momentos de alegria, aprendizado e crescimento, tanto pessoal quanto profissional.
Parabéns pelo seu aniversário e obrigado por fazer parte da nossa história!`
        
        enviar_email_cla(endereco_de_email, "🎉 Feliz Aniversário! 🎂", mensagem)
        await database('sql',`UPDATE cla_funcionarios SET mensagem_de_aniversario = 'S' WHERE nome = '${nome}'`)
    }
}

async function lista_de_usuarios(){
    let processos = []
    let registros = await database('select',`
			numero AS processo,
            nome AS analista
        FROM cla_processos t1
        JOIN cla_processo_usuarios t2
        ON t1.numero = t2.key_processo
        WHERE nome <> ''
        ORDER BY numero ASC;
    `)
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let processo = registro['processo']
        let analista = registro['analista']
        let existe = processos.find(x => x.numero === processo)


        if (!existe) {
            // Se não existe, cria novo
            processos.push({
                numero: processo,
                analistas: [analista]
            })
        }
    
        
        if (existe) {
            // Adiciona o analista, se ainda não estiver na lista
            existe.analistas.push(analista)
            /*
            if (!existe.analistas.includes(analista)) {
                existe.analistas.push(analista)
            }
            */
        }
        
    }
    
    let sql = []
    for(let c1 = 0 ; c1 < processos.length; c1++){
        let registro = processos[c1]
        let processo = registro['numero']
        let analistas = registro['analistas']
            analistas = removerNomesRepetidos(analistas)
            analistas = analistas.join(" ")
        sql.push(`UPDATE cla_processos SET historico_usuarios = '${analistas}' WHERE numero = '${processo}'`)
    }
    sql = sql.join(";")
    await database('sql',sql)
    alert('Atualizado !')
}

function removerNomesRepetidos(analistas) {
    // Ordena do maior para o menor (por número de palavras ou comprimento)
    analistas.sort((a, b) => b.length - a.length)

    return analistas.filter((nomeAtual, i, lista) => {
        // Verifica se esse nome contém outros nomes mais curtos
        for (let j = 0; j < lista.length; j++) {
            if (i === j) continue
            const outroNome = lista[j]

            // Se o nome mais longo contiver o nome mais curto como palavra isolada
            const regex = new RegExp(`\\b${outroNome}\\b`, 'i')
            if (regex.test(nomeAtual)) {
                // nomeAtual contém outroNome → remove outroNome depois
                lista[j] = null // marca para remoção
            }
        }
        return nomeAtual !== null
    }).filter(Boolean) // remove os null marcados
}

async function dfd(){
    await database('sql',`DELETE FROM cla_dfd`)
    let sql = []
    let registros = await database('select',`
            t2.id_sistema AS id_item,
        	t1.pca,
        	t1.gerencia,
            t1.numero AS processo,
            t2.codigo_sigma,
            t2.codigo_br,
            t2.especificacao AS item,
            t2.categoria
        from cla_processos t1
        JOIN itens t2
        	ON t2.processo LIKE t1.numero 
            OR t2.processo_andamento1 LIKE t1.numero 
            OR t2.processo_andamento2 LIKE t1.numero
        WHERE t1.pca = '2026'
    `)
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let id_item = registro['id_item']
        let pca = registro['pca']
        let gerencia = registro['gerencia']
        let processo = registro['processo']
        let codigo_sigma = registro['codigo_sigma']
        let codigo_br = registro['codigo_br']
        let item = registro['item']
        let categoria = app.utilidades.texto_maiusculo(registro['categoria'])
        sql.push(`INSERT INTO cla_dfd(id_item,pca,gerencia,processo,codigo_sigma,codigo_br,item,categoria) VALUES ('${id_item}','${pca}','${gerencia}','${processo}','${codigo_sigma}','${codigo_br}','${item}','${categoria}')`)
    }
    sql = sql.join(';')
    await database('sql',sql)
    alert('DFDs atualizados !')
}

async function atualizar_categorias(){
    let sql = []
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Material Médico Hospitalar'
        WHERE processo IN (
            'SMS-PRO-2025/27906',
            'SMS-PRO-2025/27907',
            'SMS-PRO-2025/27909',
            'SMS-PRO-2025/27910',
            'SMS-PRO-2025/27911',
            'SMS-PRO-2025/27915',
            'SMS-PRO-2025/27917',
            'SMS-PRO-2025/27918',
            'SMS-PRO-2025/27919',
            'SMS-PRO-2025/27920',
            'SMS-PRO-2025/27921',
            'SMS-PRO-2025/27926',
            'SMS-PRO-2025/27928',
            'SMS-PRO-2025/27930',
            'SMS-PRO-2025/27932',
            'SMS-PRO-2025/27934',
            'SMS-PRO-2025/27937',
            'SMS-PRO-2025/27940',
            'SMS-PRO-2025/27941',
            'SMS-PRO-2025/27942',
            'SMS-PRO-2025/27945',
            'SMS-PRO-2025/27947',
            'SMS-PRO-2025/27949',
            'SMS-PRO-2025/27950',
            'SMS-PRO-2025/27954',
            'SMS-PRO-2025/27957',
            'SMS-PRO-2025/27959',
            'SMS-PRO-2025/27960',
            'SMS-PRO-2025/27962',
            'SMS-PRO-2025/27963',
            'SMS-PRO-2025/27967',
            'SMS-PRO-2025/27969',
            'SMS-PRO-2025/27972',
            'SMS-PRO-2025/27977',
            'SMS-PRO-2025/27979',
            'SMS-PRO-2025/27981',
            'SMS-PRO-2025/27987',
            'SMS-PRO-2025/27990',
            'SMS-PRO-2025/27992',
            'SMS-PRO-2025/27994',
            'SMS-PRO-2025/27997',
            'SMS-PRO-2025/28067',
            'SMS-PRO-2025/28085',
            'SMS-PRO-2025/28117',
            'SMS-PRO-2025/28127',
            'SMS-PRO-2025/28134',
            'SMS-PRO-2025/28141',
            'SMS-PRO-2025/28147',
            'SMS-PRO-2025/28162',
            'SMS-PRO-2025/28243',
            'SMS-PRO-2025/28240'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Alimentos'
        WHERE processo IN (
            'SMS-PRO-2025/28190'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Dieta Enteral'
        WHERE processo IN (
            'SMS-PRO-2025/28190'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Fórmula Infantil'
        WHERE processo IN (
            'SMS-PRO-2025/28071',
            'SMS-PRO-2025/28077'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Insumos Assistenciais'
        WHERE processo IN (
            'SMS-PRO-2025/27996',
            'SMS-PRO-2025/28091',
            'SMS-PRO-2025/28097',
            'SMS-PRO-2025/28099',
            'SMS-PRO-2025/28156'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Insumos Diversos'
        WHERE processo IN (
            'SMS-PRO-2025/28101',
            'SMS-PRO-2025/28177',
            'SMS-PRO-2025/28182',
            'SMS-PRO-2025/28185',
            'SMS-PRO-2025/28188',
            'SMS-PRO-2025/28194',
            'SMS-PRO-2025/28196',
            'SMS-PRO-2025/28198',
            'SMS-PRO-2025/28200',
            'SMS-PRO-2025/28205',
            'SMS-PRO-2025/28208',
            'SMS-PRO-2025/28222',
            'SMS-PRO-2025/28223',
            'SMS-PRO-2025/28227',
            'SMS-PRO-2025/28230',
            'SMS-PRO-2025/28232',
            'SMS-PRO-2025/28244',
            'SMS-PRO-2025/28239',
            'SMS-PRO-2025/28242'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Insumos Laboratoriais'
        WHERE processo IN (
            'SMS-PRO-2025/27999',
            'SMS-PRO-2025/28000',
            'SMS-PRO-2025/28001',
            'SMS-PRO-2025/28003',
            'SMS-PRO-2025/28053',
            'SMS-PRO-2025/28056',
            'SMS-PRO-2025/28060',
            'SMS-PRO-2025/28061',
            'SMS-PRO-2025/28106',
            'SMS-PRO-2025/28125',
            'SMS-PRO-2025/28225'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Insumos Odontológicos'
        WHERE processo IN (
            'SMS-PRO-2025/28110',
            'SMS-PRO-2025/28115',
            'SMS-PRO-2025/28119',
            'SMS-PRO-2025/28120',
            'SMS-PRO-2025/28149',
            'SMS-PRO-2025/28152',
            'SMS-PRO-2025/28228',
            'SMS-PRO-2025/28164',
            'SMS-PRO-2025/28229',
            'SMS-PRO-2025/28173',
            'SMS-PRO-2025/28176'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Insumos para Hemoterapia'
        WHERE processo IN (
            'SMS-PRO-2025/27998'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Insumos Radiológicos'
        WHERE processo IN (
            'SMS-PRO-2025/28063'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Manutenção'
        WHERE processo IN (
            'SMS-PRO-2024/45603',
            'SMS-PRO-2024/44466',
            'SMS-PRO-2024/46941',
            'SMS-PRO-2024/48091',
            'SMS-PRO-2024/48097',
            'SMS-PRO-2024/48040',
            'SMS-PRO-2024/62956',
            'SMS-PRO-2024/62977',
            'SMS-PRO-2023/29417',
            'SMS-PRO-2024/07842',
            'SMS-PRO-2023/29255',
            'SMS-PRO-2023/30003',
            'SMS-PRO-2025/04928',
            'SMS-PRO-2023/30003',
            'SMS-PRO-2025/13677',
            'SMS-PRO-2024/29022',
            'SMS-PRO-2023/25812',
            '09/000.557/2022', 
            'SMS-PRO-2023/29498.21',
            'SMS-PRO-2023/29498.23',
            'SMS-PRO-2023/26112',
            '09/002.514/2020', 
            'SMS-PRO-2023/25492',
            '09/002.515/2020', 
            'SMS-PRO-2023/26121',
            '09/002.991/2022', 
            'SMS-PRO-2023/28241',
            '09/008.326/2021', 
            'SMS-PRO-2023/26054',
            '09/002.995/2022', 
            'SMS-PRO-2023/29996',
            '09/004.070/2017', 
            'SMS-PRO-2023/29949',
            '09/004.070/2017', 
            'SMS-PRO-2023/29949',
            '09/004.070/2017', 
            'SMS-PRO-2023/29949',
            '09/004.070/2017', 
            'SMS-PRO-2023/29949',
            '09/002.992/2022', 
            'SMS-PRO-2023/27872',
            '09/002.992/2022', 
            'SMS-PRO-2023/27872'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Medicamentos Atenção Básica'
        WHERE processo IN (
            'SMS-PRO-2025/23903',
            'SMS-PRO-2025/23902',
            'SMS-PRO-2025/23904',
            'SMS-PRO-2025/23907',
            'SMS-PRO-2025/23910',
            'SMS-PRO-2025/07220'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Medicamentos Atenção Hospitalar'
        WHERE processo IN (
            'SMS-PRO-2025/23912',
            'SMS-PRO-2025/23913',
            'SMS-PRO-2025/23915',
            'SMS-PRO-2025/23916',
            'SMS-PRO-2025/23917',
            'SMS-PRO-2025/23918',
            'SMS-PRO-2025/23922',
            'SMS-PRO-2025/24074',
            'SMS-PRO-2025/23921',
            'SMS-PRO-2025/23923',
            'SMS-PRO-2025/23924',
            'SMS-PRO-2025/23926',
            'SMS-PRO-2025/23928',
            'SMS-PRO-2025/23930'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Saneantes e Antissépticos'
        WHERE processo IN (
            'SMS-PRO-2025/23931',
            'SMS-PRO-2025/23933'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Tecnologia da Informação'
        WHERE processo IN (
            'SMS-PRO-2023/25268'
        )
    `)
    
    sql.push(`
        UPDATE cla_dfd 
        SET categoria = 'Serviços Terceirizados'
        WHERE processo IN (
            'SMS-PRO-2024/23331',
            'SMS-PRO-2024/07848',
            'SMS-PRO-2024/56054',
            'SMS-PRO-2024/19450',
            'SMS-PRO-2023/27851',
            'SMS-PRO-2024/05884',
            'SMS-PRO-2024/16598',
            'SMS-PRO-2024/11173',
            'SMS-PRO-2024/11323',
            'SMS-PRO-2024/10599',
            'SMS-PRO-2024/22936',
            'SMS-PRO-2024/23855',
            'SMS-PRO-2024/15022',
            'SMS-PRO-2024/21791',
            'SMS-PRO-2022/06293',
            'SMS-PRO-2024/21417',
            'SMS-PRO-2024/32504',
            'SMS-PRO-2024/17819',
            'SMS-PRO-2024/30699',
            'SMS-PRO-2024/28458',
            'SMS-PRO-2024/37807',
            'SMS-PRO-2024/31805',
            'SMS-PRO-2024/37199',
            'SMS-PRO-2024/39093',
            'SMS-PRO-2024/74547',
            'SMS-PRO-2024/39874',
            'SMS-PRO-2023/03970',
            'SMS-PRO-2024/49444',
            'SMS-PRO-2024/54374',
            'SMS-PRO-2024/54194',
            'SMS-PRO-2024/54450',
            'SMS-PRO-2023/25580',
            'SMS-PRO-2024/59113',
            'SMS-PRO-2024/60086',
            'SMS-PRO-2024/68280',
            'SMS-PRO-2024/68348',
            'SMS-PRO-2024/77753',
            'SMS-PRO-2023/06418',
            'SMS-PRO-2023/27393',
            'SMS-PRO-2023/27899',
            'SMS-PRO-2023/29686',
            'SMS-PRO-2023/23168',
            'SMS-PRO-2023/28185',
            'SMS-PRO-2025/13912',
            'SMS-PRO-2024/23001',
            'SMS-PRO-2023/26485',
            'SMS-PRO-2024/18675',
            'SMS-PRO-2025/19561',
            'SMS-PRO-2025/15487',
            'SMS-PRO-2024/46691',
            'SMS-PRO-2023/29664',
            'SMS-PRO-2024/03787',
            'SMS-PRO-2024/05141',
            'SMS-PRO-2024/04485',
            'SMS-PRO-2024/03233',
            'SMS-PRO-2023/05282',
            'SMS-PRO-2023/26170',
            'SMS-PRO-2024/00899',
            'SMS-PRO-2024/02749',
            'SMS-PRO-2023/24010',
            'SMS-PRO-2024/27147',
            'SMS-PRO-2024/04082',
            'SMS-PRO-2024/51233',
            'SMS-PRO-2023/28386.03',
            'SMS-PRO-2023/30829.13',
            'SMS-PRO-2023/30829.14',
            'SMS-PRO-2023/30829.15',
            'SMS-PRO-2024/01780',
            'SMS-PRO-2024/04808',
            'SMS-PRO-2024/04836',
            'SMS-PRO-2024/04823',
            'SMS-PRO-2024/05327',
            'SMS-PRO-2023/28386',
            'SMS-PRO-2023/26074',
            'SMF-PRO-2023/00203.01',
            'SMS-PRO-2024/07085',
            'SMS-PRO-2023/29324',
            'SMS-PRO-2023/28096',
            'SMS-PRO-2024/68088',
            'SMS-PRO-2023/31433',
            'SMS-PRO-2023/26100',
            'SMS-PRO-2024/03861',
            'SMS-PRO-2024/01753',
            'SMS-PRO-2024/01183',
            'SMS-PRO-2024/05043',
            'SMS-PRO-2023/31607',
            'SMS-PRO-2024/01689',
            'SMS-PRO-2022/01760',
            'SMS-PRO-2023/30152',
            'SMS-PRO-2024/05327.02',
            'SMS-PRO-2022/04195',
            'SMS-PRO-2024/06791',
            'SMS-PRO-2023/28789',
            'SMS-PRO-2024/06145',
            'SMS-PRO-2024/06158',
            'SMS-PRO-2024/09295',
            'SMS-PRO-2024/05087',
            'SMS-PRO-2024/05087.01',
            'SMS-PRO-2024/06487.16',
            'SMS-PRO-2024/06487.17',
            'SMS-PRO-2024/06487.18',
            'SMS-PRO-2024/06487.19',
            'SMS-PRO-2023/26775',
            'SMS-PRO-2024/05087.02',
            'SMS-PRO-2023/29138',
            'SMS-PRO-2023/29039'
        )
    `)
    
    // SMS-PRO-2025/28063
    
    sql = sql.join(';')
    await database('sql',sql)
    alert('Categorias Atualizadas')
}

async function unt(){
    let resultado_final = ''
    let registros = await database('select',`
        gerencia, numero, pca, etapa_atual, t2.id AS id_etapa
        FROM cla_processos t1
        JOIN cla_fluxo t2
        ON t1.etapa_atual = t2.etapa
        WHERE analista_responsavel = '' 
        AND finalizado = 'N'
        ORDER BY 
            gerencia ASC,
            t2.id ASC
        
    `)
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let processo = registro['numero']
        let gerencia = registro['gerencia']
        let pca = registro['pca'] || ''
        let etapa_atual = registro['etapa_atual']
        let id_etapa = parseInt(registro['id_etapa'])
        let inserir = 'S'
        
        if(pca == '2026' && id_etapa < 123){
            inserir = 'N'
        }
        
        if(inserir == 'S'){
            resultado_final += `${pca}\t${gerencia}\t${processo}\t${etapa_atual}\n`   
        }
    }
}


async function pca2026(){
    // pegar as 5 gerencias
// Funções auxiliares de limpeza (equivalentes ao seu código Python)
const limparCampo = (valor) => {
    if (valor === undefined || valor === null) return '';
    // Transforma em string, remove espaços e duplica aspas simples (escape de SQL)
    return String(valor).trim().replace(/'/g, "''");
};

const ajustarValor = (valor) => String(valor).replace(',', '.').trim();
const converterData = (data) => data; // Implemente sua lógica de conversão de data aqui

    let gerencias = ['GAM', 'GAMC', 'GAMP', 'GAMJ', 'GAS'];
    let planilha_id = '1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ';

    for (let gerencia of gerencias) {
        let planilha_aba = `${gerencia} - Monitoramento de itens`;
        
        mostrar_aviso(aviso_google_sheets)
        return
        let resultado = await planilha_google('R', planilha_id, planilha_aba, '', '');
        let dados = resultado.dados;

        if (!dados || dados.length === 0) continue;

        let cabecalho = dados[0];

        // Mapeamento de índices (Equivalente ao .index() do Python)
        const idx = {
            id_sistema: cabecalho.indexOf('ID ( SISTEMA )'),
            processo: cabecalho.indexOf('Número do Processo'),
            sigma: cabecalho.indexOf('Código Sigma'),
            br: cabecalho.indexOf('Código BR'),
            espec: cabecalho.indexOf('Especificação'),
            ata: cabecalho.indexOf('Número da ATA'),
            pregao: cabecalho.indexOf('Número do Pregão'),
            preco: cabecalho.indexOf('Preço Unitário'),
            quant: cabecalho.indexOf('Quantitativo do Item'),
            empresa: cabecalho.indexOf('Empresa Contemplada'),
            termino: cabecalho.indexOf('Data de Término da ATA'),
            status: cabecalho.indexOf('Status oficial do item'),
            dias: cabecalho.indexOf('Dias para o Término da ATA'),
            cota: cabecalho.indexOf('Cota'),
            vigencia: cabecalho.indexOf('Período da vigência do item'),
            prorr: cabecalho.indexOf('Planejamento de Prorrogação'),
            prorr_proc: cabecalho.indexOf('Processo de Prorrogação'),
            prorr_proc_st: cabecalho.indexOf('Status do processo de prorrogação'),
            prorr_item_st: cabecalho.indexOf('Status do item da prorrogação'),
            prorr_ini: cabecalho.indexOf('Fim da Vigência da Prorrogação'),
            prorr_fim: cabecalho.indexOf('Dias para o Término da ATA PRORROGADA'),
            andamento1: cabecalho.indexOf('Processo Licitatório em andamento'),
            andamento2: cabecalho.indexOf('Processo Licitatório substituto em andamento'),
            andamento_st: cabecalho.indexOf('Status do processo em andamento'),
            andamento_et: cabecalho.indexOf('Etapa do Processo Licitatório substituto em Andamento'),
            categoria: cabecalho.indexOf('CATEGORIA')
        };

        let valoresSql = [];

        // Loop a partir da segunda linha (índice 1)
        for (let i = 1; i < dados.length; i++) {
            let linha = dados[i];
            
            // Validação mínima para não processar linhas vazias
            let especificacao = limparCampo(linha[idx.espec]);
            if (especificacao === '') continue;

            // Extração e tratamento
            let id_sistema = limparCampo(linha[idx.id_sistema]).replace(/\./g, '');
            let preco = ajustarValor(linha[idx.preco]);
            let dataTermino = converter_data_normal_para_database(limparCampo(linha[idx.termino]));
            let prorr_ini = converter_data_normal_para_database(limparCampo(linha[idx.prorr_ini]));

            // Construção da String de valores (Template Literals)
            valoresSql.push(`(
                '${id_sistema}', '${gerencia}', '${limparCampo(linha[idx.processo])}',
                '${limparCampo(linha[idx.br])}', '${limparCampo(linha[idx.sigma])}',
                '${especificacao}', '${limparCampo(linha[idx.ata])}',
                '${limparCampo(linha[idx.pregao])}', '${preco}',
                '${limparCampo(linha[idx.quant])}', '${limparCampo(linha[idx.empresa])}',
                '${dataTermino}', '${limparCampo(linha[idx.status])}',
                '${limparCampo(linha[idx.dias])}', '${limparCampo(linha[idx.cota])}',
                '${limparCampo(linha[idx.vigencia])}', '${limparCampo(linha[idx.prorr])}',
                '${limparCampo(linha[idx.prorr_proc])}', '${limparCampo(linha[idx.prorr_proc_st])}',
                '${limparCampo(linha[idx.prorr_item_st])}', '${prorr_ini}',
                '${limparCampo(linha[idx.prorr_fim])}', '${limparCampo(linha[idx.andamento1])}',
                '${limparCampo(linha[idx.andamento_st])}', '${limparCampo(linha[idx.andamento_et])}',
                '${limparCampo(linha[idx.categoria])}', '${limparCampo(linha[idx.andamento2])}'
            )`);
        }

        if (valoresSql.length > 0) {
            // Montagem do comando SQL final
            let queryInsert = `INSERT INTO itens (
                id_sistema, gerencia, processo, codigo_br, codigo_sigma, especificacao, ata, pregao, preco, quantidade,
                empresa, ata_termino, statuss, ata_termino_dias, cota, item_vigencia, prorrogacao,
                prorrogacao_processo, prorrogacao_processo_status, prorrogacao_item_status, prorrogacao_inicio, prorrogacao_fim,
                processo_andamento1, processo_andamento_status1, processo_andamento_etapa1, categoria, processo_andamento2
            ) VALUES \n` + valoresSql.join(',\n') + ';';

            // Execução no banco de dados
            await request_api({
                fluxo: 'sql',
                sql: `DELETE FROM itens WHERE gerencia = '${gerencia}'`
            });
            
            await request_api({
                fluxo: 'sql',
                sql: queryInsert
            });
            
            let teste = valoresSql.join(';')
        }
    }

    await database('sql','DELETE FROM cla_pca_2026')
    await pca2026_gamc()
    await pca2026_gam()
    await itens_ano()
    alert('Foi')
}

async function pca2026_gamc(){
    let sql = []
    let planilha_id = '1GNCd6-XzTX3fe3tqf3TQLfh0owY9pN8tM_f8DDbyewk'
    let planilha_aba = 'Relação de Itens - Insumos correta'
    mostrar_aviso(aviso_google_sheets)
    return
    let registros = await planilha_google('R', planilha_id, planilha_aba, '','')
    for(let c1 = 1; c1 < registros.dados.length; c1++){
        let registro = registros.dados[c1]
        let grupo_id = registro[1]
        let grupo_nome = registro[2]
        let codigo_sigma = registro[4]
        let processo = registro[6]
        if(codigo_sigma != ''){
            sql.push(`UPDATE itens SET grupo_nome = '${grupo_nome}', grupo_id = '${grupo_id}', processo_pca_2026 = '${processo}' WHERE codigo_sigma = '${codigo_sigma}'`)
        }
        sql.push(`INSERT INTO cla_pca_2026 (gerencia,grupo_id,grupo_nome,codigo_sigma,processo) VALUES ('GAMC','${grupo_id}','${grupo_nome}','${codigo_sigma}','${processo}')`)
    }
    sql = sql.join(';')
    await database('sql',sql)
}

async function pca2026_gam(){
    let sql = []
    let planilha_id = '1GNCd6-XzTX3fe3tqf3TQLfh0owY9pN8tM_f8DDbyewk'
    let planilha_aba = 'Relação de Medicamentos SUBPAV - AB'
    mostrar_aviso(aviso_google_sheets)
    return
    let registros = await planilha_google('R', planilha_id, planilha_aba, '','')
    for(let c1 = 1; c1 < registros.dados.length; c1++){
        let registro = registros.dados[c1]
        let grupo_id = registro[0]
        let grupo_nome = registro[2]
        let codigo_sigma = registro[3]
        let processo = registro[4]
        if(codigo_sigma != ''){
            sql.push(`UPDATE itens SET grupo_nome = '${grupo_nome}', grupo_id = '${grupo_id}', processo_pca_2026 = '${processo}' WHERE codigo_sigma = '${codigo_sigma}'`)   
        }
        sql.push(`INSERT INTO cla_pca_2026 (gerencia,grupo_id,grupo_nome,codigo_sigma,processo) VALUES ('GAM','${grupo_id}','${grupo_nome}','${codigo_sigma}','${processo}')`)
    }
    sql = sql.join(';')
    await database('sql',sql)
}

async function itens_ano(){
    let sql = []
    let registros = await database('select','id, processo, processo_andamento1, processo_andamento2 FROM itens')
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let id = registro['id']
        let processo = registro['processo'] 
        if(processo == '' || processo == '-'){
            processo = registro['processo_andamento1']
        }
        if(processo == '' || processo == '-' || registro['processo_andamento2'].includes('/2015') || registro['processo_andamento2'].includes('-2015') ){
            processo = registro['processo_andamento2']
        }
        let ano = ''
        if(processo.includes('/2015') || processo.includes('-2015')){ ano = 2015 }
        if(processo.includes('/2016') || processo.includes('-2016')){ ano = 2016 }
        if(processo.includes('/2017') || processo.includes('-2017')){ ano = 2017 }
        if(processo.includes('/2018') || processo.includes('-2018')){ ano = 2018 }
        if(processo.includes('/2019') || processo.includes('-2019')){ ano = 2019 }
        if(processo.includes('/2020') || processo.includes('-2020')){ ano = 2020 }
        if(processo.includes('/2021') || processo.includes('-2021')){ ano = 2021 }
        if(processo.includes('/2022') || processo.includes('-2022')){ ano = 2022 }
        if(processo.includes('/2023') || processo.includes('-2023')){ ano = 2023 }
        if(processo.includes('/2024') || processo.includes('-2024')){ ano = 2024 }
        if(processo.includes('/2025') || processo.includes('-2025')){ ano = 2025 }
        sql.push(`UPDATE itens SET ano = '${ano}' WHERE id = '${id}'`)
    }
    sql = sql.join(';')
    await database('sql',sql)
    alert('foi')
}

async function planilhas_adicionar_processo(){
    let planilha_prorrogacao = ['1XfcCQmsDWeONnUlXOUB7tfPVCaXWcDQtWye4yjdLVKA', 'PROCESSOS DE PRORROGAÇÃO','N']
    let planilha_dispensa = ['1AhPbUE83Spq5Wo2pSK7upGB8I9bPgsFD-RzP5aQxGhI', 'DISPENSA','12']
    let planilha_licitacorio = ['1AhPbUE83Spq5Wo2pSK7upGB8I9bPgsFD-RzP5aQxGhI', 'BASE PROCESSOS LICITATÓRIOS 2025','S']
    
    let planilhas = [
        planilha_dispensa,
        planilha_licitacorio,
        planilha_prorrogacao
    ]
    
    let lista_de_processos = await database('select',`sistema, numero, objeto, ata FROM cla_processos`)
    
    for(let c1 = 0; c1 < planilhas.length; c1++){
        let conteudo = ''
        let planilha = planilhas[c1]
        let planilha_id = planilha[0]
        let planilha_aba = planilha[1]
        let planilha_tipo = planilha[2]
        mostrar_aviso(aviso_google_sheets)
        return
        let registros = await planilha_google('R', planilha_id, planilha_aba, '','')
        let cabecalho = registros.dados[1]
        let listagem = []
        for(let c2 = 0; c2 < registros.dados.length; c2++){
            let registro = registros.dados[c2]
            let processo = registro[cabecalho.indexOf('N° PROCESSO')]
            if(processo){
                processo = processo.trim()
            }
            listagem.push(processo)
        }
        for(let c2 = 0; c2 < lista_de_processos.length; c2++){
            let registro = lista_de_processos[c2]
            let processo = registro['numero'].trim()
            let tipo = [registro['sistema']]
            let objeto = registro['objeto']
            let ata = registro['ata']
            
            if(planilha_tipo.includes(tipo)){
                if(listagem.includes(processo) == false){
                    tipo = {
                        'S': 'Licitatório',
                        'N': 'Prorrogação',
                        '2': 'Dispensa',
                        '3': 'Inexigibilidade'
                    }[registro['sistema']]
            
                    conteudo += `${processo}\t${objeto}\t${ata}\n`
                }
            }
        }
    }
}

async function adicionar_processo_prorrogacao(){
    let planilha_gamc = ['1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ', 'GAMC - Monitoramento de itens']
    let planilha_gamp = ['1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ', 'GAMP - Monitoramento de itens']
    let planilha_gamj = ['1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ', 'GAMJ - Monitoramento de itens']
    let planilha_gam = ['1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ', 'GAM - Monitoramento de itens']
    let planilha_gas = ['1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ', 'GAS - Monitoramento de itens']
    
    let planilhas = [
        planilha_gamc,
        planilha_gamp,
        planilha_gamj,
        planilha_gam,
        planilha_gas
    ]
    
    let atas = await database('select',`numero, ata FROM cla_processos WHERE ata <> '' AND sistema = 'N'`)
    
    let atualizacoes = 0
    for(let c1 = 0; c1 < planilhas.length; c1++){
        let registro = planilhas[c1]
        let planilha_id = registro[0]
        let planilha_aba = registro[1]
        mostrar_aviso(aviso_google_sheets)
        return
        let registros = await planilha_google('R', planilha_id, planilha_aba, '','')
        let cabecalho = registros.dados[0]
        let indice_processo = cabecalho.indexOf('Número do Processo')
        let indice_processo_prorrogacao = cabecalho.indexOf('Processo de Prorrogação')
        let indice_ata = cabecalho.indexOf('Número da ATA')
        for(let c2 = 0; c2 < registros.dados.length; c2++){
            let linha = c2 + 1
            let register = registros.dados[c2]
            let ata = register[indice_ata]
            let processo_prorrogacao = register[indice_processo_prorrogacao]
            if(processo_prorrogacao == '' || processo_prorrogacao == '-'){
                if(ata != '' && ata != '-'){
                    let ata_existente = atas.find(ataObj => ataObj.ata.includes(ata))
                    if(ata_existente){
                        atualizacoes += 1
                        register[indice_processo_prorrogacao] = ata_existente['numero']
                        mostrar_aviso(aviso_google_sheets)
                        return
                        let resultado = await planilha_google('U',planilha_id,planilha_aba,register,linha)
                    }
                }
            }
        }
    }
}

async function untitled(){
    let result = ''
    let registros = await database('select',`
        gerencia, sistema, numero, carga, etapa_atual, quantidade_itens_mapa, valor_total_estimado
        from cla_processos t1
        join cla_fluxo t2
        on t1.etapa_atual = t2.etapa
        where t2.finalizado = 'N'
        and gerencia <> ''
        and sistema = 'S'
        and t2.id >= 145
        and etapa_atual <> ''
        and valor_total_estimado = 0
        order by gerencia ASC, sistema DESC
    `)
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let gerencia = registro['gerencia']
        let sistema = {
            'S': 'Licitatório',
            'N': 'Prorrogação',
            '1': 'Dispensa',
            '2': 'Inexigibilidade'
        }[registro['sistema']]
        let numero = registro['numero']
        let carga = registro['carga']
        let etapa_atual = registro['etapa_atual']
        result += `${gerencia}\t${sistema}\t${numero}\t${carga}\t${etapa_atual}\n`
    }
}

async function processos_passou_procuradoria(){
    let sql = `UPDATE cla_processos SET 
    passou_procuradoria = 'NÃO'`
  await database('sql',sql)
    
    sql = `UPDATE cla_processos t1
JOIN cla_fluxo t2 
    ON t1.etapa_atual = t2.etapa
SET t1.passou_procuradoria = 'SIM'
WHERE t2.finalizado = 'N'
  AND t1.gerencia <> ''
  AND t1.sistema = 'S'
  AND t2.id >= 138
  AND t2.id <= 166
  AND t1.etapa_atual <> ''
  AND t1.etapa_atual <> 'Em andamento'
  AND numero NOT IN (
    'SMS-PRO-2024/24721',
    'SMS-PRO-2024/44852',
    'SMS-PRO-2024/20974',
    'SMS-PRO-2023/25268',
    'SMS-PRO-2024/11830',
    'SMS-PRO-2023/27189',
    'SMS-PRO-2024/50007',
    'SMS-PRO-2023/29299'
  );
`
  await database('sql',sql)
  alert('Foi')
}

async function untitled(){
    let registros = await database('select',`
        *
        FROM cla_processos
        WHERE carga = 'S/SUBG/CLA/CA'
        ORDER BY 
            gerencia ASC,
            desde2 ASC
    `)
    let resultado_final = ''
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let gerencia = registro['gerencia']
        let processo = registro['numero']
        let etapa_atual = registro['etapa_atual']
        let ultima_movimentacao = converter_data_database_para_normal(registro['desde2'])
        resultado_final += `${gerencia}\t${processo}\t${etapa_atual}\t${ultima_movimentacao}\n`
    }
}

function obter_unidades(){
    return [
        'SUBPAV',
        'SUBHUE',
        'Coordenadoria de Saúde da AP 1.0',
        'Coordenadoria de Saúde da AP 2.1',
        'Coordenadoria de Saúde da AP 2.2',
        'Coordenadoria de Saúde da AP 3.1',
        'Coordenadoria de Saúde da AP 3.2',
        'Coordenadoria de Saúde da AP 3.3',
        'Coordenadoria de Saúde da AP 4.0',
        'Coordenadoria de Saúde da AP 5.1',
        'Coordenadoria de Saúde da AP 5.2',
        'Coordenadoria de Saúde da AP 5.3',
        'Hospital Municipal Souza Aguiar',
        'Hospital Municipal Fernando Magalhães',
        'Hospital Municipal Miguel Couto',
        'Hospital Municipal Jesus',
        'Hospital Municipal do Paulino Weneck',
        'Hospital Municipal Salgado Filho',
        'Hospital Maternidade Carmela Dutra',
        'Hospital Municipal da Piedade',
        'Hospital Municipal da Assistência a Saúde Nise da Silveira',
        'Hospital Maternidade Herculano Pinheiro',
        'Hospital Municipal Ronaldo Gazzola',
        'Hospital Municipal Francisco da Silva Telles',
        'Hospital Municipal Alexander Fleming',
        'Hospital Municipal Lourenço Jorge',
        'Hospital Municipal de Assistência a Saúde Juliano Moreira',
        'Hospital Municipal Raphael de Paula Souza',
        'Hospital Municipal Nossa Senhora do Loreto',
        'Hospital Municipal Barata Ribeiro',
        'Hospital Municipal Rocha Maia',
        'Hospital Municipal Alvaro Ramos',
        'Hospital de Geriatria e Gerontologia Miguel Pedro',
        'Hospital da Mulher Mariska Ribeiro',
        'Novo Complexo Hospitalar Municipal Pedro II',
        'Hospital Municipal Rocha Faria',
        'SMS INSTITUTO NISE DA SILVEIRA AP 32',
        'SMS INSTITUTO MUNICIPAL PHILIPPE PINEL AP 21',
        'SMS IMAS JULIANO MOREIRA AP 40'
    ]
}

async function pca2027(){
    
    let lista_de_unidades = [
        'SUBPAV',
        'SUBHUE',
        'Coordenadoria de Saúde da AP 1.0',
        'Coordenadoria de Saúde da AP 2.1',
        'Coordenadoria de Saúde da AP 2.2',
        'Coordenadoria de Saúde da AP 3.1',
        'Coordenadoria de Saúde da AP 3.2',
        'Coordenadoria de Saúde da AP 3.3',
        'Coordenadoria de Saúde da AP 4.0',
        'Coordenadoria de Saúde da AP 5.1',
        'Coordenadoria de Saúde da AP 5.2',
        'Coordenadoria de Saúde da AP 5.3',
        'Hospital Municipal Souza Aguiar',
        'Hospital Municipal Fernando Magalhães',
        'Hospital Municipal Miguel Couto',
        'Hospital Municipal Jesus',
        'Hospital Municipal do Paulino Weneck',
        'Hospital Municipal Salgado Filho',
        'Hospital Maternidade Carmela Dutra',
        'Hospital Municipal da Piedade',
        'Hospital Municipal da Assistência a Saúde Nise da Silveira',
        'Hospital Maternidade Herculano Pinheiro',
        'Hospital Municipal Ronaldo Gazzola',
        'Hospital Municipal Francisco da Silva Telles',
        'Hospital Municipal Alexander Fleming',
        'Hospital Municipal Lourenço Jorge',
        'Hospital Municipal de Assistência a Saúde Juliano Moreira',
        'Hospital Municipal Raphael de Paula Souza',
        'Hospital Municipal Nossa Senhora do Loreto',
        'Hospital Municipal Barata Ribeiro',
        'Hospital Municipal Rocha Maia',
        'Hospital Municipal Alvaro Ramos',
        'Hospital de Geriatria e Gerontologia Miguel Pedro',
        'Hospital da Mulher Mariska Ribeiro',
        'Novo Complexo Hospitalar Municipal Pedro II',
        'Hospital Municipal Rocha Faria',
        'SMS INSTITUTO NISE DA SILVEIRA AP 32',
        'SMS INSTITUTO MUNICIPAL PHILIPPE PINEL AP 21',
        'SMS IMAS JULIANO MOREIRA AP 40'
    ]
    
    await database('sql','DELETE FROM dfd_item')
    
    let novos_registros = []
    
    // cada unidade
    mostrar_aviso(aviso_google_sheets)
    return
   var dados = await planilha_google('R','1bj8FlfjdrtY3BW0KnHxOBH8lBPr38dgWLPaCQs8SHp4','PCA 2027','','')
   for(let c1 = 1; c1 < dados.dados.length; c1++){
       let id_item = c1
       let registro = dados.dados[c1]
       let grupo_id = registro[2]
       let grupo_nome = registro[3]
       let item = registro[6]
       let codigo_sigma = registro[5]
       let codigo_br = registro[9]
       
       for(let c2 = 0; c2 < lista_de_unidades.length; c2 ++){
           let unidade = lista_de_unidades[c2]
           
           novos_registros.push(`
                INSERT INTO dfd_item(
                    unidade,
                    id_item,
                    grupo_id,
                    grupo_nome,
                    item,
                    codigo_sigma,
                    codigo_br
                ) VALUES(
                    '${unidade}',
                    '${id_item}',
                    '${grupo_id}',
                    '${grupo_nome}',
                    '${item}',
                    '${codigo_sigma}',
                    '${codigo_br}'
                )
            `)
       }
       let sql = novos_registros.join(';')
       await database('sql',sql)
       novos_registros = []
   }
   alert('Atualizado !')
}

async function planilha_remover_processos(){
    let contador = 0
    let registros = await database('select','numero FROM cla_processos')
    let processos = []
    for(let c1 = 0; c1 < registros.length; c1++){
        processos.push(registros[c1]['numero'])
    }
    mostrar_aviso(aviso_google_sheets)
    return
    var dados = await planilha_google('R','1XfcCQmsDWeONnUlXOUB7tfPVCaXWcDQtWye4yjdLVKA','PROCESSOS DE PRORROGAÇÃO','','')
    for(let c1 = 2; c1 < dados.dados.length; c1++){
        let linha = c1 + 1
        let registro = dados.dados[c1]
        let process = texto_maiusculo(registro[0])
        if(processos.includes(process) == false && process && process != '-'){
            contador += 1
        }
    }
}

/*
async function untitled(){
    let registros = await database('select',`
        	numero, etapa_atual, quantidade_itens_mapa, valor_total_estimado, passou_procuradoria
        from cla_processos t1
        join cla_fluxo t2
        on t1.etapa_atual = t2.etapa
        where sistema = 'S'
        and finalizado = 'S'
        order by valor_total_estimado DESC
    `)
    let result = ''
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let numero = registro['numero']
        let etapa_atual = registro['etapa_atual']
        let quantidade_itens_mapa = registro['quantidade_itens_mapa']
        let valor_total_estimado = registro['valor_total_estimado']
        let passou_procuradoria = registro['passou_procuradoria']
        result += `${numero}\t${etapa_atual}\t${quantidade_itens_mapa}\t${valor_total_estimado}\t${passou_procuradoria}\n`
    }
}
*/

async function untitled(){
    let atualizacoes = []
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1l_abUBZDdVxt-60vR2wB3cYKo_B_JyUH-FumHEzkbfU','Meta 23-1','','')  
    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]
        if(registro.length == 6){
            let ano_de_conclusao = registro[0]
            let processo = registro[1]
            let objeto = registro[2]
            let elemento_da_despesa = registro[3]
            let emergencial_valor = converter_valor_float(registro[4])
            let gerencia = registro[5]
            atualizacoes.push(`UPDATE cla_processos SET emergencial_valor = '${emergencial_valor}' WHERE numero = '${processo}'`)
        }
    }
    atualizacoes = atualizacoes.join(";")
    
    // https://docs.google.com/spreadsheets/d/1l_abUBZDdVxt-60vR2wB3cYKo_B_JyUH-FumHEzkbfU/edit?gid=649638182#gid=649638182
}

function coleta_compras_net(){
    untitled()
    
    criar_conteudo()
    
    criar_elemento({
        id: 'dados',
        tipo: 'textarea',
        classes: 'f w-98 ml-1 mt-1 hr-20 borda-radius',
        destino: ['conteudo'],
        onKeyUp: () => {
            let result = ''
            let lista_de_codigos = document.getElementById('dados').value
            lista_de_codigos = lista_de_codigos.split('\n')
            for(let c1 = 0; c1 < lista_de_codigos.length; c1++){
                let code = lista_de_codigos[c1]
                let processo = codigos[code] || ''
                result += `${processo}\n`
            }
            document.getElementById('resultado').value = result
        }
    })
    
    criar_elemento({
        id: 'resultado',
        tipo: 'textarea',
        classes: 'f w-98 ml-1 mt-1 hr-20 borda-radius',
        destino: ['conteudo']
    })
}

let codigos = {}
async function untitled(){
    let registros = await database('select',`
        codigo_sigma, processo_pca_2026
        FROM itens
        where codigo_sigma <> ''
        AND processo_pca_2026 like '%SMS%'
        GROUP BY codigo_sigma
    `)
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let codigo_sigma = registro['codigo_sigma']
        let processo_pca_2026 = registro['processo_pca_2026']
        codigos[codigo_sigma] = processo_pca_2026
    }
}

async function numerar(inicio,quantidade){
    let result = ''
    let adicionados = 0
    for(let c1 = inicio; adicionados < quantidade; c1++){
        result += `${c1 + 1}\n`
        adicionados += 1
    }
}

async function untitled(){
    let result = ''
    let registros = await database('select',`
            id_sistema, 
            processo_pca_2026,
            processo_andamento1,
            processo_andamento2,
            processo_andamento3
        FROM itens
        WHERE gerencia = 'GAMC'
        ORDER BY id_sistema ASC
    `)
    for(let c1 = 0; c1 < registros.length; c1++){
        let registro = registros[c1]
        let codigo_sigma = registro['codigo_sigma']
        
        let processos = registro['processo_pca_2026']
        
        let processo_andamento1 = registro['processo_andamento1']
        if(processo_andamento1 == '-'){
            processo_andamento1 = processo_andamento1.replace('-','')   
        }
        processo_andamento1 = processo_andamento1.replace(/\n/g, ' ').trim()
         
        let processo_andamento2 = registro['processo_andamento2']   
        if(processo_andamento2 == '-'){
            processo_andamento2 = processo_andamento2.replace('-','')   
        }
        processo_andamento2 = processo_andamento2.replace(/\n/g, ' ').trim()
        
        let processo_andamento3 = registro['processo_andamento3']
        if(processo_andamento3 == '-'){
            processo_andamento3 = processo_andamento3.replace('-','')   
        }
        processo_andamento3 = processo_andamento3.replace(/\n/g, ' ').trim()
        
        let processoss = `${processos} ${processo_andamento1} ${processo_andamento2} ${processo_andamento3}`

        processoss = processoss.replace(/\s+/g, ' ').trim()

        // Quebra em array
        let processosArray = processoss.split(' ')
        
        // Filtra só palavras que contenham "sms" (case insensitive)
        processosArray = processosArray.filter(p => p.toLowerCase().includes('sms'))
        
        // Remove duplicatas mantendo ordem
        let processosSemDuplicatas = [...new Set(processosArray)]
        processoss = processosSemDuplicatas.join(' ')

        result += `${processoss}\n`
    }
}

async function planilha_pca_2027_final(){
    let atualizacoes = []
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1bj8FlfjdrtY3BW0KnHxOBH8lBPr38dgWLPaCQs8SHp4',' PCA 2027-PRONTO','','')  
    let cabecalho = dados.dados[0]

    for(let c1 = 1; c1 < dados.dados.length; c1++){
        let id_item = c1
        let registro = dados.dados[c1]

        let indice_id_item = cabecalho.indexOf('ID (SISTEMA)')  
        let indice_descritivo_br = cabecalho.indexOf('DESCRITIVO DO CÓDIGO BR')  
        let indice_responsavel = cabecalho.indexOf('CONSOLIDADOR RESPONSÁVEL')  
        let indice_grupo_nome = cabecalho.indexOf('NOME DO GRUPO')  
        let indice_grupo_id = cabecalho.indexOf('Nº DO GRUPO')  
        let indice_subgrupo = cabecalho.indexOf('SUBGRUPO')  
        let indice_codigo_sigma = cabecalho.indexOf('CÓDIGO SIGMA')  
        let indice_codigo_br = cabecalho.indexOf('CÓDIGO BR')  
        let indice_item = cabecalho.indexOf('NOME PADRONIZADO CORRIGIDO')  
        let indice_unidade_consumo = cabecalho.indexOf('UNIDADE DE CONSUMO')  
        let indice_periodicidade = cabecalho.indexOf('PERIODICIDADE') 
        let indice_preco = cabecalho.indexOf('PREÇO MÉDIO') 
        let indice_ata_termino = cabecalho.indexOf('DATA DO TÉRMINO DA ATA') 
        let indice_ata_status = cabecalho.indexOf('STATUS') 
        
        let atributos = [
            registro[indice_id_item],
            'Insumos',
            registro[indice_responsavel],
            registro[indice_grupo_nome],
            registro[indice_grupo_id],
            registro[indice_subgrupo],
            registro[indice_codigo_sigma],
            
            registro[indice_codigo_br],
            registro[indice_item],
            registro[indice_unidade_consumo],
            registro[indice_periodicidade],
            converter_valor_float(registro[indice_preco]),
    
            converter_data_normal_para_database(registro[indice_ata_termino]),
            registro[indice_ata_status],
            registro[indice_descritivo_br]
        ]
        
        let valoresSQL = converter_lista_para_valores_sql(atributos)

        let sql = `
            INSERT INTO dfd_itens(
                id_item,
                categoria,
                setor_responsavel,
                grupo_nome,
                grupo_id,
                subgrupo,
                codigo_sigma,
                codigo_br,
                item,
                unidade_consumo,
                periodicidade,
                preco,
                ata_termino,
                ata_status,
                descritivo_br
            ) VALUES(${valoresSQL})
        `
        atualizacoes.push(sql)
    }
    let sql = atualizacoes = atualizacoes.join(";")
    await database('sql',sql)
}

async function planilha_pca_2027_medicamentos1(){
    let atualizacoes = []
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1GNCd6-XzTX3fe3tqf3TQLfh0owY9pN8tM_f8DDbyewk','Relação de Medicamentos SUBPAV - AB','','')  
    let cabecalho = dados.dados[0]

    for(let c1 = 1; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]

        let indice_id_item = cabecalho.indexOf('ID (SISTEMA)')  
        let indice_grupo_nome = cabecalho.indexOf('NOME DO GRUPO')  
        let indice_grupo_id = cabecalho.indexOf('GRUPO')  
        let indice_codigo_sigma = cabecalho.indexOf('CÓDIGO SIGMA')  
        let indice_codigo_br = cabecalho.indexOf('CÓDIGO BR')  
        let indice_item = cabecalho.indexOf('NOME PADRONIZADO')  
        let indice_processo = cabecalho.indexOf('PROCESSO')  
        let indice_unidade_consumo = cabecalho.indexOf('U/C')  
        let indice_preco = cabecalho.indexOf('VALOR ESTIMADO') 
        let indice_data_prevista_contratacao = cabecalho.indexOf('DATA PRETENDIDA PARA A CONCLUSÃO DA CONTRATAÇÃO') 
        
        let atributos = [
            registro[indice_id_item],
            'Medicamentos SUBPAV',
            'SUBPAV',
            registro[indice_grupo_nome],
            registro[indice_grupo_id],
            registro[indice_codigo_sigma],
            registro[indice_codigo_br],
            registro[indice_item],
            registro[indice_processo],
            registro[indice_unidade_consumo],
            converter_valor_float(registro[indice_preco]),
            converter_data_normal_para_database(registro[indice_data_prevista_contratacao]),
        ]
        
        let valoresSQL = converter_lista_para_valores_sql(atributos)

        let sql = `
            INSERT INTO dfd_itens(
                id_item,
                categoria,
                setor_responsavel,
                grupo_nome,
                grupo_id,
                codigo_sigma,
                codigo_br,
                item,
                processo,
                unidade_consumo,
                preco,
                data_prevista_contratacao
            ) VALUES(${valoresSQL})
        `
        atualizacoes.push(sql)
    }
    let sql = atualizacoes = atualizacoes.join(";")
    await database('sql',sql)
}

async function planilha_pca_2027_medicamentos2(){
    let atualizacoes = []
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1GNCd6-XzTX3fe3tqf3TQLfh0owY9pN8tM_f8DDbyewk','Relação de Medicamentos SUBHUE - REDE','','')  
    let cabecalho = dados.dados[0]

    for(let c1 = 1; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]

        let indice_id_item = cabecalho.indexOf('ID (SISTEMA)')  
        let indice_grupo_nome = cabecalho.indexOf('NOME DO GRUPO')  
        let indice_grupo_id = cabecalho.indexOf('GRUPO')  
        let indice_codigo_sigma = cabecalho.indexOf('CÓDIGO SIGMA')  
        let indice_codigo_br = cabecalho.indexOf('CÓDIGO BR')  
        let indice_item = cabecalho.indexOf('NOME PADRONIZADO')  
        let indice_processo = cabecalho.indexOf('PROCESSO')  
        let indice_unidade_consumo = cabecalho.indexOf('U/C')  
        let indice_preco = cabecalho.indexOf('VALOR ESTIMADO') 
        let indice_data_prevista_contratacao = cabecalho.indexOf('DATA PRETENDIDA PARA A CONCLUSÃO DA CONTRATAÇÃO') 
        
        let atributos = [
            registro[indice_id_item],
            'Medicamentos SUBHUE',
            'SUBHUE',
            registro[indice_grupo_nome],
            registro[indice_grupo_id],
            registro[indice_codigo_sigma],
            registro[indice_codigo_br],
            registro[indice_item],
            registro[indice_processo],
            registro[indice_unidade_consumo],
            converter_valor_float(registro[indice_preco]),
            converter_data_normal_para_database(registro[indice_data_prevista_contratacao]),
        ]
        
        let valoresSQL = converter_lista_para_valores_sql(atributos)

        let sql = `
            INSERT INTO dfd_itens(
                id_item,
                categoria,
                setor_responsavel,
                grupo_nome,
                grupo_id,
                codigo_sigma,
                codigo_br,
                item,
                processo,
                unidade_consumo,
                preco,
                data_prevista_contratacao
            ) VALUES(${valoresSQL})
        `
        atualizacoes.push(sql)
    }
    let sql = atualizacoes = atualizacoes.join(";")
    await database('sql',sql)
}

async function criar_itens_pca(){
    let atualizacoes = []
    let registros = await database('select','* FROM dfd_itens')
    let unidades = obter_unidades()
    for(let c1 = 0; c1 < unidades.length; c1++){
        let unidade = unidades[c1]
        atualizacoes = []
        for(let c2 = 0; c2 < registros.length; c2++){
            let registro = registros[c2]
            let atributos = [
                unidade,
                '2025-10-29',
                '2027',
                registro['id_item'],
                registro['categoria'],
                registro['setor_responsavel'],
                registro['grupo_nome'],
                registro['grupo_id'],
                registro['subgrupo'],
                registro['codigo_sigma'],
                registro['codigo_br'],
                registro['item'],
                registro['processo'],
                registro['unidade_consumo'],
                registro['preco'],
                registro['data_prevista_contratacao'],
                registro['ata_status'],
                registro['ata_termino'],
                registro['periodicidade'],
                registro['descritivo_br']
            ]
            
            let valoresSQL = converter_lista_para_valores_sql(atributos)
    
            let sql = `
                INSERT INTO dfd_item(   
                    unidade,
                    data_insercao,
                    pca,
                    id_item,
                    categoria,
                    setor_responsavel,
                    grupo_nome,
                    grupo_id,
                    subgrupo,
                    codigo_sigma,
                    codigo_br,
                    item,
                    processo,
                    unidade_consumo,
                    preco,
                    data_prevista_contratacao,
                    ata_status,
                    ata_termino,
                    periodicidade,
                    descritivo_br
                ) VALUES(${valoresSQL})
            `
            atualizacoes.push(sql)
            
        }
        let sql = atualizacoes = atualizacoes.join(";")
        await database('sql',sql)
    }
    alert('Acabou !')
}

async function inserir_itens_pca_2027(){
    
    await database('sql','DELETE FROM dfd_itens')
    await planilha_pca_2027_medicamentos1()
    await planilha_pca_2027_medicamentos2()
    await planilha_pca_2027_final()
    
    await database('sql','DELETE FROM dfd_item')
    await criar_itens_pca()
    alert("Foi !")
}

async function coletar_datas () {
    remover_elemento('janela')
    criar_janela('font-arial')
    criar_conteudo()
    
    let atas_distintas = []
    
    mostrar_aviso(aviso_google_sheets)
    return
    let registros = await planilha_google('R','1GYf1Hy7miDXcLnviJtlJZNhZkBoIgRdJ8BQzWH1ea30','prorrogações 2025','','')
    let processos = {}
    for(let c1 = 0; c1 < registros['dados'].length; c1++){
        let registro = registros['dados'][c1]
        let processo = registro[0]
        let quantidade = registro[2]
    }
    
    criar_elemento({
        id: 'valores',
        tipo: 'textarea',
        classes: 'f w-98 ml-1 hr-30',
        destino: ['conteudo'],
        onKeyUp: () => {
            let result = ''
            
            document.getElementById('resultado').value = ''
            let valores = document.getElementById('valores').value
            valores = valores.split('\n')
            for(let c1 = 0; c1 < valores.length; c1++){
                let valor = valores[c1]
                
                /*
                let data = atas[valor] || ''
                */
                let gerencia = dicionario_gerencias[valor]
                result += `${gerencia}\n`
            }
            document.getElementById('resultado').value = result
        }
    })
    
    criar_elemento({
        id: 'resultado',
        tipo: 'textarea',
        classes: 'f w-98 ml-1 hr-30',
        destino: ['conteudo']
    })
    
}

async function teste123(){
    atas1 = []
    let registros = await database('select', `
    t1.numero,
    t2.ata,
    t2.prorrogacao_item_status,
    t2.ata_termino
FROM cla_processos t1
JOIN itens t2
    ON t1.id = t2.id_processo_prorrogacao
    AND t2.prorrogacao_item_status IN (
        'Prorrogado - Item vigente', 
        'Empresa aceitou prorrogar o item', 
        'Item prorrogado em outra Ata'
    )
WHERE t1.sistema = 'N'
GROUP BY t2.ata;
    `)
    // marcador aki
    let result = ''
    for(let c1 = 0 ; c1 < registros.length; c1++){
        let registro = registros[c1]
        let processo = registro['numero']
        let ata = registro['ata']
        let status = registro['prorrogacao_item_status']
        let ata_termino = converter_data_database_para_normal(registro['ata_termino'])
        result += `${processo}\t${ata}\t${status}\t${ata_termino}\n`
        atas1.push(ata)
    }
}

async function teste789(){
    mostrar_aviso(aviso_google_sheets)
    return
    let registros = await planilha_google('R','1GYf1Hy7miDXcLnviJtlJZNhZkBoIgRdJ8BQzWH1ea30','Relação de Atas','','')
    let result = ''
    for(let c1 = 2; c1 < registros['dados'].length; c1++){
        let registro = registros['dados'][c1]
        let processo = texto_sem_quebra_de_linha(registro[2])
        let ata = texto_sem_quebra_de_linha(registro[5])
    }
}

async function teste397(){
    await teste123()
    await teste456()
    let quantidade = 0
    let result = []
    let result2 = ''
    for(let c1 = 0; c1 < atas1.length; c1++){
        let ata = atas1[c1]
        if(atas2.includes(ata) == false && result.includes(ata) == false){
            result.push(ata)
            quantidade += 1
            result2 += `${ata}\n`
        }
    }
}

async function atas_que_nao_estao_no_simp(){
    atas =  []
    atas2 = []
    atas_simp = []
    
    // let resultado = await database('select', 'key_processo, ata FROM cla_processo_atas')
    let resultado = await database('select', 'ata, prorrogacao_processo FROM itens')
    for(let c1 = 0; c1 < resultado.length; c1++){
        let registro = resultado[c1]
        let ata = registro['ata']
        let processo = registro['prorrogacao_processo']
        atas_simp.push(ata)
    }
    
    mostrar_aviso(aviso_google_sheets)
    return
    let registros = await planilha_google('R','1GYf1Hy7miDXcLnviJtlJZNhZkBoIgRdJ8BQzWH1ea30','prorrogações 2025','','')
    let result = ''
    for(let c1 = 2; c1 < registros['dados'].length; c1++){
        let registro = registros['dados'][c1]
        let gerencia = texto_sem_quebra_de_linha(registro[3])
        let processo = texto_sem_quebra_de_linha(registro[2])
        let ata = texto_sem_quebra_de_linha(registro[5])
        let data = registro[9]
        if(atas.includes(ata) == false){
            atas.push(ata)
            if(atas_simp.includes(ata) == false){
                result += `${gerencia}\t${ata}\t${processo}\t${data}\n`
            }
        }
    }
}

async function quantidade_de_itens_por_ata(){
    let result = ''
    atas =  []
    atas_simp = {}
    
    // let resultado = await database('select', 'key_processo, ata FROM cla_processo_atas')
    let resultado = await database('select', `
        ata, prorrogacao_processo 
        FROM itens
        WHERE prorrogacao_item_status IN (
            'Prorrogado - Item vigente', 
            'Empresa aceitou prorrogar o item', 
            'Item prorrogado em outra Ata'
        )
    `)

    
    for(let c1 = 0; c1 < resultado.length; c1++){
        let registro = resultado[c1]
        let ata = registro['ata']
        let processo = registro['prorrogacao_processo']
        if(atas.includes(ata) == true){
          atas_simp[ata] += 1
        }
        if(atas.includes(ata) == false){
            atas.push(ata)
            atas_simp[ata] = 1
        }
        
    }

    mostrar_aviso(aviso_google_sheets)
    return
    let registros = await planilha_google('R','1GYf1Hy7miDXcLnviJtlJZNhZkBoIgRdJ8BQzWH1ea30','prorrogações 2025','','')
    for(let c1 = 2; c1 < registros['dados'].length; c1++){
        let registro = registros['dados'][c1]
        let gerencia = texto_sem_quebra_de_linha(registro[3])
        let processo = texto_sem_quebra_de_linha(registro[2])
        let ata = texto_sem_quebra_de_linha(registro[5])
        let data = registro[9]
        let quantidade = atas_simp[ata] || ''
        result += `${quantidade}\n`
    }
}


async function inserirProcessoProrrogacaoPlanilhaItens(){
    
    let processos = await database('select',`numero, ata FROM cla_processos WHERE sistema ='N'`)
    
    let gerencias = [
        'GAM', 'GAMC', 'GAMP', 'GAMJ', 'GAS'
    ]
    
    for(let c1 = 0; c1 < gerencias.length; c1++){
        let gerencia = gerencias[c1]
        let planilha_id = '1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ'
        let planilha_aba = `${gerencia} - Monitoramento de itens`
        mostrar_aviso(aviso_google_sheets)
        return
        let dados = await planilha_google('R', planilha_id, planilha_aba, '','')
        let cabecalho = dados.dados[0]
        let indiceAta = cabecalho.indexOf('Número da ATA')    
        let indiceProcessoProrrogacao = cabecalho.indexOf('Processo de Prorrogação')

        for(let c2 = 0; c2 < dados.dados.length; c2++){
            let linha = c2 + 1
            let registro = dados.dados[c2]
            let ata = registro[indiceAta]
            let processo = registro[indiceProcessoProrrogacao]
            if(['','-'].includes(ata) == false){
                if(processo == '' || processo == '-'){
                    
                    const resultado = processos.find(item => item.ata === ata);
                    
                    if (resultado) {
                      registro[indiceProcessoProrrogacao] = resultado.numero
                        mostrar_aviso(aviso_google_sheets)
                        return
                      let r = await planilha_google('U',planilha_id,planilha_aba,registro,linha)
                    } 
                }   
            }
        }
    }

}

let atas = {}
let atas1 = []
let atas2 = []
let atas3 = []
let dicionario_gerencias = {}

async function obter_logs(){
    let registros = await request_api({
        fluxo: 'logs'
    })
}

async function paginaAnalisarDuplicatas(){
    criar_conteudo()
    
    criar_elemento({
        id: 'dados',
        tipo: 'textarea',
        classes: 'f w-70 hr-10',
        destino: ['conteudo'],
        onKeyUp: (event) => {
            document.getElementById('resultado').value = ''
            let dados = event.target.value
            dados = dados.split('\n')
            let valores = []
            document.getElementById('resultado').value += `${dados.length - 1} Itens \n`
            for(let c1 = 0; c1 < dados.length; c1++){
                let valor = dados[c1]
                valor = valor.trim()
                if(valores.includes(valor) ){
                    document.getElementById('resultado').value += `${valor}\n`
                }
                else{
                    valores.push(valor)
                }
            }
        }
    })
    
    criar_elemento({
        id: 'resultado',
        tipo: 'textarea',
        classes: 'f w-70 hr-10',
        destino: ['conteudo']
    })
}

async function novosProcessosProrrogacao(){
    let id_planilha = '1XfcCQmsDWeONnUlXOUB7tfPVCaXWcDQtWye4yjdLVKA'
    let aba = `PROCESSOS DE PRORROGAÇÃO`
    
    let processosTotal = await database('select', 'numero FROM cla_processos')
    let listaProcessos = []
    let listaProcessosNovos = []
    for(let c1 = 0; c1 < processosTotal.length; c1++){
        let registro = processosTotal[c1]
        let processo = registro.numero
        listaProcessos.push(processo)
    }
    
    let quantidadeNovos = 0
    
    mostrar_aviso(aviso_google_sheets)
    return
    dados = await planilha_google('R', id_planilha, aba, '','')
    
    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let registro = dados.dados[c1]
        
        let processo = texto_maiusculo(registro[0])
        let objeto = registro[1]
        let ata = registro[2]
        let pregao = registro[3]
        let data_autuacao = registro[4]
            data_autuacao = converter_data_normal_para_database(data_autuacao)
        let data_prevista = registro[16]
            data_prevista = converter_data_normal_para_database(data_prevista)
        if(listaProcessos.includes(processo) == false){
            if(["CONTROLE DE PRORROGAÇÕES EM ANDAMENTO", '-', 'N° PROCESSO'].includes(processo) == false){
                listaProcessos.push(processo)
                listaProcessosNovos.push(processo)
                quantidadeNovos += 1   
                
                let sql = ''
                sql = `
                    INSERT INTO cla_processos (
                        sistema,
                        numero,
                        objeto,
                        ata,
                        pe,
                        data_autuacao,
                        data_prevista2
                    ) VALUES (
                        'N',
                        '${processo}',
                        '${objeto}',
                        '${ata}',
                        '${pregao}',
                        '${data_autuacao}',
                        '${data_prevista}'
                    )
                `
                
                await database('sql', sql)

                await database('sql',`
                    INSERT into cla_processo_atas (
                        key_processo,
                        ata,
                        usuario
                    ) VALUES (
                        '${processo}',
                        '${ata}',
                        'Planilha'
                    )
                `)
                
            }
        }
    }
}

async function planilhaCamila(){
    let planilha_id = '1LWQFtHAX5FKfoI03wswDOgd6RCDedm7OmGXimr66DxE'
    let planilha_aba = `dados`
    
    let sql = []
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R', planilha_id, planilha_aba, '','')
    for(let c1 = 0; c1 < dados.dados.length ; c1 ++){
        let registro = dados.dados[c1]
        let analista = registro[1]
        let processo = registro[0]
        sql.push(`UPDATE cla_processos SET responsavel = '${analista}' WHERE numero = '${processo}'`)
    }
    
    sql = sql.join(';')
}





async function diarioOficialAtas(dataInicio, dataFim){
    registros = await request_api({
        fluxo: 'obterAtas',
        dataInicio: dataInicio,
        dataFinal: dataFim
    })
    let conteudo = ''
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let r = registros.dados[c1]
        let data = r.data
            data = converter_data_database_para_normal(data)
        let tipo = r.tipo
        let processo = r.processo
        if(tipo == 'Licitatório'){
            processo_licitatorio = r.processo
            processo_prorrogacao = ''
        }
        else{
            processo_licitatorio = ''
            processo_prorrogacao = r.processo     
        }
        
        let ata = r.ata
        let pregao = r.pregao
        let itens = r.itens
        let objeto = r.objeto
        conteudo += `${data}\t${tipo}\t${ata}\t${pregao}\t${processo_licitatorio}\t${processo_prorrogacao}\t\t${objeto}\t${itens}\n`
    }
    exibir_no_log(conteudo)
}


async function testes(){
    let conteudo = ''
    let registros = await request_api({
        fluxo: 'sql',
        sql: `
            SELECT
                t1.gerencia,
                t1.numero,
                t2.especificacao,
                t2.prorrogacao_item_status
            FROM cla_processos t1
            JOIN itens t2
                ON (t2.processo_andamento1 LIKE CONCAT('%', t1.numero, '%')
                OR t2.processo_andamento2 LIKE CONCAT('%', t1.numero, '%')
                OR t2.processo_andamento3 LIKE CONCAT('%', t1.numero, '%')
                OR t2.processo_pca_2026 LIKE CONCAT('%', t1.numero, '%')
                OR t2.processos LIKE CONCAT('%', t1.numero, '%'))
            WHERE t1.pca = '2026'
            ORDER BY 
                gerencia ASC,
                numero ASC
            
        `
    })
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let r = registros.dados[c1]
        let gerencia = r.gerencia
        let processo = r.numero
        let especificacao = r.especificacao
        let prorrogacao = r.prorrogacao_item_status
        conteudo += `${gerencia}\t${processo}\t${especificacao}\t${prorrogacao}\n`
    }
}

async function planilhaGerencia(gerencia){
      let add = `INTO itens (
          id_sistema, gerencia,processo, codigo_br, codigo_sigma, especificacao, ata, pregao, preco, quantidade,
          empresa, ata_termino, statuss, ata_termino_dias, cota, item_vigencia, prorrogacao,
          prorrogacao_processo, prorrogacao_processo_status, prorrogacao_item_status, prorrogacao_inicio, prorrogacao_fim,
          processo_andamento1, processo_andamento_status1, processo_andamento_etapa1, categoria, processo_andamento2
      ) VALUES\n`
      
    let planilha_id = '1fDfNqHYWEzd0vaeNgY0UrIfR_vcJyGMvUcOyKCcNotQ'
    let planilha_aba = `${gerencia} - Monitoramento de itens`
    
    let sql = []
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R', planilha_id, planilha_aba, '','')
}

function numerarr(){
    let inicio = 10725
    for(let c1 = 0; c1 < 528; c1++){
        let id = c1 + inicio
    }
}


async function atualizarProcessoProrrogacaoDataPrevista(){
    let sql = []
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1XfcCQmsDWeONnUlXOUB7tfPVCaXWcDQtWye4yjdLVKA','PROCESSOS DE PRORROGAÇÃO','','')  
    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let r = dados.dados[c1]
        let processo = r[0]
        let data = converter_data_normal_para_database(r[5])
        sql.push(`UPDATE cla_processos SET data_prevista2 = '${data}' WHERE numero = '${processo}'`)
    }
    sql = sql.join(';')
}

async function novaPlanilha(){
    let conteudo = ''
    
/*
            SELECT *
            FROM cla_processos
            WHERE etapa_atual = ''
            ORDER BY 
                gerencia ASC,
                sistema ASC
                
            SELECT *
            FROM cla_processos t1
            JOIN cla_fluxo t2
                ON t1.etapa_atual = t2.etapa
            WHERE sistema = 'N'
            AND t2.finalizado = 'N'
            ORDER BY 
                gerencia ASC,
                sistema ASC
                
            SELECT *
            FROM cla_processos t1
            JOIN cla_fluxo t2
                ON t1.etapa_atual = t2.etapa
            WHERE sistema = 'S'
            AND t2.finalizado = 'N'
            AND t2.id >= 109 
            AND t2.id <= 169
            ORDER BY 
                gerencia ASC,
                sistema ASC,
                t2.id ASC
                
            SELECT *
            FROM cla_processos t1
            JOIN cla_fluxo t2
                ON t1.etapa_atual = t2.etapa
            WHERE sistema = 'S'
            AND t2.finalizado = 'N'
            AND t2.id >= 109 
            AND t2.id <= 191
            ORDER BY 
                gerencia ASC,
                sistema ASC,
                t2.id ASC
*/
    
    let registros = await request_api({
        fluxo: 'sql',
        sql: `
            SELECT *
            FROM cla_processos t1
            JOIN cla_fluxo t2
                ON t1.etapa_atual = t2.etapa
            WHERE sistema = 'S'
            AND t2.finalizado = 'N'
            ORDER BY 
                gerencia ASC,
                sistema ASC,
                t2.id ASC
        `
    })
    
    const processosNovos = [
      "SMS-PRO-2025/13249",
      "SMS-PRO-2025/23915",
      "SMS-PRO-2025/23926",
      "SMS-PRO-2025/62176",
      "SMS-PRO-2023/29047",
      "SMS-PRO-2024/20971",
      "SMS-PRO-2023/06434",
      "SMS-PRO-2023/27183",
      "SMS-PRO-2023/06390",
      "SMS-PRO-2024/21016",
      "SMS-PRO-2024/12968",
      "SMS-PRO-2024/08548",
      "SMS-PRO-2024/12410",
      "SMS-PRO-2024/20374",
      "SMS-PRO-2025/25556",
      "SMS-PRO-2024/44852",
      "SMS-PRO-2024/28847",
      "SMS-PRO-2025/13590",
      "SMS-PRO-2024/23331",
      "000900.002957/2026-94",
      "00.900.003463-2025-46"
    ];
        
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        let r = registros.dados[c1]
        let gerencia = String(r.gerencia)
            gerencia = gerencia.replace( 'null', '' )
        let objeto = texto_iniciais_maiusculas(r.objeto)
        let cadastro_usuario = r.cadastro_usuario
        let cadastro_data = r.cadastro_data
        
        let novo = ''
        
        let tipo = r.sistema
            tipo = {
                'S': 'Licitatório',
                'N': 'Prorrogação',
                '2': 'Inexigibilidade',
                '3': 'Dispensa',
                'E': 'Emergêncial',
                'ADESÃO': 'ADESÃO'
            }[tipo]
        let processo = r.numero
        let etapa = r.etapa_atual
        
        if(processosNovos.includes(processo)){
            novo = 'Sim'
        }
        
        conteudo += `${novo}\t${gerencia}\t${tipo}\t${objeto}\t${processo}\t${etapa}\t${cadastro_usuario}\t${cadastro_data}\n`
    }
}

async function planilhaMedicamentos(){
    planilha_id = '1ual4qbqaNvgD1Ajt-GMoy38NV0tP8fcW_48ym3P1irU'
    planilha_aba = 'MEDICAMENTOS'
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R', planilha_id, planilha_aba, '','')
    let sql = []
    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let r = dados.dados[c1]
        let codigo_sigma = r[4]
        let codigo_br = r[5]
        let especificacao = r[6]
        let preco = r[8]
            preco = preco.replace('R$ ', '')
            preco = preco.replace('.', '')
            preco = preco.replace('.', '')
            preco = preco.replace('.', '')
            preco = preco.replace('.', '')
            preco = preco.replace(',', '.')
        sql.push(`UPDATE gipe_itens SET codigo_br = '${codigo_br}', preco = '${preco}' WHERE codigo_sigma = '${codigo_sigma}' AND descritivo_do_item = '${especificacao}' ;`)
    }
    sql = sql.join(" ")
}

async function planilha_gl_agendamento_licitacao(){
    planilha_id = '1Gf1jxiZ06XY4UugMIeVQLBzXpqYBSJN3SzO0g82UWKg'
    planilha_aba = 'DADOS LICIT'
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R', planilha_id, planilha_aba, '','')
    let sql = []

    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let r = dados.dados[c1]
        let processo = r[3]
        let data = converter_data_normal_para_database(r[15])
        sql.push(`UPDATE cla_processos SET agendamento_licitacao = '${data}' WHERE numero = '${processo}' ;`)
    }
    
    await request_api({
        fluxo: 'sql',
        sql: sql
    })

    alert('Datas de agendamento atualizadas')
}

async function planilha_gl_data_conclusao_total(){
    planilha_id = '1Gf1jxiZ06XY4UugMIeVQLBzXpqYBSJN3SzO0g82UWKg'
    planilha_aba = 'CONTROLE DE HOMOLOGOS'
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R', planilha_id, planilha_aba, '','')
    let sql = []

    let adicionados = []
    for(let c1 = 0; c1 < dados.dados.length; c1++){
        let r = dados.dados[c1]
        let processo = r[1]
        let data = converter_data_normal_para_database(r[4])
        let status = r[6]
        if(processo){
            if(['HOMOLOGADO'].includes(status) == false){
                continue
            }
            
            if(adicionados.includes(processo)){
                continue
            }
            adicionados.push(processo) 
            sql.push(`UPDATE cla_processos SET data_conclusao_total = '${data}' WHERE numero = '${processo}' ;`)
        }
        // 
    }
    
    sql = sql.join(' ')
}


// Função de teste generica
async function conversor(){
    criar_janela()
    

    let registros = await request_api({
        fluxo: 'sql',
        sql: `
SELECT 
    t1.etapa_atual,
    t1.numero,
    t1.desde2,
    DATEDIFF(CURDATE(), t1.desde2) AS dias,
    t1.carga,
    t1.ultima_atualizacao,
    t1.cadastro_usuario,
    t2.data_inicio as dataUltimaEtapa,
    DATEDIFF(CURDATE(), t2.data_inicio) AS diasEtapa,
    t3.descricao_licitatorio,
    migradoSEI,
    t1.data_autuacao,
    t1.agendamento_licitacao,
    t1.data_conclusao_total,
    t1.primeira_homologacao2 AS primeira_homologacao,
    t3.finalizado,
    t1.gerencia,
    t1.finalizou,
    t1.status_processo,
    t1.pca
FROM cla_processos t1
LEFT JOIN (
    -- Busca apenas o último ID de etapa para cada processo
    SELECT key_processo, MAX(id) as max_id 
    FROM cla_processo_etapas 
    GROUP BY key_processo
) t2_filter ON t1.numero = t2_filter.key_processo
LEFT JOIN cla_processo_etapas t2 
    ON t2.id = t2_filter.max_id
JOIN cla_fluxo t3
	ON t1.etapa_atual = t3.etapa
        `
    })

    let dadoss = {}
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        r = registros.dados[c1]
        numero = texto_maiusculo(r.numero)
        etapa = r.etapa_atual
        despacho = converter_data_database_para_normal(r.desde2)
        dias = r.dias
        carga = r.carga,
        ultima_atualizacao = r.ultima_atualizacao,
        cadastro_usuario = r.cadastro_usuario
        dataUltimaEtapa = converter_data_database_para_normal(r.dataUltimaEtapa) 
        diasEtapa = r.diasEtapa
        descricao = r.descricao_licitatorio
        SEI = r.migradoSEI
        data_autuacao = r.data_autuacao,
        agendamento_licitacao = r.agendamento_licitacao
        data_conclusao_total = r.data_conclusao_total
        primeira_homologacao = r.primeira_homologacao
        finalizado = r.finalizado
        gerencia = r.gerencia
        finalizou = r.finalizou
        status_processo = r.status_processo
        pca = r.pca
        dadoss[numero] = {
            etapa: etapa,
            despacho: despacho,
            dias: dias,
            carga: carga,
            ultima_atualizacao: ultima_atualizacao,
            cadastro_usuario: cadastro_usuario,
            dataUltimaEtapa: dataUltimaEtapa,
            diasEtapa: diasEtapa,
            descricao: descricao,
            SEI: SEI,
            data_autuacao: data_autuacao,
            agendamento_licitacao: agendamento_licitacao,
            data_conclusao_total: data_conclusao_total,
            primeira_homologacao: primeira_homologacao,
            finalizado: finalizado,
            gerencia: gerencia,
            finalizou: finalizou,
            status_processo: status_processo,
            pca: pca
        }
    }

    /*
    let registros = await request_api({
        fluxo: 'sql',
        sql: `
            SELECT *
            FROM itens
            WHERE gerencia = 'GAM'
            ORDER BY 
                
                prorrogacao_inicio DESC
        `
    })

    let dadoss = {}
    for(let c1 = 0; c1 < registros.dados.length; c1++){
        r = registros.dados[c1]
        let codigo_sigma = r.codigo_sigma
            codigo_sigma = codigo_sigma.replace(/[.-]/g, "");
        let codigo_br = r.codigo_br
        let prorrogacao_fim = converter_data_database_para_normal(r.prorrogacao_inicio)
        let ata_termino = String ( converter_data_database_para_normal(r.ata_termino) )
            ata_termino = ata_termino.replace('undefined//', '')
        let statuss = r.statuss
        let ata = r.ata

        dadoss[codigo_sigma] = {
            codigo_br: codigo_br,
            prorrogacao_fim: prorrogacao_fim,
            ata_termino: ata_termino,
            statuss: statuss,
            ata: ata
        }
        
    }
    */
    
    let resultado = ''
    criar_elemento({
        id: 'dados',
        tipo: 'textarea',
        classes: 'f hr-10 w-100',
        destino: ['janela'],
        onKeyUp: (event) => {
            let valor = event.target.value;
            let linhas = valor.split('\n');
            let resultadoFinal = '';
            
            for (let c1 = 0; c1 < linhas.length; c1++) {
                let processo = linhas[c1].trim()
                etapa = dadoss[processo]?.etapa || '';
                finalizado = dadoss[processo]?.finalizado || '';
                pca = dadoss[processo]?.pca || '';
                if(pca == 2025){
                    pcaa = 'Sim'
                }
                else{
                    pcaa = 'Não'
                }
                
                status_processo = dadoss[processo]?.status_processo || '';

                gerencia = dadoss[processo]?.gerencia || '';
                finalizou = dadoss[processo]?.finalizou || '';
                
                if(['ARQUIVADO','CONCLUÍDO TOTAL','CONCLUÍDO PARCIALMENTE', 'SOBRESTADO'].includes(status_processo)){
                    finalizado = 'CONCLUÍDO'
                }
                else{
                    finalizado = 'EM ANDAMENTO'
                }
                
                if(status_processo == ''){
                    finalizado = 'Processo não está no SIMP'
                }
                
                if(status_processo != '' && etapa == ''){
                    finalizado = 'Sem Etapa no SIMP'
                }
                
                
                SEI = dadoss[processo]?.SEI || 'Processo RIO';
                if(SEI == 'S'){
                    SEI = 'SEI'
                }
                
                data_autuacao = dadoss[processo]?.data_autuacao || '';
                data_autuacao = converter_data_database_para_normal(data_autuacao);
                if(data_autuacao == '-' || data_autuacao == '00/00/0000'){
                    data_autuacao = '';
                }

                agendamento_licitacao = dadoss[processo]?.agendamento_licitacao || '';
                agendamento_licitacao = converter_data_database_para_normal(agendamento_licitacao);
                // Corrigido com == (ou === para ser mais rigoroso)
                if(agendamento_licitacao == '-' || agendamento_licitacao == '00/00/0000'){
                    agendamento_licitacao = '';
                }
                
                data_conclusao_total = dadoss[processo]?.data_conclusao_total || '';
                data_conclusao_total = converter_data_database_para_normal(data_conclusao_total);
                if(data_conclusao_total == '-' || data_conclusao_total == '00/00/0000'){
                    data_conclusao_total = '';
                }
                
                primeira_homologacao = dadoss[processo]?.primeira_homologacao || '';
                primeira_homologacao = converter_data_database_para_normal(primeira_homologacao);
                if(primeira_homologacao == '-' || primeira_homologacao == '00/00/0000'){
                    primeira_homologacao = '';
                }
                
                
                
                resultadoFinal += `${pcaa}\t${etapa}\t${status_processo}\t${data_autuacao}\t${agendamento_licitacao}\t${primeira_homologacao}\t${data_conclusao_total}\n`;
                
                /*
                    codigo = codigo.replace(/[.-]/g, "");
                let data1 = dadoss[codigo]?.ata_termino || ''
                let data2 = dadoss[codigo]?.prorrogacao_fim || ''
                let statuss = dadoss[codigo]?.statuss || ''
                let ata = dadoss[codigo]?.ata || ''
                let vigencia = ''
                let data = ''
                if(data2 != '' && data2 != '-'){
                    data = data2
                    // vigencia = 'VIGENTE NA PRORROGAÇÃO'
                }
                if(data == '' && data1 != '' && data1 != '-' ){
                    data = data1
                    // vigencia = 'VIGENTE'
                }
                if(data == '00/00/0000'){
                    data = ''
                    ata = ''
                    statuss = ''
                }
                
                let processo = linhas[c1].trim(); // trim remove espaços extras
                    processo = texto_maiusculo(processo)
                    etapa = dadoss[processo]?.etapa || '';
                    despacho = dadoss[processo]?.despacho || '';
                    dias = dadoss[processo]?.dias || '';
                    carga = dadoss[processo]?.carga || '';
                    ultima_atualizacao = dadoss[processo]?.ultima_atualizacao || '';
                    cadastro_usuario = dadoss[processo]?.cadastro_usuario || '';
                    dataUltimaEtapa = dadoss[processo]?.dataUltimaEtapa || '';
                    diasEtapa = dadoss[processo]?.diasEtapa || '';
                    descricao = dadoss[processo]?.descricao || '';
                

                
                resultadoFinal += `${ata}\t${data}\t${statuss}\n`;
                */
            }
            
            // Agora você tem a string 'resultadoFinal' com um analista por linha
            document.getElementById('resultado').value = resultadoFinal
        }
    })
    
    criar_elemento({
        id: 'resultado',
        tipo: 'textarea',
        classes: 'f hr-10 w-100',
        destino: ['janela']
    })
}

async function diario_oficial_extrair_itens(){
    criar_janela()
    
    let resultado = ''
    criar_elemento({
        id: 'dados',
        tipo: 'textarea',
        classes: 'f hr-10 w-100',
        destino: ['janela'],
        onKeyUp: (event) => {
            let valor = event.target.value;
            resultadoFinal = extrairItensDO(valor)
            document.getElementById('resultado').value = resultadoFinal
        }
    })
    
    criar_elemento({
        id: 'resultado',
        tipo: 'textarea',
        classes: 'f hr-10 w-100',
        destino: ['janela']
    })
}

/*
Camila
novosProcessosProrrogacao()
adicionar_processo_prorrogacao()
*/

async function untilted2() {
    let registros_api = await request_api({
        fluxo: 'obterPDF'
    });

    let sql = [];

    for (let c1 = 0; c1 < registros_api.dados.length; c1++) {
        let r = registros_api.dados[c1];
        let categoria = r.categoriaItem;
        let numeroGrupo = r.numeroGrupo;
        let unidade_nome = r.unidade; // Nome da unidade vindo do registro principal
        
        let itensBrutos = r.conteudo;

        // TRATAMENTO: Limpa as barras e aspas que quebram o JSON
        let itensLimpos = itensBrutos
            .replace(/\\\\"/g, "'") 
            .replace(/\\\\r\\\\n/g, " ");

        try {
            const obj = JSON.parse(itensLimpos);
            const tabela = obj.paginas[0].elementos.find(el => el.tipo === 'tabela');

            if (tabela) {
                // Aqui percorremos cada linha da tabela encontrada no JSON
                tabela.registros.forEach(reg => {
                    let codigoSigma = reg[2];
                    let descricao = reg[4].replace(/'/g, "''"); // Escapa aspas simples para o SQL não quebrar
                    let quantidade = reg[6];

                    // Monta o SQL individual para cada item
                    sql.push(`
UPDATE gipe_itens_x_unidades t2
JOIN gipe_itens t1 ON t1.id = t2.id_item
JOIN gipe_grupos t3 ON t1.id_grupo = t3.id
JOIN gipe_unidades t4 ON t2.id_unidade = t4.id
SET 
    t2.quantidade = ${quantidade}
WHERE 
    t1.codigo_sigma = '${codigoSigma}' 
    AND t3.categoria = '${categoria}' 
    AND t3.numero = '${numeroGrupo}'
    AND t4.nome = '${unidade_nome}'
                    `);
                });
            }
        } catch (e) {
            console.error("Erro ao processar JSON do registro " + c1, e);
        }
    }

    sql = sql.join ( ' ;')
}

function extrairItensDO(texto) {
    const regexBloco = /ITEM:[\s\S]*?(?=ITEM:|$)/g;
    const blocos = texto.match(regexBloco);
    if (!blocos) return "Nenhum item encontrado";

    const cabecalho = ["Item", "Código", "Especificação", "Empresa", "Quantidade", "Marca", "Unitário", "Total"];
    let resultadoFinal = '';

    blocos.forEach(bloco => {
        const item = bloco.match(/ITEM:\s*(\d+)/)?.[1] || "";
        
        // --- MUDANÇA AQUI: Regex flexível para CÓD. ou CÓDIGO ---
        const regexCod = /CÓD\.?(?:IGO)?\s*DO\s*MATERIAL:\s*([\d.-]+)/i;
        const codigoRaw = bloco.match(regexCod)?.[1] || "";
        const codigo = codigoRaw.replace(/[.-]/g, "");
        // -------------------------------------------------------

        const especificacao = bloco.match(/ESPECIFICAÇÃO:\s*([\s\S]*?)(?=EMPRESA)/)?.[1]
            ?.replace(/\n/g, " ").trim() || "";

        const empresa = bloco.match(/TOTAL \(R\$\)\s*([\s\S]*?LTDA)/)?.[1]
            ?.replace(/\n/g, " ").trim() || "";

        const dadosFinais = bloco.match(/LTDA\s+([\d.]+)\s+([\s\S]*?)\s+([\d,.]+)\s+([\d,.]+)/);
        
        const quantidade = dadosFinais?.[1].replace(/\./g, "") || "";
        const marca = dadosFinais?.[2].replace(/\n/g, " ").trim() || "";
        let valor_unitario = dadosFinais?.[3].replace(",", ".") || "";
        const valor_total = dadosFinais?.[4].replace(/\./g, "").replace(",", ".") || "";

        // 2. Criar a linha com os valores separados por TAB
        valor_unitario = String(valor_unitario.replace('.',','));
        const linha = [item, codigo, especificacao, empresa, marca, valor_unitario, quantidade, valor_total];
        resultadoFinal += linha.join("\t") + "\n";
    });

    // 3. Exibe no console para você copiar
    
    return resultadoFinal;
}

async function obter_planilha_processos_atrasados(){
    let cabecalho = [ 
        'Tipo',
        'Processo',
        'Etapa Atual',
        'Última Movimentação',
        'Dias de Atraso',
        'Carga Atual'
    ]
    
    let dados = []
    
    let licitatorios = await request_api({ fluxo: 'obter_processos_atrasados_licitatorios' })
    
    for(let c1 = 0; c1 < licitatorios.dados.length; c1++){
        let r = licitatorios.dados[c1]
        let processo = r.processo
        let etapa_atual = r.etapa_atual
        let ultima_movimentacao = converter_data_database_para_normal( r.ultima_movimentacao )
        let dias_atraso = r.dias_atraso
        let atual_carga = r.atual_carga
        dados.push( [ 'Licitatório', processo, etapa_atual, ultima_movimentacao, dias_atraso, atual_carga ] )
    }
    
    let prorrogacoes = await request_api({ fluxo: 'obter_processos_atrasados_prorrogacao' })
    
    for(let c1 = 0; c1 < prorrogacoes.dados.length; c1++){
        let r = prorrogacoes.dados[c1]
        let processo = r.processo
        let etapa_atual = r.etapa_atual
        let ultima_movimentacao = converter_data_database_para_normal(r.ultima_movimentacao)
        let dias_atraso = r.dias_atraso
        let atual_carga = r.atual_carga
        dados.push( [ 'Prorrogação', processo, etapa_atual, ultima_movimentacao, dias_atraso, atual_carga ] )
    }

    gerar_planilha('Processos Atrasados','Registros',cabecalho, dados, 20)
}

async function obter_planilha_gl() {
    let sql = []
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1Gf1jxiZ06XY4UugMIeVQLBzXpqYBSJN3SzO0g82UWKg','CONTROLE DE HOMOLOGOS','','')  
    
    let cabecalho = dados.dados[0];
    let listaProcessos = []; // Array para armazenar os resultados

    for(let c1 = 1; c1 < dados.dados.length; c1++){
        let r = dados.dados[c1]
        
        let processo = r[cabecalho.indexOf('PROCESSO')]
        let data_publicacao = converter_data_normal_para_database( r[cabecalho.indexOf('PUB HOMOLOGO')] )
        let status_publicacao = r[cabecalho.indexOf('RESULTADO LICITAÇÃO')]

    if(status_publicacao == "HOMOLOGADO" )
        sql.push(`UPDATE cla_processos SET data_conclusao_total = '${data_publicacao} WHERE numero = '${processo}'`)
    }
    sql = sql.join (';')
    await request_api('sql',sql)
    alert('Datas Atualizadas !')
}

async function planilha_demandantes() {
    let atualizacoes = []
    mostrar_aviso(aviso_google_sheets)
    return
    let dados = await planilha_google('R','1f6jeM9JhO9dcq7i9rVoPg5hvXrQub5q3f-O2V4JcRhw','REGISTROS','','')  

    let sql = []
    for (let c1 = 1; c1 < dados.dados.length; c1++) {
        let r = dados.dados[c1]
    }
}


function get_url_params(){
    const queryString = window.location.search;
    const urlParams = new URLSearchParams(queryString);
    return urlParams
}

async function iniciar(){

    let parametros_url = get_url_params()
    const userId = parametros_url.get('user');

    let resultado = await request_api({ 
        fluxo: 'usuario', 
        id: userId
    })


    let r = resultado.data[0]
    console.log(r)

    usuario_logado = r.login || ''
    setor_logado = r.setor || ''
    
    app.usuario.nome = r.login || ''
    app.usuario.cargo = r.cargo || ''
    app.usuario.setor = r.setor || ''
    app.usuario.foto = app.utilidades.texto_iniciais_maiusculas(r.login)

    console.log(usuario_logado)

    /*
    // ================================================
    
    arquivo_config = {
        destino: 'licitacoes/imagens/perfil/',
        nome_do_arquivo: app.usuario.foto,
        extensao_nova: 'png'
    }
            */


    app.utilidades.criar_janela('font-arial')
    await criarMenu()

    criar_conteudo()

    historico_adicionar_pagina( 
        () => {
            mudarConteudo('geral','')  
        }
    )
    
    historico_pagina_atual()
}

iniciar()