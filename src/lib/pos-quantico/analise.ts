import tls from "node:tls";
import { lookup } from "node:dns/promises";
import { X509Certificate } from "node:crypto";
import { falaVersao, grupoHibrido, type Versao } from "./aperto-de-mao";
import type { Ancora } from "./ancoras-do-chrome";
import { ligaComoOChrome } from "./como-o-chrome";

/**
 * O que se mede num site, e como.
 *
 * Uma ligação a sério, feita com o `tls` do Node, dá a versão mais alta que o
 * servidor fala, a cifra e os certificados. O resto pergunta-se à mão (ver
 * `aperto-de-mao.ts`): se aceita a troca de chaves híbrida, e que versões
 * antigas ainda tem ligadas.
 *
 * A ligação a sério faz-se três vezes, com três caras (ver `CARAS`), porque
 * um servidor pode ter mais de uma cadeia de certificados e escolher qual
 * entrega conforme quem lhe bate à porta. São seis ou sete ligações curtas por
 * site, e é por isso que quem chama isto guarda o resultado.
 */

export type ClasseDeChave = "pos-quantica" | "forte" | "fraca";

export type Certificado = {
  papel: "site" | "intermedio" | "raiz";
  nome: string;
  emissor: string;
  /** «RSA 2048», «ECDSA P-256»: como se diz a quem pede um certificado. */
  chave: string;
  classe: ClasseDeChave;
  de: string;
  ate: string;
};

export type Medicao = {
  dominio: string;
  /** O nome do grupo híbrido que o servidor aceita, ou `null`. */
  hibrida: string | null;
  /** A troca clássica que a ligação de teste negociou, quando se sabe. */
  troca: string | null;
  tlsMax: Versao;
  tlsMin: Versao;
  cifra: string;
  certificado: {
    valido: boolean;
    /** O código do OpenSSL quando não é válido (`CERT_HAS_EXPIRED`, …). */
    erro: string | null;
    /**
     * O certificado está em dia e é deste domínio, mas a cadeia que o servidor
     * enviou não chega a uma autoridade conhecida. Não é o mesmo que inválido.
     */
    cadeiaIncompleta: boolean;
    chave: string;
    classe: ClasseDeChave;
    emissor: string;
    de: string;
    ate: string;
    /** Do primeiro ao último dia de validade. */
    dias: number;
  };
  cadeia: Certificado[];
  /**
   * As outras cadeias que o mesmo servidor entregou a quem se apresentou de
   * outra maneira, quando não são a de cima. Só existe quando há alguma.
   */
  outrasCadeias?: Certificado[][];
};

export type Motivo = "dns" | "privado" | "sem-https";

export class FalhaDeAnalise extends Error {
  constructor(public motivo: Motivo) {
    super(motivo);
  }
}

/**
 * Os endereços que não são a internet: redes privadas, a própria máquina, os
 * blocos reservados. Um nome público pode apontar para um destes — é a forma
 * clássica de pôr um servidor a espreitar a rede onde vive — e por isso o que
 * se verifica é o endereço para onde se vai ligar, não o nome.
 */
