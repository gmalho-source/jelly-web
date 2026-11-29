import { PARAMETROS_DO_ENDERECO, type Origem } from "@/lib/origem";

/**
 * A origem da visita, guardada no browser durante a sessão.
 *
 * Quem chega por um anúncio raramente envia o formulário na página onde
 * entrou: lê os projetos, volta, vai aos contactos. Sem isto, as UTM e o gclid
 * ficavam no endereço da primeira página e perdiam-se ao primeiro clique.
 *
 * Guarda-se na `sessionStorage` (morre quando o separador fecha) e não num
 * cookie: só serve para acompanhar o pedido que a própria pessoa envia, nunca
 * sai do browser sem esse envio, e não segue ninguém de visita para visita.
 *
 * Fica a primeira página da sessão. A exceção é uma visita que começou sem
 * campanha (direta, ou de outro site) e depois passou por um anúncio: aí a
 * página com UTM ou gclid substitui a primeira, porque é ela que explica o
 * contacto.
 */
const CHAVE = "jelly:origem";

const temCampanha = (origem: Origem) => Boolean(origem.utm_source || origem.utm_campaign || origem.gclid);

function le(): Origem | null {
  try {
    const guardada = sessionStorage.getItem(CHAVE);
    return guardada ? (JSON.parse(guardada) as Origem) : null;
  } catch {
    return null;
  }
}

/** O site de onde se veio, sem a parte do endereço que pode trazer dados de alguém. */
function referrerDeFora(): string {
  if (!document.referrer) return "";
  try {
    const de = new URL(document.referrer);
    if (de.host === location.host) return "";
    return `${de.origin}${de.pathname}`.slice(0, 300);
  } catch {
    return "";
  }
}

/** Chamado a cada página: guarda a origem se ainda não houver uma que a explique melhor. */
export function registaOrigem() {
  if (typeof window === "undefined") return;
  const parametros = new URLSearchParams(location.search);
  const agora: Origem = {};
  for (const campo of PARAMETROS_DO_ENDERECO) {
    const valor = parametros.get(campo)?.trim();
    if (valor) agora[campo] = valor.slice(0, 300);
  }
  const guardada = le();
  if (guardada && (temCampanha(guardada) || !temCampanha(agora))) return;

  const referrer = referrerDeFora() || guardada?.referrer || "";
  if (referrer) agora.referrer = referrer;
  agora.landing = `${location.pathname}${location.search}`.slice(0, 300);
  try {
    sessionStorage.setItem(CHAVE, JSON.stringify(agora));
  } catch {
    // Sem armazenamento (navegação privada estrita): o envio leva o que a
    // página de agora souber, que é melhor do que nada.
  }
}

/** A origem guardada, ou a da página de agora se nada estiver guardado. */
export function origemDaVisita(): Origem {
  const guardada = le();
  if (guardada) return guardada;
  registaOrigem();
  return le() ?? { landing: location.pathname, ...(referrerDeFora() ? { referrer: referrerDeFora() } : {}) };
}

/** Junta a origem ao formulário, mesmo antes de ele sair para o servidor. */
export function juntaOrigem(dados: FormData) {
  for (const [campo, valor] of Object.entries(origemDaVisita())) {
    if (valor) dados.set(campo, valor);
  }
}
