import net from "node:net";
import { randomBytes } from "node:crypto";

/**
 * O princípio de uma ligação TLS, escrito à mão.
 *
 * Para saber se um servidor aceita a troca de chaves pós-quântica não é
 * preciso fazê-la: basta perguntar. Manda-se o primeiro recado de uma ligação
 * (o `ClientHello`) a dizer «só sei falar com estes grupos», sem mandar chave
 * nenhuma, e lê-se a resposta. Um servidor que conhece o grupo responde a
 * pedir a chave desse grupo (`HelloRetryRequest`); um que não conhece recusa.
 * Desliga-se a seguir — a ligação nunca chega a existir.
 *
 * Faz-se assim, e não com o `tls` do Node, por duas razões. O `tls` só oferece
 * o que o OpenSSL que traz dentro conhece, e isso muda com a versão do Node
 * onde o site corre: uma ferramenta que diz «não suporta» porque quem pergunta
 * não sabe a palavra é pior do que não ter ferramenta. E o TLS 1.0 e o 1.1, que
 * também se medem, estão desligados no OpenSSL de hoje — para perguntar por
 * eles era preciso baixar a segurança do processo inteiro. Aqui pergunta-se
 * sem falar a versão.
 */

export type Versao = "1.0" | "1.1" | "1.2" | "1.3";

const CODIGO: Record<Versao, number> = { "1.0": 0x0301, "1.1": 0x0302, "1.2": 0x0303, "1.3": 0x0304 };

/**
 * Os grupos híbridos: uma troca clássica e uma pós-quântica (ML-KEM) feitas
 * ao mesmo tempo. O primeiro é o que os browsers usam; os outros dois existem
 * na norma e aparecem em servidores que seguem regras de administração pública.
 */
export const GRUPOS_HIBRIDOS: Record<number, string> = {
  0x11ec: "X25519MLKEM768",
  0x11eb: "SecP256r1MLKEM768",
  0x11ed: "SecP384r1MLKEM1024",
};

/** X25519, P-256, P-384 e P-521: o que um cliente antigo traz. */
const GRUPOS_CLASSICOS = [0x001d, 0x0017, 0x0018, 0x0019];

const CIFRAS_13 = [0x1301, 0x1302, 0x1303];

/*
 * Para as versões antigas, a lista larga de um browser de 2015: se o servidor
 * ainda fala TLS 1.0, é com uma destas. A última (0x00ff) não é uma cifra, é
 * o aviso de renegociação segura, que alguns servidores exigem para responder.
 */
const CIFRAS_ANTIGAS = [
  0xc02b, 0xc02f, 0xc02c, 0xc030, 0xcca9, 0xcca8, 0xc023, 0xc027, 0xc024, 0xc028, 0xc009, 0xc013, 0xc00a, 0xc014,
  0x009c, 0x009d, 0x009e, 0x009f, 0x003c, 0x003d, 0x0067, 0x006b, 0x002f, 0x0035, 0x0033, 0x0039, 0xc012, 0x000a,
  0x0005, 0x0004, 0x00ff,
];

const ASSINATURAS = [
  0x0403, 0x0503, 0x0603, 0x0807, 0x0808, 0x0804, 0x0805, 0x0806, 0x0809, 0x080a, 0x080b, 0x0401, 0x0501, 0x0601,
  0x0203, 0x0201,
];

const u16 = (n: number) => Buffer.from([(n >> 8) & 0xff, n & 0xff]);
const lista16 = (valores: number[]) => Buffer.concat(valores.map(u16));
const com8 = (dados: Buffer) => Buffer.concat([Buffer.from([dados.length]), dados]);
const com16 = (dados: Buffer) => Buffer.concat([u16(dados.length), dados]);
const extensao = (tipo: number, dados: Buffer) => Buffer.concat([u16(tipo), com16(dados)]);

/**
 * O primeiro recado. Com `versao` 1.3 oferece só essa e os `grupos` pedidos,
 * sem chave; com outra, é o recado de um cliente que não sabe mais do que ela.
 */
export function primeiroRecado(dominio: string, versao: Versao, grupos: number[] = GRUPOS_CLASSICOS): Buffer {
  const moderno = versao === "1.3";

  const extensoes = [
    // O nome do site (SNI): sem ele, um servidor com vários sites responde
    // pelo primeiro que tiver, e mede-se o site errado.
    extensao(0x0000, com16(Buffer.concat([Buffer.from([0]), com16(Buffer.from(dominio, "ascii"))]))),
    extensao(0x000a, com16(lista16(moderno ? grupos : GRUPOS_CLASSICOS))),
    extensao(0x000d, com16(lista16(ASSINATURAS))),
  ];
  if (moderno) {
    extensoes.push(extensao(0x002b, com8(lista16([CODIGO["1.3"]]))));
    // A lista de chaves, vazia: é o que pede ao servidor que escolha o grupo.
    extensoes.push(extensao(0x0033, com16(Buffer.alloc(0))));
  } else {
    extensoes.push(extensao(0x000b, com8(Buffer.from([0]))));
  }

  const corpo = Buffer.concat([
    // No 1.3 a versão «de fachada» é a 1.2; a verdadeira vai na extensão.
    u16(moderno ? CODIGO["1.2"] : CODIGO[versao]),
    randomBytes(32),
    com8(moderno ? randomBytes(32) : Buffer.alloc(0)),
    com16(lista16(moderno ? CIFRAS_13 : CIFRAS_ANTIGAS)),
    Buffer.from([1, 0]),
    com16(Buffer.concat(extensoes)),
  ]);

  const recado = Buffer.concat([Buffer.from([0x01, 0, (corpo.length >> 8) & 0xff, corpo.length & 0xff]), corpo]);
  return Buffer.concat([Buffer.from([0x16, 0x03, 0x01]), com16(recado)]);
}

