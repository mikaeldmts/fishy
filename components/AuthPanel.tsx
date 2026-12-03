"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Mode = "login" | "register";

export default function AuthPanel({ next }: { next?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Não deu para entrar. Tente de novo.");
        setLoading(false);
        return;
      }
      router.replace(next ?? "/lake");
      router.refresh();
    } catch {
      setError("Sem conexão com o servidor. Tente de novo.");
      setLoading(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  return (
    <section className="auth-card" aria-label="Entrar no Fishy">
      <div className="auth-head">
        <span aria-hidden>🎣</span>
        <span>{mode === "login" ? "Entrar no lago" : "Criar seu personagem"}</span>
      </div>

      <div className="auth-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          data-active={mode === "login"}
          className="auth-tab"
          onClick={() => switchMode("login")}
        >
          Entrar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          data-active={mode === "register"}
          className="auth-tab"
          onClick={() => switchMode("register")}
        >
          Criar conta
        </button>
      </div>

      <form className="auth-form" onSubmit={submit}>
        <div>
          <label className="label" htmlFor="nick">
            Nick
          </label>
          <input
            id="nick"
            className="field"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="ex: pescador23"
            autoComplete="username"
            maxLength={14}
            autoFocus
          />
        </div>

        <div>
          <label className="label" htmlFor="senha">
            Senha
          </label>
          <input
            id="senha"
            className="field"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="mínimo 4 caracteres"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            maxLength={72}
          />
        </div>

        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}

        <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
          {loading ? "Entrando..." : mode === "login" ? "Jogar" : "Criar e jogar"}
        </button>

        <p className="auth-note">
          Sem confirmação de e-mail. Seu avatar é gerado a partir do nick.
        </p>
      </form>

      <p className="auth-alt">
        Ao entrar você cai direto na margem do lago, junto com quem já está pescando.
      </p>
    </section>
  );
}
