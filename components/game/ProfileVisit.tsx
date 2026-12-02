"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import Link from "next/link";

interface Isca {
  itemId: string;
  nome: string;
  quantidade: number;
}

export function ProfileVisit({
  nick,
  logado,
}: {
  nick: string;
  logado: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [iscas, setIscas] = useState<Isca[]>([]);
  const [presente, setPresente] = useState("");
  const [estado, setEstado] = useState<{ jaVisitouHoje: boolean; podeDarPresente: boolean; visitas: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const abrir = async () => {
    if (!logado) return;
    setOpen(true);
    setLoading(true);
    setMessage(null);
    try {
      const [ghost, inv] = await Promise.all([
        fetch(`/api/visit/${nick}`, { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/inventory", { cache: "no-store" }).then((r) => r.json()),
      ]);
      if (ghost.ok) {
        setEstado({
          jaVisitouHoje: ghost.jaVisitouHoje,
          podeDarPresente: ghost.podeDarPresente,
          visitas: ghost.visitas,
        });
      } else {
        setMessage(ghost.error ?? "Não foi possível carregar o lago.");
      }
      if (inv.ok) {
        setIscas(
          (inv.items ?? [])
            .filter((item: { tipo: string }) => item.tipo === "ISCA")
            .map((item: { itemId: string; nome: string; quantidade: number }) => ({
              itemId: item.itemId,
              nome: item.nome,
              quantidade: item.quantidade,
            })),
        );
      }
    } catch {
      setMessage("Falha de conexão.");
    } finally {
      setLoading(false);
    }
  };

  const visitar = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/visit/${nick}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ presente: presente || null }),
      });
      const json = await response.json();
      setMessage(json.ok ? json.mensagem : json.error ?? "Não foi possível visitar.");
      if (json.ok) {
        router.refresh();
        setOpen(false);
      }
    } catch {
      setMessage("Falha de conexão.");
    } finally {
      setLoading(false);
    }
  };

  if (!logado) {
    return (
      <Link href="/sign-in" className="pixel-btn pixel-btn-gold pixel-btn-sm">
        Entrar para visitar
      </Link>
    );
  }

  return (
    <>
      <Button size="sm" variant="gold" onClick={abrir}>
        Visitar lago
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title={`Visitar o lago de ${nick}`} size="sm">
        {loading && <p className="text-sm text-ink/60">Chegando na beira do lago…</p>}
        {message && (
          <p className="rounded-pixel border-2 border-gold-500/40 bg-gold-300/20 px-3 py-2 text-sm">{message}</p>
        )}
        {estado && (
          <div className="space-y-3">
            <p className="text-sm text-ink/70">
              {estado.visitas} {estado.visitas === 1 ? "visita" : "visitas"} até hoje. Você pode visitar uma vez
              por dia.
            </p>
            {estado.jaVisitouHoje ? (
              <p className="rounded-pixel border-2 border-leaf-500/40 bg-leaf-300/20 px-3 py-2 text-sm">
                Você já passou por aqui hoje. Volte amanhã!
              </p>
            ) : (
              <>
                {estado.podeDarPresente && (
                  <label className="block">
                    <span className="mb-1 block font-display text-[11px] uppercase tracking-widest text-ink/55">
                      Deixar uma isca de presente (opcional)
                    </span>
                    <select className="pixel-input" value={presente} onChange={(event) => setPresente(event.target.value)}>
                      <option value="">Só um like</option>
                      {iscas.map((isca) => (
                        <option key={isca.itemId} value={isca.itemId}>
                          {isca.nome} ({isca.quantidade})
                        </option>
                      ))}
                    </select>
                    {iscas.length === 0 && (
                      <span className="mt-1 block text-[11px] text-ink/45">
                        Você não tem iscas na mochila — ainda pode deixar um like.
                      </span>
                    )}
                  </label>
                )}
                <Button variant="water" onClick={visitar} loading={loading} className="w-full">
                  Confirmar visita
                </Button>
              </>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
