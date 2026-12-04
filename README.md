# EloLink API

API REST da plataforma EloLink para conectar startups e investidores. A API usa Node.js, Express, JWT e Supabase (PostgreSQL).

## Arquitetura

```text
Frontend / cliente
        |
        | HTTP + JSON (JWT nas rotas protegidas)
        v
Express (src/server.js)
  ├── Rotas (src/routes/)
  ├── Autenticacao e autorizacao (src/middlewares/)
  ├── Regras de negocio (src/controllers/)
  └── Cliente Supabase (src/config/supabase.js)
        |
        v
Supabase / PostgreSQL
```

- `src/server.js` configura Express, CORS, JSON, Swagger e os prefixos das rotas.
- `src/routes/` declara os endpoints e os middlewares de acesso.
- `src/controllers/` valida entradas e implementa as operacoes da API.
- `src/middlewares/authMiddleware.js` valida JWT e restringe algumas operacoes por tipo de usuario ou propriedade do registro.
- `src/config/supabase.js` conecta ao Supabase usando uma chave privilegiada, apenas no servidor.
- `src/docs/swagger.js` e as anotacoes nas rotas geram a documentacao OpenAPI servida em `/doc`.
- `migrations/` contem alteracoes incrementais do banco; `seeds/` contem dados ficticios para desenvolvimento.

O frontend deve chamar a API, nao conectar diretamente ao Supabase. Nunca exponha `SUPABASE_SECRET_KEY` no frontend ou em arquivos versionados.

## API

Swagger: `GET /doc`. A documentacao OpenAPI descreve os endpoints anotados, seus parametros, autenticacao e formatos de requisicao. Ela nao infere automaticamente toda a arquitetura ou o schema do PostgreSQL; o modelo de dados esta resumido nesta pagina.

As rotas que exigem autenticacao recebem `Authorization: Bearer <JWT>`. O token e emitido no login/cadastro e tem validade de sete dias. Rotas publicas nao precisam desse cabecalho.

| Prefixo | Operacoes |
| --- | --- |
| `/api/auth` | `POST /register`, `POST /login`, `GET /me`, `PATCH /me` |
| `/api/dashboard` | `GET /` — indicadores gerais; aceita usuario autenticado opcionalmente |
| `/api/startups` | `GET /`, `GET /:id`, `POST /`, `DELETE /:id` |
| `/api/investidores` | `GET /`, `POST /`, `DELETE /:id` |
| `/api/matchmaking` | `GET /recomendacoes`, `POST /interesse`, `GET /matches` |
| `/api/conversas` | `GET /threads`, `GET /`, `POST /mensagem` |
| `/api/posts` | `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| `/api/buscas` | `GET /` — busca geral |
| `/api/eventos` | `GET /`, `POST /`, `POST /:id/participacao`, `DELETE /:id/participacao`, `DELETE /:id` |
| `/api/plano-negocio` | `POST /`, `GET /:startup_id` |
| `/api/avaliacoes-beta` | `POST /`, `GET /` |
| `/api/lgpd` | `POST /consentimento`, `GET /consentimento` |
| `/api/usuarios` | `DELETE /:id` |

As operacoes de escrita de posts exigem JWT. Cada usuario pode editar ou remover os proprios posts; usuarios `admin` podem administrar todos. Eventos e avaliacoes administrativas tambem possuem restricoes de tipo. Consulte o Swagger e as rotas para os detalhes de cada payload e resposta.

### Posts

`POST /api/posts` recebe `conteudo` (obrigatorio, 1–5000 caracteres), `titulo` (opcional, ate 150 caracteres) e `imagem_url` (opcional, URL HTTP ou HTTPS). Os posts sao associados ao usuario autenticado. `GET /api/posts` aceita o filtro opcional `usuario_id`.

Exemplo:

```json
{
  "titulo": "Novidade da startup",
  "conteudo": "Compartilhando uma atualizacao do produto.",
  "imagem_url": "https://example.com/imagem.jpg"
}
```

## Modelo de dados

O schema-base existente no Supabase inclui as seguintes entidades e relacoes:

- `usuarios`: contas, email, tipo (`startup`, `investidor` ou `admin`) e status.
- `startups` e `investidores`: perfis associados individualmente a um usuario.
- `segmentos`: catalogo de setores; `startup_segmentos` e `investidor_segmentos` ligam segmentos aos perfis.
- `interesses`: interesse de startup ou investidor em outro perfil. `matches` representa conexoes; cada match pode ter uma `conversa` com varias `mensagens`.
- `posts`: publicacoes de usuarios com titulo, conteudo, URL opcional de imagem e datas de criacao/atualizacao. A chave estrangeira para `usuarios` usa `ON DELETE CASCADE`.
- `planos_negocio`: plano associado a uma startup.
- `eventos` e `evento_participantes`: eventos e inscricoes de usuarios.
- `editais` e `edital_inscricoes`: editais e inscricoes de startups.
- `consentimentos_lgpd`: historico de consentimentos por usuario.
- `avaliacoes_beta`: notas e comentarios de avaliacao vinculados ao usuario.

O repositorio nao contem uma migration inicial que crie todas as tabelas-base. As migrations versionadas aqui sao incrementais:

- `migrations/001_match_integrity.sql`: verifica duplicidades e cria indices unicos para interesses, matches e participacoes em eventos. Resolva eventuais duplicidades antes de aplicar.
- `migrations/002_atomic_matchmaking.sql`: instala a funcao transacional de matchmaking; depende da migration 001.
- `migrations/003_posts.sql`: cria a tabela `posts` e seus indices.

## Configuracao local

1. Instale as dependencias: `npm install`.
2. Copie `.env.example` para `.env` e configure:
   - `SUPABASE_URL`: URL do projeto Supabase.
   - `SUPABASE_SECRET_KEY`: chave privilegiada usada somente no servidor.
   - `JWT_SECRET`: segredo aleatorio com pelo menos 32 caracteres.
   - `PORT`: porta da API (padrao `3001`).
   - `CORS_ORIGIN`: origens permitidas separadas por virgula (padrao `http://localhost:3000`).
3. Configure no Supabase o schema-base descrito acima. Para matchmaking, aplique as migrations 001 e 002, nessa ordem. Para posts, aplique a migration 003.
4. Inicie a API: `npm run dev`.

## Dados de demonstracao

Depois das migrations necessarias, execute `seeds/demo_data.sql` no SQL Editor do Supabase. O script adiciona dados ficticios de usuarios, startups, investidores, eventos, posts, matches e conversas, e pode ser executado novamente. As quatro contas compartilham a senha `EloLinkDemo2026!`:

- `ana.costa@example.com` e `bruno.lima@example.com` (startups)
- `marina.alves@example.com` e `caio.mendes@example.com` (investidores)

Use o seed somente em banco local ou ambiente descartavel/staging; nao o execute em producao.

## Testes

Os testes existentes podem chamar endpoints que consultam o Supabase. Execute-os apenas com um projeto isolado de teste ou staging descartavel, nunca contra dados de producao. Para os testes de posts: `npm test -- --runTestsByPath teste/posts.test.js`.
