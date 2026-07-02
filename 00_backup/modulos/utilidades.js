// Numerar ( Inicio, Fim )

function criar_id(prefixo, inicio, fim) {
    inicio = Number(inicio);
    fim = Number(fim);

    if (isNaN(inicio) || isNaN(fim) || inicio > fim) {
        console.error("Valores inválidos: início e fim devem ser números e início <= fim");
        return;
    }

    let conteudo = '';
    // quantidade de dígitos do número final (define o padding)
    const zeros = fim.toString().length;

    for (let c1 = inicio; c1 <= fim; c1++) {
        const numero = String(c1)
        conteudo += `${prefixo}${numero}\n`;
    }

    console.log(conteudo);
}

function converter_string_database_para_json(dadosStr) {
    try {
        // Remove apóstrofo no final, se houver
        dadosStr = dadosStr.replace(/'$/, "");

        // Converte a string em objeto JavaScript
        const dadosObj = JSON.parse(dadosStr);

        // Retorna como JSON (objeto)
        return dadosObj;
    } catch (error) {
        console.error("Erro ao converter string para JSON:", error);
        return null; // ou lançar o erro dependendo da sua necessidade
    }
}


function converter_lista_para_valores_sql(atributos) {
    return atributos.map(v => {
        if (v === null || v === undefined || v === '') return 'NULL'
        if (typeof v === 'number') return v
        return `'${String(v).replace(/'/g, "''")}'`
    }).join(',')
}


function enviar_email(remetente,destinatario, assunto, mensagem, tags){
    console.log(remetente, destinatario, assunto, mensagem, tags)
}


async function api(link, parametros = {}) {
    if (!/^https?:\/\//i.test(link)) {
        link = new URL(link, window.location.origin).href;
    }

    const response = await fetch(link, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
        },
        body: JSON.stringify(parametros)
    });

    if (!response.ok) {
        alert('Ocorreu um erro!');
        throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const dados = await response.json();
    return dados;
}

function obter_tecla(event){
    return event.key
}

function hyperlink(link){
   window.open(link, "_blank");
}

function iniciar_cronometro(){
    cronometro_inicio = performance.now()
}

function finalizar_cronometro(){
    cronometro_fim = performance.now()
    console.log(`Tempo: ${((cronometro_fim - cronometro_inicio) / 1000).toFixed(2)}s`);
}

function copiar_texto(texto){
    navigator.clipboard.writeText(texto)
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

function texto_iniciais_maiusculas(nome){
    console.log(nome)
    if(['',null,undefined,'null'].includes(nome)){
        return '-'
    }else{
        nome = nome.trim()
        let nome_dividido = nome.split(' ')
        let nome_final = ''
        for(let c1 = 0; c1 < nome_dividido.length; c1++){
            let subnome = nome_dividido[c1]
                subnome = subnome.toLowerCase()
                subnome = subnome[0].toUpperCase() + subnome.slice(1);
            nome_final += `${subnome} `
        }
        nome_final = nome_final.trim()
        return nome_final
    }
}

function texto_maiusculo(dado){
    if(['',null,undefined,'null'].includes(dado)){
        return '-'
    }
    else{
        return dado.toUpperCase()
    }
}

function texto_sem_quebra_de_linha(texto) {
    return texto
        .replace(/['"`]/g, '')                        // remove aspas
        .replace(/[\r\n\u2028\u2029\t]+/g, ' ')       // remove quebras de linha e tabulações
        .replace(/\s\s+/g, ' ')                       // reduz múltiplos espaços a um só
        .trim();                                      // remove espaços no início e fim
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

function converter_valor_float(valor) {
    valor = String(valor)
    valor = valor.replace('R$','')
    valor = valor.replace('.','')
    valor = valor.replace('.','')
    valor = valor.replace('.','')
    valor = valor.replace('.','')
    valor = valor.replace(',','.')
    valor = valor.trim()
    
    return valor
}

function converter_valor_para_real(valor) {
  // Garante que seja string
  valor = String(valor).trim();

  // Se for número puro (ex: 1234.5), garante duas casas decimais
  if (!valor.includes(',')) {
    const numero = parseFloat(valor.replace(',', '.'));
    valor = numero.toFixed(2);
  }

  // Separa parte inteira e decimal
  let [inteira, decimal] = valor.split(/[.,]/);

  // Adiciona pontos de milhar (de trás pra frente)
  inteira = inteira.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  // Junta de volta com vírgula
  const valorFormatado = `R$ ${inteira},${decimal || '00'}`;

  return valorFormatado;
}
function remover_elemento_da_lista(lista, elemento) {
    let index = lista.indexOf(elemento);

    if (index !== -1) {
        lista.splice(index, 1);  // Remove 1 elemento na posição index
    }
    return lista;
}

function proximo_input(event){
      event.preventDefault();
    
      // Pega todos os inputs da página (ou substitua 'input' pelo seletor do seu container)
      const inputs = Array.from(document.querySelectorAll('input, select, textarea'));
    
      // Pega o input atual
      const currentInput = event.target;
    
      // Encontra o índice do input atual na lista
      const index = inputs.indexOf(currentInput);
    
      // Se não for o último input, foca o próximo
      if (index > -1 && index < inputs.length - 1) {
        inputs[index + 1].focus();
      }
}

function input_anterior(event) {
  event.preventDefault();

  // Pega todos os inputs, selects e textareas (na ordem do DOM)
  const inputs = Array.from(document.querySelectorAll('input, select, textarea'));

  // Input atual
  const currentInput = event.target;

  // Encontra o índice atual
  const index = inputs.indexOf(currentInput);

  // Se não for o primeiro, foca o anterior
  if (index > 0) {
    inputs[index - 1].focus();
  }
}

// Nova Função
function obter_data_atual(){
    const hoje = new Date();
    const dia = String(hoje.getDate()).padStart(2, '0');
    const mes = String(hoje.getMonth() + 1).padStart(2, '0'); // Janeiro é 0!
    const ano = hoje.getFullYear();
    const dataFormatada = `${ano}-${mes}-${dia}`
    return dataFormatada
}

function obter_hora_atual() {
    const agora = new Date();
    const horas = String(agora.getHours()).padStart(2, '0');
    const minutos = String(agora.getMinutes()).padStart(2, '0');
    const segundos = String(agora.getSeconds()).padStart(2, '0');
    return `${horas}:${minutos}:${segundos}`;
}

// Remover Função Obsoleta
function hoje(){
    const hoje = new Date();
    const dia = String(hoje.getDate()).padStart(2, '0');
    const mes = String(hoje.getMonth() + 1).padStart(2, '0'); // Janeiro é 0!
    const ano = hoje.getFullYear();
    const dataFormatada = `${ano}-${mes}-${dia}`
    return dataFormatada
}

function converter_data_database_para_normal(data) {
    if(['',null,undefined].includes(data)){
        return '-'
    }
    else{
        let data_dividida = data.split('-')
        let dia = data_dividida[2]
        let mes = data_dividida[1]
        let ano = data_dividida[0]
        return `${dia}/${mes}/${ano}`
    }
}