# Fishy — Economia

## 1. Moedas

| Moeda | Como se ganha | Como se gasta |
| --- | --- | --- |
| **Conchas** 🐚 | pescando (15–18% do valor base dos drops), vendendo peixes/tesouros/materiais | varas, iscas, skins, decorações, upgrades de casa, troca de bioma |
| **Pérolas** 💎 | conquistas, lago coletivo (contribuição + boss + baú), eventos | apenas upgrades de alto nível (Santuário) |

**Pérolas nunca são vendidas por dinheiro real.** Não existe loja premium, passe ou loot box. O código não
possui nenhum endpoint de checkout — a única moeda paga é a do jogo.

## 2. Preço dinâmico (lib/economy.ts)

```
multiplicador = clamp((demanda24h + 1) / (oferta24h + 1), 0.3, 3.0)
precoNovo     = round(precoBase × multiplicador)
```

- **Oferta** sobe quando jogadores pescam ou vendem aquele item (`registerSupply`).
- **Demanda** sobe quando jogadores compram na loja (`registerDemand`).
- Recalculado a cada **1 hora**: por `POST /api/economy/update` (admin) ou de forma preguiçosa ao abrir a
  loja/inventário (`maybeRefreshPrices`), evitando depender de cron.
- `decayMarket` suaviza oferta/demanda em 30% (admin), puxando o preço de volta ao base.
- Clamp 0.3x–3x impede tanto monopólio quanto colapso total do valor.

### IA não calcula preço

A Groq é usada **somente** para texto criativo (descrição de item, evento do lago, falas do NPC).
`lib/economy.ts` não importa `lib/groq.ts`. Nenhuma chamada de IA participa de preço, loot ou ranking.

## 3. Fluxo de uma venda

1. `POST /api/shop/sell` valida item e quantidade no inventário do usuário autenticado.
2. Preço unitário = preço dinâmico atual (nunca vem do cliente).
3. Transação: decrementa inventário, incrementa Conchas, registra oferta.
4. Conquista “Olho para Negócio” desbloqueia quando um **peixe** é vendido a ≥ 250 Conchas por unidade
   (≈ 10× o preço base de um peixe comum, ~25 Conchas).
5. Demais conquistas são reavaliadas na mesma chamada.

## 4. Fluxo de uma compra

`POST /api/shop/buy` aceita `type: item | character | skin | biome`:

- `item` (vara, isca, decoração, skin da loja): preço de `MarketPrice`, débito em Conchas, entrega no
  inventário, registro de demanda. Varas são únicas por jogador.
- `character`: personagem lateral desbloqueado com Conchas (preços em `lib/characters.ts`).
- `skin`: cosmético; desbloqueia e equipa. Zero impacto em loot.
- `biome`: exige Chalé (nível 3); custa 1.200 Conchas.

O saldo é reconferido **dentro da transação** para evitar corrida de compras simultâneas.

## 5. Fontes e drenos

**Fontes (entrada de Conchas)**

- coleta de pesca (percentual do valor base dos drops)
- venda de peixes/tesouros/materiais no mercado

**Drenos (saída de Conchas)**

- varas (350 → 25.000)
- iscas (220 → 950, consumíveis)
- skins (2.500 → 6.800)
- decorações (800 → 5.000)
- casa (5.000 → 100.000) e materiais
- troca de bioma (1.200)
- nível do lago (2.000 × nível + pedras)

**Fontes (Pérolas)**

- conquistas (4 a 15 cada, uma vez)
- boss do lago coletivo (+3 por aparição)
- encerramento do lago coletivo (25/15/10/3 + bônus de baú)

**Drenos (Pérolas)**

- Santuário Lendário (100)

## 6. Pressão de mercado e balanceamento

- Coletar adiciona oferta → o preço cai → incentiva vender em outro momento ou diversificar.
- Comprar na loja adiciona demanda → o preço sobe → recompensa quem vendeu cedo.
- Preços-partida do seed: `oferta = demanda = 20` (multiplicador 1.0).
- O poder de compra cresce com a vara, mas a receita por hora depende do loot — que é sorte, não compra.

## 7. Anti-exploit econômico

- Preço e oferta/demanda nunca são enviados pelo cliente.
- Venda limitada ao inventário real, dentro de transação.
- Coleta limitada a 12h / 1.600 tentativas por sessão.
- Pérolas só são creditadas em transações de conquista/evento, com `unique (userId, achievementId)`.
- Admin pode pausar a economia (`EconomyState.isPaused`) sem parar o jogo.
