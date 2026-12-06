import { aguardarUsuario, buscarPerfil, sair } from './firebase.js';

function nuncaTermina() {
    return new Promise(() => {});
}

function mostrarUsuario(nome) {
    const area = document.querySelector('#area-usuario');

    if (!area) {
        return;
    }

    area.querySelector('#nome-usuario').textContent = nome;
    area.querySelector('#botao-sair').addEventListener('click', async () => {
        await sair();
        location.replace('index.html');
    });
    area.hidden = false;
}

export async function exigirLogin({ exigirPerfil = true } = {}) {
    const usuario = await aguardarUsuario();

    if (!usuario) {
        location.replace('index.html');
        return nuncaTermina();
    }

    let perfil;

    try {
        perfil = await buscarPerfil(usuario.uid);
    } catch (erro) {
        document.body.removeAttribute('data-aguardando');
        document.querySelector('.pasta').replaceChildren(
            Object.assign(document.createElement('p'), {
                className: 'aviso',
                textContent: `Não foi possível carregar seu perfil no Firebase: ${erro.message}`,
            }),
        );
        return nuncaTermina();
    }

    if (!perfil && exigirPerfil) {
        location.replace('perfil.html');
        return nuncaTermina();
    }

    mostrarUsuario(perfil?.nome ?? usuario.displayName ?? usuario.email);
    document.body.removeAttribute('data-aguardando');

    return { usuario, perfil };
}
