"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * As landing pages das campanhas: `/lp/...`, só em português.
 *
 * Com ou sem a língua à frente: no browser o caminho é o público (`/lp/...`),
 * mas a página publicada é desenhada no caminho interno, depois da reescrita
 * do next-intl (`/pt/lp/...`). Em desenvolvimento só se via o primeiro, e em
 * produção o menu aparecia.
 */
export const eLandingPage = (caminho: string | null) => Boolean(caminho && /^\/(?:pt\/|en\/)?lp(?:\/|$)/.test(caminho));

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
