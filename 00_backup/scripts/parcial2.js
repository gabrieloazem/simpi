function aguardar_elemento(id, tempoMaximo = 5000) {
    return new Promise((resolve, reject) => {
        const tempoInicial = Date.now();

        const intervalo = setInterval(() => {
            const elemento = document.getElementById(id);
            if (elemento) {
                clearInterval(intervalo);
                resolve(elemento);
            } else if (Date.now() - tempoInicial > tempoMaximo) {
                clearInterval(intervalo);
                reject(new Error(`Tempo esgotado aguardando o elemento: ${id}`));
            }
        }, 50); // Verifica a cada 50ms
    });
}