async function requisitar(url, opcoes = {}) {
    let resposta;

    try {
        resposta = await fetch(url, opcoes);
    } catch {
        throw new Error('Não foi possível falar com o servidor. Confira sua conexão.');
    }

    let json;

    try {
        json = await resposta.json();
    } catch {
        throw new Error('O servidor enviou uma resposta inválida.');
    }

    if (!resposta.ok || !json.sucesso) {
        throw new Error(json.erro || 'Não foi possível concluir a operação.');
    }

    return json;
}

export function apiGet(recurso, parametros = {}) {
    const consulta = new URLSearchParams(parametros).toString();
    const url = `api/${recurso}.php` + (consulta ? `?${consulta}` : '');

    return requisitar(url);
}

export function apiPost(recurso, corpo) {
    return requisitar(`api/${recurso}.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
    });
}