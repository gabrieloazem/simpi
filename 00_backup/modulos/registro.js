// Padrão automatico input , senão select, data ...
// Id criado baseado no nome

/*
    SISTEMAS DEPENDENTES
    - SIMP *
    - Catalogo *
    - GOVI *
    
    // Mostrar Dados
    // Atualizar Dados
    // Adicionar Dados

    function exemplo_atributos(){
        let listagem = [
        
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
            nome: 'C贸digo Sigma', 
            tipo: 'input',
            valor: '',
            id_database: 'codigo_sigma'
        }
        
        return listagem
    }

*/

let registro = {
    
    // app.registro.criar_estrutura
    criar_estrutura: (listagem) => {
        for(let c1 = 0; c1 < listagem.length; c1++){
            let registro = listagem[c1]
            let item_id = registro['id']
            let nome = registro['nome']
            let tipo_do_elemento = registro['tipo'] || 'input'
            let categoria_do_elemento = ''
            if(registro['categoria']){
                categoria_do_elemento = registro['categoria']
            }
            
            criar_elemento({
                id: `linha${c1}`,
                tipo: 'div',
                classes: 'f w-100 hr-2 mt-02',
                destino: ['conteudo']
            })
            
            criar_elemento({
                id: `legenda_${item_id}`,
                tipo: 'div',
                classes: 'f df-c-d bg-3484ac cor-white w-18 ml-1 pr-1 h-100 font-quicksand',
                texto: nome,
                destino: [`linha${c1}`]
            })
            
            criar_elemento({
                id: `atributo${c1}`,
                tipo: 'div',
                classes: 'f w-80 h-100 borda-none font-quicksand',
                destino: [`linha${c1}`]
            })   
            
            let largura = 99
            if(tipo_do_elemento == 'select'){
                largura = 100
            }
            criar_elemento({
                id: item_id,
                tipo: tipo_do_elemento,
                categoria: categoria_do_elemento,
                classes: `f w-${largura} pl-1 h-100 borda-none bg-F1EFEC`,
                destino: [`atributo${c1}`]
            })   
            
            if(nome == 'ID'){
                elemento_leitura(item_id)
            }
            
            if(tipo_do_elemento == 'select'){
                let opcoes = registro['opcoes']
                for(let c2 = 0; c2 < opcoes.length; c2++){
                    let opcao = opcoes[c2]
                    
                    criar_elemento({
                        tipo: 'option',
                        texto: opcao,
                        destino: [item_id]
                    })   
                }
            }
            
            if(registro['oculto']){
                document.getElementById(`linha${c1}`).style.display = 'none'
            }
        }
    },
    
    // app.registro.consultar_registro
    consultar_registro: async(id,tabela,listagem) => {
        let id_html = []
        let id_database = []
    
        for(let c1 = 0; c1 < listagem.length; c1++){
            let registro = listagem[c1]
            let html = registro['id']
            let database = registro['id_database']
            id_html.push(html)
            id_database.push(database)
        }
    
        let consulta_sql = `
            ${id_database.join(', ')}
            FROM ${tabela}
            WHERE id = '${id}'
        `
    
        let dados = await database('select',`${consulta_sql}`)
        
    
        for(let c1 = 0; c1 < id_database.length; c1++){
            let registro = dados[0]
            let atributo = id_database[c1]
            let campo = id_html[c1]
            let valor = registro[`${atributo}`]
            
            document.getElementById(`${campo}`).value = valor
        }
    },
    
    // app.registro.atualizar_registro
    atualizar_registro: async(id,tabela,listagem) => {
        let consulta_sql_1 = `${tabela} SET`
        let consulta_sql_2 = ``
        let consulta_sql_3 = `WHERE id = '${id}'`
    
        for(let c1 = 0; c1 < listagem.length; c1++){
            let registro = listagem[c1]
            let id_html = registro['id']
            let id_database = registro['id_database']
            let valor = document.getElementById(`${id_html}`).value
            
            // atualizar listagem com o valor
            registro['valor'] = valor
            
            consulta_sql_2 += `${id_database} = '${valor}'`
            if(c1 < listagem.length - 1){
                consulta_sql_2 += `,\n`
            }
        }
    
        let consulta_sql = `
            ${consulta_sql_1}
            ${consulta_sql_2}
            ${consulta_sql_3}
        `
    
        let dados = await database('update',`${consulta_sql}`)
        return listagem
    },
    
    // app.registro.adicionar_registro
    adicionar_registro: async(tabela,listagem) => {
        let lista_id_database = []
        let lista_valores = []
        
        let consulta_sql_1 = `INTO ${tabela} (`
        let consulta_sql_2 = ``
        let consulta_sql_3 = ``
    
        for(let c1 = 0; c1 < listagem.length; c1++){
            let registro = listagem[c1]
            let id_html = registro['id']
            let id_database = registro['id_database']
            let valor = document.getElementById(`${id_html}`).value
    
            registro['valor'] = valor
            
            lista_id_database.push(id_database)
            lista_valores.push(valor)
        }
    
        consulta_sql_2 = `${lista_id_database.join(', ')} ) VALUES (`
        
        for(let c1 = 0; c1 < lista_valores.length; c1 ++){
            let valor = lista_valores[c1]
            consulta_sql_3 += `'${valor}'`
            if(c1 < lista_valores.length - 1){
                 consulta_sql_3 += ', '
            }
        }
        consulta_sql_3 += ')'
    
        let consulta_sql = `
            ${consulta_sql_1}
            ${consulta_sql_2}
            ${consulta_sql_3}
        `
    
        let dados = await database('insert',`${consulta_sql}`)
    
        return listagem
    },
    
    planilha_atualizar_registro: (listagem) => {},
    
    planilha_adicionar_registro: (listagem) => {}
}