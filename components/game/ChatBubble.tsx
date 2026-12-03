"use client";

/** Balão de fala no estilo Habbo (o sprite original fica em /bobba/chat). */
export default function ChatBubble({ text, tone = "normal" }: { text: string; tone?: "normal" | "system" }) {
  return (
    <div className={`hb-bubble${tone === "system" ? " hb-bubble-system" : ""}`}>
      <span>{text}</span>
      <i aria-hidden />
    </div>
  );
}
