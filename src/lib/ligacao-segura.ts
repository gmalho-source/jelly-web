/**
 * Uma ligação vinda do painel, se for segura para ir num `<a href>`.
 *
 * O que se escreve no painel entra no HTML tal e qual, e um `href` com
 * `javascript:` corre na origem do site quando alguém carrega nele: quem tem
 * acesso a um módulo do painel podia pôr código a correr na sessão de quem
 * visita (ou de quem administra). Passam só:
 *
 * — `https:` e `http:`;
 * — caminhos do próprio site (`/…`, `./…`, `../…`) e âncoras (`#…`, `?…`);
 * — `mailto:` e `tel:`, só onde o campo os aceita de propósito (`contactos`),
 *   como os links no texto dos artigos.
 *
 * Fica de fora `javascript:`, `data:`, `vbscript:` e qualquer outro esquema,
 * os endereços sem esquema que começam por `//` ou `\` (o browser lê-os como
 * outro domínio), e valores com caracteres de controlo, que servem para
 * disfarçar um esquema («java\tscript:»). Sem ligação válida devolve nada, e
 * quem desenha não põe âncora.
 */
const ESQUEMAS = new Set(["https:", "http:"]);
const CONTACTOS = new Set(["mailto:", "tel:"]);

export function ligacaoSegura(valor: unknown, { contactos = false }: { contactos?: boolean } = {}): string | undefined {
  if (typeof valor !== "string") return undefined;
  const limpo = valor.trim();
  if (!limpo || /[\u0000-\u001f\u007f]/.test(limpo)) return undefined;
  if (/^[/\\]{2}/.test(limpo) || limpo.startsWith("\\") || limpo.startsWith("/\\")) return undefined;
  if (/^(\/|\.\.?\/|#|\?)/.test(limpo)) return limpo;
  try {
    const { protocol } = new URL(limpo);
    if (ESQUEMAS.has(protocol)) return limpo;
    if (contactos && CONTACTOS.has(protocol)) return limpo;
  } catch {
    // Sem esquema e sem barra à frente («www.exemplo.pt»): não é um endereço.
  }
  return undefined;
}
