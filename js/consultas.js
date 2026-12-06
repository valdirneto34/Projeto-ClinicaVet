import { apiGet, apiPost } from './api.js';
import { esconderAviso, mostrarAviso } from './avisos.js';
import { listarVeterinarios } from './firebase.js';
import { exigirLogin } from './sessao.js';

const lista = document.querySelector('#lista-consultas');
const modeloLinha = document.querySelector('#modelo-linha');
const formFiltros = document.querySelector('#form-filtros');
const campoBusca = document.querySelector('#busca');
const filtroStatus = document.querySelector('#filtro-status');
const filtroInicio = document.querySelector('#filtro-inicio');
const filtroFim = document.querySelector('#filtro-fim');
const aviso = document.querySelector('#aviso');
const vazio = document.querySelector('#vazio');

const botaoNovo = document.querySelector('#botao-novo');
const janela = document.querySelector('#janela-consulta');
const formConsulta = document.querySelector('#form-consulta');
const tituloJanela = document.querySelector('#titulo-janela');
const avisoJanela = document.querySelector('#aviso-janela');
const botaoCancelar = document.querySelector('#botao-cancelar');
const botaoSalvar = formConsulta.querySelector('button[type="submit"]');

const NOMES_STATUS = { agendada: 'Agendada', realizada: 'Realizada', cancelada: 'Cancelada' };
const NOMES_SITUACAO_ANIMAL = { inativo: 'inativo', falecido: 'falecido' };

let esperaBusca;
let idEmEdicao = null;
let sessao = null;
let animalFiltrado = null;

function paraDate(valorDoBanco) {
    return new Date(valorDoBanco.replace(' ', 'T'));
}

function criarLinha(consulta) {
    const linha = modeloLinha.content.firstElementChild.cloneNode(true);
    const campo = (nome) => linha.querySelector(`[data-campo="${nome}"]`);
    const data = paraDate(consulta.data_hora);

    linha.dataset.id = consulta.id;
    linha.dataset.ativo = consulta.status !== 'cancelada';
    campo('data').textContent = data.toLocaleDateString('pt-BR');
    campo('hora').textContent = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    campo('animal').textContent = consulta.animal_nome;
    campo('tutor').textContent = consulta.tutor_nome;
    campo('motivo').textContent = consulta.motivo;
    campo('veterinario').textContent = consulta.vet_nome ?? '—';
    campo('situacao').textContent = NOMES_STATUS[consulta.status];
    campo('situacao').dataset.status = consulta.status;

    return linha;
}

async function carregarConsultas() {
    esconderAviso(aviso);

    try {
        const parametros = {
            busca: campoBusca.value.trim(),
            status: filtroStatus.value,
            inicio: filtroInicio.value,
            fim: filtroFim.value,
        };

        if (animalFiltrado) {
            parametros.animal = animalFiltrado.id;
        }

        const resposta = await apiGet('consultas', parametros);

        lista.replaceChildren(...resposta.dados.map(criarLinha));
        vazio.hidden = resposta.dados.length > 0;
    } catch (erro) {
        lista.replaceChildren();
        vazio.hidden = true;
        mostrarAviso(aviso, erro.message);
    }
}

async function aplicarFiltroDaUrl() {
    const idAnimal = new URLSearchParams(location.search).get('animal');

    if (idAnimal === null) {
        return null;
    }

    try {
        const resposta = await apiGet('animais', { id: idAnimal });
        animalFiltrado = resposta.dados;

        document.querySelector('#nome-animal-filtro').textContent = animalFiltrado.nome;
        document.querySelector('#tutor-animal-filtro').textContent = animalFiltrado.tutor_nome;
        document.querySelector('#filtro-animal').hidden = false;

        return null;
    } catch (erro) {
        return `Não foi possível abrir o histórico do animal: ${erro.message}`;
    }
}

async function concluirOperacao(mensagem) {
    await carregarConsultas();
    mostrarAviso(aviso, mensagem, 'sucesso');
}

async function preencherAnimais(consulta = null) {
    const resposta = await apiGet('animais');
    const opcoes = resposta.dados.map((animal) => new Option(`${animal.nome} (${animal.tutor_nome})`, animal.id));
    const selectAnimal = formConsulta.elements.animal_id;

    if (consulta && !resposta.dados.some((animal) => animal.id === consulta.animal_id)) {
        const situacao = NOMES_SITUACAO_ANIMAL[consulta.animal_status] ?? 'inativo';
        opcoes.push(new Option(`${consulta.animal_nome} (${consulta.tutor_nome}), ${situacao}`, consulta.animal_id));
    }

    selectAnimal.replaceChildren(new Option('Selecione o animal', ''), ...opcoes);
}

