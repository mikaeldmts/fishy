"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Remonta o conteúdo a cada rota para a animação de entrada rodar de novo. */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="animate-rise">
      {children}
    </div>
  );
}
