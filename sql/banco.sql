-- =============================================================
-- Clínica Veterinária: banco de dados MySQL
-- Compatível com MySQL 8 e MariaDB 10.x
-- =============================================================

SET NAMES utf8mb4;

-- -------------------------------------------------------------
-- Remoção das tabelas existentes (filhas antes das mães)
-- -------------------------------------------------------------
DROP TABLE IF EXISTS consultas;
DROP TABLE IF EXISTS animais;
DROP TABLE IF EXISTS tutores;

-- -------------------------------------------------------------
-- Tabelas
-- -------------------------------------------------------------

CREATE TABLE tutores (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome          VARCHAR(120) NOT NULL,
    cpf           CHAR(11)     NULL,                    -- somente dígitos
    telefone      VARCHAR(20)  NOT NULL,
    email         VARCHAR(120) NULL,
    endereco      VARCHAR(200) NULL,
    ativo         TINYINT(1)   NOT NULL DEFAULT 1,      -- exclusão lógica: 1 = ativo, 0 = inativo
    criado_em     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_tutores_cpf (cpf),
    KEY idx_tutores_nome (nome)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE animais (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    tutor_id        INT UNSIGNED NOT NULL,
    nome            VARCHAR(80)  NOT NULL,
    especie         VARCHAR(30)  NOT NULL,              -- Cachorro, Gato, Ave, Roedor, Réptil, Outro
    raca            VARCHAR(60)  NULL,
    sexo            ENUM('M','F') NULL,
    data_nascimento DATE         NULL,
    peso_kg         DECIMAL(5,2) NULL,
    status          ENUM('ativo','inativo','falecido') NOT NULL DEFAULT 'ativo',  -- exclusão lógica
    criado_em       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_animais_tutor (tutor_id),
    KEY idx_animais_nome (nome)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE consultas (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    animal_id     INT UNSIGNED NOT NULL,
    data_hora     DATETIME     NOT NULL,
    motivo        VARCHAR(200) NOT NULL,
    diagnostico   TEXT         NULL,
    tratamento    TEXT         NULL,
    vet_uid       VARCHAR(128) NULL,                    -- uid do usuário no Firebase Authentication
    vet_nome      VARCHAR(120) NULL,                    -- nome do veterinário no momento da consulta
    status        ENUM('agendada','realizada','cancelada') NOT NULL DEFAULT 'agendada',
    criado_em     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_consultas_animal (animal_id),
    KEY idx_consultas_data (data_hora)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- Chaves estrangeiras
-- RESTRICT impede a exclusão de registros que possuem dependentes.
-- -------------------------------------------------------------
ALTER TABLE animais
    ADD CONSTRAINT fk_animais_tutor
    FOREIGN KEY (tutor_id) REFERENCES tutores (id)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE consultas
    ADD CONSTRAINT fk_consultas_animal
    FOREIGN KEY (animal_id) REFERENCES animais (id)
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- -------------------------------------------------------------
-- Dados de exemplo (fictícios)
-- -------------------------------------------------------------
INSERT INTO tutores (id, nome, cpf, telefone, email, endereco) VALUES
(1, 'Maria Aparecida Lima', '11111111111', '(33) 98888-0001', 'maria.lima@example.com',    'Rua das Flores, 120 - Centro'),
(2, 'João Pedro Santos',    '22222222222', '(33) 98888-0002', 'joao.santos@example.com',   'Av. Brasil, 45 - Vila Nova'),
(3, 'Ana Clara Ferreira',   '33333333333', '(33) 98888-0003', 'ana.ferreira@example.com',  'Rua do Campo, 8 - Jardim'),
(4, 'Carlos Eduardo Rocha', '44444444444', '(33) 98888-0004', 'carlos.rocha@example.com',  'Rua Sete, 300 - Centro');

INSERT INTO animais (id, tutor_id, nome, especie, raca, sexo, data_nascimento, peso_kg, status) VALUES
(1, 1, 'Thor',   'Cachorro', 'SRD (vira-lata)', 'M', '2020-03-15', 18.40, 'ativo'),
(2, 1, 'Mel',    'Gato',     'Siamês',          'F', '2022-07-02',  4.10, 'ativo'),
(3, 2, 'Paçoca', 'Cachorro', 'Shih-tzu',        'F', '2021-11-20',  6.30, 'ativo'),
(4, 2, 'Kiwi',   'Ave',      'Calopsita',       'M', '2023-01-10',  0.09, 'ativo'),
(5, 3, 'Luna',   'Gato',     'SRD',             'F', '2024-02-28',  3.20, 'ativo'),
(6, 3, 'Rex',    'Cachorro', 'Pastor-alemão',   'M', '2012-05-05', 32.00, 'falecido');

INSERT INTO consultas (animal_id, data_hora, motivo, diagnostico, tratamento, status) VALUES
(6, '2026-10-05 11:00:00', 'Check-up geriátrico',      'Artrose leve nos quadris',  'Suplemento articular e caminhadas curtas', 'realizada'),
(1, '2026-11-20 10:00:00', 'Vacinação anual',          NULL,                        'Vacina aplicada. Retorno em 1 ano.',       'realizada'),
(2, '2026-11-28 15:30:00', 'Perda de apetite',         'Gengivite leve',            'Limpeza e anti-inflamatório por 5 dias',   'realizada'),
(5, '2026-12-03 08:30:00', 'Castração',                NULL,                        NULL,                                       'cancelada'),
(3, '2026-12-10 09:00:00', 'Coceira e queda de pelo',  NULL,                        NULL,                                       'agendada'),
(4, '2026-12-12 14:00:00', 'Corte de unhas e bico',    NULL,                        NULL,                                       'agendada');