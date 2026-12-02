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

Sem WebSocket: o cliente envia o próprio estado (`POST /api/room/tick`) a cada ~380 ms e recebe
o estado de todos na mesma resposta. O estado autoritativo das posições, caminhadas, chat e
pesca fica na tabela `room_players` do Neon. O movimento é enviado como um caminho de tiles
com o instante de início; os outros clientes reproduzem a mesma caminhada e interpolam entre
tiles, então o avatar anda suave em vez de "pular". Jogadores sem contato por 20 s saem da sala.

## Rodando local

```bash
npm install
cp .env.example .env.local   # preencha DATABASE_URL
npm run db:setup             # recria as tabelas (apaga as antigas)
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
  login/page.tsx            tela de entrada (arte do lago em SVG)
  lake/page.tsx             sala do jogo
  api/auth/*                cadastro, login, logout
  api/room/tick             estado da sala (presença, caminhada, chat, pesca)
  api/fish/catch            sorteia o peixe e soma no placar
components/
  AuthPanel.tsx             formulário de entrar/criar conta
  LakeHero.tsx              cena pixel art do login
  game/Game.tsx             loop de rede, animação, pesca e chat
  game/RoomStatic.tsx       paredes, piso, água e itens de parede
  game/Furniture.tsx        móveis isométricos
  game/Entities.tsx         avatares, nomes, balões e vara de pesca
  game/AvatarSprite.tsx     sprite do boneco
lib/
  room.ts                   mapa, projeção isométrica, caminho e peixes
  auth.ts                   sessão e senha
  db.ts                     cliente Neon
scripts/db-setup.mjs        criação/limpeza do schema
```

## Próximos passos (base pronta para)

Loja de varas e iscas, inventário, ranking por tamanho de peixe, casas, missões e sons.
