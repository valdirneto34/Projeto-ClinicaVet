<?php

require_once __DIR__ . '/Conexao.php';

class ConsultaDAO
{
    private PDO $pdo;

    public function __construct()
    {
        $this->pdo = Conexao::obter();
    }

    public function listar(
        string $busca = '',
        string $status = '',
        string $dataInicio = '',
        string $dataFim = '',
        ?int $animalId = null
    ): array
    {
        $condicoes = [];
        $parametros = [];

        if ($busca !== '') {
            $condicoes[] = '(a.nome LIKE :busca_animal OR t.nome LIKE :busca_tutor OR c.motivo LIKE :busca_motivo)';
            $parametros[':busca_animal'] = '%' . $busca . '%';
            $parametros[':busca_tutor'] = '%' . $busca . '%';
            $parametros[':busca_motivo'] = '%' . $busca . '%';
        }

        if ($status !== '') {
            $condicoes[] = 'c.status = :status';
            $parametros[':status'] = $status;
        }

        if ($dataInicio !== '') {
            $condicoes[] = 'c.data_hora >= :inicio';
            $parametros[':inicio'] = $dataInicio . ' 00:00:00';
        }

        if ($dataFim !== '') {
            $condicoes[] = 'c.data_hora <= :fim';
            $parametros[':fim'] = $dataFim . ' 23:59:59';
        }

        if ($animalId !== null) {
            $condicoes[] = 'c.animal_id = :animal_id';
            $parametros[':animal_id'] = $animalId;
        }

        $sql = 'SELECT c.id, c.animal_id, c.data_hora, c.motivo, c.status, c.vet_nome,
                       a.nome AS animal_nome, a.especie AS animal_especie, t.nome AS tutor_nome
                FROM consultas c
                JOIN animais a ON a.id = c.animal_id
                JOIN tutores t ON t.id = a.tutor_id';

        if ($condicoes !== []) {
            $sql .= ' WHERE ' . implode(' AND ', $condicoes);
        }

        $sql .= ' ORDER BY c.data_hora DESC';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($parametros);

        return $stmt->fetchAll();
    }

    public function buscarPorId(int $id): ?array
    {
        $sql = 'SELECT c.*, a.nome AS animal_nome, a.status AS animal_status, t.nome AS tutor_nome
                FROM consultas c
                JOIN animais a ON a.id = c.animal_id
                JOIN tutores t ON t.id = a.tutor_id
                WHERE c.id = :id';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        $consulta = $stmt->fetch();

        return $consulta === false ? null : $consulta;
    }

    public function inserir(array $dados): int
    {
        $sql = 'INSERT INTO consultas (animal_id, data_hora, motivo, diagnostico, tratamento, status, vet_uid, vet_nome)
                VALUES (:animal_id, :data_hora, :motivo, :diagnostico, :tratamento, :status, :vet_uid, :vet_nome)';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($this->parametros($dados));

        return (int) $this->pdo->lastInsertId();
    }

    public function atualizar(int $id, array $dados): void
    {
        $sql = 'UPDATE consultas
                SET animal_id = :animal_id, data_hora = :data_hora, motivo = :motivo,
                    diagnostico = :diagnostico, tratamento = :tratamento, status = :status,
                    vet_uid = :vet_uid, vet_nome = :vet_nome
                WHERE id = :id';

        $parametros = $this->parametros($dados);
        $parametros[':id'] = $id;

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($parametros);
    }

    public function excluir(int $id): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM consultas WHERE id = :id');
        $stmt->execute([':id' => $id]);
    }

    private function parametros(array $dados): array
    {
        return [
            ':animal_id'   => $dados['animal_id'],
            ':data_hora'   => $dados['data_hora'],
            ':motivo'      => $dados['motivo'],
            ':diagnostico' => $dados['diagnostico'] ?? null,
            ':tratamento'  => $dados['tratamento'] ?? null,
            ':status'      => $dados['status'],
            ':vet_uid'     => $dados['vet_uid'] ?? null,
            ':vet_nome'    => $dados['vet_nome'] ?? null,
        ];
    }
}
