async function api_google_sheets(config) {
    const url_api = "https://script.google.com/macros/s/AKfycbx5leczhLIZgf39j3h6rp5E7PG_piXJTyddtM5yw0a_E6YuPM_u31GzanMXHPthJzfsqw/exec";
    
    const isEscrita = config.acao === 'escrita';
    let urlFinal = url_api ;
    let opções = {
        method: isEscrita ? 'POST' : 'GET',
        redirect: 'follow'
    };

    if (isEscrita) {
        opções.body = JSON.stringify(config);
    } else {
        const queryParams = new URLSearchParams({
            id: config.id,
            aba: config.aba,
            acao: 'leitura'
        });
        urlFinal += `?${queryParams.toString()}`;
    }

    try {
        const response = await fetch(urlFinal, opções);
        return await response.json();
    } catch (error) {
        console.error("Erro na Chamada da API:", error);
        return { error: "Falha na conexão com a API." };
    }
}

/**
 * Converte a data do Google Sheets para formato de Banco de Dados (AAAA-MM-DD)
 */
function converter_data_google_sheets_para_database(data_iso) {
    if (!data_iso || data_iso === "") return "";
    
    const d = new Date(data_iso);
    const ano = d.getUTCFullYear();
    const mes = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dia = String(d.getUTCDate()).padStart(2, '0');

    return `${ano}-${mes}-${dia}`;
}

function converter_data_google_sheets_para_normal(data_iso) {
    if (!data_iso || data_iso === "") return "";
    
    const d = new Date(data_iso);
    const dia = String(d.getUTCDate()).padStart(2, '0');
    const mes = String(d.getUTCMonth() + 1).padStart(2, '0');
    const ano = d.getUTCFullYear();

    return `${dia}/${mes}/${ano}`;
}