import { apiGet, apiPost } from './api.js';
import { esconderAviso, mostrarAviso } from './avisos.js';
import { exigirLogin } from './sessao.js';

const lista = document.querySelector('#lista-tutores');
const modeloLinha = document.querySelector('#modelo-linha');
const formFiltros = document.querySelector('#form-filtros');
const campoBusca = document.querySelector('#busca');
const caixaInativos = document.querySelector('#mostrar-inativos');
const aviso = document.querySelector('#aviso');
const vazio = document.querySelector('#vazio');

const botaoNovo = document.querySelector('#botao-novo');
const janela = document.querySelector('#janela-tutor');
const formTutor = document.querySelector('#form-tutor');
const tituloJanela = document.querySelector('#titulo-janela');
const avisoJanela = document.querySelector('#aviso-janela');
const botaoCancelar = document.querySelector('#botao-cancelar');
const botaoSalvar = formTutor.querySelector('button[type="submit"]');

let esperaBusca;
let idEmEdicao = null;

function somenteDigitos(texto) {
    return texto.replace(/\D/g, '');
}

function mascararCpf(valor) {
    return somenteDigitos(valor)
        .slice(0, 11)
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function mascararTelefone(valor) {
    const digitos = somenteDigitos(valor).slice(0, 11);

    if (digitos.length <= 2) {
        return digitos.replace(/^(\d+)/, '($1');
    }

    if (digitos.length <= 6) {
        return digitos.replace(/^(\d{2})(\d+)/, '($1) $2');
    }

    if (digitos.length <= 10) {
        return digitos.replace(/^(\d{2})(\d{4})(\d+)/, '($1) $2-$3');
    }

    return digitos.replace(/^(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
}

function formatarCpf(cpf) {
    return cpf ? mascararCpf(cpf) : '—';
}

function criarLinha(tutor) {
    const linha = modeloLinha.content.firstElementChild.cloneNode(true);
    const campo = (nome) => linha.querySelector(`[data-campo="${nome}"]`);
    const ativo = tutor.ativo === 1;

    linha.dataset.id = tutor.id;
    linha.dataset.ativo = ativo;
    campo('nome').textContent = tutor.nome;
    campo('situacao').hidden = ativo;
    campo('email').textContent = tutor.email ?? '';
    campo('cpf').textContent = formatarCpf(tutor.cpf);
    campo('telefone').textContent = tutor.telefone;
    campo('animais').textContent = tutor.total_animais;

    linha.querySelector('[data-acao="alternar"]').textContent = ativo ? 'Inativar' : 'Reativar';

    if (tutor.total_animais > 0) {
        linha.querySelector('[data-acao="excluir"]').remove();
    }

    return linha;
}

async function carregarTutores() {
    esconderAviso(aviso);

    try {
        const resposta = await apiGet('tutores', {
            busca: campoBusca.value.trim(),
            inativos: caixaInativos.checked ? '1' : '0',
        });

        lista.replaceChildren(...resposta.dados.map(criarLinha));
        vazio.hidden = resposta.dados.length > 0;
    } catch (erro) {
        lista.replaceChildren();
        vazio.hidden = true;
        mostrarAviso(aviso, erro.message);
    }
}

async function concluirOperacao(mensagem) {
    await carregarTutores();
    mostrarAviso(aviso, mensagem, 'sucesso');
}

function abrirCadastro() {
    idEmEdicao = null;
    formTutor.reset();
    tituloJanela.textContent = 'Cadastrar tutor';
    esconderAviso(avisoJanela);
    janela.showModal();
}

async function abrirEdicao(id) {
    try {
        const resposta = await apiGet('tutores', { id });
        const tutor = resposta.dados;
        const campos = formTutor.elements;

        idEmEdicao = tutor.id;
        campos.nome.value = tutor.nome;
        campos.telefone.value = mascararTelefone(tutor.telefone);;
        campos.cpf.value = tutor.cpf ? formatarCpf(tutor.cpf) : '';
        campos.email.value = tutor.email ?? '';
        campos.endereco.value = tutor.endereco ?? '';

        tituloJanela.textContent = 'Editar tutor';
        esconderAviso(avisoJanela);
        janela.showModal();
    } catch (erro) {
        mostrarAviso(aviso, erro.message);
    }
}

async function salvarTutor(evento) {
    evento.preventDefault();

    if (!formTutor.reportValidity()) {
        return;
    }

    const dados = Object.fromEntries(new FormData(formTutor));
    const acao = idEmEdicao === null ? 'inserir' : 'atualizar';

    botaoSalvar.disabled = true;

    try {
        const resposta = await apiPost('tutores', { acao, id: idEmEdicao, ...dados });
        janela.close();
        await concluirOperacao(resposta.mensagem);
    } catch (erro) {
        mostrarAviso(avisoJanela, erro.message);
    } finally {
        botaoSalvar.disabled = false;
    }
}

async function executarAcaoDaLinha(evento) {
    const botao = evento.target.closest('button[data-acao]');

    if (!botao) {
        return;
    }

    const linha = botao.closest('tr');
    const id = Number(linha.dataset.id);
    const nome = linha.querySelector('[data-campo="nome"]').textContent;

    if (botao.dataset.acao === 'editar') {
        await abrirEdicao(id);
        return;
    }

    let acao;

    if (botao.dataset.acao === 'alternar') {
        acao = linha.dataset.ativo === 'true' ? 'inativar' : 'reativar';
    } else {
        if (!confirm(`Excluir o tutor ${nome}? Esta ação não pode ser desfeita.`)) {
            return;
        }

        acao = 'excluir';
    }

    try {
        const resposta = await apiPost('tutores', { acao, id });
        await concluirOperacao(resposta.mensagem);
    } catch (erro) {
        mostrarAviso(aviso, erro.message);
    }
}

campoBusca.addEventListener('input', () => {
    clearTimeout(esperaBusca);
    esperaBusca = setTimeout(carregarTutores, 300);
});

caixaInativos.addEventListener('change', carregarTutores);

formFiltros.addEventListener('submit', (evento) => {
    evento.preventDefault();
    carregarTutores();
});

botaoNovo.addEventListener('click', abrirCadastro);
botaoCancelar.addEventListener('click', () => janela.close());
formTutor.addEventListener('submit', salvarTutor);
lista.addEventListener('click', executarAcaoDaLinha);

formTutor.elements.cpf.addEventListener('input', (evento) => {
    evento.target.value = mascararCpf(evento.target.value);
});

formTutor.elements.telefone.addEventListener('input', (evento) => {
    evento.target.value = mascararTelefone(evento.target.value);
});

await exigirLogin();
carregarTutores();
