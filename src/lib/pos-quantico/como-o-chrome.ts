import net from "node:net";
import tls from "node:tls";
import { brotliDecompressSync } from "node:zlib";
import {
  constants,
  createDecipheriv,
  createHash,
  createHmac,
  createPublicKey,
  diffieHellman,
  generateKeyPairSync,
  randomBytes,
  randomInt,
  verify,
  X509Certificate,
} from "node:crypto";
import { ml_kem768 } from "@noble/post-quantum/ml-kem.js";
import { ANCORAS_DO_CHROME, type Ancora } from "./ancoras-do-chrome";

/**
 * A ligação que o Chrome faz, escrita à mão até ao certificado.
 *
 * Um servidor pode ter mais de uma cadeia e escolher pela cara de quem chega,
 * e a cara está toda no primeiro recado (`ClientHello`): as cifras, os grupos,
 * as chaves que já vão lá dentro, as extensões. A Google faz isto mesmo — ao
 * Chrome entrega a cadeia curta, com a autoridade P-256, e a um cliente que não
 * se pareça com ele entrega a de RSA. O `tls` do Node não consegue parecer-se
 * com o Chrome: só diz o que o OpenSSL que traz dentro sabe dizer. Não manda a
 * lista das autoridades em que confia (`trust_anchors`), que é por onde um
 * servidor fica a saber que pode entregar a cadeia curta, nem as assinaturas
 * ML-DSA, e a chave pós-quântica (X25519MLKEM768) só a manda nos OpenSSL mais
 * novos. Medir só com ele era ler uma cadeia que quem visita o site no Chrome
 * não recebe, e dizer «sem aviso» a quem o vai ter.
 *
 * O recado é o do Chrome 156 (fim de 2026). Envelhece: quando o Chrome mudar o
 * que diz, isto tem de mudar com ele, e a lista de âncoras
 * (`ancoras-do-chrome.ts`) refaz-se com o guião que a gerou.
 *
 * Por isso o recado escreve-se aqui, peça a peça, como o Chrome o escreve. E
 * como no TLS 1.3 o certificado já vem cifrado, não chega perguntar e desligar,
 * como faz o `aperto-de-mao.ts`: faz-se a troca de chaves, derivam-se as chaves
 * do aperto de mão e abre-se a resposta até à prova de que o servidor tem a
 * chave do certificado (`CertificateVerify`). Desliga-se aí. A ligação nunca
 * chega a transportar nada.
 *
 * O que daqui sai é uma leitura, não o veredicto de um browser: só se devolve
 * uma cadeia que esteja em dia, seja deste domínio, tenha a prova do servidor
 * e chegue, assinatura a assinatura, a uma autoridade em que o Node confia.
 * Tudo o que ficar aquém disso devolve `null`, e quem decide o que dizer do
 * certificado são as ligações feitas com o `tls`, que sabem dizer o que falta.
 * Um servidor que só fale o TLS 1.2, ou que peça uma troca de chaves que não
 * seja uma das duas que o Chrome manda à primeira, também devolve `null`.
 */

export type LeituraDoChrome = {
  cifra: string;
  troca: string;
  /**
   * Do certificado do site para cima, na mesma fila em que o `tls` do Node os
   * poria: primeiro os que o servidor mandou, depois a raiz que os fecha.
   */
  certificados: X509Certificate[];
  /**
   * A fila só se fechou com uma intermédia que o Chrome traz consigo: o
   * servidor não a mandou. Quem não é o Chrome não a tem.
   */
  completada: boolean;
};

const X25519MLKEM768 = 0x11ec;
const X25519 = 0x001d;

/** As cifras do Chrome, pela ordem dele: as três do TLS 1.3 e as do 1.2. */
const CIFRAS = [
  0x1301, 0x1302, 0x1303, 0xc02b, 0xc02f, 0xc02c, 0xc030, 0xcca9, 0xcca8, 0xc013, 0xc014, 0x009c, 0x009d, 0x002f,
  0x0035,
];

type Cifra = { nome: string; resumo: "sha256" | "sha384"; algoritmo: string; chave: number };

