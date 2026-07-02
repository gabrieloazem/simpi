// 4. Funções de Data e Hora ajustadas para usar o link dinâmico
function data_hora_atual() {
    var result = '';
    $.ajax({
        url: linkDataHora, // Agora usa a variável dinâmica
        type: 'POST',
        async: false,
        success: function (resultado) { 
            result = resultado;
        }
    });
    return result;
}

function hora_atual() {
    var result = data_hora_atual(); // Reutiliza a função acima para evitar código duplicado
    if (result.includes(' às ')) {
        result = result.split(' às ')[1];
    }
    return result;
}

// 5. Funções de formatação (sem alterações necessárias, já são puras)
function data_sistema(data) {
    var dia = data.slice(8, 10);
    var mes = data.slice(5, 7);
    var ano = data.slice(0, 4);
    return `${dia}/${mes}/${ano}`;
}

function data_database(data) {
    var ano = data.slice(6, 10);
    var mes = data.slice(3, 5);
    var dia = data.slice(0, 2);
    return `${ano}-${mes}-${dia}`;
}

// 6. Logs de Cronômetro
function cronometro_inicio() {
    console.log(`Inicio = ${data_hora_atual()}`);
}

function cronometro_fim() {
    console.log(`Fim = ${data_hora_atual()}`);
}