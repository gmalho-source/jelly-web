"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** As landing pages das campanhas: `/lp/...`, só em português. */
export const eLandingPage = (caminho: string | null) => Boolean(caminho && /^\/lp(\/|$)/.test(caminho));

/**
 * O menu e o rodapé do site, menos nas landing pages.
 *
 * Uma landing page de campanha tem uma saída: o formulário. O menu do site são
 * trinta saídas, e cada uma é um clique pago que não volta. As landing pages
 * trazem o seu cabeçalho e o seu rodapé, mínimos; o resto do site fica igual.
 *
 * Decide pelo caminho, que o servidor também conhece: a página chega já sem
 * menu, sem piscar.
 */
export function ForaDasCampanhas({ children }: { children: ReactNode }) {
  return eLandingPage(usePathname()) ? null : <>{children}</>;
}
