"use client";

import { useEffect, useState, type ReactNode } from "react";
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
  posicao: "cabecalho" | "topo" | "meio" | "fecho" | "flutuante";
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

/**
 * A cápsula que flutua ao centro, no fundo do ecrã, e leva ao formulário.
 *
 * Só aparece quando o formulário está fora do ecrã: com ele à vista seria um
 * botão a apontar para o que já se está a ver. Quem o vê, vê-o a meio da
 * página, quando a decisão de pedir pode chegar a qualquer momento.
 *
 * No telemóvel fica acima da zona segura do ecrã (`safe-area-inset-bottom`,
 * a do indicador do iPhone) e é `fixed` ao fundo da janela visível, que é a
 * que o Safari e o Chrome encolhem quando mostram a barra do endereço — sobe
 * com ela, em vez de ficar por baixo. Ao centro, e estreita, para não pisar o
 * botão do WhatsApp, no canto.
 *
 * Escondida, sai também do teclado e dos leitores de ecrã (`inert`).
 */
export function BotaoFlutuanteDaProposta() {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const formulario = document.getElementById("proposta");
    if (!formulario) return;
    const observador = new IntersectionObserver(([entrada]) => setVisivel(!entrada.isIntersecting), { threshold: 0 });
    observador.observe(formulario);
    return () => observador.disconnect();
  }, []);

  return (
    <div
      inert={!visivel}
      className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center transition-[opacity,transform] duration-300 motion-reduce:transition-none print:hidden ${
        visivel ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      }`}
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 1.25rem)" }}
    >
      <ChamadaParaProposta
        posicao="flutuante"
        className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-red-texto px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] transition-colors duration-200 hover:bg-red-deep"
      >
        Pedir proposta <span aria-hidden="true">↑</span>
      </ChamadaParaProposta>
    </div>
  );
}
