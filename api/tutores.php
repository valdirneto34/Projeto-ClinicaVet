<?php

require_once __DIR__ . '/util.php';
require_once __DIR__ . '/../dao/TutorDAO.php';

function validarTutor(array $corpo): array
{
    $nome     = campoTexto($corpo, 'nome');
    $telefone = campoTexto($corpo, 'telefone');
    $cpf      = preg_replace('/\D/', '', campoTexto($corpo, 'cpf'));
    $email    = campoTexto($corpo, 'email');
    $endereco = campoTexto($corpo, 'endereco');

    if ($nome === '' || !tamanhoValido($nome, 120)) {
        erro(400, 'Informe o nome do tutor (até 120 caracteres).');
    }

    $digitosTelefone = strlen(preg_replace('/\D/', '', $telefone));

    if ($digitosTelefone < 10 || $digitosTelefone > 11 || !tamanhoValido($telefone, 20)) {
        erro(400, 'Informe o telefone com DDD, no formato (00) 00000-0000 ou (00) 0000-0000.');
    }

    if ($cpf !== '' && strlen($cpf) !== 11) {
        erro(400, 'O CPF deve ter 11 dígitos.');
    }

    if ($email !== '' && (!tamanhoValido($email, 120) || filter_var($email, FILTER_VALIDATE_EMAIL) === false)) {
        erro(400, 'Informe um e-mail válido (até 120 caracteres).');
    }

    if (!tamanhoValido($endereco, 200)) {
        erro(400, 'O endereço pode ter até 200 caracteres.');
    }

    return [
        'nome'     => $nome,
        'telefone' => $telefone,
        'cpf'      => $cpf === '' ? null : $cpf,
        'email'    => $email === '' ? null : $email,
        'endereco' => $endereco === '' ? null : $endereco,
    ];
}

try {
    $dao = new TutorDAO();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            $id = lerId($_GET['id']);
            $tutor = $id === null ? null : $dao->buscarPorId($id);

            if ($tutor === null) {
                erro(404, 'Tutor não encontrado.');
            }

            sucesso($tutor);
        }

        $busca = campoTexto($_GET, 'busca');
        $incluirInativos = campoTexto($_GET, 'inativos') === '1';

        sucesso($dao->listar($busca, $incluirInativos));
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        erro(405, 'Método não permitido.');
    }

    $corpo = lerCorpoJson();
    $acao = campoTexto($corpo, 'acao');

    if (!in_array($acao, ['inserir', 'atualizar', 'inativar', 'reativar', 'excluir'], true)) {
        erro(400, 'Ação inválida.');
    }

    if ($acao === 'inserir') {
        $novoId = $dao->inserir(validarTutor($corpo));
        sucesso(['id' => $novoId], 'Tutor cadastrado com sucesso.', 201);
    }

    $id = lerId($corpo['id'] ?? null);
    $tutor = $id === null ? null : $dao->buscarPorId($id);

    if ($tutor === null) {
        erro(404, 'Tutor não encontrado.');
    }

    if ($acao === 'atualizar') {
        $dao->atualizar($id, validarTutor($corpo));
        sucesso(null, 'Tutor atualizado com sucesso.');
    }

    if ($acao === 'inativar' || $acao === 'reativar') {
        $dao->definirAtivo($id, $acao === 'reativar');
        sucesso(null, $acao === 'reativar' ? 'Tutor reativado com sucesso.' : 'Tutor inativado com sucesso.');
    }

    if ($acao === 'excluir') {
        $totalAnimais = $dao->contarAnimais($id);

        if ($totalAnimais > 0) {
            erro(409, "Este tutor possui $totalAnimais animal(is) cadastrado(s) e não pode ser excluído. Use a opção inativar.");
        }

        $dao->excluir($id);
        sucesso(null, 'Tutor excluído com sucesso.');
    }
} catch (PDOException $e) {
    $codigo = (int) ($e->errorInfo[1] ?? 0);

    if ($codigo === 1062) {
        erro(409, 'Já existe um tutor com este CPF.');
    }

    if ($codigo === 1451) {
        erro(409, 'Este tutor possui registros vinculados e não pode ser excluído.');
    }

    error_log($e->getMessage());
    erro(500, 'Erro interno no servidor.');
} catch (Throwable $e) {
    error_log($e->getMessage());
    erro(500, 'Erro interno no servidor.');
}
