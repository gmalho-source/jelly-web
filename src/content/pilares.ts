import type { Localized } from "./types";
import { agentesLeads } from "./agentes-leads";
import { jellycare } from "./jellycare";
import { posQuantico } from "./pos-quantico";

/**
 * As páginas pilar, e o serviço debaixo do qual cada uma vive.
 *
 * Uma página pilar é uma página longa sobre um tema — o texto todo, as
 * perguntas todas — que existe para ser encontrada e citada. Não é um serviço:
 * é um assunto dentro de um serviço. Por isso não entra no menu nem na lista de
 * serviços; entra por uma chamada na página do serviço a que pertence.
 *
 * Este registo é o que liga as duas pontas. A página do serviço lê-o para saber
 * que chamadas mostrar, e o mapa do site lê-o para as incluir. Uma pilar nova é
 * uma entrada aqui e uma rota — não é código espalhado por três ficheiros com
 * um `if` pelo meio.
 */
export type Pilar = {
  /** O slug português do serviço a que pertence. */
  servico: string;
  /** A rota, tal como o next-intl a conhece. */
  rota: "/pre-qualificacao-leads-agentes-ia" | "/jellycare" | "/teste-pos-quantico";
  /** Como se chama a coisa no índice de pesquisa. Sem isto, é um guia. */
  tipo?: Localized;
  eyebrow: Localized;
  titulo: Localized;
  resumo: Localized;
  cta: Localized;
};

export const PILARES: Pilar[] = [
  {
    servico: "inteligencia-artificial",
    rota: "/pre-qualificacao-leads-agentes-ia",
    eyebrow: { pt: "Em detalhe", en: "In depth" },
    titulo: agentesLeads.titulo,
    resumo: agentesLeads.abertura.titulo,
    cta: { pt: "Ler o guia", en: "Read the guide" },
  },
  {
    servico: "tecnologia",
    rota: "/jellycare",
    eyebrow: { pt: "Depois de publicar", en: "After launch" },
    titulo: jellycare.titulo,
    resumo: jellycare.abertura.titulo,
    cta: { pt: "Ver o JellyCARE", en: "See JellyCARE" },
  },
  {
    servico: "tecnologia",
    rota: "/teste-pos-quantico",
    eyebrow: { pt: "Ferramenta", en: "Tool" },
    titulo: posQuantico.titulo,
    resumo: posQuantico.claim,
    cta: { pt: "Testar um site", en: "Test a site" },
    tipo: { pt: "ferramenta", en: "tool" },
  },
];

/** As pilares de um serviço, pelo slug português. */
export const pilaresDoServico = (slug: string) => PILARES.filter((pilar) => pilar.servico === slug);