async function preencherVeterinarios(consulta = null) {
    const veterinarios = await listarVeterinarios();
    const selectVet = formConsulta.elements.vet_uid;

    const criarOpcao = (uid, nome, crmv) => {
        const opcao = new Option(crmv ? `${nome} (CRMV ${crmv})` : nome, uid);
        opcao.dataset.nome = nome;
        return opcao;
    };

    const opcoes = veterinarios.map((vet) => criarOpcao(vet.uid, vet.nome, vet.crmv));

    if (consulta?.vet_uid && !veterinarios.some((vet) => vet.uid === consulta.vet_uid)) {
        opcoes.push(criarOpcao(consulta.vet_uid, consulta.vet_nome ?? 'Veterinário sem cadastro', null));
    }

    selectVet.replaceChildren(new Option('Não definido', ''), ...opcoes);
}

async function abrirCadastro() {
    try {
        await Promise.all([preencherAnimais(), preencherVeterinarios()]);
    } catch (erro) {
        mostrarAviso(aviso, erro.message);
        return;
    }

    idEmEdicao = null;
    formConsulta.reset();

    if (sessao.perfil.funcao === 'veterinario') {
        formConsulta.elements.vet_uid.value = sessao.usuario.uid;
    }

    if (animalFiltrado) {
        formConsulta.elements.animal_id.value = animalFiltrado.id;
    }

    tituloJanela.textContent = 'Registrar consulta';
    esconderAviso(avisoJanela);
    janela.showModal();
}

async function abrirEdicao(id) {
    try {
        const resposta = await apiGet('consultas', { id });
        const consulta = resposta.dados;
        const campos = formConsulta.elements;

        await Promise.all([preencherAnimais(consulta), preencherVeterinarios(consulta)]);

        idEmEdicao = consulta.id;
        campos.animal_id.value = consulta.animal_id;
        campos.data.value = consulta.data_hora.slice(0, 10);
        campos.hora.value = consulta.data_hora.slice(11, 16);
        campos.status.value = consulta.status;
        campos.vet_uid.value = consulta.vet_uid ?? '';
        campos.motivo.value = consulta.motivo;
        campos.diagnostico.value = consulta.diagnostico ?? '';
        campos.tratamento.value = consulta.tratamento ?? '';

        tituloJanela.textContent = 'Editar consulta';
        esconderAviso(avisoJanela);
        janela.showModal();
    } catch (erro) {
        mostrarAviso(aviso, erro.message);
    }
}

async function salvarConsulta(evento) {
    evento.preventDefault();

    if (!formConsulta.reportValidity()) {
        return;
    }

    const { data, hora, ...dados } = Object.fromEntries(new FormData(formConsulta));
    const opcaoVet = formConsulta.elements.vet_uid.selectedOptions[0];
    const acao = idEmEdicao === null ? 'inserir' : 'atualizar';

    botaoSalvar.disabled = true;

    try {
        const resposta = await apiPost('consultas', {
            acao,
            id: idEmEdicao,
            ...dados,
            data_hora: `${data}T${hora}`,
            vet_nome: opcaoVet?.dataset.nome ?? '',
        });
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

    if (botao.dataset.acao === 'editar') {
        await abrirEdicao(id);
        return;
    }

    const animal = linha.querySelector('[data-campo="animal"]').textContent;
    const data = linha.querySelector('[data-campo="data"]').textContent;

    if (!confirm(`Excluir a consulta de ${animal} em ${data}? Esta ação não pode ser desfeita.`)) {
        return;
    }

    try {
        const resposta = await apiPost('consultas', { acao: 'excluir', id });
        await concluirOperacao(resposta.mensagem);
    } catch (erro) {
        mostrarAviso(aviso, erro.message);
    }
}

campoBusca.addEventListener('input', () => {
    clearTimeout(esperaBusca);
    esperaBusca = setTimeout(carregarConsultas, 300);
});

filtroStatus.addEventListener('change', carregarConsultas);
filtroInicio.addEventListener('change', carregarConsultas);
filtroFim.addEventListener('change', carregarConsultas);

formFiltros.addEventListener('submit', (evento) => {
    evento.preventDefault();
    carregarConsultas();
});

botaoNovo.addEventListener('click', abrirCadastro);
botaoCancelar.addEventListener('click', () => janela.close());
formConsulta.addEventListener('submit', salvarConsulta);
lista.addEventListener('click', executarAcaoDaLinha);

sessao = await exigirLogin();
const erroDoFiltro = await aplicarFiltroDaUrl();
await carregarConsultas();

if (erroDoFiltro) {
    mostrarAviso(aviso, erroDoFiltro);
}
