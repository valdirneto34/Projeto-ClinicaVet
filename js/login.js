import { aguardarUsuario, buscarPerfil, entrarComGoogle } from './firebase.js';

const botaoEntrar = document.querySelector('#botao-entrar');
const aviso = document.querySelector('#aviso');

const MENSAGENS_DE_ERRO = {
    'auth/popup-closed-by-user': 'A janela de login foi fechada antes de terminar. Tente de novo.',
    'auth/cancelled-popup-request': 'A janela de login foi fechada antes de terminar. Tente de novo.',
    'auth/popup-blocked': 'O navegador bloqueou a janela de login. Permita pop-ups para este site e tente de novo.',
    'auth/unauthorized-domain': 'Este endereço não está autorizado no Firebase. Adicione o domínio em Authentication, na lista de domínios autorizados.',
};

function mostrarErro(texto) {
    aviso.textContent = texto;
    aviso.hidden = false;
}

async function seguirParaOSistema(usuario) {
    const perfil = await buscarPerfil(usuario.uid);
    location.replace(perfil ? 'tutores.html' : 'perfil.html');
}

botaoEntrar.addEventListener('click', async () => {
    botaoEntrar.disabled = true;
    aviso.hidden = true;

    try {
        const resultado = await entrarComGoogle();
        await seguirParaOSistema(resultado.user);
    } catch (erro) {
        mostrarErro(MENSAGENS_DE_ERRO[erro.code] ?? `Não foi possível entrar: ${erro.message}`);
        botaoEntrar.disabled = false;
    }
});

try {
    const usuario = await aguardarUsuario();

    if (usuario) {
        await seguirParaOSistema(usuario);
    }
} catch (erro) {
    mostrarErro(`Não foi possível verificar o login: ${erro.message}`);
} finally {
    document.body.removeAttribute('data-aguardando');
}
