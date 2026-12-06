<?php

require_once __DIR__ . '/util.php';
require_once __DIR__ . '/../dao/ConsultaDAO.php';
require_once __DIR__ . '/../dao/AnimalDAO.php';

const SITUACOES_CONSULTA = ['agendada', 'realizada', 'cancelada'];

function converterDataHora(string $texto): ?string
{
    $data = DateTime::createFromFormat('!Y-m-d\TH:i', $texto);

    if ($data === false || $data->format('Y-m-d\TH:i') !== $texto) {
        return null;
    }

    return $data->format('Y-m-d H:i:s');
}

function dataFiltroValida(string $texto): bool
{
    $data = DateTime::createFromFormat('!Y-m-d', $texto);

    return $data !== false && $data->format('Y-m-d') === $texto;
}

function validarConsulta(array $corpo): array
{
    $animalId    = lerId($corpo['animal_id'] ?? null);
    $dataHora    = converterDataHora(campoTexto($corpo, 'data_hora'));
    $motivo      = campoTexto($corpo, 'motivo');
    $diagnostico = campoTexto($corpo, 'diagnostico');
    $tratamento  = campoTexto($corpo, 'tratamento');
    $status      = campoTexto($corpo, 'status');
    $vetUid      = campoTexto($corpo, 'vet_uid');
    $vetNome     = campoTexto($corpo, 'vet_nome');

    if ($animalId === null) {
        erro(400, 'Selecione o animal da consulta.');
    }

    if ($dataHora === null) {
        erro(400, 'Informe a data e a hora da consulta.');
    }

    if ($motivo === '' || !tamanhoValido($motivo, 200)) {
        erro(400, 'Informe o motivo da consulta (até 200 caracteres).');
    }

    if (!tamanhoValido($diagnostico, 5000) || !tamanhoValido($tratamento, 5000)) {
        erro(400, 'Diagnóstico e tratamento podem ter até 5000 caracteres cada.');
    }

    if (!in_array($status, SITUACOES_CONSULTA, true)) {
        erro(400, 'Selecione uma situação válida.');
    }

    if (($vetUid === '') !== ($vetNome === '') || !tamanhoValido($vetUid, 128) || !tamanhoValido($vetNome, 120)) {
        erro(400, 'Veterinário responsável inválido.');
    }

    if ($status === 'realizada' && $dataHora > date('Y-m-d H:i:s')) {
        erro(400, 'Uma consulta com data futura não pode estar marcada como realizada.');
    }

    return [
        'animal_id'   => $animalId,
        'data_hora'   => $dataHora,
        'motivo'      => $motivo,
        'diagnostico' => $diagnostico === '' ? null : $diagnostico,
        'tratamento'  => $tratamento === '' ? null : $tratamento,
        'status'      => $status,
        'vet_uid'     => $vetUid === '' ? null : $vetUid,
        'vet_nome'    => $vetNome === '' ? null : $vetNome,
    ];
}

function verificarAnimal(int $animalId, ?int $animalAtual = null): void
{
    $animal = (new AnimalDAO())->buscarPorId($animalId);

    if ($animal === null) {
        erro(404, 'Animal não encontrado.');
    }

    if ($animal['status'] !== 'ativo' && $animalId !== $animalAtual) {
        erro(409, 'Este animal não está ativo. Altere a situação dele antes de registrar uma consulta.');
    }
}

try {
    $dao = new ConsultaDAO();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            $id = lerId($_GET['id']);
            $consulta = $id === null ? null : $dao->buscarPorId($id);

            if ($consulta === null) {
                erro(404, 'Consulta não encontrada.');
            }

            sucesso($consulta);
        }

        $busca = campoTexto($_GET, 'busca');
        $status = campoTexto($_GET, 'status');
        $dataInicio = campoTexto($_GET, 'inicio');
        $dataFim = campoTexto($_GET, 'fim');
        $animalId = null;

        if (isset($_GET['animal'])) {
            $animalId = lerId($_GET['animal']);

            if ($animalId === null) {
                erro(400, 'Animal inválido no filtro.');
            }
        }

        if ($status !== '' && !in_array($status, SITUACOES_CONSULTA, true)) {
            erro(400, 'Situação inválida no filtro.');
        }

        if (($dataInicio !== '' && !dataFiltroValida($dataInicio)) || ($dataFim !== '' && !dataFiltroValida($dataFim))) {
            erro(400, 'Data inválida no filtro.');
        }

        sucesso($dao->listar($busca, $status, $dataInicio, $dataFim, $animalId));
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
        $dados = validarConsulta($corpo);
        verificarAnimal($dados['animal_id']);

        $novoId = $dao->inserir($dados);
        sucesso(['id' => $novoId], 'Consulta registrada com sucesso.', 201);
    }

    $id = lerId($corpo['id'] ?? null);
    $consulta = $id === null ? null : $dao->buscarPorId($id);

    if ($consulta === null) {
        erro(404, 'Consulta não encontrada.');
    }

    if ($acao === 'atualizar') {
        $dados = validarConsulta($corpo);
        verificarAnimal($dados['animal_id'], $consulta['animal_id']);

        $dao->atualizar($id, $dados);
        sucesso(null, 'Consulta atualizada com sucesso.');
    }

    if ($acao === 'excluir') {
        $dao->excluir($id);
        sucesso(null, 'Consulta excluída com sucesso.');
    }
} catch (PDOException $e) {
    $codigo = (int) ($e->errorInfo[1] ?? 0);

    if ($codigo === 1452) {
        erro(404, 'Animal não encontrado.');
    }

    error_log($e->getMessage());
    erro(500, 'Erro interno no servidor.');
} catch (Throwable $e) {
    error_log($e->getMessage());
    erro(500, 'Erro interno no servidor.');
}
