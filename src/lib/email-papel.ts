import { SITE_URL } from "@/lib/seo";

/**
 * O papel de carta da casa: o que envolve qualquer email que o site envie.
 *
 * Um email não é uma página. Não há folha de estilos, não há fontes da casa
 * — nenhum cliente de email carrega uma —, metade das caixas começa com as
 * imagens desligadas e o Outlook ainda desenha tabelas. Por isso: tabelas,
 * estilos na linha, uma fonte que exista em qualquer máquina, e um desenho que
 * continua a ler-se com o logótipo em falta.
 *
 * O logótipo é servido pelo próprio site (`/brand/…-email.png`) e leva ao site.
 * Um PNG e não o SVG que a casa usa nas páginas: o Gmail não desenha SVG.
 */

/**
 * A identificação da casa. Está aqui e não espalhada porque a morada e o
 * telefone aparecem no rodapé de cada carta e outra vez na versão em texto — e
 * um contacto errado em metade dos sítios é pior do que errado em todos.
 */
export const CASA = {
  nome: "Jelly · Digital Agency",
  /** O nome que está na certidão, para a identificação legal. */
  legal: "Jelly - Digital Agency, Lda.",
  vat: "PT509686605",
  rua: "Rua Dom João V, 29C",
  local: "1250-089 Lisboa · Portugal",
  email: "hello@jelly.pt",
  talento: "talent@jelly.pt",
  /** Como se lê. */
  telefone: "(+351) 915 098 769",
  /** Como se liga: sem espaços nem parêntesis, que é o que o `tel:` aceita. */
  telefoneLigar: "+351915098769",
} as const;

const RED = "#dd364a";
const INK = "#151719";
const PAPER = "#f4f6f8";
const TEXTO = "#2a384a";
const SUAVE = "#78848f";
const LINHA = "#e2e6ea";

const SANS = "Poppins,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";

