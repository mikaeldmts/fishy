import { redirect } from "next/navigation";
import AuthPanel from "@/components/AuthPanel";
import LakeHero from "@/components/LakeHero";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

async function onlineCount(): Promise<number> {
  try {
    const rows = await db()`
      select count(*)::int as total from room_players where last_seen > now() - interval '20 seconds'
    `;
    return (rows[0] as { total: number } | undefined)?.total ?? 0;
  } catch {
    return 0;
  }
}

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/lake");

  const online = await onlineCount();

  return (
    <main className="landing">
      <header className="landing-head">
        <div className="logo">
          <span className="logo-fish" aria-hidden>
            🐟
          </span>
          <span className="logo-word">FISHY</span>
          <p className="logo-sub">hotel de pesca</p>
        </div>
        <div className="head-live">
          <span className="live-dot" aria-hidden />
          <span>{online} pescando agora</span>
        </div>
      </header>

      <section className="landing-body">
        <div className="hero-wrap">
          <LakeHero />
          <div className="hero-tag">
            <h1>O lago está aberto.</h1>
            <p>
              Escolha um canto na margem, jogue a linha e espere o bote. Todo mundo que entra cai na
              mesma sala — pescaria boa é pescaria acompanhada.
            </p>
          </div>
        </div>

        <AuthPanel />
      </section>

      <footer className="landing-foot">
        <span>Fishy · pescaria em tempo real num lago pixelado</span>
        <span>Clique no chão para andar · clique na água para pescar</span>
      </footer>
    </main>
  );
}