const CIFRAS_13: Record<number, Cifra> = {
  0x1301: { nome: "TLS_AES_128_GCM_SHA256", resumo: "sha256", algoritmo: "aes-128-gcm", chave: 16 },
  0x1302: { nome: "TLS_AES_256_GCM_SHA384", resumo: "sha384", algoritmo: "aes-256-gcm", chave: 32 },
  0x1303: { nome: "TLS_CHACHA20_POLY1305_SHA256", resumo: "sha256", algoritmo: "chacha20-poly1305", chave: 32 },
};

/**
 * As assinaturas que o Chrome diz saber verificar, pela ordem dele. As três
 * primeiras são as ML-DSA, pós-quânticas, que ainda nenhuma autoridade pública
 * usa: um servidor que respondesse com uma não era lido aqui, e ficavam as
 * outras ligações. As PKCS#1 (0x0401, 0x0501, 0x0601) servem para os
 * certificados da cadeia; a prova do servidor, no TLS 1.3, só pode vir numa
 * das restantes.
 */
const ASSINATURAS = [0x0904, 0x0905, 0x0906, 0x0403, 0x0804, 0x0401, 0x0503, 0x0805, 0x0501, 0x0806, 0x0601];

const PROVAS: Record<number, { resumo: string; tipo: "ec" | "rsa" }> = {
  0x0403: { resumo: "sha256", tipo: "ec" },
  0x0503: { resumo: "sha384", tipo: "ec" },
  0x0804: { resumo: "sha256", tipo: "rsa" },
  0x0805: { resumo: "sha384", tipo: "rsa" },
  0x0806: { resumo: "sha512", tipo: "rsa" },
};

/** O `random` que distingue um «manda-me a chave de outro grupo» de um «olá». */
const PEDE_OUTRA_CHAVE = Buffer.from("cf21ad74e59a6111be1d8c021e65b891c2a211167abb8c5e079e09e2c8a8339c", "hex");

/** O que vem antes dos 32 bytes de uma chave pública X25519 num `SPKI`. */
const CABECALHO_X25519 = Buffer.from("302a300506032b656e032100", "hex");

/** Mais do que isto, num aperto de mão, não é um aperto de mão. */
const DEMASIADO = 256 * 1024;

const vazio = Buffer.alloc(0);
const u16 = (n: number) => Buffer.from([(n >> 8) & 0xff, n & 0xff]);
const lista16 = (valores: number[]) => Buffer.concat(valores.map(u16));
const com8 = (dados: Buffer) => Buffer.concat([Buffer.from([dados.length]), dados]);
const com16 = (dados: Buffer) => Buffer.concat([u16(dados.length), dados]);
const extensao = (tipo: number, dados: Buffer) => Buffer.concat([u16(tipo), com16(dados)]);

/**
 * Os valores «de enchimento» (GREASE) que o Chrome espalha pelo recado para
 * que nenhum servidor se habitue a uma lista fixa: 0x0a0a, 0x1a1a, … Seis,
 * e os dois que vão como extensão não podem ser o mesmo.
 */
function enchimentos(): number[] {
  const um = () => 0x0a0a + 0x1010 * randomInt(16);
  const valores = [um(), um(), um(), um(), um(), um()];
  while (valores[3] === valores[2]) valores[3] = um();
  return valores;
}

