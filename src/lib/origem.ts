/**
 * De onde vem um contacto, e o que a pessoa procura.
 *
 * Partilhado pelos dois lados: o browser guarda a origem e junta-a ao
 * formulário (`origem-no-browser.ts`), o servidor lê-a do formulário, grava-a
 * na mensagem e põe-na no email. Os nomes dos campos são os do Google Analytics
 * e do Google Ads (`utm_source`, `gclid`…), para quem lê o email não ter de
 * traduzir nada.
 */

/** Os campos da origem, pela ordem em que aparecem no email e no painel. */
export const CAMPOS_DE_ORIGEM = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
  "referrer",
  "landing",
] as const;

export type CampoDeOrigem = (typeof CAMPOS_DE_ORIGEM)[number];
export type Origem = Partial<Record<CampoDeOrigem, string>>;

/** As UTM e os identificadores de clique que o endereço pode trazer. */
export const PARAMETROS_DO_ENDERECO = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid", "fbclid"] as const;

export const ROTULOS_DA_ORIGEM: Record<CampoDeOrigem, string> = {
  utm_source: "utm_source",
  utm_medium: "utm_medium",
  utm_campaign: "utm_campaign",
  utm_term: "utm_term",
  utm_content: "utm_content",
  gclid: "gclid",
  gbraid: "gbraid",
  wbraid: "wbraid",
  fbclid: "fbclid",
  referrer: "Site de origem",
  landing: "Página de entrada",
};

/** Um limite por campo: chega para qualquer UTM ou endereço verdadeiro. */
const LIMITE = 300;

/** A origem que veio com o formulário, limpa e cortada. Só no servidor. */
export function origemDoFormulario(dados: FormData): Origem {
  const origem: Origem = {};
  for (const campo of CAMPOS_DE_ORIGEM) {
    const valor = String(dados.get(campo) ?? "")
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .trim()
      .slice(0, LIMITE);
    if (valor) origem[campo] = valor;
  }
  return origem;
}

/**
 * A fonte que se lê primeiro: a `utm_source`, ou, sem ela, o domínio de onde
 * a pessoa veio. O ChatGPT nem sempre põe `utm_source=chatgpt.com` nos links,
 * mas o browser diz quase sempre que se veio de lá.
 */
export function fonteDe(origem: Origem): string {
  if (origem.utm_source) return origem.utm_source;
  if (origem.gclid || origem.gbraid || origem.wbraid) return "google (gclid)";
  if (origem.fbclid) return "meta (fbclid)";
  if (origem.referrer) {
    try {
      return `${new URL(origem.referrer).hostname.replace(/^www\./, "")} (referrer)`;
    } catch {
      return origem.referrer;
    }
  }
  return "direto";
}

/**
 * «O que procura?» — a pergunta que separa um pedido de proposta do resto.
 *
 * Só a primeira resposta conta como conversão nas campanhas: o GTM recebe o
 * valor no evento do envio (`tipo_pedido`) e filtra por ele. As outras duas
 * chegam na mesma à casa, mas não abrem negócio no Pipedrive.
 */
export const PEDIDOS = [
  {
    value: "proposta",
    label: { pt: "Preciso de uma proposta de serviços", en: "I need a proposal for services" },
  },
  {
    value: "parceria",
    label: { pt: "Parceria ou fornecimento de serviços", en: "Partnership or supplying services" },
  },
  {
    value: "emprego",
    label: { pt: "Oportunidade de emprego ou colaboração", en: "Job opportunity or collaboration" },
  },
] as const;

export type Pedido = (typeof PEDIDOS)[number]["value"];

export const ePedido = (valor: string): valor is Pedido => PEDIDOS.some((pedido) => pedido.value === valor);

/** De que formulário veio a mensagem: a página de contactos ou uma landing page. */
export const FORMULARIOS = ["contacto", "lp-marketing", "lp-paid-media", "lp-ia"] as const;
export type Formulario = (typeof FORMULARIOS)[number];
export const eFormulario = (valor: string): valor is Formulario => (FORMULARIOS as readonly string[]).includes(valor);

export const NOME_DO_FORMULARIO: Record<Formulario, string> = {
  contacto: "Contactos",
  "lp-marketing": "Landing · Marketing digital",
  "lp-paid-media": "Landing · Paid media",
  "lp-ia": "Landing · Inteligência artificial",
};

/**
 * De que plataforma de anúncios veio a visita, quando se consegue saber.
 *
 * O Google Ads põe `gclid` no endereço (ou `gbraid`/`wbraid`, em iPhone), e o
 * Meta põe `fbclid`. Sem esses, conta a `utm_source` das campanhas. O resto
 * (LinkedIn, TikTok, uma campanha sem marcação) fica por saber.
 */
export function plataformaDeAnuncios(origem: Origem): "Google Ads" | "Meta Ads" | null {
  const fonte = (origem.utm_source ?? "").toLowerCase();
  if (origem.gclid || origem.gbraid || origem.wbraid || /google|adwords/.test(fonte)) return "Google Ads";
  if (origem.fbclid || /facebook|instagram|meta|^fb$|^ig$/.test(fonte)) return "Meta Ads";
  return null;
}

/**
 * A etiqueta do negócio no Pipedrive para os pedidos das landing pages, que só
 * servem campanhas pagas: «Origem - Google Ads» ou «Origem - Meta Ads» quando
 * se sabe a plataforma, «Origem - Paid Media» quando não. A página de
 * contactos não leva etiqueta.
 */
export function etiquetaNoPipedrive(formulario: Formulario, origem: Origem): string | undefined {
  if (formulario === "contacto") return undefined;
  const plataforma = plataformaDeAnuncios(origem);
  return plataforma ? `Origem - ${plataforma}` : "Origem - Paid Media";
}
