function pagina_novo_processo(){

 if(acessos['adm'].includes(setor_logado)){
  elem('div', ['id', 'pagina_novo_processo'], '', ['janela'], 'absolute bg-white w-100 h-100')

  elem('button', ['id', 'pagina_novo_processo_voltar'], 'Voltar', ['pagina_novo_processo'], 'fr df1 bg-27548A cor-white hr-2 w-15 mr-1 mt-1 borda-radius pointer')
  document.getElementById('pagina_novo_processo_voltar').addEventListener('click', function() {
    remover_elemento('pagina_novo_processo')
  })

  elem('button', ['id', 'pagina_novo_processo_salvar'], 'Salvar', ['pagina_novo_processo'], 'fr df1 bg-27548A cor-white hr-2 w-15 mr-1 mt-1 borda-radius pointer')
  document.getElementById('pagina_novo_processo_salvar').addEventListener('click', function() {
   adicionar_processo()
  })

  elem('div', ['id', 'pagina_novo_processo_numero'], '', ['pagina_novo_processo'], 'f hr-2 w-100 mt-1')
  elem('div', ['class', ''], 'PROCESSO', ['pagina_novo_processo_numero'], 'f bg-27548A cor-white df1 w-29 ml-1 h-100')
  elem('input', ['id', 'novo_numero'], '', ['pagina_novo_processo_numero'], 'f bg-F1EFEC df1 w-69 h-100 borda-none')

  elem('div', ['id', 'pagina_novo_processo_objeto'], '', ['pagina_novo_processo'], 'f hr-2 w-100 mt-1')
  elem('div', ['class', ''], 'OBJETO', ['pagina_novo_processo_objeto'], 'f bg-27548A cor-white df1 w-29 ml-1 h-100')
  elem('input', ['id', 'novo_objeto'], '', ['pagina_novo_processo_objeto'], 'f bg-F1EFEC df1 w-69 h-100 borda-none')

  elem('div', ['id', 'pagina_novo_processo_tipo'], '', ['pagina_novo_processo'], 'f hr-2 w-100 mt-1')
  elem('div', ['class', ''], 'TIPO', ['pagina_novo_processo_tipo'], 'f bg-27548A cor-white df1 w-29 ml-1 h-100')
  elem('select', ['id', 'novo_tipo'], '', ['pagina_novo_processo_tipo'], 'f bg-F1EFEC df1 w-69 h-100 borda-none')
  elem('option', ['class', ''], 'Licitatório', ['novo_tipo'], '')
  elem('option', ['class', ''], 'Inexigibilidade', ['novo_tipo'], '')
  elem('option', ['class', ''], 'Dispensa', ['novo_tipo'], '')
  elem('option', ['class', ''], 'Prorrogação', ['novo_tipo'], '')

  elem('div', ['id', 'pagina_novo_processo_gerencia'], '', ['pagina_novo_processo'], 'f hr-2 w-100 mt-1')
  elem('div', ['class', ''], 'GERÊNCIA', ['pagina_novo_processo_gerencia'], 'f bg-27548A cor-white df1 w-29 ml-1 h-100')
  elem('select', ['id', 'novo_gerencia'], '', ['pagina_novo_processo_gerencia'], 'f bg-F1EFEC df1 w-69 h-100 borda-none')
  elem('option', ['class', ''], 'GAM', ['novo_gerencia'], '')
  elem('option', ['class', ''], 'GAMC', ['novo_gerencia'], '')
  elem('option', ['class', ''], 'GAMJ', ['novo_gerencia'], '')
  elem('option', ['class', ''], 'GAMP', ['novo_gerencia'], '')
  elem('option', ['class', ''], 'GAS', ['novo_gerencia'], '')

  elem('div', ['id', 'pagina_novo_processo_pca'], '', ['pagina_novo_processo'], 'f hr-2 w-100 mt-1')
  elem('div', ['class', ''], 'PCA', ['pagina_novo_processo_pca'], 'f bg-27548A cor-white df1 w-29 ml-1 h-100')
  elem('select', ['id', 'novo_pca'], '', ['pagina_novo_processo_pca'], 'f bg-F1EFEC df1 w-69 h-100 borda-none')
  elem('option', ['class', ''], '-', ['novo_pca'], '')
  elem('option', ['class', ''], '2027', ['novo_pca'], '')
  elem('option', ['class', ''], '2026', ['novo_pca'], '')
  elem('option', ['class', ''], '2025', ['novo_pca'], '')
  
  elem('div', ['id', 'pagina_novo_processo_ata'], '', ['pagina_novo_processo'], 'f hr-2 w-100 mt-1')
  elem('div', ['class', ''], 'ATA', ['pagina_novo_processo_ata'], 'f bg-27548A cor-white df1 w-29 ml-1 h-100')
  elem('input', ['id', 'novo_ata'], '', ['pagina_novo_processo_ata'], 'f bg-F1EFEC df1 w-69 h-100 borda-none')
  
 }
 else{
  alert('Você não possui permissão para acessar esse módulo !')
 }
}