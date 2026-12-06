<?php

date_default_timezone_set('America/Sao_Paulo');

function responder(int $status, array $corpo): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($corpo, JSON_UNESCAPED_UNICODE);
    exit;
}

function sucesso($dados = null, string $mensagem = '', int $status = 200): void
{
    responder($status, [
        'sucesso'  => true,
        'mensagem' => $mensagem,
        'dados'    => $dados,
    ]);
}

function erro(int $status, string $mensagem): void
{
    responder($status, [
        'sucesso' => false,
        'erro'    => $mensagem,
    ]);
}

function lerCorpoJson(): array
{
    $corpo = json_decode(file_get_contents('php://input'), true);

    return is_array($corpo) ? $corpo : [];
}

function campoTexto(array $origem, string $campo): string
{
    $valor = $origem[$campo] ?? '';

    return is_scalar($valor) ? trim((string) $valor) : '';
}

function lerId($valor): ?int
{
    $id = filter_var($valor, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

    return $id === false ? null : $id;
}

function tamanhoValido(string $texto, int $maximo): bool
{
    return preg_match('/^.{0,' . $maximo . '}$/su', $texto) === 1;
}