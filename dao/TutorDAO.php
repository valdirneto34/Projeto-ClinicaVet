<?php

require_once __DIR__ . '/Conexao.php';

class TutorDAO
{
    private PDO $pdo;

    public function __construct()
    {
        $this->pdo = Conexao::obter();
    }

    public function listar(string $busca = '', bool $incluirInativos = false): array
    {
        $sql = 'SELECT t.id, t.nome, t.cpf, t.telefone, t.email, t.endereco, t.ativo,
                       (SELECT COUNT(*) FROM animais a WHERE a.tutor_id = t.id) AS total_animais
                FROM tutores t WHERE (t.nome LIKE :nome OR t.cpf LIKE :cpf)';

        if (!$incluirInativos) {
            $sql .= ' AND t.ativo = 1';
        }

        $sql .= ' ORDER BY t.nome';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([
            ':nome' => '%' . $busca . '%',
            ':cpf'  => '%' . $busca . '%',
        ]);

        return $stmt->fetchAll();
    }

    public function buscarPorId(int $id): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM tutores WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $tutor = $stmt->fetch();

        return $tutor === false ? null : $tutor;
    }

    public function inserir(array $dados): int
    {
        $sql = 'INSERT INTO tutores (nome, cpf, telefone, email, endereco)
                VALUES (:nome, :cpf, :telefone, :email, :endereco)';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($this->parametros($dados));

        return (int) $this->pdo->lastInsertId();
    }

    public function atualizar(int $id, array $dados): void
    {
        $sql = 'UPDATE tutores
                SET nome = :nome, cpf = :cpf, telefone = :telefone, email = :email, endereco = :endereco
                WHERE id = :id';

        $parametros = $this->parametros($dados);
        $parametros[':id'] = $id;

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($parametros);
    }

    public function definirAtivo(int $id, bool $ativo): void
    {
        $stmt = $this->pdo->prepare('UPDATE tutores SET ativo = :ativo WHERE id = :id');
        $stmt->execute([
            ':ativo' => $ativo ? 1 : 0,
            ':id'    => $id,
        ]);
    }

    public function contarAnimais(int $id): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM animais WHERE tutor_id = :id');
        $stmt->execute([':id' => $id]);

        return (int) $stmt->fetchColumn();
    }

    public function excluir(int $id): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM tutores WHERE id = :id');
        $stmt->execute([':id' => $id]);
    }

    private function parametros(array $dados): array
    {
        return [
            ':nome'     => $dados['nome'],
            ':cpf'      => $dados['cpf'] ?? null,
            ':telefone' => $dados['telefone'],
            ':email'    => $dados['email'] ?? null,
            ':endereco' => $dados['endereco'] ?? null,
        ];
    }
}