export type Resposta =
  /** O servidor respondeu: com que versão, e — no 1.3 — com que grupo. */
  | { tipo: "ola"; versao: number; grupo?: number; pedeChave: boolean }
  /** O servidor recusou, com o código do alerta. */
  | { tipo: "recusa"; codigo: number }
  /** Não houve resposta que se lesse: prazo, ligação cortada, outra coisa. */
  | { tipo: "nada"; porque: "prazo" | "corte" | "ilegivel" };

/** O `random` que distingue um «manda-me a chave deste grupo» de um «olá». */
const PEDE_CHAVE = Buffer.from("cf21ad74e59a6111be1d8c021e65b891c2a211167abb8c5e079e09e2c8a8339c", "hex");

/**
 * Lê o que chegou até agora. Devolve `null` enquanto faltar: a resposta pode
 * vir partida em dois pacotes, e meia resposta não é uma recusa.
 */
export function leResposta(chegou: Buffer): Resposta | null {
  let mensagens = Buffer.alloc(0);
  let onde = 0;

  while (chegou.length - onde >= 5) {
    const tipo = chegou[onde];
    const tamanho = chegou.readUInt16BE(onde + 3);
    if (chegou.length - onde - 5 < tamanho) break;
    const dados = chegou.subarray(onde + 5, onde + 5 + tamanho);
    onde += 5 + tamanho;

    if (tipo === 0x15) return { tipo: "recusa", codigo: dados[1] ?? 0 };
    if (tipo !== 0x16) return { tipo: "nada", porque: "ilegivel" };
    mensagens = Buffer.concat([mensagens, dados]);

    if (mensagens.length < 4) continue;
    if (mensagens[0] !== 0x02) return { tipo: "nada", porque: "ilegivel" };
    const fim = 4 + mensagens.readUIntBE(1, 3);
    if (mensagens.length < fim) continue;
    return leOla(mensagens.subarray(4, fim));
  }
  return null;
}

function leOla(ola: Buffer): Resposta {
  try {
    let versao = ola.readUInt16BE(0);
    const pedeChave = ola.subarray(2, 34).equals(PEDE_CHAVE);
    // Depois do `random`: o identificador de sessão, a cifra e a compressão.
    let onde = 35 + ola[34] + 3;
    let grupo: number | undefined;

    if (onde + 2 <= ola.length) {
      const fim = onde + 2 + ola.readUInt16BE(onde);
      onde += 2;
      while (onde + 4 <= fim && fim <= ola.length) {
        const tipo = ola.readUInt16BE(onde);
        const tamanho = ola.readUInt16BE(onde + 2);
        if (tipo === 0x002b && tamanho >= 2) versao = ola.readUInt16BE(onde + 4);
        if (tipo === 0x0033 && tamanho >= 2) grupo = ola.readUInt16BE(onde + 4);
        onde += 4 + tamanho;
      }
    }
    return { tipo: "ola", versao, grupo, pedeChave };
  } catch {
    return { tipo: "nada", porque: "ilegivel" };
  }
}

/** Liga, manda o recado, lê a primeira resposta e desliga. */
export function pergunta(ip: string, recado: Buffer, porta = 443, prazo = 5000): Promise<Resposta> {
  return new Promise((resolve) => {
    let chegou = Buffer.alloc(0);
    let dito = false;
    const ligacao = net.connect({ host: ip, port: porta });

    const acaba = (resposta: Resposta) => {
      if (dito) return;
      dito = true;
      ligacao.destroy();
      resolve(resposta);
    };

    ligacao.setTimeout(prazo, () => acaba({ tipo: "nada", porque: "prazo" }));
    ligacao.once("connect", () => ligacao.write(recado));
    ligacao.on("data", (pedaco: Buffer) => {
      chegou = Buffer.concat([chegou, pedaco]);
      // Um «olá» cabe em poucas centenas de bytes. Quem manda dezasseis mil sem
      // dizer nada que se leia não está a falar TLS.
      const resposta = leResposta(chegou) ?? (chegou.length > 16384 ? ({ tipo: "nada", porque: "ilegivel" } as const) : null);
      if (resposta) acaba(resposta);
    });
    ligacao.once("error", () => acaba({ tipo: "nada", porque: "corte" }));
    ligacao.once("close", () => acaba({ tipo: "nada", porque: "corte" }));
  });
}

/** O servidor aceita uma troca de chaves híbrida? Devolve o nome do grupo. */
export async function grupoHibrido(ip: string, dominio: string, porta = 443): Promise<string | null> {
  const recado = () => primeiroRecado(dominio, "1.3", Object.keys(GRUPOS_HIBRIDOS).map(Number));
  let resposta = await pergunta(ip, recado(), porta);
  // Um prazo esgotado não é um «não»: pergunta-se outra vez antes de o dizer.
  if (resposta.tipo === "nada" && resposta.porque === "prazo") resposta = await pergunta(ip, recado(), porta);
  if (resposta.tipo !== "ola" || resposta.versao !== CODIGO["1.3"] || resposta.grupo === undefined) return null;
  return GRUPOS_HIBRIDOS[resposta.grupo] ?? null;
}

/** O servidor ainda fala esta versão antiga? */
export async function falaVersao(ip: string, dominio: string, versao: Exclude<Versao, "1.3">, porta = 443): Promise<boolean> {
  const resposta = await pergunta(ip, primeiroRecado(dominio, versao), porta);
  return resposta.tipo === "ola" && resposta.versao === CODIGO[versao];
}