/** Texto de fora nunca entra em bruto no HTML. */
export function escapa(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Parágrafos e mudanças de linha do que a pessoa escreveu, sem lhe tocar. */
function paragrafos(valor: string): string {
  return escapa(valor).replace(/\r?\n/g, "<br>");
}

export type Papel = {
  locale: "pt" | "en";
  /** Assunto — repetido no <title>, que alguns clientes mostram. */
  titulo: string;
  /** A linha de pré-visualização na lista da caixa de entrada. */
  antevisao: string;
  /** Sobretítulo curto, em maiúsculas. */
  sobretitulo: string;
  /** O título grande. Sem ele, o corpo começa em cima. */
  cabeca?: string;
  /** O corpo, já em HTML. */
  corpo: string;
  /**
   * Para quem é o rodapé. O aviso que chega à casa não precisa da morada nem da
   * política de privacidade — precisa de dizer de onde veio.
   */
  rodape?: "cliente" | "interno" | "prestador";
};

const RODAPE = {
  pt: {
    porque: "Recebeu este email porque enviou uma mensagem em",
    prestador: "Recebeu este email porque tem ficha de prestador na Jelly.",
    contactos: "/contactos",
    privacidade: "Política de privacidade",
    talento: "Candidaturas",
  },
  en: {
    porque: "You received this email because you sent us a message at",
    prestador: "You received this email because you are registered as a Jelly supplier.",
    contactos: "/en/contact",
    privacidade: "Privacy policy",
    talento: "Careers",
  },
} as const;

export function papel({ locale, titulo, antevisao, sobretitulo, cabeca, corpo, rodape = "cliente" }: Papel): string {
  const r = RODAPE[locale];
  // O endereço escrito vem do endereço a que o link leva. Antes do lançamento o
  // site vive num domínio de pré-produção, e um rodapé a dizer «www.jelly.pt»
  // por cima de um link que vai para outro sítio é uma mentira pequena que se
  // publica sozinha.
  const dominio = SITE_URL.replace(/^https?:\/\//, "");
  const prefixo = locale === "pt" ? "" : "/en";
  const privacidade = `${SITE_URL}${prefixo}/legal/politica-de-privacidade-2`;

  return `<!doctype html>
<html lang="${locale}" style="margin:0;padding:0">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapa(titulo)}</title>
<style>
  /* O pouco que quase todos os clientes respeitam: o telefone e os links. */
  a { color: ${RED}; }
  @media (max-width: 620px) {
    .caixa { padding: 28px 22px !important; }
    .cabeca { font-size: 26px !important; line-height: 1.2 !important; }
    .margem { padding: 20px 14px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${PAPER};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">

<!-- A linha que a caixa de entrada mostra ao lado do assunto. Sem isto, mostra
     as primeiras palavras do email, que são as do logótipo. -->
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">${escapa(antevisao)}&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;</div>

<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:${PAPER}">
<tr><td align="center" class="margem" style="padding:32px 16px 40px">

  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;width:100%">

    <!-- Logótipo. Leva ao site, e o texto alternativo faz o trabalho quando as
         imagens vêm desligadas — que é como metade das caixas abre. -->
    <tr><td style="padding:0 4px 22px">
      <a href="${SITE_URL}" style="text-decoration:none;display:inline-block">
        <img src="${SITE_URL}/brand/jelly-wordmark-red-email.png" width="108" height="41" alt="Jelly"
             style="display:block;width:108px;height:41px;border:0;outline:none;text-decoration:none;font:700 26px/41px ${SERIF};color:${RED}">
      </a>
    </td></tr>

    <tr><td class="caixa" style="background:#ffffff;border-radius:14px;padding:40px 40px 36px">

      <p style="margin:0 0 18px;font:600 11px/1.4 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${RED}">${escapa(sobretitulo)}</p>

      ${cabeca ? `<h1 class="cabeca" style="margin:0 0 22px;font:600 30px/1.15 ${SERIF};letter-spacing:-.02em;color:${INK};mso-line-height-rule:exactly">${escapa(cabeca)}</h1>` : ""}

      ${corpo}

    </td></tr>

    <!-- Identificação e contactos. -->
    <tr><td style="padding:30px 8px 0">
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        <tr><td style="border-top:1px solid ${LINHA};padding-top:22px">

          ${
            rodape === "interno"
              ? `<p style="margin:0;font:400 12px/1.6 ${SANS};color:${SUAVE}">Aviso automático do site &middot; <a href="${SITE_URL}/admin" style="color:${SUAVE}">painel</a></p>`
              : `
          <p style="margin:0 0 10px;font:600 13px/1.5 ${SANS};color:${INK}">${CASA.nome}</p>

          <p style="margin:0 0 14px;font:400 13px/1.7 ${SANS};color:${SUAVE}">
            ${CASA.rua} &middot; ${CASA.local}<br>
            <a href="tel:${CASA.telefoneLigar}" style="color:${TEXTO};text-decoration:none">${CASA.telefone}</a>
            &nbsp;&middot;&nbsp;
            <a href="mailto:${CASA.email}" style="color:${TEXTO};text-decoration:none">${CASA.email}</a>
            &nbsp;&middot;&nbsp;
            <a href="${SITE_URL}" style="color:${TEXTO};text-decoration:none">${dominio}</a><br>
            <a href="mailto:${CASA.talento}" style="color:${SUAVE};text-decoration:none">${r.talento}: ${CASA.talento}</a>
          </p>

          <p style="margin:0 0 10px;font:400 12px/1.6 ${SANS};color:${SUAVE}">
            ${
              // O prestador não nos mandou mensagem nenhuma: recebe isto por ter ficha.
              rodape === "prestador" ? r.prestador : `${r.porque} <a href="${SITE_URL}${r.contactos}" style="color:${SUAVE}">${dominio}${r.contactos}</a>.`
            }
            <a href="${privacidade}" style="color:${SUAVE}">${r.privacidade}</a>.
          </p>

          <p style="margin:0;font:400 11px/1.6 ${SANS};color:${SUAVE}">${CASA.legal} &middot; VAT ${CASA.vat}</p>`
          }

        </td></tr>
      </table>
    </td></tr>

  </table>

</td></tr>
</table>
</body>
</html>`;
}

/** Um parágrafo do corpo, com o estilo já posto. */
export function p(html: string, margem = "0 0 18px"): string {
  return `<p style="margin:${margem};font:400 15px/1.7 ${SANS};color:${TEXTO}">${html}</p>`;
}

/**
 * O recibo: o que a pessoa escreveu, devolvido.
 *
 * É a parte que o email antigo não tinha e que mais falta faz — quem envia um
 * briefing por um formulário fica sem cópia dele, e a única prova de que
 * chegou como devia é vê-lo de volta.
 */
export function recibo(titulo: string, linhas: { rotulo: string; valor: string }[], mensagem: string): string {
  const campos = linhas
    .filter((linha) => linha.valor)
    .map(
      (linha) =>
        `<tr>
          <td style="padding:0 14px 8px 0;font:600 12px/1.5 ${SANS};color:${SUAVE};white-space:nowrap;vertical-align:top;width:1%">${escapa(linha.rotulo)}</td>
          <td style="padding:0 0 8px;font:400 14px/1.5 ${SANS};color:${INK};vertical-align:top">${escapa(linha.valor)}</td>
        </tr>`,
    )
    .join("");

  return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 26px">
  <tr><td style="background:${PAPER};border-left:3px solid ${RED};border-radius:0 8px 8px 0;padding:20px 22px">
    <p style="margin:0 0 14px;font:600 11px/1.4 ${SANS};letter-spacing:.12em;text-transform:uppercase;color:${SUAVE}">${escapa(titulo)}</p>
    ${campos ? `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 14px">${campos}</table>` : ""}
    ${mensagem ? `<p style="margin:0;font:400 15px/1.7 ${SANS};color:${TEXTO}">${paragrafos(mensagem)}</p>` : ""}
  </td></tr>
</table>`;
}

/** Um link que se lê como botão. Sem CSS de fora, é uma célula com fundo. */
export function botao(href: string, texto: string, principal = true): string {
  const fundo = principal ? RED : "#ffffff";
  const cor = principal ? "#ffffff" : INK;
  const borda = principal ? RED : LINHA;
  return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" style="display:inline-block;margin:0 8px 8px 0">
  <tr><td style="background:${fundo};border:1px solid ${borda};border-radius:6px">
    <a href="${href}" style="display:inline-block;padding:11px 20px;font:500 14px/1 ${SANS};color:${cor};text-decoration:none">${escapa(texto)}</a>
  </td></tr>
</table>`;
}

/**
 * Texto simples em parágrafos de HTML.
 *
 * Existe para os emails cujo texto se escreve à mão no painel — os que vão aos
 * candidatos. Quem escreve escreve texto, e é o papel que trata do resto: pedir
 * HTML a quem está a redigir uma recusa com cuidado era pedir a coisa errada.
 *
 * A primeira linha de um parágrafo pode terminar sem linha em branco a seguir
 * (uma assinatura, por exemplo), e essas mudanças de linha mantêm-se.
 */
export function corpoDeTexto(texto: string): string {
  return texto
    .trim()
    .split(/\n\s*\n/)
    .map((bloco) => p(escapa(bloco.trim()).replace(/\n/g, "<br>")))
    .join("\n");
}
