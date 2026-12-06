# 🐾 Clínica Vet

Sistema web de uma clínica veterinária para cadastrar tutores, animais e consultas, com login pela conta Google.

Atividade final da disciplina **Desenvolvimento Web 1**, do Bacharelado em Sistemas de Informação do IFMG Campus São João Evangelista. A aplicação integra dois bancos de dados com funções diferentes: o **Firebase**, acessado direto pelo JavaScript, e um **MySQL**, acessado pelo PHP com PDO. A comunicação entre a interface e o servidor usa AJAX (`fetch()`), sem recarregar a página.

---

## 📖 Como visualizar o projeto?

👉 **[clinicavet-valdir.infinityfree.io](https://clinicavet-valdir.infinityfree.io)**

1. Clique em **Entrar com Google** e escolha sua conta.
2. No primeiro acesso, complete o perfil: nome e função (Veterinário(a) ou Recepção). Veterinários informam também o CRMV.
3. Use as abas **Tutores**, **Animais** e **Consultas**.

> O sistema já vem com dados de exemplo fictícios. Todos os usuários compartilham os mesmos tutores, animais e consultas, como a equipe de uma única clínica.

---

## ✅ Requisitos funcionais

| Requisito | Como aparece no sistema |
|---|---|
| RF01 – Cadastro | Formulários de tutor, animal, consulta e perfil da equipe |
| RF02 – Consulta | Listagens de tutores, animais e consultas, e o histórico de consultas de cada animal |
| RF03 – Alteração e remoção | Edição de todos os cadastros; exclusão física quando não há vínculos e exclusão lógica (tutor inativo, animal inativo ou falecido, consulta cancelada) |
| RF04 – Autenticação | Login com Google pelo Firebase Authentication; todas as páginas exigem login e perfil completo |
| RF05 – Pesquisa e filtragem | Busca por nome, CPF, animal, tutor ou motivo; filtros de espécie, situação e período |

### Regras de negócio

- Todo animal pertence a um tutor, e toda consulta pertence a um animal.
- Tutor com animais e animal com consultas não podem ser excluídos. Nesses casos, o cadastro é inativado (ou o animal é marcado como falecido), e o histórico continua no banco.
- Um animal novo não pode ser vinculado a um tutor inativo, e uma consulta nova não pode ser registrada para um animal que não está ativo.
- Uma consulta marcada como realizada não pode ter data futura.
- O CPF não se repete entre tutores.

---

## 🗄️ Organização dos bancos de dados

### O que fica no Firebase

- **Firebase Authentication:** as contas de acesso, com login pelo Google.
- **Cloud Firestore**, coleção `usuarios`: um documento por pessoa da equipe, identificado pelo `uid` da conta Google, com nome, e-mail, função (`veterinario` ou `recepcao`) e CRMV.

### O que fica no MySQL

As tabelas `tutores`, `animais` e `consultas`, ligadas por chaves estrangeiras: um tutor tem vários animais, e um animal tem várias consultas. O script completo, com a estrutura e os dados de exemplo, está em [`sql/banco.sql`](sql/banco.sql).

### Por que dois bancos

- Os dados clínicos são **relacionais** e precisam de integridade: um animal não pode existir sem tutor, e uma consulta não pode apontar para um animal que não existe. Um banco relacional garante isso com chaves estrangeiras e `ON DELETE RESTRICT`.
- A identidade da equipe está ligada à **conta Google**. O Firebase cuida do login e guarda o perfil junto da conta, acessado direto pelo navegador e protegido pelas regras de segurança do Firestore.

### Como cada banco contribui

- **Firebase:** controla quem entra no sistema (nenhuma página abre sem login e sem perfil) e fornece a lista de veterinários da clínica.
- **MySQL:** guarda e consulta todos os cadastros clínicos, com as regras de negócio aplicadas pela API em PHP.
- **Integração:** ao registrar uma consulta, o veterinário responsável é escolhido entre os perfis do Firestore, e a consulta salva no MySQL guarda o `uid` e o nome desse veterinário (colunas `vet_uid` e `vet_nome`).

### Como acontece a comunicação

```
Navegador (HTML, CSS e JavaScript)
 ├── SDK do Firebase (CDN) ──► Firebase Authentication + Cloud Firestore
 └── fetch() com JSON ──► api/*.php ──► dao/*.php (PDO) ──► MySQL
```

1. O JavaScript fala com o Firebase diretamente pelo SDK (login, leitura e gravação de perfis), sem passar pelo PHP.
2. Para os cadastros clínicos, o JavaScript envia requisições AJAX com `fetch()` para `api/*.php`: **GET** para ler e **POST** com JSON para gravar, com um campo `acao` (`inserir`, `atualizar`, `excluir` etc.).
3. A API valida os dados, aplica as regras de negócio e chama as classes DAO, que executam o SQL com PDO e *prepared statements*.
4. A API responde em JSON (`{ "sucesso": true, "dados": ... }` ou `{ "sucesso": false, "erro": "..." }`), com o código HTTP adequado (200, 201, 400, 404, 409 ou 500), e o JavaScript atualiza a tela sem recarregar a página.

---

## 🚀 Tecnologias e Conceitos Aplicados

- **HTML5:** `<dialog>` nos formulários, `<template>` nas linhas das tabelas, atributos `data-*` e de acessibilidade (ARIA).
- **CSS3:** variáveis (`--cor-secao`), grid, flexbox e layout responsivo.
- **JavaScript:** módulos ES (`import`/`export`), `async`/`await`, `fetch()`, delegação de eventos e máscaras de CPF e telefone.
- **Firebase (SDK 12.11.0 via CDN):** Authentication com Google (`signInWithPopup`) e Cloud Firestore, configurados como na [documentação oficial](https://firebase.google.com/docs/web/alt-setup?hl=pt).
- **PHP 8:** API em JSON separada em camadas: `api/` recebe as requisições e `dao/` acessa os dados.
- **PDO + MySQL/MariaDB:** *prepared statements*, chaves estrangeiras e exclusão lógica.
- **Hospedagem:** InfinityFree (Apache + MySQL).

---

## 🔒 Segurança

- **SQL injection:** todo SQL com dado do usuário usa *prepared statements* do PDO.
- **XSS:** os dados do banco entram na página com `textContent`, nunca com `innerHTML`.
- **Validação em duas camadas:** no navegador, para orientar quem preenche, e na API, que é a validação que vale.
- **Credenciais:** `config/config.php` fica fora do Git, e a pasta `config` é bloqueada para acesso pela web com `.htaccess`.
- **Firestore:** as regras em [`firestore.rules`](firestore.rules) só permitem leitura a usuários logados e deixam cada pessoa alterar apenas o próprio perfil.
- **Erros:** a API nunca mostra ao usuário as mensagens internas do banco; o detalhe vai para o log do servidor.

### Limitações conhecidas

- A API em PHP não verifica o login do Firebase: o login protege a interface, mas uma chamada feita direto à API não é bloqueada.
- O sistema atende **uma única clínica**: todos os usuários compartilham os mesmos dados.

---

## 📂 Estrutura de Arquivos

```
├── index.html                Tela de login
├── perfil.html               Perfil da equipe (primeiro acesso e "Meu perfil")
├── tutores.html
├── animais.html
├── consultas.html
├── css/
│   └── estilo.css
├── js/
│   ├── firebase-config.js    Configuração do projeto Firebase
│   ├── firebase.js           Único módulo que fala com o Firebase
│   ├── sessao.js             Proteção das páginas (exige login e perfil)
│   ├── api.js                Funções fetch() para a API em PHP
│   ├── avisos.js             Mensagens de sucesso e de erro das páginas
│   ├── login.js
│   ├── perfil.js
│   ├── tutores.js
│   ├── animais.js
│   └── consultas.js
├── api/                      Recebe as requisições e responde em JSON
│   ├── util.php
│   ├── tutores.php
│   ├── animais.php
│   └── consultas.php
├── dao/                      Acesso ao MySQL com PDO
│   ├── Conexao.php
│   ├── TutorDAO.php
│   ├── AnimalDAO.php
│   └── ConsultaDAO.php
├── config/
│   ├── config.exemplo.php    Modelo das credenciais do banco
│   └── .htaccess             Bloqueia o acesso à pasta pela web
├── sql/
│   └── banco.sql             Estrutura do banco e dados de exemplo
├── favicon.ico               Ícone do site (os navegadores procuram este nome na raiz)
├── img/
│   ├── favicon.svg           Ícone em vetor
│   └── apple-touch-icon.png  Ícone para a tela inicial do celular
├── firestore.rules           Regras de segurança do Firestore
└── .htaccess                 Cabeçalhos de cache do site
```

---

## 🛠️ Como rodar localmente?

Pré-requisito: [XAMPP](https://www.apachefriends.org/) (Apache, PHP 8 e MySQL/MariaDB).

1. Clone o repositório dentro da pasta `htdocs` do XAMPP:

```bash
git clone https://github.com/valdirneto34/Projeto-ClinicaVet.git clinica-vet
```

2. No phpMyAdmin, crie o banco `clinica_vet` com o agrupamento `utf8mb4_unicode_ci` e importe o arquivo `sql/banco.sql`.
3. Copie `config/config.exemplo.php` para `config/config.php` e preencha os dados do banco. No XAMPP, os valores padrão são `localhost`, `clinica_vet`, `root` e senha vazia.
4. Inicie o Apache e o MySQL e abra `http://localhost/clinica-vet/`.

O arquivo `js/firebase-config.js` já aponta para o projeto Firebase deste sistema, que aceita login em `localhost`. Para usar um projeto Firebase próprio, crie um app web, ative o login com Google em Authentication, crie o Firestore, publique as regras de `firestore.rules` e troque os valores de `js/firebase-config.js`.

---

## 📸 Screenshots do Projeto

### 🔐 Login

![Tela de login](docs/login.png)

### 🧑 Tutores

![Lista de tutores](docs/tutores.png)

### 🐶 Animais

![Lista de animais](docs/animais.png)

### 📅 Consultas

![Lista de consultas](docs/consultas.png)
