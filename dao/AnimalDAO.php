<?php

require_once __DIR__ . '/Conexao.php';

class AnimalDAO
{
    private PDO $pdo;

    public function __construct()
    {
        $this->pdo = Conexao::obter();
    }

    public function listar(string $busca = '', string $especie = '', bool $incluirInativos = false): array
    {
        $condicoes = [];
        $parametros = [];

        if ($busca !== '') {
            $condicoes[] = '(a.nome LIKE :busca_animal OR t.nome LIKE :busca_tutor)';
            $parametros[':busca_animal'] = '%' . $busca . '%';
            $parametros[':busca_tutor'] = '%' . $busca . '%';
        }

        if ($especie !== '') {
            $condicoes[] = 'a.especie = :especie';
            $parametros[':especie'] = $especie;
        }

        if (!$incluirInativos) {
            $condicoes[] = "a.status = 'ativo'";
        }

        $sql = 'SELECT a.id, a.nome, a.especie, a.raca, a.sexo, a.data_nascimento, a.peso_kg, a.status,
                       a.tutor_id, t.nome AS tutor_nome,
                       (SELECT COUNT(*) FROM consultas c WHERE c.animal_id = a.id) AS total_consultas
                FROM animais a
                JOIN tutores t ON t.id = a.tutor_id';

        if ($condicoes !== []) {
            $sql .= ' WHERE ' . implode(' AND ', $condicoes);
        }

        $sql .= ' ORDER BY a.nome';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($parametros);

        return $stmt->fetchAll();
    }

    public function buscarPorId(int $id): ?array
    {
        $sql = 'SELECT a.*, t.nome AS tutor_nome, t.ativo AS tutor_ativo
                FROM animais a
                JOIN tutores t ON t.id = a.tutor_id
                WHERE a.id = :id';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        $animal = $stmt->fetch();

        return $animal === false ? null : $animal;
    }

    public function inserir(array $dados): int
    {
        $sql = 'INSERT INTO animais (tutor_id, nome, especie, raca, sexo, data_nascimento, peso_kg)
                VALUES (:tutor_id, :nome, :especie, :raca, :sexo, :data_nascimento, :peso_kg)';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($this->parametros($dados));

        return (int) $this->pdo->lastInsertId();
    }

    public function atualizar(int $id, array $dados, string $status): void
    {
        $sql = 'UPDATE animais
                SET tutor_id = :tutor_id, nome = :nome, especie = :especie, raca = :raca, sexo = :sexo,
                    data_nascimento = :data_nascimento, peso_kg = :peso_kg, status = :status
                WHERE id = :id';

        $parametros = $this->parametros($dados);
        $parametros[':status'] = $status;
        $parametros[':id'] = $id;

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($parametros);
    }

    public function contarConsultas(int $id): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM consultas WHERE animal_id = :id');
        $stmt->execute([':id' => $id]);

        return (int) $stmt->fetchColumn();
    }

    public function excluir(int $id): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM animais WHERE id = :id');
        $stmt->execute([':id' => $id]);
    }

    private function parametros(array $dados): array
    {
        return [
            ':tutor_id'        => $dados['tutor_id'],
            ':nome'            => $dados['nome'],
            ':especie'         => $dados['especie'],
            ':raca'            => $dados['raca'] ?? null,
            ':sexo'            => $dados['sexo'] ?? null,
            ':data_nascimento' => $dados['data_nascimento'] ?? null,
            ':peso_kg'         => $dados['peso_kg'] ?? null,
        ];
    }
}
