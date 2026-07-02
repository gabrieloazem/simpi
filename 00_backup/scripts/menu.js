function limpar_classe_de_todos(nomeClasse) {
    // Adicionamos o ponto se o usuário esquecer de passar no formato '.classe'
    const seletor = nomeClasse.startsWith('.') ? nomeClasse : `.${nomeClasse}`;
    
    document.querySelectorAll(seletor).forEach(el => {
        el.classList.remove(nomeClasse);
    });
}

async function criarMenu(){
    remover_elemento('conteudo')  
    remover_elemento('card_menu')
    remover_elemento('topbar')
    remover_elemento('topbar_linha')
    
    remover_elementos('item_do_menu')
    remover_elementos('menu_submenu')

    inserir_html({ destino: 'janela', html: `
        <div id = 'card_menu' class = 'f w-15 h-100 bg-${cores['menu']} font-09 '> 
            <div class = 'f w-100 h-13 df2-c-c'> 
                <div class = 'f w-100 h-5'> </div>
                <div class='f w-100 h-80 borda-radius' style="background: url('${linkSistema}/imagens/pagina_login/simp.png') center / 30% 90% no-repeat;"> </div>
                <div class = 'f w-100 h-5'> </div>
                <div class = 'f w-80 hr-001 df-c-c bg-C9C8C8'> </div>
            </div>

            <div class = 'f w-100 h-5'> </div>

            <div id = 'menu_itens' class = 'w-100 h-75 cor-white scroll-y-invisivel'> </div>


            <div id="card_usuario" class="f bg-13335a w-100 h-7 cor-white ai-center font-inter d-flex flex-direction-center">

                <div id="perfil" class="f w-15 h-60 ml-5">
                    <img src="${linkSistema}/imagens/icone_usuario.png" alt="Perfil" style="width: 100%; height: 100%; object-fit: contain;">
                </div>

                <div id="usuario_dados" class="f w-75 h-100 cor-white d-flex jc-center flex-direction-column">
                    
                    <div id="usuario_nome" class="f font-weight-600"> ${usuario_logado} </div>

                    <div id="usuario_unidade" class="f font-08"></div>

                    <div id="usuario_acesso" class="f font-08"></div>

                </div>

            </div>

        </div>

        <div id="menu_top" class="f w-85 h-10 d-flex ai-center jc-end">

            <div id = 'historico_anterior' class="fr w-3 mr-1 hr-3 bg-f9fafb borda-radius df-c-c borda-e5e7eb pointer">&larr;</div>

            <div id = 'historico_proximo' class="fr w-3 mr-1 hr-3 bg-f9fafb borda-radius df-c-c borda-e5e7eb pointer">&rarr;</div>

            <div id = 'historico_atual' class="fr w-3 mr-1 hr-3 bg-f9fafb borda-radius df-c-c borda-e5e7eb pointer">↻</div>

        </div>

        <div id="topbar_linha" class="f w-85 hr-001 bg-C9C8C8"></div>

    `})

        
    let menu_estrutura = [
        { titulo: "Novo Processo", icone: `${linkSistema}/icones/email1`, onClick: async() => { 
            pagina_novo_processo()
        } },  

        { titulo: usuario_logado , icone: "icones/usuario2", restricao: ['gabriel oazem vieira', 'brunno barsottelli', 'amanda reis'].includes(usuario_logado.toLowerCase()), subitens: [
            { titulo: "Planilha do TCM", onClick: async() => { 
                await gerar_planilha_tcm()
            }}
        ]},

        { titulo: "Geral", icone: `${linkSistema}/icones/home`, onClick: async() => { await mudarConteudo('geral', '', true) } },

        { titulo: "Licitatórios", icone: `${linkSistema}/icones/martelo5`, subitens: [
            { titulo: "Visão Geral", onClick: async() => { await mudarConteudo('licitatorios','',true) }},
            { titulo: "Alerta", onClick: async() => { await mudarConteudo('alerta','licitatorios',true) } },
            { titulo: "Gerenciamento de Alerta", onClick: async() => { mudarConteudo('controle_de_alerta','licitatorios', true) }},
            { titulo: "Taxa de Atraso", onClick: async() => { await mudarConteudo('atrasados','licitatorios',true)} },
            { titulo: "Finalizados", onClick: async() => { await mudarConteudo('finalizados','licitatorios',true)}}
        ]},
        { titulo: "Prorrogação", icone: `${linkSistema}/icones/ampulheta`, subitens: [
            { titulo: "Visão Geral", onClick: async() => { await mudarConteudo('prorrogacao','',true) }},
            { titulo: "Alerta", onClick: async() => { await mudarConteudo('alerta','prorrogacao',true) } },
            { titulo: "Gerenciamento de Alerta", onClick: async() => { mudarConteudo('controle_de_alerta','prorrogacao', true) }},
            { titulo: "Taxa de Atraso", onClick: async() => { await mudarConteudo('atrasados','prorrogacao',true)} },
            { titulo: "Finalizados", onClick: async() => { await mudarConteudo('finalizados','prorrogacao',true)}},
            { titulo: "Itens Prorrogados", onClick: () => mudarConteudo('itens_prorrogados','prorrogacao',true) }                    
        ]},
        { titulo: "Contratações Direita", icone: `${linkSistema}/icones/arquivo1`, onClick: async() => { await mudarConteudo('contratacoes', '', true) } },
        { titulo: "Visão Individual", icone: `${linkSistema}/icones/pesquisa1`, onClick: async() => { await mudarConteudo('individual', '') } },                
        { titulo: "Etapas", icone: `${linkSistema}/icones/grafico1`, onClick: async() => { await mudarConteudo('etapas', '') }, restricao: acessos['adm'].includes(setor_logado)  }, 
        { titulo: "Registros", icone: `${linkSistema}/icones/arquivo2`, onClick: async() => { await mudarConteudo('registros', '') }, restricao: acessos['adm'].includes(setor_logado) },                 
        { titulo: "Caixa de Entrada", icone: `${linkSistema}/icones/email1`, onClick: async() => { 
            let usuario = usuario_logado.split(' ')[0]
            await pagina_caixa(usuario,'Colaborador',true)
        } },  

        { titulo: "Novos Usuários", icone: `${linkSistema}/icones/usuario2`, onClick: async() => { await mudarConteudo('usuarios', '') }, restricao: ['gabriel oazem vieira','brunno barsottelli', 'camila braga'].includes(usuario_logado.toLowerCase())},  
        { titulo: "Senhas", icone: `${linkSistema}/icones/cadeado1`, onClick: async() => { await mudarConteudo('senhas', '') }, restricao: ['gabriel oazem vieira','brunno barsottelli', 'camila braga'].includes(usuario_logado.toLowerCase()) },                          
        { titulo: "Catálogo de Itens", icone: `${linkSistema}/icones/medicamento1`, onClick: async() => { await mudarConteudo('catalogo', '') }, restricao: ['gabriel oazem vieira','brunno barsottelli', 'camila braga', 'damiana', 'wankelly ranieri '].includes(usuario_logado.toLowerCase()) }, 
        { titulo: "Itens GAM", icone: `${linkSistema}/icones/medicamento2`, onClick: async() => { await mudarConteudo('itens2', '') }, restricao: setor_logado == 'GAM' || ['gabriel oazem vieira','brunno barsottelli', 'camila braga'].includes(usuario_logado.toLowerCase()) }, 
        { titulo: "Gerenciamento de Riscos", icone: `${linkSistema}/icones/perigo1`, onClick: async() => { await mudarConteudo('gerenciamento_de_riscos', '') }, restricao: ['gabriel oazem vieira','brunno barsottelli', 'damiana'].includes(usuario_logado.toLowerCase()) }, 

        { titulo: "Administrador", icone: `${linkSistema}/icones/usuario2`, restricao: ['gabriel oazem vieira', 'brunno barsottelli' ].includes(usuario_logado.toLowerCase()), subitens: [
            { titulo: "Backup ( Alerta )", onClick: async() => { await backup_alerta() } },
            { titulo: "Atualizar Planilhas", onClick: async() => { 
                mostrar_aviso(aviso_google_sheets)
                return
                await atualizar_planilhas_main() 
            }},
            { titulo: "Recarregar Sistemas", onClick: async() => { await app.sistema.atualizar_versao() }},
            { titulo: "Planilha de Itens", onClick: async() => { 
                mostrar_aviso(aviso_google_sheets)
                return
                await app.planilhas.itens() 
            }},
            { titulo: "Planilha da Kelly", onClick: async() => { 
                mostrar_aviso(aviso_google_sheets)
                return
                await app.planilhas.kelly() 
            }},
            { titulo: "Diário Oficial", onClick: async() => { 
                await diarioOficialAtas('2026-04-29', dataAtual) 
            }},
            { titulo: "Atualizar Status dos Processos", onClick: async() => { 
                // mostrar_aviso(aviso_google_sheets)
                // return
                // await obter_planilha_gl()
                await request_api({ fluxo: 'atualizar_status_processo' })
                alert('Status Atualizados !')
            }},
            { titulo: "Planilha do TCM", onClick: async() => { 
                await gerar_planilha_tcm()
            }},
            { titulo: "Sincronizar Atas", onClick: async() => { 
                await planilha_atas()
                
                alert('Atas Sincronizadas !')
            }},
            { titulo: "Itens da Gerência", onClick: async() => { await itens_da_gerencia() }},
            { titulo: "Sincronizar Prorrogações", onClick: async() => { 
                await sincronizar_prorrogacoes()
            }}
        ]},

        { titulo: "Sair", icone: `${linkSistema}/icones/sair1`, onClick: () => { 
            window.location.reload() }
        }
    ];
    
    criar_menu_subniveis({
        itens: menu_estrutura,
        destino: 'menu_itens',
        orientacao: 'direita',
        tamanhoFonte: '08'
    })
    
    document.getElementById('historico_anterior').addEventListener('click', async() => {
        historico_pagina_anterior()
    })

    document.getElementById('historico_proximo').addEventListener('click', async() => {
        historico_pagina_seguinte()
    })

    document.getElementById('historico_atual').addEventListener('click', async() => {
            await historico_pagina_atual()
    })

} 

