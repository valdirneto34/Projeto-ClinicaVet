<?php

class Conexao
{
    private static ?PDO $pdo = null;

    public static function obter(): PDO
    {
        if (self::$pdo === null) {
            $config = require __DIR__ . '/../config/config.php';

            $dsn = "mysql:host={$config['db_host']};dbname={$config['db_nome']};charset=utf8mb4";

            self::$pdo = new PDO($dsn, $config['db_usuario'], $config['db_senha'], [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);
        }

        return self::$pdo;
    }
}