"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/Button";
import { CartIcon, ShellIcon } from "@/components/ui/icons";

async function post(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return response.json();
}

export function BuyButton({
  type,
  id,
  label = "Comprar",
  variant = "gold",
  size = "sm",
  disabled,
}: {
  type: "item" | "character" | "skin" | "biome";
  id: string;
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  disabled?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const buy = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const json = await post("/api/shop/buy", { type, id });
      setMessage(json.ok ? json.mensagem : json.error ?? "Falha na compra.");
      if (json.ok) router.refresh();
    } catch {
      setMessage("Falha de conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-2">
      <Button size={size} variant={variant} onClick={buy} loading={loading} disabled={disabled} icon={<CartIcon size={12} />}>
        {label}
      </Button>
      {message && <p className="mt-1 text-[11px] leading-snug text-ink/60">{message}</p>}
    </div>
  );
}

export function SellButtons({ itemId, quantidade }: { itemId: string; quantidade: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const sell = async (qty: number) => {
    setLoading(true);
    setMessage(null);
    try {
      const json = await post("/api/shop/sell", { itemId, quantidade: qty });
      setMessage(json.ok ? json.mensagem : json.error ?? "Falha na venda.");
      if (json.ok) router.refresh();
    } catch {
      setMessage("Falha de conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="ghost" onClick={() => sell(1)} loading={loading}>
          Vender 1
        </Button>
        <Button
          size="sm"
          variant="gold"
          onClick={() => sell(quantidade)}
          loading={loading}
          icon={<ShellIcon size={11} />}
        >
          Vender {quantidade > 1 ? "tudo" : ""}
        </Button>
      </div>
      {message && <p className="mt-1 text-[11px] leading-snug text-ink/60">{message}</p>}
    </div>
  );
}
