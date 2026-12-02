# Fishy — Administração

## 1. Acesso

- Rota `/admin`, protegida pelo Clerk e por **role no banco** (`User.role = ADMIN`).
- A verificação acontece em dois lugares: na página (server component) e em **todas** as rotas
  `/api/admin/*` (`requireApiUser({ admin: true })`).
- Usuário comum ou banido é redirecionado para `/lake`. O link “Admin” no HUD só aparece para ADMIN.

### Primeiro administrador (bootstrap)

Enquanto **não existir nenhum** usuário ADMIN:

1. Entre normalmente em `/admin` com sua conta Clerk.
2. A página mostra o cartão de configuração inicial (em vez do painel).
3. Confirme o `clerkId` (já vem preenchido com o seu) e clique em *Criar primeiro administrador*.
4. A API `POST /api/admin/users` com `action: "bootstrap"` só funciona se `adminExists() === false`.
5. A partir daí, o bootstrap fica permanentemente desativado e o painel aparece normalmente.

Para descobrir o `clerkId` de outra pessoa: painel do Clerk → Users, ou a coluna de usuários do próprio admin
(visível apenas para ADMIN).

## 2. Seções do painel

### Dashboard

Cards com: total de usuários, ativos nas últimas 24h (`lastSeenAt`), pescarias coletadas, Conchas em
circulação, Pérolas em circulação, lagos abertos, item mais raro pescado na semana (`CatchLog`) e gráfico de
novos usuários por dia (14 dias).

### Usuários

Busca por nick ou clerkId. Tabela com role, saldos, nível e ações:

- **Saldos** — conceder/remover Conchas e Pérolas (saldo nunca fica negativo).
- **Banir / desbanir** — bloqueia login nas APIs (`isBanned`) e mostra aviso no jogo. Não é possível banir a
  si mesmo nem outro ADMIN.
- **Promover / rebaixar** — altera `role`; o sistema impede remover o último ADMIN e alterar o próprio cargo.

### Itens

Lista todos os itens (inclusive inativos). Permite:

- criar item (id gerado por slug; preço de mercado criado junto),
- editar nome, descrição, raridade, tipo, preço base, bioma e sprite,
- **upload de sprite para o Vercel Blob** (PNG/JPEG/WEBP/GIF/SVG até 2 MB) — retorna URL pública do store,
- gerar descrição com **Groq** (cacheada em `AiCache` e salva no item; nunca repete),
- ativar/desativar (itens inativos saem do loot e da loja),
- excluir — apenas se nenhum jogador tiver o item no inventário.

### Economia

- Tabela com preço base, preço atual, preço sugerido, oferta/demanda e multiplicador.
- **Forçar atualização** (`updateMarketPrices` + `refreshRankings`).
- **Definir preço manualmente** por item.
- **Pausar / retomar** a economia (`EconomyState.isPaused`).
- **Resetar oferta/demanda** de um item ou de todos.
- **Suavizar** oferta/demanda (decay de 30%).

### Lago Coletivo

- Criar lago (nome, bioma, duração em horas).
- Abrir / fechar (fechar bloqueia novas entradas; encerrar distribui prêmios).
- Forçar evento: **Cardume Dourado**, **Boss (Kraken Bebê)**, **+10% Raro** ou limpar.
- **Encerrar + prêmios**: distribui Pérolas por contribuição (25/15/10 e 3 para os demais, +2 se 50 membros),
  desativa sessões ativas e fecha o lago.

### Logs

Últimas 100 ações de `AdminLog` com admin, ação, detalhes (JSON) e data/hora.

## 3. Rotas de API

| Rota | Métodos | Função |
| --- | --- | --- |
| `/api/admin/stats` | GET | métricas do dashboard |
| `/api/admin/users` | GET, POST | busca, saldos, ban, promote/demote, bootstrap |
| `/api/admin/items` | GET, POST | CRUD, toggle, upload de sprite, descrição por IA |
| `/api/admin/economy` | GET, POST | preços, pausa, reset, refresh |
| `/api/admin/collective` | GET, POST | lagos, eventos, encerramento |
| `/api/admin/logs` | GET | auditoria |

Todas exigem sessão Clerk **e** `role = ADMIN` consultado no banco a cada chamada.

## 4. Auditoria

Toda ação administrativa chama `logAdmin(adminId, acao, detalhes)`, que grava em `AdminLog`:

```
economy.update · economy.set-price · economy.pause · economy.resume · economy.reset
user.grant · user.ban · user.unban · user.promote · user.demote · admin.bootstrap
item.create · item.update · item.toggle · item.delete · item.describe · item.upload-sprite
lake.create · lake.open · lake.close · lake.event · lake.update · lake.end
```

## 5. Cuidados operacionais

- O bootstrap é a única ação administrativa que funciona sem role ADMIN — e apenas enquanto não houver
  nenhum administrador. Configure o primeiro admin imediatamente após o deploy.
- Prefira **desativar** itens em vez de excluir: preserva inventários e histórico de sorteios.
- Pausar a economia impede o recálculo horário, mas não bloqueia vendas (que usam o último preço).
- Ao encerrar um lago, as sessões ativas daquele lago são encerradas sem coleta: os jogadores devem coletar
  antes do encerramento.
- Nenhuma resposta de API retorna `CLERK_SECRET_KEY`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`,
  `BLOB_READ_WRITE_TOKEN` ou `GROQ_API_KEY`.
