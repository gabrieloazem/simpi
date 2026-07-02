async function consultar_arquivo(caminho) {
    try {
        const resposta = await fetch("http://subg/dfd/simp/modulos/consultar_arquivo.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: `caminho=${encodeURIComponent(caminho)}`
        });

        const existe = await resposta.json();
        return existe

    } catch (erro) {
        console.error("Erro ao consultar o arquivo:", erro);
        return false;
    }
}