export function enderecoPublico(ip: string): boolean {
  const partes = ip.split(".").map(Number);
  if (partes.length !== 4 || partes.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return false;
  const [a, b, c] = partes;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return false;
  if (a === 198 && (b === 18 || b === 19)) return false;
  if (a === 198 && b === 51 && c === 100) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

async function enderecoDe(dominio: string): Promise<string> {
  let enderecos: string[];
  try {
    // Só IPv4: é o que as funções da Vercel têm para sair.
    enderecos = (await lookup(dominio, { family: 4, all: true })).map((e) => e.address);
  } catch {
    throw new FalhaDeAnalise("dns");
  }
  if (!enderecos.length) throw new FalhaDeAnalise("dns");
  // Basta um endereço privado na lista para não se ir a nenhum: um nome que
  // responde ora com um público ora com um privado está a tentar exactamente
  // isto.
  if (!enderecos.every(enderecoPublico)) throw new FalhaDeAnalise("privado");
  return enderecos[0];
}

const VERSAO_DO_NODE: Record<string, Versao> = { "TLSv1.3": "1.3", "TLSv1.2": "1.2", "TLSv1.1": "1.1", TLSv1: "1.0" };

const CURVAS: Record<string, [string, number]> = {
  prime256v1: ["P-256", 256],
  secp384r1: ["P-384", 384],
  secp521r1: ["P-521", 521],
};

function chaveDe(certificado: X509Certificate): { chave: string; classe: ClasseDeChave } {
  try {
    const publica = certificado.publicKey;
    const tipo = String(publica.asymmetricKeyType ?? "");
    const detalhes = publica.asymmetricKeyDetails ?? {};
    if (tipo === "rsa" || tipo === "rsa-pss") {
      const bits = detalhes.modulusLength ?? 0;
      return { chave: `RSA ${bits}`, classe: bits >= 2048 ? "forte" : "fraca" };
    }
    if (tipo === "ec") {
      const [nome, bits] = CURVAS[detalhes.namedCurve ?? ""] ?? [detalhes.namedCurve ?? "?", 0];
      return { chave: `ECDSA ${nome}`, classe: bits >= 256 ? "forte" : "fraca" };
    }
    if (tipo === "ed25519" || tipo === "ed448") return { chave: tipo === "ed25519" ? "Ed25519" : "Ed448", classe: "forte" };
    // As assinaturas pós-quânticas da norma: ML-DSA e SLH-DSA.
    if (/^(ml-dsa|slh-dsa)/.test(tipo)) return { chave: tipo.toUpperCase(), classe: "pos-quantica" };
    return { chave: tipo ? tipo.toUpperCase() : "?", classe: "fraca" };
  } catch {
    // Um Node mais antigo do que o algoritmo não lê a chave. Não se adivinha.
    return { chave: "?", classe: "forte" };
  }
}

const primeiro = (valor: string | string[] | undefined) => (Array.isArray(valor) ? valor[0] : valor) ?? "";

/** O que se precisa de um certificado para o descrever, venha ele de onde vier. */
type Lido = Pick<tls.PeerCertificate, "raw" | "subject" | "issuer">;

/** A cadeia que o `tls` montou, do certificado do site à raiz, em fila. */
function emFila(folha: tls.DetailedPeerCertificate): Lido[] {
  const fila: Lido[] = [];
  const vistos = new Set<string>();
  let atual: tls.DetailedPeerCertificate | undefined = folha;

  // A raiz aponta para si própria como emissora: pára-se quando se repete.
  while (atual?.raw && !vistos.has(atual.fingerprint256) && fila.length < 8) {
    vistos.add(atual.fingerprint256);
    fila.push(atual);
    atual = atual.issuerCertificate;
  }
  return fila;
}

function cadeiaDe(fila: Lido[]): Certificado[] {
  return fila.map((atual, posicao) => {
    const lido = new X509Certificate(atual.raw);
    const nome = primeiro(atual.subject?.CN) || primeiro(atual.subject?.O);
    const emissor = primeiro(atual.issuer?.O) || primeiro(atual.issuer?.CN);
    const propria = lido.subject === lido.issuer;
    return {
      papel: posicao === 0 ? "site" : propria ? "raiz" : "intermedio",
      nome,
      emissor,
      ...chaveDe(lido),
      de: new Date(lido.validFrom).toISOString(),
      ate: new Date(lido.validTo).toISOString(),
    };
  });
}

/*
 * Os três códigos com que o OpenSSL diz «não encontrei quem assinou isto». O
 * caso comum é o servidor não enviar o certificado intermédio — e aí o Chrome,
 * o Edge e o Safari vão buscá-lo pelo endereço que o próprio certificado traz
 * e abrem o site sem aviso. O Node não vai, e por isso o «não autorizado» dele
 * não é, sozinho, o que um visitante vê.
 */
const SEM_EMISSOR = new Set([
  "UNABLE_TO_GET_ISSUER_CERT",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
]);

/** O último certificado que o servidor enviou: aquele a quem falta o emissor. */
function ultimoDe(folha: tls.DetailedPeerCertificate): tls.DetailedPeerCertificate {
  const vistos = new Set<string>();
  let atual = folha;
  while (atual.issuerCertificate?.raw && !vistos.has(atual.fingerprint256) && vistos.size < 8) {
    vistos.add(atual.fingerprint256);
    atual = atual.issuerCertificate;
  }
  return atual;
}

/**
 * Falta só o elo, ou falta mais? O OpenSSL dá um erro por certificado, e uma
 * cadeia por fechar pode tapar um prazo vencido ou um nome que não é o do
 * site. Essas duas coisas conferem-se aqui, à mão, antes de se dizer que o
 * problema é só a cadeia.
 *
 * E o elo tem de ter onde ser buscado: um browser só completa a cadeia se o
 * último certificado disser em que endereço está quem o assinou. Sem essa
 * morada não há nada que ir buscar, e quem visita vê mesmo o aviso.
 *
 * Fica um caso que daqui não se separa: a autoridade privada que publica a
 * morada. Separá-lo era ir buscar o emissor a um endereço escolhido pelo site
 * que se está a medir, e esta página não faz pedidos a endereços que não
 * escolheu. A frase do resultado diz a quem a lê como tirar a dúvida.
 */
function soFaltaACadeia(erro: string | null, folha: tls.DetailedPeerCertificate, dominio: string): boolean {
  if (!erro || !SEM_EMISSOR.has(erro)) return false;
  try {
    const lido = new X509Certificate(folha.raw);
    const agora = Date.now();
    if (agora < Date.parse(lido.validFrom) || agora > Date.parse(lido.validTo)) return false;
    if (lido.checkHost(dominio) === undefined) return false;
    const morada = new X509Certificate(ultimoDe(folha).raw).infoAccess ?? "";
    return /CA Issuers - URI:https?:\/\//i.test(morada);
  } catch {
    return false;
  }
}

/**
 * Com que cara se bate à porta.
 *
 * Um servidor pode ter mais de uma cadeia e escolher pela cara de quem chega.
 * Os grandes fazem-no: a um cliente que ainda oferece o TLS 1.0 e as cifras de
 * há quinze anos entregam a cadeia mais compatível, e a um browser atual
 * entregam outra, mais curta. Quem medisse só com a primeira cara lia uma
 * cadeia que nenhum visitante recebe.
 *
 * - `tolerante` aceita tudo o que o servidor tiver, do TLS 1.0 para cima. É a
 *   que diz que versões e que cifra lá estão, e a única que consegue falar com
 *   um servidor parado no tempo.
 * - `moderna` é o Node tal como vem, a anunciar HTTP/2 como um browser: TLS
 *   1.2 ou 1.3, as cifras de hoje. É dela que sai o certificado que se mostra,
 *   porque é a que mais se parece com quem visita o site.
 * - `so-ecdsa` é a moderna a dizer que só verifica assinaturas ECDSA. Um
 *   servidor com um certificado RSA e outro ECDSA não tem como responder com o
 *   primeiro, e é o ECDSA que o Chrome pede em primeiro lugar. Um servidor só
 *   com RSA recusa a ligação, e não se perde nada.
 *
 * Há uma quarta, que não cabe nesta lista porque não se faz com o `tls`: a que
 * bate à porta com o primeiro recado do próprio Chrome (`como-o-chrome.ts`).
 * Estas três só dizem o que o OpenSSL deste Node sabe dizer, e isso não chega
 * para parecer um browser a um servidor que os distinga.
 */
type Cara = "tolerante" | "moderna" | "so-ecdsa";

const CARAS: Record<Cara, tls.ConnectionOptions> = {
  tolerante: { minVersion: "TLSv1", ciphers: "DEFAULT:@SECLEVEL=0" },
  moderna: { ALPNProtocols: ["h2", "http/1.1"] },
  "so-ecdsa": {
    ALPNProtocols: ["h2", "http/1.1"],
    sigalgs: "ecdsa_secp256r1_sha256:ecdsa_secp384r1_sha384:ecdsa_secp521r1_sha512",
  },
};

type Ligacao = {
  protocolo: Versao;
  cifra: string;
  troca: string | null;
  valido: boolean;
  erro: string | null;
  cadeiaIncompleta: boolean;
  /** O certificado que veio é deste domínio. */
  doDominio: boolean;
  /** A impressão digital do certificado do site: é por ela que se sabe se duas ligações receberam o mesmo. */
  folha: string;
  cadeia: Certificado[];
};

function eDoDominio(folha: tls.DetailedPeerCertificate, dominio: string): boolean {
  try {
    return new X509Certificate(folha.raw).checkHost(dominio) !== undefined;
  } catch {
    return false;
  }
}

/**
 * A ligação a sério. Não recusa certificados inválidos: o que se quer é ler o
 * que lá está, incluindo o que está mal, e não desistir à primeira coisa que
 * um browser recusaria.
 */
function liga(ip: string, dominio: string, porta: number, cara: Cara): Promise<Ligacao> {
  return new Promise((resolve, reject) => {
    const falhou = () => reject(new FalhaDeAnalise("sem-https"));
    let ligacao: tls.TLSSocket;
    try {
      ligacao = tls.connect({
        host: ip,
        port: porta,
        servername: dominio,
        rejectUnauthorized: false,
        ...CARAS[cara],
      });
    } catch {
      return falhou();
    }
    const falha = () => {
      ligacao.destroy();
      falhou();
    };
    ligacao.setTimeout(cara === "tolerante" ? 7000 : 5000, falha);
    ligacao.once("error", falha);
    ligacao.once("secureConnect", () => {
      try {
        const folha = ligacao.getPeerCertificate(true);
        const efemera = ligacao.getEphemeralKeyInfo() as { name?: string; type?: string };
        const protocolo = VERSAO_DO_NODE[ligacao.getProtocol() ?? ""];
        if (!protocolo || !folha?.raw) return falha();
        const erro = ligacao.authorized ? null : String(ligacao.authorizationError ?? "") || null;
        resolve({
          protocolo,
          cifra: ligacao.getCipher().standardName ?? ligacao.getCipher().name,
          troca: efemera?.name ?? efemera?.type ?? null,
          valido: ligacao.authorized,
          erro,
          cadeiaIncompleta: soFaltaACadeia(erro, folha, dominio),
          doDominio: eDoDominio(folha, dominio),
          folha: new X509Certificate(folha.raw).fingerprint256,
          cadeia: cadeiaDe(emFila(folha)),
        });
        ligacao.end();
      } catch {
        falha();
      }
    });
  });
}

/**
 * A cara do Chrome. Só devolve uma cadeia que conferiu de ponta a ponta — em
 * dia, deste domínio, com a prova do servidor e até uma raiz conhecida — e por
 * isso o que dela vem entra como válido. Quando não chega lá devolve `null`, e
 * as outras caras dizem o que há a dizer.
 *
 * A fila de certificados vem arrumada como o `tls` a arruma, para que a mesma
 * cadeia lida pelas duas vias seja reconhecida como uma só.
 */
async function ligaComoChrome(
  ip: string,
  dominio: string,
  porta: number,
  ancoras?: Ancora[],
): Promise<(Ligacao & { completada: boolean }) | null> {
  const lida = await ligaComoOChrome(ip, dominio, porta, undefined, ancoras).catch(() => null);
  if (!lida) return null;
  return {
    completada: lida.completada,
    protocolo: "1.3",
    cifra: lida.cifra,
    troca: lida.troca,
    valido: true,
    erro: null,
    cadeiaIncompleta: false,
    doDominio: true,
    folha: lida.certificados[0].fingerprint256,
    cadeia: cadeiaDe(lida.certificados.map((certificado) => certificado.toLegacyObject())),
  };
}

/**
 * A segunda opinião. Quando a pergunta feita à mão diz que não, e o Node onde
 * isto corre conhece o grupo, faz-se a ligação inteira com ele antes de o
 * escrever: um «não» errado no critério que mais pesa é o pior engano que esta
 * página pode cometer.
 */
function confirmaHibrida(ip: string, dominio: string, porta: number): Promise<string | null> {
  const GRUPO = "X25519MLKEM768";
  return new Promise((resolve) => {
    let ligacao: tls.TLSSocket;
    try {
      ligacao = tls.connect({
        host: ip,
        port: porta,
        servername: dominio,
        rejectUnauthorized: false,
        minVersion: "TLSv1.3",
        ecdhCurve: GRUPO,
      });
    } catch {
      // O OpenSSL deste Node não conhece o grupo: fica a primeira resposta.
      return resolve(null);
    }
    const nao = () => {
      ligacao.destroy();
      resolve(null);
    };
    ligacao.setTimeout(5000, nao);
    ligacao.once("error", nao);
    ligacao.once("secureConnect", () => {
      ligacao.end();
      resolve(GRUPO);
    });
  });
}

const ORDEM: Versao[] = ["1.0", "1.1", "1.2", "1.3"];

/**
 * Por onde se vê que duas cadeias são a mesma: as autoridades, uma a uma, e o
 * tipo de chave do certificado do site. O certificado do site em si não entra
 * — um servidor a meio de uma renovação pode entregar o antigo numa ligação e
 * o novo na seguinte, e isso não é ter duas cadeias. Nesse caso fica-se com a
 * ligação que trouxe o que caduca mais tarde: é o que lá vai estar amanhã, e
 * é a data dele que decide se a regra do Chrome o apanha.
 */
const feitio = (cadeia: Certificado[]) =>
  cadeia.map((c, i) => (i === 0 ? c.chave : `${c.nome}|${c.chave}|${c.ate}`)).join(" > ");

export async function analisa(
  dominio: string,
  // Só os testes passam isto: um servidor na própria máquina, numa porta sua,
  // e as autoridades de ensaio que fazem de âncoras do Chrome.
  local?: { ip: string; porta: number; ancoras?: Ancora[] },
): Promise<Medicao> {
  const ip = local?.ip ?? (await enderecoDe(dominio));
  const porta = local?.porta ?? 443;

  const principal = await liga(ip, dominio, porta, "tolerante");
  if (!principal.cadeia[0]) throw new FalhaDeAnalise("sem-https");

  // As outras duas caras do `tls` só fazem sentido num servidor que fale pelo
  // menos o TLS 1.2, e a do Chrome só num que fale o 1.3. Se uma delas falhar,
  // fica-se com o que as restantes leram.
  const fala12 = ORDEM.indexOf(principal.protocolo) >= ORDEM.indexOf("1.2");
  const outra = (cara: Cara): Promise<Ligacao | null> =>
    fala12 ? liga(ip, dominio, porta, cara).catch(() => null) : Promise.resolve(null);

  // As versões abaixo da que se negociou, a troca híbrida — que só existe no
  // TLS 1.3 — e as outras caras perguntam-se ao mesmo tempo.
  const abaixo = ORDEM.filter((v) => ORDEM.indexOf(v) < ORDEM.indexOf(principal.protocolo)) as Exclude<Versao, "1.3">[];
  const [hibrida, fala, moderna, soEcdsa, doChrome] = await Promise.all([
    principal.protocolo === "1.3"
      ? grupoHibrido(ip, dominio, porta).then((grupo) => grupo ?? confirmaHibrida(ip, dominio, porta))
      : Promise.resolve(null),
    Promise.all(abaixo.map((versao) => falaVersao(ip, dominio, versao, porta))),
    outra("moderna"),
    outra("so-ecdsa"),
    principal.protocolo === "1.3" ? ligaComoChrome(ip, dominio, porta, local?.ancoras) : Promise.resolve(null),
  ]);

  /*
   * O Chrome traz consigo algumas autoridades intermédias, e fecha com elas a
   * cadeia de um servidor que não as mande. Se o `tls` recebeu esse mesmo
   * certificado — o mesmo, pela impressão digital, e não um parecido —, ficou
   * sem saber quem o assinou e em nenhuma das caras lhe achou a cadeia, o
   * servidor está mal montado para toda a gente que não é o Chrome. Diz-se
   * isso, em vez de um «válido» que só o Chrome vê: fica o veredicto do `tls`.
   *
   * A cadeia que se mostra, mesmo assim, é a que o Chrome fechou. É por ela
   * que ele abre o site, e se lá estiver uma autoridade P-256 é por ela que o
   * vai recusar — coisa que o bocado de cadeia que o `tls` recebeu não deixa
   * ver. Esse bocado sai da lista: é o princípio da mesma cadeia, não outra.
   *
   * Só isto conta como cadeia em falta. Uma cara que recebeu o certificado com
   * outras autoridades por cima, ou que o recusa por outra razão — um elo
   * caducado, por exemplo —, leu outra cadeia, e outra cadeia segue ao lado
   * como qualquer outra, com o que tiver.
   */
  const elo = (c: Certificado) => `${c.nome}|${c.chave}|${c.de}|${c.ate}`;
  const comAMesma = doChrome?.completada
    ? [moderna, principal, soEcdsa].filter((ligacao): ligacao is Ligacao => ligacao?.folha === doChrome.folha)
    : [];
  const aMeio = comAMesma.filter(
    (ligacao) =>
      !ligacao.valido &&
      SEM_EMISSOR.has(ligacao.erro ?? "") &&
      ligacao.cadeia.length < doChrome!.cadeia.length &&
      ligacao.cadeia.every((c, i) => i === 0 || elo(c) === elo(doChrome!.cadeia[i])),
  );
  const soOChromeFecha = aMeio.length > 0 && comAMesma.every((ligacao) => !ligacao.valido);
  const semCadeia = new Set(soOChromeFecha ? aMeio : []);
  const chrome: Ligacao | null =
    doChrome && soOChromeFecha
      ? { ...doChrome, valido: false, erro: aMeio[0].erro, cadeiaIncompleta: aMeio[0].cadeiaIncompleta }
      : doChrome;
  const tlsMin = abaixo.find((_, i) => fala[i]) ?? principal.protocolo;

  /*
   * O certificado que se mostra é o que a cara do Chrome recebeu: é o que a
   * maior parte de quem visita o site recebe, e é ao Chrome que a regra das
   * autoridades P-256 diz respeito. Quando ela não chega a uma cadeia
   * conferida mostra-se o da moderna, e a tolerante fica de reserva para o
   * servidor que só fala com ela. As cadeias que as outras caras leram e que
   * não são essa seguem ao lado, para a pontuação as olhar também — desde que
   * o certificado seja mesmo deste domínio, que um servidor partilhado
   * responde a um pedido que não sabe servir com o certificado de outro site.
   *
   * A cara do Chrome entra no fim da fila de propósito: quando o `tls` leu a
   * mesma cadeia, é o veredicto dele que fica, que confere mais do que aqui se
   * confere à mão.
   */
  const doTls = moderna?.doDominio ? moderna : principal;
  const preferida = chrome ?? doTls;
  const caduca = (ligacao: Ligacao) => Date.parse(ligacao.cadeia[0]?.ate ?? "") || 0;
  const porFeitio = new Map<string, Ligacao>();
  for (const ligacao of [doTls, moderna, soEcdsa, principal, chrome]) {
    if (!ligacao || semCadeia.has(ligacao) || (ligacao !== preferida && !ligacao.doDominio)) continue;
    const guardada = porFeitio.get(feitio(ligacao.cadeia));
    if (!guardada || caduca(ligacao) > caduca(guardada)) porFeitio.set(feitio(ligacao.cadeia), ligacao);
  }
  const visto = porFeitio.get(feitio(preferida.cadeia)) ?? preferida;
  const folha = visto.cadeia[0];
  const outrasCadeias = [...porFeitio.values()].filter((ligacao) => ligacao !== visto).map((ligacao) => ligacao.cadeia);

  const dias = Math.round((Date.parse(folha.ate) - Date.parse(folha.de)) / 86_400_000);

  return {
    dominio,
    hibrida,
    // Com o OpenSSL novo, a ligação de teste pode ela própria negociar o grupo
    // híbrido. O nome clássico só interessa quando não há híbrido.
    troca: hibrida ? null : principal.troca,
    tlsMax: principal.protocolo,
    tlsMin,
    cifra: principal.cifra,
    certificado: {
      valido: visto.valido,
      erro: visto.erro,
      cadeiaIncompleta: visto.cadeiaIncompleta,
      chave: folha.chave,
      classe: folha.classe,
      emissor: folha.emissor,
      de: folha.de,
      ate: folha.ate,
      dias,
    },
    cadeia: visto.cadeia,
    ...(outrasCadeias.length ? { outrasCadeias } : {}),
  };
}
