# 🎣 Fishy

Jogo de pesca **idle e social** em pixel art. Você escolhe uma vara, arremessa e fecha o jogo. Quando volta,
o backend calcula cada tentativa offline, rola o loot e mostra o que subiu na rede. Sem energia, sem anúncio,
sem pay-to-win.

- Landing pública com ranking Top 10: `/`
- Jogo (login obrigatório): `/lake`, `/collective`, `/shop`, `/inventory`, `/profile/[nick]`
- Painel administrativo (role = ADMIN): `/admin`

Stack: **Next.js 15 (App Router) + TypeScript + Tailwind CSS + Phaser 3 + Prisma/Neon + Upstash Redis
(opcional) + Vercel Blob + Groq**. Login próprio (e-mail + senha com sessões no banco), sem serviço externo
de autenticação.

---

## 1. Como rodar

Requer **Node.js 20.9+**.

```bash
# 1. dependências
npm install

# 2. banco (Neon/PostgreSQL) — usa DATABASE_URL_UNPOOLED nas migrations
npx prisma db push

# 3. seeds: 60 itens de pesca, 16 itens de loja, 8 conquistas e o primeiro lago coletivo
npm run db:seed

# 4. desenvolvimento
npm run dev
```

Abra <http://localhost:3000>, crie a conta e você cai direto no seu lago.

### Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | `prisma generate` + build de produção |
| `npm run start` | serve o build |
| `npm run typecheck` | TypeScript sem emitir |
| `npm run db:push` | sincroniza o schema com o banco |
| `npm run db:seed` | popula itens, conquistas, preços e o lago inicial |
| `npm run db:studio` | Prisma Studio |

---

## 2. Variáveis de ambiente

Nenhum valor fica no repositório. Copie `.env.example` para `.env.local` e preencha (na Vercel, em
*Settings → Environment Variables*). Veja `.env.example` — ele contém **apenas os nomes**.

| Variável | Onde é usada | Exposta ao browser? |
| --- | --- | --- |
| `DATABASE_URL` | `lib/db.ts` (pooled) | **não** |
| `DATABASE_URL_UNPOOLED` | migrations, seed (`lib/db-unpooled.ts`, `prisma/seed.ts`) | **não** |
| `BLOB_READ_WRITE_TOKEN` | upload de sprites (`lib/blob.ts`) | **não** |
| `BLOB_STORE_ID` | validação de URLs do Blob Store | **não** |
| `BLOB_WEBHOOK_PUBLIC_KEY` | verificação de assinatura do webhook do Blob | **não** |
| `GROQ_API_KEY` | `lib/groq.ts` (somente servidor) | **não** |

