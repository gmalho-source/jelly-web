"use client";

import { useEffect, useState, type ReactNode } from "react";
import { pushEvent } from "@/lib/gtm";

/**
 * Leva a página até ao formulário a deslizar, em vez do salto seco da âncora:
 * quem carrega vê de onde vem e para onde vai. Quem pediu menos movimento
 * salta, como antes. O endereço fica com `#proposta`, para o botão de voltar
 * e para quem copiar a ligação.
 */
function vaiAoFormulario(evento: React.MouseEvent<HTMLAnchorElement>) {
  const formulario = document.getElementById("proposta");
  if (!formulario) return;
  evento.preventDefault();
  const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  formulario.scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", "#proposta");
}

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
      onClick={(evento) => {
        pushEvent("cta_click", { cta_posicao: posicao, pagina: location.pathname });
        vaiAoFormulario(evento);
      }}
    >
      {children}
    </a>
  );
}

/**
 * A cápsula que flutua ao centro, no fundo do ecrã, e leva ao formulário.
 *
 * Só aparece depois de se passar pelo formulário, quando ele ficou acima do
 * ecrã: com ele à vista seria um botão a apontar para o que já se está a ver,
 * e antes dele apontava para o que vem a seguir de qualquer maneira. Quem o vê, vê-o a meio da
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
    // Só depois do formulário: quando ele ficou todo acima do ecrã. Antes de lá
    // chegar (no telemóvel, o formulário vem depois do texto de abertura) o
    // botão apontava para o que a pessoa ia ver a seguir de qualquer maneira.
    //
    // Pela posição, a cada scroll, e não por um IntersectionObserver: esse só
    // avisa quando o formulário entra ou sai do ecrã, e uma página que salta
    // por cima dele (uma âncora, o voltar atrás que repõe a posição) nunca o
    // fazia entrar — o botão não aparecia.
    let fotograma = 0;
    const ve = () => {
      fotograma = 0;
      setVisivel(formulario.getBoundingClientRect().bottom < 0);
    };
    const aoMexer = () => {
      if (!fotograma) fotograma = requestAnimationFrame(ve);
    };
    ve();
    window.addEventListener("scroll", aoMexer, { passive: true });
    window.addEventListener("resize", aoMexer, { passive: true });
    return () => {
      window.removeEventListener("scroll", aoMexer);
      window.removeEventListener("resize", aoMexer);
      cancelAnimationFrame(fotograma);
    };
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
