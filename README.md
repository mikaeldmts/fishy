# 🎣 Fishy — pescaria no lago

Jogo de pesca multiplayer em tempo real, no estilo pixel/isométrico do Habbo.
Você cria uma conta (sem confirmação de e-mail), cai na margem do lago e pesca junto com
todo mundo que estiver online — todo mundo entra na mesma sala automaticamente.

## O que já funciona

- **Login e cadastro** simples (nick + senha). Sessão em cookie `httpOnly`, senha com `scrypt`.
- **Sala única "Lago dos Pinheiros"**: piso isométrico, paredes de madeira, janela, rede,
  troféu, móveis e água com margem de areia.
- **Avatar gerado pelo nick** (pele, cabelo, roupa, calça, sapato e estilo), desenhado pixel a pixel.
- **Multiplayer em tempo real**: presença, caminhada, chat com balão e status de pesca de todos os jogadores.
- **Pescar**: clique na água (ou no botão PESCAR), espere o bote, clique quando aparecer
  "PUXE!" para fisgar. O peixe é sorteado no servidor (raridade e tamanho) e o total fica salvo na conta.
- **Chat**: Enter fala, balão aparece sobre o avatar e a conversa entra no log da sala.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Neon (Postgres serverless) via `@neondatabase/serverless` (HTTP, sem pool de conexões)
- CSS puro + SVG (sem engine de jogo): sala isométrica e sprites desenhados em SVG
- Deploy: Vercel

## Como o tempo real funciona

Presença, posição, ação e chat da sala ficam no Firebase Realtime Database
(`rooms/lake/players`, `rooms/lake/chat`), com `onDisconnect` limpando quem fecha a aba.
O cliente grava só o destino do clique e as trocas de ação; cada cliente calcula o caminho A*
localmente e interpola entre tiles, então o avatar anda suave em vez de "pular".
O histórico do chat é podado em 80 mensagens para o banco não crescer para sempre.

Sem as chaves `FIREBASE_*` o jogo entra em modo solo: pesca, AFK, loja e progresso continuam
salvos no Neon, apenas sem os outros jogadores na sala.

## Progressão

XP e níveis, conquistas com pérolas, missão diária do Velho Pescador, mercado com preço por
oferta/escassez, varas e iscas, biomas (floresta, gelo, vulcânico) e pesca AFK que continua
creditando com a aba fechada.

**Lago Coletivo:** cada captura (manual ou AFK) entra no caldeirão do evento e aparece no
ranking de contribuidores da barra do lago. Ao somar 40 peixes o Cardume Dourado aparece e
todo mundo passa a ganhar recompensa x2 por 2 horas.

## Rodando local

```bash
npm install
cp .env.example .env.local   # preencha DATABASE_URL
node --env-file=.env.local scripts/db-setup.mjs   # recria as tabelas (apaga as antigas)
node --env-file=.env.local scripts/db-migrate.mjs # ou só aplica as migrações, sem apagar nada
npm run dev                  # http://localhost:3000
```

Variáveis de ambiente (Vercel → Settings → Environment Variables):

| Variável | Para que serve |
| --- | --- |
| `DATABASE_URL` | conexão com o Neon |

## Estrutura

```
app/
  page.tsx                  redireciona para /lake ou /login
  login/page.tsx            tela de entrada (arte do lago em SVG) + ranking
  lake/page.tsx             sala do jogo
  rankings/page.tsx         rankings de conchas, coleção e sorte
  u/[username]/page.tsx     perfil público do pescador
  api/auth/*                cadastro, login, logout
  api/fish/catch            sorteia a captura, credita e valida a margem
  api/afk/*                 ligar/desligar, status e coleta do resumo AFK
  api/market, api/shop      venda de peixes e compra de equipamento/lago
  api/npc, api/social       missão diária, visitas, likes e presentes
components/
  AuthPanel.tsx             formulário de entrar/criar conta
  LakeHero.tsx              cena pixel art do login
  game/Game.tsx             loop de animação, pesca, chat e modais
  game/IsoRoom.tsx          piso, água, móveis e atores da sala
  game/Furniture.tsx        móveis isométricos
  game/HabboAvatar.tsx      avatar a partir da figure
  game/Shop.tsx             mercado, equipamento e upgrades do lago
hooks/useFishingRoom.ts     presença, movimento e chat no Firebase RTDB
lib/
  room.ts                   mapa, projeção isométrica, caminho e peixes
  items.ts                  catálogo, sorteio, preços e equipamentos
  progress.ts               níveis, conquistas e missões
  afk.ts                    crédito da pesca com a aba fechada
  auth.ts                   sessão e senha
  db.ts                     cliente Neon
scripts/
  schema.mjs                schema compartilhado (base + migrações)
  db-setup.mjs              recria o banco do zero
  db-migrate.mjs            aplica só as migrações aditivas
```

## Próximos passos (base pronta para)

Casas próprias, sons do lago, mais eventos coletivos e temporadas de ranking.
