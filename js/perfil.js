import { esconderAviso, mostrarAviso } from './avisos.js';
import { salvarPerfil } from './firebase.js';
import { exigirLogin } from './sessao.js';

const formPerfil = document.querySelector('#form-perfil');
const campos = formPerfil.elements;
const grupoCrmv = document.querySelector('#grupo-crmv');
const aviso = document.querySelector('#aviso');
const botaoSalvar = formPerfil.querySelector('button[type="submit"]');

const { usuario, perfil } = await exigirLogin({ exigirPerfil: false });
const primeiroAcesso = perfil === null;

function atualizarCampoCrmv() {
    const veterinario = campos.funcao.value === 'veterinario';

    grupoCrmv.hidden = !veterinario;
    campos.crmv.required = veterinario;
}

campos.email.value = usuario.email;
campos.nome.value = perfil?.nome ?? usuario.displayName ?? '';
campos.funcao.value = perfil?.funcao ?? '';
campos.crmv.value = perfil?.crmv ?? '';
atualizarCampoCrmv();

if (primeiroAcesso) {
    document.querySelector('#titulo-perfil').textContent = 'Complete seu perfil';
    document.querySelector('#descricao-perfil').textContent = 'Primeiro acesso: informe seu nome e sua função na clínica para começar a usar o sistema.';
    document.querySelector('#abas').hidden = true;
}

campos.funcao.addEventListener('change', atualizarCampoCrmv);

formPerfil.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    esconderAviso(aviso);

    if (!formPerfil.reportValidity()) {
        return;
    }

    const funcao = campos.funcao.value;

    botaoSalvar.disabled = true;

    try {
        await salvarPerfil(usuario.uid, {
            nome: campos.nome.value.trim(),
            email: usuario.email,
            funcao,
            crmv: funcao === 'veterinario' ? campos.crmv.value.trim() : null,
        });

        if (primeiroAcesso) {
            location.replace('tutores.html');
            return;
        }

        document.querySelector('#nome-usuario').textContent = campos.nome.value.trim();
        mostrarAviso(aviso, 'Perfil salvo com sucesso.', 'sucesso');
    } catch (erro) {
        mostrarAviso(aviso, `Não foi possível salvar o perfil: ${erro.message}`);
    } finally {
        botaoSalvar.disabled = false;
    }
});
