# Fishy — Game Design

## 1. Pilares

1. **Idle honesto** — o tempo é o recurso. Fechar o jogo é parte do loop, não uma punição.
2. **Social sem pressão** — fantasmas offline, visitas, presentes e um lago coletivo. Nada de PvP.
3. **Anti pay-to-win** — nenhuma compra (e nenhum item) dá vantagem definitiva de sorte. Skins são estéticas.
4. **Servidor manda** — loot, tempo, preço e ranking são calculados no backend.

## 2. Loop principal

```
escolher vara + local → Pescar → (jogador sai) → voltar → Coletar → vender/construir → repetir
```

O personagem continua animado no Phaser mesmo quando o jogador está offline: a cena é uma representação do
estado persistido, não um requisito para o progresso.

### Cálculo da coleta (backend)

```
segundosPorPesca = round(segundosDaVara / multiplicadorDeVelocidadeDoPersonagem)
tempoOffline     = min(agora - startedAt, 12h)
tentativas       = min(1600, floor(tempoOffline / segundosPorPesca))
```

Cada tentativa rola um bucket de raridade e um item do pool ativo daquele bucket (bioma do jogador pesa 2x).
O relatório devolve drops agregados, Conchas, XP, Pérolas, conquistas e bônus coletivo aplicados.

**Anti-exploit:** máximo de 12h por coleta, máximo de 1600 tentativas por sessão, `startedAt` definido pelo
servidor, sessão validada por `userId`.

## 3. Varas

| Vara | Tempo por tentativa | Preço (Conchas) |
| --- | --- | --- |
| Vara de Bambu | 90s | inicial, grátis |
| Vara de Fibra | 60s | 350 |
| Vara de Carbono | 42s | 1.500 |
| Vara de Cristal | 30s | 6.000 |
| Vara do Velho Pescador | 22s | 25.000 |

Varas mudam **velocidade**, nunca sorte. A raridade do loot não depende da vara.

## 4. Loot (lib/loot.ts)

Probabilidade base por tentativa:

| Bucket | Chance |
| --- | --- |
| Comum | 70% |
| Raro | 20% |
| Tesouro (estilo Minecraft) | 8% |
| Lendário / Mítico | 2% |

Catálogo inicial: **40 peixes, 12 tesouros, 8 materiais** (60 itens) em `prisma/seed.ts`.
Tesouros incluem Tridente Antigo, Baú Afundado, Garrafa com Mapa, Espada de Coral, Coroa de Algas,
Sino do Farol, Baú do Kraken e Lanterna Fantasma.

Personagens alteram **os pesos dos buckets**, não o poder bruto. O pool considera o bioma: itens universais
(`bioma = TODOS`) sempre participam; itens do bioma do jogador têm peso 2x.

## 5. Personagens (lib/characters.ts)

| Personagem | Modificador | Trade-off | Custo |
| --- | --- | --- | --- |
| Lira Arqueira | +15% Tesouro, −10% Comum | menos peixe comum | inicial |
| Ronan Cavaleiro | +20% Raro | 20% mais lento | 3.200 |
| Amy Dançarina | +30% XP | nenhum bônus de sorte | 5.400 |
| Dio Mago | pesca em 2 locais ao mesmo tempo | nenhum bônus de sorte | 8.600 |

Nenhum é estritamente melhor: o ganho de um é sempre pago com tempo, quantidade ou raridade.

### Skins

Puramente cosméticas: partículas e cor de aura no Phaser (`clasico`, `dourado`, `espirito`, `folhas`,
`estelar`, `brasa`). **Nenhuma skin altera loot, velocidade ou preço.** Regra verificada em código: skins
não são lidas por `lib/loot.ts`, `lib/fishing.ts` ou `lib/economy.ts`.

## 6. Casinha e lago próprio

