async function planilha_atas() {
    let atualizacoes = []

    const dados = await api_google_sheets({
        id: "1GYf1Hy7miDXcLnviJtlJZNhZkBoIgRdJ8BQzWH1ea30",
        aba: "ATAS 2026",
        acao: "leitura"
    }); 

    let sql = []
    for (let c1 = 1; c1 < dados.length; c1++) {
        let r = dados[c1]
        let extrato = converter_data_google_sheets_para_database(r[0])
        let processo1 = r[4]
        let processo2 = r[5]
        if(processo1 != ''){
            processo = processo1
        }
        else{
            processo = processo2
        }
        let ata = r[2]
        sql.push(`
            DELETE FROM cla_processo_atas
            WHERE key_processo = '${processo}'
            AND ata = '${ata}';
        `)
        sql.push(`INSERT INTO cla_processo_atas (key_processo, ata, extrato, usuario) VALUES('${processo}','${ata}', '${extrato}', 'Planilha de ATAS');`)
    }
    sql = sql.join('')
    await request_api({ fluxo: 'sql', sql: sql })
}