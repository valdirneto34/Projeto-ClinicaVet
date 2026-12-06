import { apiGet, apiPost } from './api.js';
import { esconderAviso, mostrarAviso } from './avisos.js';
import { exigirLogin } from './sessao.js';

const lista = document.querySelector('#lista-animais');
const modeloLinha = document.querySelector('#modelo-linha');
const formFiltros = document.querySelector('#form-filtros');
const campoBusca = document.querySelector('#busca');
const filtroEspecie = document.querySelector('#filtro-especie');
const caixaInativos = document.querySelector('#mostrar-inativos');
const aviso = document.querySelector('#aviso');
const vazio = document.querySelector('#vazio');

const botaoNovo = document.querySelector('#botao-novo');
const janela = document.querySelector('#janela-animal');
const formAnimal = document.querySelector('#form-animal');
const tituloJanela = document.querySelector('#titulo-janela');
const grupoStatus = document.querySelector('#grupo-status');
const avisoJanela = document.querySelector('#aviso-janela');
const botaoCancelar = document.querySelector('#botao-cancelar');
const botaoSalvar = formAnimal.querySelector('button[type="submit"]');

const NOMES_SEXO = { M: 'Macho', F: 'Fêmea' };
const NOMES_SITUACAO = { inativo: 'Inativo', falecido: 'Falecido' };

let esperaBusca;
let idEmEdicao = null;

function dataDeHoje() {
    const hoje = new Date();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const dia = String(hoje.getDate()).padStart(2, '0');

    return `${hoje.getFullYear()}-${mes}-${dia}`;
}

function calcularIdade(dataNascimento) {
    if (!dataNascimento) {
        return '—';
    }

    const nascimento = new Date(`${dataNascimento}T00:00:00`);
    const hoje = new Date();
    let meses = (hoje.getFullYear() - nascimento.getFullYear()) * 12 + (hoje.getMonth() - nascimento.getMonth());

    if (hoje.getDate() < nascimento.getDate()) {
        meses -= 1;
    }

    if (meses < 1) {
        return 'Menos de 1 mês';
    }

    if (meses < 12) {
        return meses === 1 ? '1 mês' : `${meses} meses`;
    }

    const anos = Math.floor(meses / 12);

    return anos === 1 ? '1 ano' : `${anos} anos`;
}

function formatarPeso(peso) {
    if (peso === null) {
        return '—';
    }

    return `${Number(peso).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`;
}

function criarLinha(animal) {
    const linha = modeloLinha.content.firstElementChild.cloneNode(true);
    const campo = (nome) => linha.querySelector(`[data-campo="${nome}"]`);
    const ativo = animal.status === 'ativo';

    linha.dataset.id = animal.id;
    linha.dataset.ativo = ativo;
    campo('nome').textContent = animal.nome;
    campo('situacao').hidden = ativo;
    campo('situacao').textContent = NOMES_SITUACAO[animal.status] ?? '';
    campo('especie').textContent = animal.raca ? `${animal.especie}, ${animal.raca}` : animal.especie;
    campo('tutor').textContent = animal.tutor_nome;
    campo('sexo').textContent = NOMES_SEXO[animal.sexo] ?? '—';
    campo('idade').textContent = calcularIdade(animal.data_nascimento);
    campo('peso').textContent = formatarPeso(animal.peso_kg);
    campo('consultas').textContent = animal.total_consultas;
    campo('consultas').href = `consultas.html?animal=${animal.id}`;
    campo('consultas').setAttribute('aria-label', `Ver o histórico de consultas de ${animal.nome}`);

    if (animal.total_consultas > 0) {
        linha.querySelector('[data-acao="excluir"]').remove();
    }

    return linha;
}

async function carregarAnimais() {
    esconderAviso(aviso);

    try {
        const resposta = await apiGet('animais', {
            busca: campoBusca.value.trim(),
            especie: filtroEspecie.value,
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
    await carregarAnimais();
    mostrarAviso(aviso, mensagem, 'sucesso');
}

async function preencherTutores(animal = null) {
    const resposta = await apiGet('tutores');
    const opcoes = resposta.dados.map((tutor) => new Option(tutor.nome, tutor.id));
    const selectTutor = formAnimal.elements.tutor_id;

    if (animal && !resposta.dados.some((tutor) => tutor.id === animal.tutor_id)) {
        opcoes.push(new Option(`${animal.tutor_nome} (inativo)`, animal.tutor_id));
    }

    selectTutor.replaceChildren(new Option('Selecione o tutor', ''), ...opcoes);
}

async function abrirCadastro() {
    try {
        await preencherTutores();
    } catch (erro) {
        mostrarAviso(aviso, erro.message);
        return;
    }

    idEmEdicao = null;
    formAnimal.reset();
    formAnimal.elements.data_nascimento.max = dataDeHoje();
    tituloJanela.textContent = 'Cadastrar animal';
    grupoStatus.hidden = true;
    esconderAviso(avisoJanela);
    janela.showModal();
}

async function abrirEdicao(id) {
    try {
        const resposta = await apiGet('animais', { id });
        const animal = resposta.dados;
        const campos = formAnimal.elements;

        await preencherTutores(animal);

        idEmEdicao = animal.id;
        campos.tutor_id.value = animal.tutor_id;
        campos.nome.value = animal.nome;
        campos.especie.value = animal.especie;
        campos.raca.value = animal.raca ?? '';
        campos.sexo.value = animal.sexo ?? '';
        campos.data_nascimento.value = animal.data_nascimento ?? '';
        campos.data_nascimento.max = dataDeHoje();
        campos.peso_kg.value = animal.peso_kg ?? '';
        campos.status.value = animal.status;

        tituloJanela.textContent = 'Editar animal';
        grupoStatus.hidden = false;
        esconderAviso(avisoJanela);
        janela.showModal();
    } catch (erro) {
        mostrarAviso(aviso, erro.message);
    }
}

async function salvarAnimal(evento) {
    evento.preventDefault();

    if (!formAnimal.reportValidity()) {
        return;
    }

    const dados = Object.fromEntries(new FormData(formAnimal));
    const acao = idEmEdicao === null ? 'inserir' : 'atualizar';

    botaoSalvar.disabled = true;

    try {
        const resposta = await apiPost('animais', { acao, id: idEmEdicao, ...dados });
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

    if (!confirm(`Excluir o animal ${nome}? Esta ação não pode ser desfeita.`)) {
        return;
    }

    try {
        const resposta = await apiPost('animais', { acao: 'excluir', id });
        await concluirOperacao(resposta.mensagem);
    } catch (erro) {
        mostrarAviso(aviso, erro.message);
    }
}

campoBusca.addEventListener('input', () => {
    clearTimeout(esperaBusca);
    esperaBusca = setTimeout(carregarAnimais, 300);
});

filtroEspecie.addEventListener('change', carregarAnimais);
caixaInativos.addEventListener('change', carregarAnimais);

formFiltros.addEventListener('submit', (evento) => {
    evento.preventDefault();
    carregarAnimais();
});

botaoNovo.addEventListener('click', abrirCadastro);
botaoCancelar.addEventListener('click', () => janela.close());
formAnimal.addEventListener('submit', salvarAnimal);
lista.addEventListener('click', executarAcaoDaLinha);

await exigirLogin();
carregarAnimais();
