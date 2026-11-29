"use client";

import type { ReactNode } from "react";
import { pushEvent } from "@/lib/gtm";

/**
 * Um botão das landing pages que leva ao formulário (`#proposta`), com o
 * clique contado no GTM como `cta_click` e o sítio da página de onde partiu.
 * Não é conversão: é o que mostra que apelos à ação puxam pelo formulário.
 */
export function ChamadaParaProposta({
  posicao,
  className,
  children,
}: {
  posicao: "cabecalho" | "topo" | "meio" | "fecho";
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href="#proposta"
      className={className}
      onClick={() => pushEvent("cta_click", { cta_posicao: posicao, pagina: location.pathname })}
    >
      {children}
    </a>
  );
}