function criar_menu_subniveis(config) {
    
    // Se executar uma segunda vez, é necessário excluir as classes antes de chamar a função
    // remover_elementos('item_do_menu')
    // remover_elementos('menu_submenu')
    
    const {
        itens,
        destino,
        orientacao,
        tamanhoFonte
    } = config;

    // Calcula o nível com base no nome do destino (menu principal = 0)
    const nivel = (destino.match(/submenu_/g) || []).length
    let bg_nivel = 'white'

    for (let c1 = 0; c1 < itens.length; c1++) {
        let indice = obter_quantidade_classe('item_do_menu')
        let item = itens[c1]
        let icone = item['icone'] || ''
        let titulo = item['titulo']
        let subitens = item['subitens']
        let onClick = item['onClick'] || ''
        let subnivel = subitens ? '▼' : ''
        if(subnivel && orientacao == 'direita') {
            subnivel = '▶'
        }
        if(subnivel && orientacao == 'abaixo') {
            subnivel = '▼'
        }
        let restricao = item['restricao'] 

        if(restricao == false){
            continue
        }


        if(orientacao == 'abaixo' || orientacao == 'direita'){
            
        }
        
        if(orientacao == 'cima'){
            
        }
        
        // Card do Item
        criar_elemento({
            id: `item_do_menu_${indice}`,
            tipo: 'div',
            classes: `item_do_menu f w-98 ml-1 hr-2 mt-02 pointer d-flex ai-center relative nivel-${nivel}`,
            hover_fundo: `#3484ac`,
            onClick: () => {
                // 1. Limpa a seleção de todos
                limpar_classe_de_todos('menu_selecionado');

                // 2. Identifica o item raiz (o primeiro nível, nível 0)
                const elClicado = document.getElementById(`item_do_menu_${indice}`);
                
                // Procura o ancestral que seja o item de nível 0
                // O .closest procura o elemento pai mais próximo com a classe especificada
                const itemRaiz = elClicado.closest('.nivel-0');
                
                if (itemRaiz) {
                    itemRaiz.classList.add('menu_selecionado');
                } else {
                    // Se já for o nível 0, adiciona nele mesmo
                    elClicado.classList.add('menu_selecionado');
                }
                
                // 3. Executa o onClick original do item (se ele existir)
                if (typeof onClick === 'function') {
                    onClick();
                }
            },
            destino: [destino]
        })

        let extensao = 'svg'
        if(icone.includes('.png') ){
            icone = icone.replace('.png','')
            extensao = 'png'
        }
        
        // Ícone
        criar_elemento({
            tipo: 'div',
            classes: 'f w-20 h-80 df-c-c',
            imagem: [icone, extensao],
            destino: [`item_do_menu_${indice}`]
        })

        // Título
        criar_elemento({
            // Se existir 'item.id_titulo' no config usa ele, senão gera um padrão
            id: item.id || `titulo_item_${indice}`, 
            tipo: 'div',
            classes: `f w-70 h-100 df-c-e font-${tamanhoFonte}`,
            texto: titulo,
            destino: [`item_do_menu_${indice}`]
        })

        // Indicador ▼ / ▲
        criar_elemento({
            id: `seta_${indice}`,
            tipo: 'div',
            classes: 'f h-100 df-c-c transicao-rapida',
            texto: subnivel,
            destino: [`item_do_menu_${indice}`]
        })

        // Submenu (caso tenha)
        if (subitens) {

            if(orientacao == 'abaixo'){
                const itemPai = document.getElementById(`item_do_menu_${indice}`)
                const seta = document.getElementById(`seta_${indice}`)
                const submenu_id = `submenu_${indice}`
                
                criar_elemento({
                    id: submenu_id,
                    tipo: 'div',
                    classes: `menu_submenu bg-red ml-4 cor-white w-100 none font-${tamanhoFonte}`,
                    destino: [destino],
                    atributos: { 'data-nivel': nivel + 1 } 
                })
    
                const submenu = document.getElementById(submenu_id)
                
                criar_menu_subniveis({
                    itens: subitens,
                    destino: submenu_id,
                    orientacao: orientacao,
                    tamanhoFonte: tamanhoFonte // Adicione esta linha
                })
    
                itemPai.addEventListener('click', (e) => {
                    e.stopPropagation()
                    const aberto = !submenu.classList.contains('none')
                    submenu.classList.toggle('none')
                    seta.textContent = aberto ? '▼' : '▲'
                })   
            }
            
            if (orientacao == 'direita') {
                const itemPai = document.getElementById(`item_do_menu_${indice}`);
                itemPai.classList.add('relative');
            
                const submenu_id = `submenu_${indice}`;
            
                // cria o submenu na janela (para não ser cortado)
                criar_elemento({
                    id: submenu_id,
                    tipo: 'div',
                    classes: `menu_submenu absolute bg-${cores['menu']} cor-white borda-radius sombra-padrao none`,
                    destino: ['janela']
                });
            
                const submenu = document.getElementById(submenu_id);
                submenu.style.position = 'absolute';
                submenu.style.minWidth = `${itemPai.offsetWidth}px`;
                submenu.style.width = `${itemPai.offsetWidth}px`;
                submenu.style.zIndex = '9999';
            
                // calcula o nível com base no menu pai (fallback 0)
                const parentMenu = itemPai.closest('.menu_submenu');
                const parentNivel = parentMenu ? parseInt(parentMenu.dataset.nivel || 0) : 0;
                const nivelAtual = parentNivel + 1;
                submenu.dataset.nivel = nivelAtual;
            
                // cria os subitens dentro do submenu
                criar_menu_subniveis({
                    itens: subitens,
                    destino: submenu_id,
                    orientacao: orientacao
                });
            
                // helper: oculta (não remove) outros submenus do mesmo nível, exceto o que vamos abrir
                function fechar_submenus_mesmo_nivel_exceto(nivel, keepId) {
                    document.querySelectorAll('.menu_submenu').forEach(s => {
                        const nivelSub = parseInt(s.dataset.nivel || 0);
                        if (nivelSub === nivel && s.id !== keepId) {
                            s.classList.add('none');
                        }
                    });
                }
            
                // 👉 abre o submenu ao lado
                itemPai.addEventListener('mouseenter', () => {
                    const rect = itemPai.getBoundingClientRect();
            
                    // fecha outros submenus do mesmo nível (mantendo este)
                    fechar_submenus_mesmo_nivel_exceto(nivelAtual, submenu_id);
            
                    submenu.style.left = `${rect.right + 2}px`;
                    submenu.style.top = `${rect.top}px`;
                    submenu.style.minWidth = `${rect.width}px`;
                    submenu.style.width = `${rect.width}px`;
                    submenu.classList.remove('none');
                });
            
                // 🔸 fecha a cadeia quando o mouse sai completamente
                const fecharSubmenu = () => {
                    const dentroDeAlgum = document.querySelectorAll('.menu_submenu:not(.none):hover, .item_do_menu:hover').length > 0;
                    if (!dentroDeAlgum) {
                        fechar_todos_os_submenus();
                    }
                };
            
                itemPai.addEventListener('mouseleave', () => setTimeout(fecharSubmenu, 150));
                submenu.addEventListener('mouseleave', () => setTimeout(fecharSubmenu, 150));
            
                // 🔹 clique fecha tudo
                submenu.addEventListener('click', (e) => {
                    e.stopPropagation();
                    fechar_todos_os_submenus();
                });
            }
            
        // Dentro da sua função criar_menu_subniveis_cima(config)
        // Na parte onde você verifica a orientação:
        
        if (orientacao == 'cima') { // Novo modo: Menu no topo
            const itemPai = document.getElementById(`item_do_menu_${indice}`);
            const submenu_id = `submenu_${indice}`;
        
            // Cria o submenu na janela (para evitar problemas de overflow/z-index)
            criar_elemento({
                id: submenu_id,
                tipo: 'div',
                classes: `menu_submenu absolute bg-${cores['menu']} cor-white borda-radius sombra-padrao none`,
                destino: ['janela']
            });
        
            const submenu = document.getElementById(submenu_id);
            submenu.style.position = 'absolute';
            submenu.style.zIndex = '9999';
        
            // Nível para controle de fechamento
            const parentMenu = itemPai.closest('.menu_submenu');
            const parentNivel = parentMenu ? parseInt(parentMenu.dataset.nivel || 0) : 0;
            const nivelAtual = parentNivel + 1;
            submenu.dataset.nivel = nivelAtual;
        
            // Recursividade: Sub-submenus no topo geralmente abrem para a direita
            criar_menu_subniveis({
                itens: subitens,
                destino: submenu_id,
                orientacao: nivelAtual === 1 ? 'cima' : 'direita' 
            });
        
            itemPai.addEventListener('mouseenter', () => {
                const rect = itemPai.getBoundingClientRect();
                
                // Se for o primeiro nível (menu horizontal), abre abaixo
                if (nivelAtual === 1) {
                    submenu.style.left = `${rect.left}px`;
                    submenu.style.top = `${rect.bottom}px`; // Abaixo do item
                } else {
                    // Se for um sub-submenu (nível 2+), abre para a direita do item
                    submenu.style.left = `${rect.right}px`;
                    submenu.style.top = `${rect.top}px`;
                }
        
                submenu.style.minWidth = `${rect.width}px`;
                submenu.classList.remove('none');
            });
        
            // Lógica de fechamento (pode reaproveitar a que você já tem)
            const fecharSubmenu = () => {
                const hoverMenu = document.querySelector('.menu_submenu:hover');
                const hoverItem = document.querySelector('.item_do_menu:hover');
                if (!hoverMenu && !hoverItem) {
                    document.querySelectorAll('.menu_submenu').forEach(s => s.classList.add('none'));
                }
            };
        
            itemPai.addEventListener('mouseleave', () => setTimeout(fecharSubmenu, 100));
            submenu.addEventListener('mouseleave', () => setTimeout(fecharSubmenu, 100));
        }
            
        }
    }
}