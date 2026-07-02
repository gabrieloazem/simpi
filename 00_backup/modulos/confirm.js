function my_confirm(mensagem, verdadeiro, falso) {
    return new Promise((resolve) => {
        criar_elemento({
            id: 'confirm',
            tipo: 'div',
            classes: 'absolute w-100 h-100 camada3 df-c-c',
            destino: ['janela']
        })

        criar_elemento({
            id: 'confirm_card',
            tipo: 'div',
            classes: 'w-20 camada3 bg-292929 df2-c-c borda-radius padding-1',
            destino: ['confirm']
        })

        criar_elemento({
            tipo: 'div',
            texto: mensagem,
            classes: 'cor-white font-105 texto-centralizado padding-1 df-c-c w-100 quebra-texto',
            destino: ['confirm_card']
        })

        criar_elemento({
            id: 'confirm_opcoes',
            tipo: 'div',
            classes: 'w-70 df-c-c',
            destino: ['confirm_card']
        })

        criar_elemento({
            tipo: 'button',
            texto: verdadeiro,
            classes: 'bg-3484ac cor-white font-1 texto-centralizado padding-1 borda-radius hr-3 w-40 pointer',
            destino: ['confirm_opcoes'],
            onClick: () => {
                remover_elemento('confirm')
                resolve(true)
            }
        })

        criar_elemento({
            tipo: 'button',
            texto: falso,
            classes: 'bg-CF0F47 cor-white font-1 texto-centralizado padding-1 borda-radius hr-3 w-40 pointer',
            destino: ['confirm_opcoes'],
            onClick: () => {
                remover_elemento('confirm')
                resolve(false)
            }
        })
    })
}