> Upstash Redis usa as variáveis padrão da integração (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`,
> ou `KV_REST_API_URL` / `KV_REST_API_TOKEN`). Se elas não existirem, `lib/redis.ts` cai para um cache em
> memória e o jogo continua funcionando. Nenhuma variável nova é exigida.

---

## 3. Como jogar

1. **Arremesse** — escolha a vara (e uma isca, se quiser) e clique em *Pescar no meu lago*.
   O personagem fica animado no Phaser mesmo quando você fecha a aba.
2. **Volte e colete** — o servidor calcula
   `tentativas = floor(tempoOffline ÷ tempoPorPescaDaVara)` e rola o loot de cada tentativa.
   O tempo offline é limitado a **12h por coleta** (anti-exploit).
3. **Venda no mercado** — o preço varia com oferta e demanda (0.3x–3x o preço base), recalculado a cada hora.
4. **Construa** — 5 níveis de casa, biomas exclusivos (Floresta, Gelo, Vulcânico) e até 3 slots de vara.
5. **Visite e participe** — fantasmas offline pescam no lago de outros jogadores; o lago coletivo tem 50
   vagas, bônus por quantidade de membros, caldeirão de contribuição e prêmios em Pérolas.

Tudo que importa (loot, tempo offline, preço, ranking, bônus coletivo) é calculado **no backend**
(`lib/loot.ts`, `lib/fishing.ts`, `lib/collect.ts`, `lib/economy.ts`, `lib/ranking.ts`). O frontend só renderiza.

---

## 4. Estrutura

```
app/
├── (marketing)/page.tsx          # landing pública + Top 10
├── (marketing)/ranking/page.tsx  # ranking público Top 100
├── (game)/lake/page.tsx          # Meu Lago (Phaser + Pescar/Coletar)
├── (game)/collective/page.tsx    # Lago Coletivo (fantasmas + caldeirão)
├── (game)/profile/[nick]/page.tsx# Perfil público (fantasma offline)
├── (game)/shop/page.tsx          # Loja
├── (game)/inventory/page.tsx     # Inventário
├── (admin)/admin/page.tsx        # Painel admin (role = ADMIN)
└── api/…                         # fishing, inventory, shop, house, ranking,
                                  # visit, collective, economy, ai e admin/*
components/
├── game/     PhaserGame, HUD, InventoryModal, ShopModal, LakeClient, CollectiveClient
├── ui/       Button, Card, Modal, Badge, ProgressBar
├── marketing/ Hero, Footer, LakeScene
└── admin/    AdminTable, AdminSidebar, StatCard, AdminDashboard
lib/          db, db-unpooled, redis, groq, economy, loot, fishing, collect,
              characters, achievements, ranking, collective, admin, auth, blob, api
prisma/       schema.prisma, seed.ts
docs/         GAME_DESIGN.md, ECONOMY.md, ADMIN.md
public/sprites/ placeholders SVG (o Phaser desenha o resto proceduralmente)
```

---

## 5. Segurança

- **Toda rota de jogo e de API exige login** por sessão própria: cookie `httpOnly` + tabela `sessions`
  (`middleware.ts` + guards em cada route handler). Públicas por design: landing, `/ranking`,
  `/api/ranking`, `/profile/[nick]`, `/sign-in`, `/sign-up` e o webhook do Blob.
- Senhas são guardadas com **scrypt + salt** (`lib/auth.ts`); o cookie carrega um token opaco e o banco guarda
  apenas o hash SHA-256 dele. Nenhuma rota retorna `DATABASE_URL`, `DATABASE_URL_UNPOOLED`,
  `BLOB_READ_WRITE_TOKEN` ou `GROQ_API_KEY`. O client nunca importa essas libs.
- Todas as APIs `/api/admin/*` revalidam `role = ADMIN` **no banco**, não só no frontend.
- Bônus, loot e preço nunca vêm do corpo da requisição: o servidor recalcula a partir do estado persistido.
- Nick é único (`User.nick @unique`) e validado; sessões ativas pertencem ao usuário autenticado.
- Groq tem cache obrigatório no banco (`AiCache`) + timeout + fallback local; falha de IA nunca quebra o jogo.

---

## 6. Deploy na Vercel

1. Importe o repositório na Vercel (framework: **Next.js**, build padrão `npm run build`).
2. Configure as variáveis da seção 2 nos ambientes *Production* e *Preview*.
3. No Neon, rode `npx prisma db push` e `npm run db:seed` apontando para o banco de produção
   (`DATABASE_URL_UNPOOLED` para migrations).
4. Faça o deploy. O domínio do projeto é <https://fishy-jet.vercel.app>.
5. O primeiro administrador é criado em `/admin` (ver `docs/ADMIN.md`).

---

## 7. Documentação

- [`docs/GAME_DESIGN.md`](docs/GAME_DESIGN.md) — loop, personagens, casas, biomas, lago coletivo, conquistas.
- [`docs/ECONOMY.md`](docs/ECONOMY.md) — moedas, fórmula de preço, fontes e drenos, anti pay-to-win.
- [`docs/ADMIN.md`](docs/ADMIN.md) — acesso, seções do painel, APIs, auditoria e cuidados.

---

Feito com paciência de pescador. Se o peixe não subir hoje, amanhã ele está maior. 🐟
