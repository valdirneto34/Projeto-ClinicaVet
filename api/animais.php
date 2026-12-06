<?php

require_once __DIR__ . '/util.php';
require_once __DIR__ . '/../dao/AnimalDAO.php';
require_once __DIR__ . '/../dao/TutorDAO.php';

const ESPECIES = ['Cachorro', 'Gato', 'Ave', 'Roedor', 'Réptil', 'Outro'];
const SITUACOES = ['ativo', 'inativo', 'falecido'];

function dataNascimentoValida(string $texto): bool
{
    $data = DateTime::createFromFormat('!Y-m-d', $texto);

    return $data !== false && $data->format('Y-m-d') === $texto && $data <= new DateTime('today');
}

function validarAnimal(array $corpo): array
{
    $tutorId    = lerId($corpo['tutor_id'] ?? null);
    $nome       = campoTexto($corpo, 'nome');
    $especie    = campoTexto($corpo, 'especie');
    $raca       = campoTexto($corpo, 'raca');
    $sexo       = campoTexto($corpo, 'sexo');
    $nascimento = campoTexto($corpo, 'data_nascimento');
    $peso       = campoTexto($corpo, 'peso_kg');

    if ($tutorId === null) {
        erro(400, 'Selecione o tutor do animal.');
    }

    if ($nome === '' || !tamanhoValido($nome, 80)) {
        erro(400, 'Informe o nome do animal (até 80 caracteres).');
    }

    if (!in_array($especie, ESPECIES, true)) {
        erro(400, 'Selecione uma espécie válida.');
    }

    if (!tamanhoValido($raca, 60)) {
        erro(400, 'A raça pode ter até 60 caracteres.');
    }

    if ($sexo !== '' && !in_array($sexo, ['M', 'F'], true)) {
        erro(400, 'Selecione um sexo válido.');
    }

    if ($nascimento !== '' && !dataNascimentoValida($nascimento)) {
        erro(400, 'Informe uma data de nascimento válida, que não esteja no futuro.');
    }

    $pesoNumero = null;

    if ($peso !== '') {
        $pesoNumero = filter_var($peso, FILTER_VALIDATE_FLOAT);

        if ($pesoNumero === false || $pesoNumero <= 0 || $pesoNumero >= 1000) {
            erro(400, 'Informe um peso entre 0,01 e 999,99 kg.');
        }
    }

    return [
        'tutor_id'        => $tutorId,
        'nome'            => $nome,
        'especie'         => $especie,
        'raca'            => $raca === '' ? null : $raca,
        'sexo'            => $sexo === '' ? null : $sexo,
        'data_nascimento' => $nascimento === '' ? null : $nascimento,
        'peso_kg'         => $pesoNumero,
    ];
}

function verificarTutor(int $tutorId, ?int $tutorAtual = null): void
{
    $tutor = (new TutorDAO())->buscarPorId($tutorId);

    if ($tutor === null) {
        erro(404, 'Tutor não encontrado.');
    }

    if ($tutor['ativo'] !== 1 && $tutorId !== $tutorAtual) {
        erro(409, 'Este tutor está inativo. Reative o cadastro dele antes de vincular um animal.');
    }
}

try {
    $dao = new AnimalDAO();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            $id = lerId($_GET['id']);
            $animal = $id === null ? null : $dao->buscarPorId($id);

            if ($animal === null) {
                erro(404, 'Animal não encontrado.');
            }

            sucesso($animal);
        }

        $busca = campoTexto($_GET, 'busca');
        $especie = campoTexto($_GET, 'especie');
        $incluirInativos = campoTexto($_GET, 'inativos') === '1';

        sucesso($dao->listar($busca, $especie, $incluirInativos));
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        erro(405, 'Método não permitido.');
    }

    $corpo = lerCorpoJson();
    $acao = campoTexto($corpo, 'acao');

    if (!in_array($acao, ['inserir', 'atualizar', 'excluir'], true)) {
        erro(400, 'Ação inválida.');
    }

    if ($acao === 'inserir') {
        $dados = validarAnimal($corpo);
        verificarTutor($dados['tutor_id']);

        $novoId = $dao->inserir($dados);
        sucesso(['id' => $novoId], 'Animal cadastrado com sucesso.', 201);
    }

    $id = lerId($corpo['id'] ?? null);
    $animal = $id === null ? null : $dao->buscarPorId($id);

    if ($animal === null) {
        erro(404, 'Animal não encontrado.');
    }

    if ($acao === 'atualizar') {
        $dados = validarAnimal($corpo);
        $status = campoTexto($corpo, 'status');

        if (!in_array($status, SITUACOES, true)) {
            erro(400, 'Selecione uma situação válida.');
        }

        verificarTutor($dados['tutor_id'], $animal['tutor_id']);

        $dao->atualizar($id, $dados, $status);
        sucesso(null, 'Animal atualizado com sucesso.');
    }

    if ($acao === 'excluir') {
        $totalConsultas = $dao->contarConsultas($id);

        if ($totalConsultas > 0) {
            erro(409, "Este animal possui $totalConsultas consulta(s) registrada(s) e não pode ser excluído. Altere a situação dele para inativo ou falecido.");
        }

        $dao->excluir($id);
        sucesso(null, 'Animal excluído com sucesso.');
    }
} catch (PDOException $e) {
    $codigo = (int) ($e->errorInfo[1] ?? 0);

    if ($codigo === 1451) {
        erro(409, 'Este animal possui consultas vinculadas e não pode ser excluído.');
    }

    if ($codigo === 1452) {
        erro(404, 'Tutor não encontrado.');
    }

    error_log($e->getMessage());
    erro(500, 'Erro interno no servidor.');
} catch (Throwable $e) {
    error_log($e->getMessage());
    erro(500, 'Erro interno no servidor.');
}
