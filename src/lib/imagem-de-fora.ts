import dns from "node:dns/promises";
import { BlockList, isIP } from "node:net";

/**
 * Uma imagem pedida a um endereço de fora, pelo servidor.
 *
 * Serve o Markdown importado (as imagens com endereço) e as opções com
 * imagem dos inquéritos que vêm do Typeform. Quem escolhe o endereço é quem
 * escreve o Markdown, ou o Typeform — e o servidor não pode ir aonde lhe
 * mandarem: por trás dele há endereços que só ele alcança (os metadados da
 * nuvem em 169.254.169.254, serviços em localhost, a rede interna). Por isso:
 *
 * — só `https`;
 * — o nome tem de resolver só para endereços públicos: localhost, redes
 *   privadas, link-local e afins ficam de fora, e o mesmo para um IP escrito
 *   à mão;
 * — os redireccionamentos não se seguem às cegas: cada destino volta a ser
 *   validado, até três saltos;
 * — só jpeg, png, webp ou gif, pelo tipo que o servidor diz e não pelo nome;
 * — no máximo 4,5 MB, o mesmo tecto de um upload de imagem pelo painel (o
 *   limite da Vercel para o corpo de uma função), contado enquanto chega, sem
 *   confiar no `content-length`.
 *
 * O que fica por fechar: entre validar o nome e ligar, o DNS pode mudar de
 * resposta. Fechar isso obrigava a ligar ao IP validado à mão; para endpoints
 * que só quem tem sessão no painel usa, a validação antes chega.
 */

const TIPOS = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

/** O mesmo tecto de uma imagem carregada pelo painel. */
export const TECTO_DA_IMAGEM = 4_500_000;

const SALTOS = 3;

const VEDADOS = new BlockList();
for (const [rede, prefixo] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const) {
  VEDADOS.addSubnet(rede, prefixo, "ipv4");
}
for (const [rede, prefixo] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  VEDADOS.addSubnet(rede, prefixo, "ipv6");
}

/** Se um IP é de uso interno (privado, local, reservado). */
export function ipInterno(ip: string): boolean {
  const versao = isIP(ip);
  if (versao === 4) return VEDADOS.check(ip, "ipv4");
  if (versao === 6) {
    // Um IPv4 escrito como IPv6 (::ffff:10.0.0.1) conta pelo IPv4.
    const mapeado = ip.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapeado) return VEDADOS.check(mapeado[1]!, "ipv4");
    return VEDADOS.check(ip, "ipv6");
  }
  return true;
}

async function validaDestino(url: URL) {
  if (url.protocol !== "https:") throw new Error("só endereços https");
  const nome = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!nome || nome === "localhost" || nome.endsWith(".localhost") || nome.endsWith(".internal")) {
    throw new Error("endereço interno");
  }
  const enderecos = isIP(nome) ? [nome] : (await dns.lookup(nome, { all: true, verbatim: true })).map((r) => r.address);
  if (!enderecos.length || enderecos.some(ipInterno)) throw new Error("endereço interno");
}

/** Lê o corpo até ao tecto, e pára se passar. */
async function corpoAte(resposta: Response, tecto: number): Promise<Buffer> {
  const declarado = Number(resposta.headers.get("content-length") ?? "");
  if (Number.isFinite(declarado) && declarado > tecto) throw new Error("imagem grande demais");
  const leitor = resposta.body?.getReader();
  if (!leitor) return Buffer.alloc(0);
  const partes: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.byteLength;
    if (total > tecto) {
      await leitor.cancel().catch(() => {});
      throw new Error("imagem grande demais");
    }
    partes.push(value);
  }
  return Buffer.concat(partes);
}

export type ImagemDeFora = { bytes: Buffer; tipo: string; extensao: string; url: URL };

/** Vai buscar a imagem, ou falha com uma razão que se pode mostrar a quem importou. */
export async function trazImagemDeFora(endereco: string): Promise<ImagemDeFora> {
  let url: URL;
  try {
    url = new URL(endereco);
  } catch {
    throw new Error("endereço ilegível");
  }

  for (let salto = 0; salto <= SALTOS; salto++) {
    await validaDestino(url);
    const resposta = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(20_000) });

    if (resposta.status >= 300 && resposta.status < 400) {
      const destino = resposta.headers.get("location");
      await resposta.body?.cancel().catch(() => {});
      if (!destino) throw new Error(`o endereço respondeu ${resposta.status} sem destino`);
      url = new URL(destino, url);
      continue;
    }
    if (!resposta.ok) throw new Error(`o endereço respondeu ${resposta.status}`);

    const tipo = (resposta.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
    const extensao = TIPOS.get(tipo);
    if (!extensao) {
      await resposta.body?.cancel().catch(() => {});
      throw new Error(`não é uma imagem aceite (${tipo || "sem tipo"})`);
    }
    return { bytes: await corpoAte(resposta, TECTO_DA_IMAGEM), tipo, extensao, url };
  }
  throw new Error("redireccionamentos a mais");
}
