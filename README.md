# Pokémon Pokedex - Arquitetura Fullstack Distribuída (Projeto 2)

Este repositório contém o desenvolvimento do **Projeto 2** da disciplina de Programação Web Fullstack. O objetivo deste projeto foi reestruturar a aplicação anterior de Pokémon (SPA React) em uma arquitetura de microsserviços distribuídos no back-end.

---

## 1. Arquitetura do Sistema

O sistema é dividido em cinco componentes executáveis que se comunicam de forma síncrona e assíncrona:

1.  **`frontend` (SPA React + MUI)**: Interface visual que se conecta ao `resource-service` por HTTP (com token JWT) e ao `notification-service` via WebSocket para atualizações em tempo real.
2.  **`auth-service` (Express.js na porta 5001)**: Microsserviço de autenticação. Realiza login de usuários, armazena credenciais criptografadas no banco SQLite local (`auth.sqlite`), emite e valida tokens JWT e gerencia o logout (revogação com blacklist).
3.  **`resource-service` (Express.js na porta 5002)**: Microsserviço de CRUD de Pokémon. Armazena os registros no banco SQLite local (`resource.sqlite`), protege rotas validando tokens JWT e o proprietário do registro, publica eventos de escrita no message-broker e implementa cache em memória (`node-cache`) no endpoint de listagem.
4.  **`notification-service` (Express.js + WebSocket na porta 5003)**: Microsserviço que gerencia conexões WebSocket ativas com o frontend. Ele consome os eventos do message-broker e retransmite aos navegadores.
5.  **`message-broker` (TCP Pub/Sub na porta 5005)**: Canal de comunicação assíncrona que emula o Redis Pub/Sub de forma nativa e autocontida no Node.js (sem dependências externas), permitindo rodar em qualquer máquina Windows sem necessidade de Docker ou Redis instalado localmente.

---

## 2. Tecnologias Utilizadas

*   **Frontend**: React.js, Vite, Material-UI (MUI), MUI Icons.
*   **Backend**: Node.js, Express.js, Sequelize (ORM), SQLite3 (SGBD baseado em arquivo), JSON Web Tokens (JWT), BcryptJS.
*   **Mensageria**: TCP Socket customizado no Node.js (Simulador de Redis Pub/Sub).
*   **Segurança**: Helmet (segurança de cabeçalhos), Compression (otimização de respostas), Express Rate Limit (antiforça bruta no login), Bcrypt (criptografia hash+salt) e sanitização de inputs contra XSS/Injeção.

---

## 3. Instruções para Execução

### Pré-requisitos
Certifique-se de possuir o **Node.js** instalado na máquina.

### Execução Automática (Recomendada)
Para iniciar todos os microsserviços e o frontend concorrentemente em uma única janela de terminal, execute o seguinte comando na raiz do projeto:

```bash
npm start
```

*Este comando utilizará a biblioteca `concurrently` para subir os 5 processos de forma simultânea com saídas coloridas e identificadas no terminal.*

---

### Execução Individual (Manual)
Caso prefira rodar cada serviço em um terminal diferente, execute:

1.  **Fila de Mensagens (Broker)**:
    ```bash
    npm start --prefix message-broker
    ```
2.  **Serviço de Autenticação**:
    ```bash
    npm start --prefix auth-service
    ```
3.  **Serviço de Recursos (CRUD)**:
    ```bash
    npm start --prefix resource-service
    ```
4.  **Serviço de Notificação (WebSocket)**:
    ```bash
    npm start --prefix notification-service
    ```
5.  **Frontend (React)**:
    ```bash
    npm run dev --prefix frontend
    ```

---

## 4. Credenciais de Teste (Seeders)

Os bancos de dados SQLite são gerados automaticamente nas pastas dos respectivos serviços e já vêm pré-populados com usuários e Pokémons de teste para demonstração:

| Usuário | Senha | Descrição |
| :--- | :--- | :--- |
| `trainer1` | `trainer123` | Treinador com 3 Pokémon cadastrados (Bulbasaur, Venusaur e Pikachu) |
| `trainer2` | `trainer123` | Treinador com 1 Pokémon cadastrado (Ivysaur) |
| `admin` | `admin123` | Administrador (banco sem Pokémon inicial cadastrado) |

---

## 5. Como Validar os Requisitos da Entrega

### Notificação em Tempo Real (RF6)
1. Abra dois navegadores diferentes ou um navegador em aba normal e outro em aba anônima.
2. Acesse a URL do frontend em ambos (geralmente `http://localhost:5173`).
3. Faça login no Navegador A como `trainer1` e no Navegador B como `trainer2`.
4. No Navegador A, clique em **CADASTRAR NOVO POKÉMON** e crie um registro (ex: "Charmander").
5. Verifique que o novo Pokémon aparece instantaneamente no Navegador B (na listagem da base de dados local) **sem recarregar a página**.
6. No Navegador A, clique no Pokémon "Charmander" (que você criou) e clique em **EDITAR**. Altere seu ataque ou nome. Veja a alteração refletir instantaneamente no Navegador B.

### Restrição de Acesso e Propriedade (RF4, RF5, Não-Funcionais)
1. No Navegador B (`trainer2`), clique no Pokémon "Charmander" (criado por `trainer1`).
2. Verifique que os botões **EDITAR** e **EXCLUIR** **não aparecem** na tela do LCD cinza, já que o registro não pertence a `trainer2`.
3. Se você fizer login com `trainer1` no Navegador B e tentar excluir um Pokémon criado por ele (ex: "Pikachu"), o frontend solicitará uma **confirmação em modal**. Ao confirmar, o Pokémon será removido e sumirá reativamente de todos os navegadores abertos.
4. Caso ocorra qualquer tentativa de chamada direta maliciosa via API HTTP (`PUT` ou `DELETE` no `resource-service`) por um usuário não proprietário, o servidor responderá estritamente com **HTTP 403 Forbidden**.