/** O primeiro recado do Chrome, já sem o cabeçalho do registo. */
function primeiroRecado(dominio: string, hibrida: Buffer, classica: Buffer, ancoras: Ancora[]): Buffer {
  const [daCifra, doGrupo, primeira, ultima, daVersao, daAssinatura] = enchimentos();

  const extensoes = [
    extensao(primeira, vazio),
    // O nome do site (SNI).
    extensao(0x0000, com16(Buffer.concat([Buffer.from([0]), com16(Buffer.from(dominio, "ascii"))]))),
    extensao(0x0017, vazio),
    extensao(0xff01, Buffer.from([0])),
    extensao(0x000a, com16(lista16([doGrupo, X25519MLKEM768, X25519, 0x0017, 0x0018]))),
    extensao(0x000b, com8(Buffer.from([0]))),
    extensao(0x0023, vazio),
    // HTTP/2 primeiro, como um browser.
    extensao(0x0010, com16(Buffer.concat([com8(Buffer.from("h2")), com8(Buffer.from("http/1.1"))]))),
    extensao(0x0005, Buffer.from([1, 0, 0, 0, 0])),
    extensao(0x000d, com16(lista16([daAssinatura, ...ASSINATURAS]))),
    extensao(0x0012, vazio),
    // As chaves que já vão no recado: a híbrida e a clássica. É isto que o
    // OpenSSL antigo não sabe mandar.
    extensao(
      0x0033,
      com16(
        Buffer.concat([
          u16(doGrupo),
          com16(Buffer.from([0])),
          u16(X25519MLKEM768),
          com16(hibrida),
          u16(X25519),
          com16(classica),
        ]),
      ),
    ),
    extensao(0x002d, com8(Buffer.from([1]))),
    extensao(0x002b, com8(lista16([daVersao, 0x0304, 0x0303]))),
    // «Aceito o certificado comprimido com brotli.»
    extensao(0x001b, com8(lista16([0x0002]))),
    extensao(0x44cd, com16(com8(Buffer.from("h2")))),
    // As autoridades em que o Chrome confia e que têm identificador. Um servidor
    // que reconheça uma delas escolhe a cadeia que lá vai dar, e não manda o
    // que o Chrome já tem.
    extensao(0xca34, com16(Buffer.concat(ancoras.map((ancora) => com8(Buffer.from(ancora.id, "hex")))))),
    // O ECH de fachada: o Chrome manda-o a toda a gente, cheio de acaso.
    extensao(
      0xfe0d,
      Buffer.concat([
        Buffer.from([0]),
        u16(1),
        u16(1),
        randomBytes(1),
        com16(randomBytes(32)),
        com16(randomBytes(144 + 32 * randomInt(4))),
      ]),
    ),
    extensao(ultima, Buffer.from([0])),
  ];

  const corpo = Buffer.concat([
    u16(0x0303),
    randomBytes(32),
    com8(randomBytes(32)),
    com16(lista16([daCifra, ...CIFRAS])),
    Buffer.from([1, 0]),
    com16(Buffer.concat(extensoes)),
  ]);
  return Buffer.concat([Buffer.from([0x01, 0, (corpo.length >> 8) & 0xff, corpo.length & 0xff]), corpo]);
}

type Ola = { cifra: Cifra; grupo: number; chave: Buffer };

/** Lê o «olá» do servidor. `null` se não for um TLS 1.3 com que se possa seguir. */
function leOla(ola: Buffer): Ola | null {
  try {
    if (ola.subarray(2, 34).equals(PEDE_OUTRA_CHAVE)) return null;
    let onde = 35 + ola[34];
    const cifra = CIFRAS_13[ola.readUInt16BE(onde)];
    onde += 3;
    const fim = onde + 2 + ola.readUInt16BE(onde);
    onde += 2;
    if (!cifra || fim > ola.length) return null;

    let versao = 0;
    let grupo = 0;
    let chave: Buffer | undefined;
    while (onde + 4 <= fim) {
      const tipo = ola.readUInt16BE(onde);
      const tamanho = ola.readUInt16BE(onde + 2);
      const dados = ola.subarray(onde + 4, onde + 4 + tamanho);
      if (tipo === 0x002b && tamanho === 2) versao = dados.readUInt16BE(0);
      if (tipo === 0x0033 && tamanho >= 4) {
        grupo = dados.readUInt16BE(0);
        chave = dados.subarray(4, 4 + dados.readUInt16BE(2));
      }
      onde += 4 + tamanho;
    }
    if (versao !== 0x0304 || !chave) return null;
    return { cifra, grupo, chave };
  } catch {
    return null;
  }
}

const extrai = (resumo: string, sal: Buffer, material: Buffer) => createHmac(resumo, sal).update(material).digest();

/** O `HKDF-Expand-Label` do TLS 1.3. */
function expande(resumo: string, segredo: Buffer, rotulo: string, contexto: Buffer, tamanho: number): Buffer {
  const info = Buffer.concat([u16(tamanho), com8(Buffer.from(`tls13 ${rotulo}`)), com8(contexto)]);
  let saida: Buffer = vazio;
  let bloco: Buffer = vazio;
  for (let i = 1; saida.length < tamanho; i++) {
    bloco = createHmac(resumo, segredo)
      .update(Buffer.concat([bloco, info, Buffer.from([i])]))
      .digest();
    saida = Buffer.concat([saida, bloco]);
  }
  return saida.subarray(0, tamanho);
}

