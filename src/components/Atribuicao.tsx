"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { pushEvent } from "@/lib/gtm";
import { registaOrigem } from "@/lib/origem-no-browser";

/**
 * Duas coisas que acompanham quem visita, sem desenhar nada:
 *
 * — guarda a origem da visita (UTM, gclid, site de onde veio, página de
 *   entrada) para seguir com o formulário, esteja ele na página onde se entrou
 *   ou três cliques à frente (ver `origem-no-browser.ts`);
 *
 * — avisa o GTM dos cliques em telefone e email, em qualquer sítio da página:
 *   `phone_click` e `email_click`, com a página onde aconteceram. São ações de
 *   conversão das campanhas, como o envio do formulário e o WhatsApp
 *   (`whatsapp_click`, que tem o seu próprio componente). Um só ouvinte no
 *   documento apanha todos os links, os de hoje e os que vierem.
 */
export function Atribuicao() {
  const pagina = usePathname();

  useEffect(() => {
    registaOrigem();
  }, [pagina]);

  useEffect(() => {
    const clique = (evento: MouseEvent) => {
      const ligacao = (evento.target as Element | null)?.closest?.("a[href]");
      const href = ligacao?.getAttribute("href") ?? "";
      if (href.startsWith("tel:")) pushEvent("phone_click", { pagina: location.pathname });
      else if (href.startsWith("mailto:")) pushEvent("email_click", { pagina: location.pathname });
    };
    document.addEventListener("click", clique, { capture: true });
    return () => document.removeEventListener("click", clique, { capture: true });
  }, []);

  return null;
}
