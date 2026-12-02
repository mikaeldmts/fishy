"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";

type Mode = "sign-in" | "sign-up";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [nick, setNick] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const signUp = mode === "sign-up";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(signUp ? "/api/auth/sign-up" : "/api/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signUp ? { nick, email, password } : { email, password }),
      });

      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) {
        setError(json?.error ?? "Não foi possível continuar. Tente novamente.");
        return;
      }

      router.replace("/lake");
      router.refresh();
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="pixel-panel max-w-md space-y-3 p-5">
      {signUp && (
        <label className="block">
          <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Nick</span>
          <input
            value={nick}
            onChange={(event) => setNick(event.target.value)}
            className="pixel-input"
            placeholder="pescador"
            autoComplete="username"
            minLength={3}
            maxLength={16}
            required
          />
        </label>
      )}

      <label className="block">
        <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">E-mail</span>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="pixel-input"
          placeholder="voce@exemplo.com"
          autoComplete="email"
          required
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Senha</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="pixel-input"
          placeholder={signUp ? "mínimo de 8 caracteres" : "sua senha"}
          autoComplete={signUp ? "new-password" : "current-password"}
          minLength={signUp ? 8 : undefined}
          required
        />
      </label>

      {error && (
        <p className="rounded-pixel border-2 border-coral-500/40 bg-coral-300/25 px-3 py-2 text-sm">{error}</p>
      )}

      <Button type="submit" variant={signUp ? "gold" : "water"} loading={loading} className="w-full">
        {signUp ? "Criar conta e pescar" : "Entrar no lago"}
      </Button>

      <p className="text-center text-xs text-ink/55">
        {signUp ? (
          <>
            Já tem conta?{" "}
            <Link href="/sign-in" className="font-semibold text-water-600 hover:underline">
              Entrar
            </Link>
          </>
        ) : (
          <>
            Primeira vez por aqui?{" "}
            <Link href="/sign-up" className="font-semibold text-water-600 hover:underline">
              Criar conta
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