| Nível | Nome | Benefício | Custo |
| --- | --- | --- | --- |
| 1 | Cabana de Madeira | pesca normal, 1 slot | — |
| 2 | Casa do Pescador | +1 slot de vara | 5.000 + 50 Madeira |
| 3 | Chalé | +10% XP, presentes de visitantes, bioma escolhível | 15.000 + 100 Madeira + 20 Coral |
| 4 | Mansão do Lago | +1 slot (3 no total), bioma raro | 40.000 + 200 Madeira + 50 Coral |
| 5 | Santuário Lendário | +5% Tesouro, partículas lendárias | 100.000 + 100 Pérolas |

O nível do lago (1–5) é cosmético (água mais profunda e mais vida) e custa Conchas + Pedra de Rio.

### Biomas

| Bioma | Exclusivos |
| --- | --- |
| Floresta | Peixe-Folha, Tartaruga de Musgo, Enguia Verde |
| Gelo | Peixe de Cristal, Trufa da Neve, Bacalhau Glacial |
| Vulcânico | Peixe-Brasa, Enguia de Magma, Carvão Vivo |

Trocar de bioma exige Chalé (nível 3) e custa 1.200 Conchas.

## 7. Visitar jogador — fantasma offline

- `GET /api/visit/[nick]` devolve personagem, skin, vara, `startedAt` e progresso simulado.
- O Phaser renderiza o boneco pescando em loop; o cliente mostra balões “Fulano pescou X” periodicamente.
- Sem WebSocket: é um retrato do estado atual, atualizado quando a página recarrega.
- Uma visita por dia por lago; o visitante pode deixar **1 isca** de presente se o dono tiver Chalé (nível 3).
- O dono vê “N pescadores visitaram seu lago nas últimas 24h” ao voltar.

## 8. Lago Coletivo

- 50 vagas, aberto por 48h (configurável pelo admin), ponto na beira atribuído pelo servidor.
- Bônus calculados por quantidade de membros no momento da coleta:

| Membros | Bônus |
| --- | --- |
| 5 | +5% Raro |
| 15 | Cardume Dourado (2x recompensa) |
| 30 | chance de Boss do Lago (Kraken Bebê, +3 Pérolas) |
| 50 | Baú Coletivo no encerramento (+2 Pérolas para todos) |

- **Contribuição:** doar peixes/materiais ao Caldeirão soma pontos por raridade
  (`RARITY_WEIGHT + 1` por unidade). No encerramento, o ranking do lago distribui Pérolas:
  25 / 15 / 10 para o pódio e 3 para os demais.
- Bônus de membros valem apenas para sessões `COLETIVO` daquele lago.

## 9. Conquistas

| Conquista | Condição | Pérolas |
| --- | --- | --- |
| Cem Redes | 100 tentativas coletadas | 5 |
| Caçador de Relíquias | 1 tesouro | 4 |
| Sete Sóis | 7 dias seguidos | 10 |
| Olho para Negócio | venda ≥ 250 Conchas de um peixe | 6 |
| Bom Vizinho | 10 lagos visitados | 5 |
| Festa no Lago | participar do coletivo | 4 |
| Lenda das Águas | 1 item mítico | 15 |
| Pescador Experiente | nível 10 | 8 |

Cada conquista paga Pérolas uma única vez (idempotente por `userId + achievementId`).

## 10. XP e nível

`nível = 1 + floor(sqrt(xp / 250))`. XP vem da coleta (2 por tentativa, multiplicado pelo personagem e por
1.5 no Cardume Dourado). Nível é cosmético e aparece no ranking/perfil.

## 11. Visual

- Paleta aconchegante (água turquesa, madeira, areia, dourado) com tipografia pixelada.
- Phaser desenha tudo proceduralmente: texturas de água, casa em 5 variações, personagem com vara, boia com
  ondulação, respingos, partículas de skin e fantasmas com balões.
- Mobile-first: canvas com escala FIT, HUD compacto e navegação inferior no mobile.