/** Lê a mensagem `Certificate`: os certificados, pela ordem em que vieram. */
function leCertificados(corpo: Buffer): X509Certificate[] | null {
  try {
    let onde = 1 + corpo[0];
    const fim = onde + 3 + corpo.readUIntBE(onde, 3);
    onde += 3;
    if (fim > corpo.length) return null;

    const certificados: X509Certificate[] = [];
    while (onde + 3 <= fim && certificados.length < 10) {
      const tamanho = corpo.readUIntBE(onde, 3);
      certificados.push(new X509Certificate(corpo.subarray(onde + 3, onde + 3 + tamanho)));
      onde += 3 + tamanho;
      // As extensões de cada um (o OCSP, os carimbos de transparência) saltam-se.
      onde += 2 + corpo.readUInt16BE(onde);
    }
    return certificados.length ? certificados : null;
  } catch {
    return null;
  }
}

/** O mesmo, quando o servidor aceitou a oferta e mandou a mensagem comprimida. */
function descomprime(corpo: Buffer): Buffer | null {
  try {
    const tamanho = corpo.readUIntBE(2, 3);
    if (corpo.readUInt16BE(0) !== 0x0002 || tamanho > DEMASIADO) return null;
    const comprimido = corpo.subarray(8, 8 + corpo.readUIntBE(5, 3));
    const aberto = brotliDecompressSync(comprimido, { maxOutputLength: tamanho });
    return aberto.length === tamanho ? aberto : null;
  } catch {
    return null;
  }
}

let raizes: Map<string, X509Certificate[]> | undefined;

/** As autoridades em que este Node confia, arrumadas pelo nome. */
function asRaizes(): Map<string, X509Certificate[]> {
  if (raizes) return raizes;
  raizes = new Map();
  const lista = typeof tls.getCACertificates === "function" ? tls.getCACertificates("default") : tls.rootCertificates;
  for (const pem of lista) {
    try {
      const raiz = new X509Certificate(pem);
      raizes.set(raiz.subject, [...(raizes.get(raiz.subject) ?? []), raiz]);
    } catch {
      // Uma raiz que este Node não lê não serve para conferir nada.
    }
  }
  return raizes;
}

const lidas = new WeakMap<Ancora[], X509Certificate[]>();

/** As intermédias que vêm com a lista de âncoras, já lidas. */
function embutidasDe(ancoras: Ancora[]): X509Certificate[] {
  let certificados = lidas.get(ancoras);
  if (!certificados) {
    certificados = [];
    for (const { certificado } of ancoras) {
      if (!certificado) continue;
      try {
        certificados.push(new X509Certificate(Buffer.from(certificado, "base64")));
      } catch {
        // Uma âncora que este Node não lê fica de fora, como uma raiz.
      }
    }
    lidas.set(ancoras, certificados);
  }
  return certificados;
}

function assinou(emissor: X509Certificate, certificado: X509Certificate): boolean {
  try {
    return certificado.checkIssued(emissor) && certificado.verify(emissor.publicKey);
  } catch {
    return false;
  }
}

/** Os dois usos que deixam um certificado servir um site: o próprio, e «qualquer um». */
const SERVE_UM_SITE = ["1.3.6.1.5.5.7.3.1", "2.5.29.37.0"];

/**
 * Do certificado do site até uma autoridade conhecida, como um browser o faz:
 * em cada degrau procura-se primeiro entre as raízes de confiança, depois
 * entre o que o servidor mandou, e por fim entre as intermédias que o Chrome
 * traz consigo — as que o servidor deixa de mandar a quem as anuncia. É só a
 * conferência: diz se há caminho, não é a cadeia que se mostra.
 *
 * Confere menos do que o OpenSSL: não lê restrições de nome nem o comprimento
 * máximo do caminho, que o `X509Certificate` do Node não dá a ler. É por isso
 * que, quando o `tls` leu a mesma cadeia, o veredicto que fica é o dele.
 */
