const TEMPO_AVISO_SUCESSO = 4000;

export function esconderAviso(elemento) {
    clearTimeout(elemento.temporizador);
    elemento.hidden = true;
}

export function mostrarAviso(elemento, texto, tipo = 'erro') {
    clearTimeout(elemento.temporizador);

    elemento.textContent = texto;
    elemento.dataset.tipo = tipo;
    elemento.hidden = false;

    if (tipo === 'sucesso') {
        elemento.temporizador = setTimeout(() => esconderAviso(elemento), TEMPO_AVISO_SUCESSO);
    }
}
