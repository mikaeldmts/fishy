"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function AdminBootstrap({ nick, clerkId }: { nick: string; clerkId: string }) {
  const [target, setTarget] = useState(clerkId);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const criar = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bootstrap", clerkId: target.trim() }),
      });
      const json = await response.json();
      setMessage(json.ok ? json.mensagem : json.error ?? "Falha ao criar administrador.");
      if (json.ok) setTimeout(() => window.location.reload(), 1200);
    } catch {
      setMessage("Falha de conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-sand-100 px-4 py-10">
      <div className="mx-auto max-w-xl">
        <Link href="/lake" className="font-display text-sm uppercase tracking-widest text-ink/50 hover:text-ink">
          ← voltar ao jogo
        </Link>
        <Card title="Nenhum administrador criado" subtitle="Configuração inicial do Fishy">
          <p className="text-sm text-ink/70">
            Você está logado como <strong>@{nick}</strong>. Esta tela só aparece enquanto não existe nenhum
            usuário com role ADMIN no banco. Informe o clerkId do pescador que será o primeiro administrador —
            normalmente o seu. Essa ação fica registrada no AdminLog.
          </p>

          <label className="mt-4 block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">clerkId</span>
            <input
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              className="pixel-input"
              placeholder="user_..."
            />
          </label>

          <p className="mt-2 text-[11px] text-ink/45">
            Seu clerkId está preenchido por padrão. Ele é um identificador público do Clerk, nunca a secret key.
          </p>

          {message && (
            <p className="mt-3 rounded-pixel border-2 border-gold-500/40 bg-gold-300/25 px-3 py-2 text-sm">
              {message}
            </p>
          )}

          <Button variant="gold" className="mt-4" onClick={criar} loading={loading}>
            Criar primeiro administrador
          </Button>
        </Card>
      </div>
    </div>
  );
}