function caminho(
  enviados: X509Certificate[],
  dominio: string,
  embutidas: X509Certificate[],
): X509Certificate[] | null {
  const agora = Date.now();
  const emDia = (c: X509Certificate) => Date.parse(c.validFrom) <= agora && agora <= Date.parse(c.validTo);

  const folha = enviados[0];
  if (folha.checkHost(dominio) === undefined) return null;
  // Um certificado que diz para que serve, e não diz que serve um site, não
  // abre num browser.
  const usos = folha.keyUsage as string[] | undefined;
  if (usos?.length && !usos.some((uso) => SERVE_UM_SITE.includes(uso))) return null;

  const cadeia = [folha];
  for (let atual = folha; cadeia.length <= 8; ) {
    if (!emDia(atual)) return null;
    const deCima = atual;
    const raiz = asRaizes()
      .get(deCima.issuer)
      ?.find((candidata) => assinou(candidata, deCima));
    if (raiz) {
      if (!emDia(raiz)) return null;
      if (raiz.fingerprint256 !== deCima.fingerprint256) cadeia.push(raiz);
      return cadeia;
    }
    const acima = [...enviados, ...embutidas].find((c) => !cadeia.includes(c) && c.ca && assinou(c, deCima));
    if (!acima) return null;
    cadeia.push(acima);
    atual = acima;
  }
  return null;
}

const emitiu = (emissor: X509Certificate, certificado: X509Certificate) => {
  try {
    return certificado.checkIssued(emissor);
  } catch {
    return false;
  }
};

/**
 * A fila que o `tls` do Node montaria com os mesmos certificados: segue o que
 * o servidor mandou, de emissor em emissor, e só no fim vai às raízes de
 * confiança buscar quem assinou o último. Quase todos os servidores mandam uma
 * raiz com assinatura cruzada, para os clientes antigos — por isso esta fila é
 * mais comprida do que o caminho mais curto até uma raiz, e é a mesma que as
 * outras caras leem. Se aqui se devolvesse o caminho curto, a mesma cadeia
 * aparecia duas vezes na página, como se o servidor tivesse duas.
 *
 * Entre uma coisa e a outra entram as intermédias que o Chrome traz consigo:
 * a um servidor que as reconheceu e não as mandou, é com elas que a fila
 * continua.
 */
function comoOTls(
  enviados: X509Certificate[],
  embutidas: X509Certificate[],
): { fila: X509Certificate[]; completada: boolean } {
  let atual = enviados[0];
  const fila = [atual];
  const sobe = (resto: X509Certificate[], eEmissor: typeof emitiu) => {
    for (;;) {
      const deBaixo = atual;
      const qual = resto.findIndex((c) => eEmissor(c, deBaixo));
      if (qual < 0) return;
      atual = resto.splice(qual, 1)[0];
      fila.push(atual);
    }
  };
  sobe(enviados.slice(1), emitiu);
  const mandados = fila.length;
  // As do Chrome não vieram do servidor: só entram com a assinatura conferida.
  sobe([...embutidas], assinou);
  const completada = fila.length > mandados;

  while (fila.length < 8 && !emitiu(atual, atual)) {
    const deBaixo = atual;
    const raiz = asRaizes()
      .get(deBaixo.issuer)
      ?.find((c) => emitiu(c, deBaixo));
    if (!raiz) break;
    fila.push(raiz);
    atual = raiz;
  }
  return { fila: fila.slice(0, 8), completada };
}

/**
 * Liga como o Chrome e lê a cadeia que o servidor lhe entrega. `null` sempre
 * que não se chegue a uma cadeia conferida de ponta a ponta.
 */
