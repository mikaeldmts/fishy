import Link from "next/link";
import { Hero } from "@/components/marketing/Hero";
import { LakeScene } from "@/components/marketing/LakeScene";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { CHARACTER_LIST } from "@/lib/characters";
import { characterArt } from "@/lib/characterArt";
import { getRankings } from "@/lib/ranking";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

const passos = [
  {
    titulo: "1. Escolha vara e água",
    texto:
      "Vara de Bambu na mochila, lago da sua casinha ou o lago coletivo. Clique em Pescar e feche a aba — o peixe continua entrando na rede.",
    icone: "🪝",
  },
  {
    titulo: "2. Volte e colete",
    texto:
      "O servidor calcula tempo offline ÷ tempo da vara. São até 12h de pesca acumulada por coleta, com animação de splash e relatório de tesouros.",
    icone: "🐟",
  },
  {
    titulo: "3. Venda, construa, visite",
    texto:
      "Venda no preço dinâmico do mercado, melhore a casinha, troque de bioma e deixe presentes nos lagos dos vizinhos. Pérolas só vêm de conquistas e eventos.",
    icone: "🏡",
  },
];

export default async function LandingPage() {
  const ranking = await getRankings(10).catch(() => null);
  const top = ranking?.riqueza ?? [];

  return (
    <>
      <Hero signedIn={false} />

      {/* faixa de valores */}
      <section className="border-b border-white/10 bg-white/[0.02]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {[
            { titulo: "Idle de verdade", texto: "Fecha o jogo. A rede continua na água por até 12h." },
            { titulo: "Social sem pressão", texto: "Fantasmas de outros jogadores pescando ao seu lado." },
            { titulo: "Economia viva", texto: "Preço por oferta e demanda, recalculado a cada hora." },
            { titulo: "Nada de pay-to-win", texto: "Skins são só estética. Pérola não se compra com dinheiro." },
          ].map((item) => (
            <div
              key={item.titulo}
              className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 transition hover:border-water-400/30"
            >
              <h3 className="font-display text-sm uppercase tracking-wide">{item.titulo}</h3>
              <p className="mt-1 text-sm text-ink/70">{item.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* como jogar */}
      <section id="como-jogar" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="water">Como jogar</Badge>
            <h2 className="mt-3 text-3xl sm:text-4xl">Três cliques e a paciência faz o resto</h2>
          </div>
          <p className="max-w-sm text-sm text-ink/65">
            Nada de energia, nada de anúncio. Você escolhe onde pescar e o tempo trabalha por você.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {passos.map((passo) => (
            <Card key={passo.titulo} title={<span className="flex items-center gap-2"><span aria-hidden>{passo.icone}</span>{passo.titulo}</span>}>
              <p className="text-sm leading-relaxed text-ink/75">{passo.texto}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* prints */}
      <section className="bg-deep py-16 text-cream">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge tone="gold">Por dentro do jogo</Badge>
              <h2 className="mt-3 text-3xl text-cream sm:text-4xl">Seu canto, o coletivo e a loja</h2>
            </div>
            <p className="max-w-sm text-sm text-water-100/60">
              Pixel art aconchegante desenhada em SVG e Phaser — sem depender de assets externos.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {[
              { titulo: "Meu Lago", legenda: "Casa, deck, avatar e vara na água.", variant: "lago" as const },
              { titulo: "Lago Coletivo", legenda: "Até 50 pescadores com nick, nível e skin.", variant: "coletivo" as const },
              { titulo: "Noite no lago", legenda: "Biomas, skins fofas e partículas lendárias.", variant: "noite" as const },
            ].map((item) => (
              <figure key={item.titulo} className="overflow-hidden rounded-pixel border-[3px] border-ink bg-night shadow-pixel">
                <div className="flex items-center justify-between border-b-2 border-ink/60 px-3 py-2">
                  <span className="font-display text-xs uppercase tracking-widest text-water-100/70">{item.titulo}</span>
                  <span className="h-2 w-2 rounded-full bg-gold-400" />
                </div>
                <LakeScene variant={item.variant} level={item.variant === "coletivo" ? 2 : 4} ghostCount={12} />
                <figcaption className="border-t-2 border-ink/60 px-3 py-2 text-xs text-water-100/70">
                  {item.legenda}
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="mt-6 grid gap-4 rounded-pixel border-[3px] border-water-300/25 bg-night/60 p-4 sm:grid-cols-3">
            <div>
              <h3 className="font-display text-sm uppercase tracking-widest text-gold-300">Loja</h3>
              <p className="mt-1 text-sm text-water-100/70">
                Varas mais rápidas, iscas temporárias, decorações e 27 skins. Nenhuma vantagem definitiva.
              </p>
            </div>
            <div>
              <h3 className="font-display text-sm uppercase tracking-widest text-gold-300">Tesouros</h3>
              <p className="mt-1 text-sm text-water-100/70">
                Tridente Antigo, Baú Afundado, Garrafa com Mapa… 12 relíquias no estilo Minecraft.
              </p>
            </div>
            <div>
              <h3 className="font-display text-sm uppercase tracking-widest text-gold-300">Conquistas</h3>
              <p className="mt-1 text-sm text-water-100/70">
                Cem redes, sete sóis, lenda das águas. Cada conquista paga Pérolas de verdade.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* personagens */}
      <section id="personagens" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="coral">Elenco</Badge>
            <h2 className="mt-3 text-3xl sm:text-4xl">Oito avatares fofos, nenhum melhor</h2>
          </div>
          <p className="max-w-sm text-sm text-ink/65">
            Todos desbloqueáveis com Conchas do jogo. Cada avatar muda a mesa de loot — e combina com as 27 skins equipáveis.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CHARACTER_LIST.map((character) => (
            <article key={character.id} className="pixel-panel flex flex-col overflow-hidden">
              <div
                className="relative flex h-36 items-end justify-center overflow-hidden border-b border-white/10"
                style={{ background: `linear-gradient(160deg, ${character.cor}33, ${character.corSecundaria}22)` }}
              >
                <div
                  className="h-32 w-32 translate-y-1 [&>svg]:h-full [&>svg]:w-full"
                  style={{ imageRendering: "pixelated" }}
                  dangerouslySetInnerHTML={{
                    __html: characterArt(character.id, "clasico", { frame: "full" }),
                  }}
                />
                <span className="absolute right-3 top-3">
                  <Badge tone="neutral">{character.vibe}</Badge>
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div>
                  <h3 className="font-display text-lg leading-tight">{character.nome}</h3>
                  <p className="text-[11px] uppercase tracking-widest text-ink/50">{character.titulo}</p>
                </div>
                <p className="text-sm leading-relaxed text-ink/70">{character.descricao}</p>
                <div className="mt-auto space-y-2 pt-2">
                  <Badge tone="gold">{character.resumo}</Badge>
                  <p className="text-xs text-ink/55">{character.tradeoff}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* anti pay-to-win */}
      <section className="border-y border-white/10 bg-white/[0.02]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2">
          <div>
            <Badge tone="leaf">Regra de ouro</Badge>
            <h2 className="mt-3 text-3xl sm:text-4xl">O que o dinheiro pode comprar aqui? Nada.</h2>
            <p className="mt-4 text-sm leading-relaxed text-ink/70">
              Fishy não tem loja de moeda premium, passe de batalha nem loot box. Pérolas aparecem só por
              conquistas, contribuição no lago coletivo e eventos. Skins mudam partículas e cores — nunca
              velocidade, sorte ou preço.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-pixel border-2 border-leaf-500/40 bg-leaf-300/15 p-4">
              <h3 className="font-display text-sm uppercase tracking-widest text-leaf-600">Pode comprar com Conchas</h3>
              <ul className="mt-2 space-y-1 text-sm text-ink/75">
                <li>• Varas mais rápidas (pesca)</li>
                <li>• Iscas temporárias</li>
                <li>• Skins estéticas</li>
                <li>• Decorações da casa</li>
                <li>• Troca de bioma</li>
              </ul>
            </div>
            <div className="rounded-pixel border-2 border-coral-500/40 bg-coral-400/10 p-4">
              <h3 className="font-display text-sm uppercase tracking-widest text-coral-600">Nunca será vendido</h3>
              <ul className="mt-2 space-y-1 text-sm text-ink/75">
                <li>• Pérolas por dinheiro</li>
                <li>• Buff permanente de sorte</li>
                <li>• Item exclusivo de pagante</li>
                <li>• Vantagem em ranking</li>
                <li>• Aceleração paga</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ranking público */}
      <section id="ranking" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="gold">Ranking público</Badge>
            <h2 className="mt-3 text-3xl sm:text-4xl">Os 10 pescadores mais ricos</h2>
            <p className="mt-1 text-xs uppercase tracking-widest text-ink/45">
              Atualizado {ranking?.updatedAt ? new Date(ranking.updatedAt).toLocaleString("pt-BR") : "em breve"}
            </p>
          </div>
          <Link href="/ranking" className="pixel-btn pixel-btn-water pixel-btn-sm">
            Ver top 100
          </Link>
        </div>

        <div className="pixel-panel overflow-hidden">
          {top.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="font-display text-lg">O ranking está esperando o primeiro arremesso.</p>
              <p className="mt-1 text-sm text-ink/60">Crie sua conta e entre para a história do lago.</p>
              <Link href="/sign-up" className="pixel-btn pixel-btn-gold mt-4 inline-flex">
                Começar a pescar
              </Link>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.03] font-display text-[11px] uppercase tracking-widest text-ink/50">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Pescador</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Personagem</th>
                  <th className="px-4 py-3 text-right">Conchas</th>
                </tr>
              </thead>
              <tbody>
                {top.map((entry) => (
                  <tr key={entry.userId} className="border-t-2 border-ink/10">
                    <td className="px-4 py-3 font-display">{entry.posicao}</td>
                    <td className="px-4 py-3">
                      <Link href={`/profile/${entry.nick}`} className="font-semibold hover:underline">
                        {entry.nick}
                      </Link>
                    </td>
                    <td className="hidden px-4 py-3 capitalize text-ink/60 sm:table-cell">{entry.characterId}</td>
                    <td className="px-4 py-3 text-right font-display text-gold-600">
                      {formatNumber(entry.valor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* CTA final */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#1b1330] via-[#0d0a1a] to-[#050409] py-16 text-cream">
        <div className="water-strip absolute inset-x-0 top-0 h-3 opacity-70" aria-hidden />
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-3xl text-cream sm:text-4xl">A rede está na água. Só falta você.</h2>
          <p className="mt-3 text-water-100/80">
            Crie sua casinha, escolha um personagem e descubra o que o fundo do lago guarda para você.
          </p>
          <Link href="/sign-up" className="pixel-btn pixel-btn-gold mt-6 inline-flex px-6 py-3 text-base">
            Criar conta gratuita
          </Link>
          <p className="mt-3 text-xs uppercase tracking-widest text-water-100/50">Sem cartão. Sem pay-to-win.</p>
        </div>
      </section>
    </>
  );
}
