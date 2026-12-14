#!/usr/bin/env node
/**
 * Refaz `src/lib/pos-quantico/ancoras-do-chrome.ts` a partir do Chromium.
 *
 * O Chrome anuncia, no primeiro recado de cada ligação, as autoridades em que
 * confia e que têm um identificador (`trust_anchors`). A lista vive no código
 * do Chromium e muda quando uma autoridade entra, sai ou troca de intermédias.
 * Este guião vai buscá-la e escreve o ficheiro de que o teste pós-quântico
 * precisa para se apresentar como o Chrome.
 *
 *   node scripts/ancoras-do-chrome.mjs
 *
 * Convém correr quando o google.com (ou outro site que se saiba estar numa
 * cadeia P-256) deixar de dar o aviso, e de qualquer modo antes de 12 de março
 * de 2027, que é quando caducam as intermédias da Let's Encrypt que lá estão.
 */
import { createHash, X509Certificate } from "node:crypto";
import { writeFileSync } from "node:fs";

const ORIGEM = "https://chromium.googlesource.com/chromium/src/+/main/net/data/ssl/chrome_root_store";
const DESTINO = new URL("../src/lib/pos-quantico/ancoras-do-chrome.ts", import.meta.url);

/** O Gitiles entrega os ficheiros em base64. */
async function busca(ficheiro) {
  const resposta = await fetch(`${ORIGEM}/${ficheiro}?format=TEXT`);
  if (!resposta.ok) throw new Error(`${ficheiro}: ${resposta.status}`);
  return Buffer.from(await resposta.text(), "base64").toString("utf8");
}

const [lista, raizes, intermedias] = await Promise.all([
  busca("root_store.textproto"),
  busca("root_store.certs"),
  busca("additional.certs"),
]);

const porResumo = new Map();
for (const [, corpo] of `${raizes}\n${intermedias}`.matchAll(
  /-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g,
)) {
  const der = Buffer.from(corpo, "base64");
  porResumo.set(createHash("sha256").update(der).digest("hex"), der);
}

const versao = lista.match(/^version_major: (\d+)/m)?.[1] ?? "?";
const ancoras = [];
for (const [, tipo, corpo] of lista.matchAll(/^(trust_anchors|additional_certs) \{\n([\s\S]*?)\n\}/gm)) {
  const identificador = corpo.match(/trust_anchor_id: "((?:\\x[0-9a-f]{2})+)"\s+# ([\d.]+)/);
  if (!identificador) continue;
  const resumo = corpo.match(/sha256_hex: "([0-9a-f]{64})"/)?.[1];
  const der = resumo && porResumo.get(resumo);
  if (!der) throw new Error(`falta o certificado ${resumo}`);
  const nome = new X509Certificate(der).subject.match(/^CN=(.*)$/m)?.[1] ?? resumo;
  ancoras.push({
    id: identificador[1].replaceAll("\\x", ""),
    oid: identificador[2],
    nome,
    // Das raízes basta o identificador: o Node já as traz. As intermédias que o
    // Chrome trata como âncoras têm de vir connosco, porque um servidor que as
    // reconheça deixa de as enviar.
    certificado: tipo === "additional_certs" ? der.toString("base64") : undefined,
  });
}
if (ancoras.length < 10) throw new Error(`só ${ancoras.length} âncoras: o formato da lista mudou?`);

const linhas = ancoras.map(
  (a) =>
    `  // ${a.oid} · ${a.nome}\n  { id: "${a.id}"${a.certificado ? `,\n    certificado:\n      "${a.certificado}"` : ""} },`,
);

writeFileSync(
  DESTINO,
  `/**
 * As âncoras de confiança que o Chrome anuncia no primeiro recado.
 *
 * Ficheiro gerado — não editar à mão. Refaz-se com
 * \`node scripts/ancoras-do-chrome.mjs\`, que explica de onde isto vem e quando
 * convém refazê-lo.
 *
 * Chrome Root Store, versão ${versao}, lida a ${new Date().toISOString().slice(0, 10)}.
 */

export type Ancora = {
  /** O identificador, em hexadecimal, tal como vai no recado. */
  id: string;
  /**
   * O certificado, em base64, quando a âncora é uma autoridade intermédia: o
   * servidor que a reconhece não a envia, e sem ele não se fecha a cadeia.
   */
  certificado?: string;
};

// prettier-ignore
export const ANCORAS_DO_CHROME: Ancora[] = [
${linhas.join("\n")}
];
`,
);
console.log(`${ancoras.length} âncoras, versão ${versao} → ${DESTINO.pathname}`);