export function ligaComoOChrome(
  ip: string,
  dominio: string,
  porta = 443,
  prazo = 5000,
  // Só os testes passam outra lista: a do Chrome não tem autoridades de ensaio.
  ancoras: Ancora[] = ANCORAS_DO_CHROME,
): Promise<LeituraDoChrome | null> {
  return new Promise((resolve) => {
    const embutidas = embutidasDe(ancoras);
    const posQuantica = ml_kem768.keygen();
    const classica = generateKeyPairSync("x25519");
    const publica = classica.publicKey.export({ type: "spki", format: "der" }).subarray(-32);
    const recado = primeiroRecado(dominio, Buffer.concat([posQuantica.publicKey, publica]), publica, ancoras);

    let dito = false;
    const ligacao = net.connect({ host: ip, port: porta });
    const acaba = (leitura: LeituraDoChrome | null) => {
      if (dito) return;
      dito = true;
      clearTimeout(relogio);
      ligacao.destroy();
      resolve(leitura);
    };
    // O prazo é para a conversa toda, e não entre dois pedaços: um servidor que
    // responda um byte de cada vez não prende a análise.
    const relogio = setTimeout(() => acaba(null), prazo);

    // O que já chegou e ainda não se leu; as mensagens em claro e as já abertas.
    let chegou: Buffer = vazio;
    let recebido = 0;
    let emClaro: Buffer = vazio;
    let abertas: Buffer = vazio;
    // Tudo o que se disse no aperto de mão, por ordem: é sobre isto que o
    // servidor assina a prova.
    const conversa: Buffer[] = [recado];

    let ola: Ola | undefined;
    let chave: Buffer = vazio;
    let iv: Buffer = vazio;
    let registos = 0;
    let enviados: X509Certificate[] | undefined;

    const resumoDaConversa = (resumo: string) => createHash(resumo).update(Buffer.concat(conversa)).digest();

    /** Faz a troca de chaves e deriva as chaves com que o servidor cifra o resto. */
    const combina = (lido: Ola): boolean => {
      try {
        const doServidor = (bytes: Buffer) =>
          diffieHellman({
            privateKey: classica.privateKey,
            publicKey: createPublicKey({ key: Buffer.concat([CABECALHO_X25519, bytes]), format: "der", type: "spki" }),
          });

        let partilhado: Buffer;
        if (lido.grupo === X25519MLKEM768 && lido.chave.length === 1088 + 32) {
          partilhado = Buffer.concat([
            ml_kem768.decapsulate(lido.chave.subarray(0, 1088), posQuantica.secretKey),
            doServidor(lido.chave.subarray(1088)),
          ]);
        } else if (lido.grupo === X25519 && lido.chave.length === 32) {
          partilhado = doServidor(lido.chave);
        } else {
          return false;
        }

        const { resumo } = lido.cifra;
        const nada = createHash(resumo).update(vazio).digest();
        const zeros = Buffer.alloc(nada.length);
        const derivado = expande(resumo, extrai(resumo, zeros, zeros), "derived", nada, nada.length);
        const doAperto = extrai(resumo, derivado, partilhado);
        const trafego = expande(resumo, doAperto, "s hs traffic", resumoDaConversa(resumo), nada.length);
        chave = expande(resumo, trafego, "key", vazio, lido.cifra.chave);
        iv = expande(resumo, trafego, "iv", vazio, 12);
        return true;
      } catch {
        return false;
      }
    };

    /** Abre um registo cifrado. Devolve o tipo do que lá vinha e o conteúdo. */
    const abre = (cabecalho: Buffer, corpo: Buffer): { tipo: number; dados: Buffer } | null => {
      if (!ola || corpo.length < 17) return null;
      try {
        const vez = Buffer.from(iv);
        vez.writeUInt32BE((vez.readUInt32BE(8) ^ registos++) >>> 0, 8);
        const cifra = createDecipheriv(ola.cifra.algoritmo as "aes-256-gcm", chave, vez, { authTagLength: 16 });
        cifra.setAAD(cabecalho);
        cifra.setAuthTag(corpo.subarray(-16));
        const claro = Buffer.concat([cifra.update(corpo.subarray(0, -16)), cifra.final()]);
        // O tipo verdadeiro é o último byte que não seja enchimento.
        let fim = claro.length;
        while (fim > 0 && claro[fim - 1] === 0) fim--;
        return fim ? { tipo: claro[fim - 1], dados: claro.subarray(0, fim - 1) } : null;
      } catch {
        return null;
      }
    };

    /** A prova: o servidor assinou a conversa com a chave do certificado. */
    const confere = (corpo: Buffer): boolean => {
      if (!ola || !enviados) return false;
      try {
        const prova = PROVAS[corpo.readUInt16BE(0)];
        const assinatura = corpo.subarray(4, 4 + corpo.readUInt16BE(2));
        const publicaDoSite = enviados[0].publicKey;
        if (!prova || publicaDoSite.asymmetricKeyType !== prova.tipo) return false;

        const assinado = Buffer.concat([
          Buffer.alloc(64, 0x20),
          Buffer.from("TLS 1.3, server CertificateVerify"),
          Buffer.from([0]),
          resumoDaConversa(ola.cifra.resumo),
        ]);
        return verify(
          prova.resumo,
          assinado,
          prova.tipo === "rsa"
            ? {
                key: publicaDoSite,
                padding: constants.RSA_PKCS1_PSS_PADDING,
                saltLength: constants.RSA_PSS_SALTLEN_DIGEST,
              }
            : publicaDoSite,
          assinatura,
        );
      } catch {
        return false;
      }
    };

    /** Lê as mensagens já abertas. `false` quando não há mais nada a fazer. */
    const leAbertas = (): boolean => {
      while (abertas.length >= 4) {
        const tamanho = 4 + abertas.readUIntBE(1, 3);
        if (tamanho > DEMASIADO) return false;
        if (abertas.length < tamanho) return true;
        const mensagem = abertas.subarray(0, tamanho);
        const corpo = mensagem.subarray(4);
        abertas = abertas.subarray(tamanho);

        switch (mensagem[0]) {
          // As extensões cifradas e o pedido de certificado ao cliente: só contam
          // para a conversa.
          case 0x08:
          case 0x0d:
            break;
          case 0x0b:
          case 0x19: {
            if (enviados) return false;
            const lista = mensagem[0] === 0x19 ? descomprime(corpo) : corpo;
            const lidos = lista && leCertificados(lista);
            if (!lidos) return false;
            enviados = lidos;
            break;
          }
          case 0x0f: {
            if (!ola || !enviados || !confere(corpo)) return false;
            if (!caminho(enviados, dominio, embutidas)) {
              acaba(null);
              return false;
            }
            const { fila, completada } = comoOTls(enviados, embutidas);
            acaba({
              cifra: ola.cifra.nome,
              troca: ola.grupo === X25519 ? "X25519" : "X25519MLKEM768",
              certificados: fila,
              completada,
            });
            return false;
          }
          default:
            return false;
        }
        conversa.push(mensagem);
      }
      return true;
    };

    const le = (): boolean => {
      while (chegou.length >= 5) {
        const tipo = chegou[0];
        const tamanho = chegou.readUInt16BE(3);
        if (tamanho > 16384 + 256) return false;
        if (chegou.length < 5 + tamanho) return true;
        const cabecalho = chegou.subarray(0, 5);
        const corpo = chegou.subarray(5, 5 + tamanho);
        chegou = chegou.subarray(5 + tamanho);

        // O «mudei de cifra» que os servidores mandam por cortesia a caixas
        // antigas pelo caminho. Não quer dizer nada.
        if (tipo === 0x14) continue;

        if (!ola) {
          if (tipo !== 0x16) return false;
          emClaro = Buffer.concat([emClaro, corpo]);
          if (emClaro.length < 4) continue;
          const fim = 4 + emClaro.readUIntBE(1, 3);
          if (emClaro[0] !== 0x02 || fim > 16384) return false;
          if (emClaro.length < fim) continue;
          // Depois do «olá» o servidor passa a cifrar: nada mais pode vir em claro.
          if (emClaro.length > fim) return false;
          const lido = leOla(emClaro.subarray(4, fim));
          if (!lido) return false;
          conversa.push(emClaro);
          if (!combina(lido)) return false;
          ola = lido;
          continue;
        }

        if (tipo !== 0x17) return false;
        const aberto = abre(cabecalho, corpo);
        if (!aberto || aberto.tipo !== 0x16) return false;
        abertas = Buffer.concat([abertas, aberto.dados]);
        if (!leAbertas()) return false;
      }
      return true;
    };

    ligacao.once("connect", () => ligacao.write(Buffer.concat([Buffer.from([0x16, 0x03, 0x01]), com16(recado)])));
    ligacao.on("data", (pedaco: Buffer) => {
      recebido += pedaco.length;
      chegou = Buffer.concat([chegou, pedaco]);
      try {
        if (recebido > DEMASIADO || !le()) acaba(null);
      } catch {
        // Uma resposta torta que escape a todas as contas acima não é uma cadeia.
        acaba(null);
      }
    });
    ligacao.once("error", () => acaba(null));
    ligacao.once("close", () => acaba(null));
  });
}
