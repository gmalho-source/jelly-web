import type { Medicao } from "./analise";

/**
 * Do que se mediu à nota.
 *
 * Cem pontos, quatro critérios, e os pesos dizem o que interessa. Metade é a
 * troca de chaves, porque é a única coisa que protege hoje contra quem grava
 * tráfego para decifrar daqui a dez anos — o resto é preparação. As versões
 * do TLS valem vinte: sem a 1.3 não há troca híbrida, e as antigas ligadas são
 * um defeito de hoje, com ou sem computadores quânticos. O certificado vale
 * trinta, em duas metades: a chave que tem, e de quanto em quanto tempo se
 * renova.
 *
 * Sobre a chave do certificado, uma decisão que se nota: RSA e ECDSA valem o
 * mesmo. Há ferramentas que dão mais pontos a uma do que a outra; para um
 * computador quântico são as duas a mesma porta aberta, e dizer a alguém para
 * trocar uma pela outra «por causa do pós-quântico» era mandá-lo trabalhar
 * para nada. Os cinco pontos que faltam são de quem tiver um certificado
 * pós-quântico — que ainda nenhuma autoridade emite para a web. Por isso o
 * máximo, hoje, é 95.
 *
 * Sobre a validade: um certificado que se renova de três em três meses
 * renova-se sozinho, e um site que se renova sozinho recebe o certificado
 * pós-quântico no dia em que existir, sem ninguém ter de se lembrar. É isso
 * que os pontos medem — não o prazo, o automatismo que o prazo denuncia.
 */

export const MAXIMO_HOJE = 95;

export type Chave = "chaves" | "versoes" | "certificado" | "validade";

export type Estado =
  // chaves
  | "hibrida"
  | "classica"
  | "sem-tls13"
  // versoes
  | "modernas"
  | "antigas-ligadas"
  | "so-tls12"
  | "tls12-e-antigas"
  | "so-antigas"
  // certificado
  | "pos-quantico"
  | "classico"
  | "fraco"
  | "cadeia-incompleta"
  | "invalido"
  // validade
  | "curta"
  | "media"
  | "longa"
  | "muito-longa";

export type Criterio = {
  chave: Chave;
  pontos: number;
  maximo: number;
  estado: Estado;
  /** O valor lido, tal como se mostra: «X25519MLKEM768», «TLS 1.2 a 1.3», … */
  medido: string;
};

export type Veredicto = "preparado" | "a-caminho" | "por-preparar";

export type Resultado = {
  dominio: string;
  medidoEm: string;
  total: number;
  veredicto: Veredicto;
  criterios: Criterio[];
  medicao: Medicao;
};

const antiga = (versao: string) => versao === "1.0" || versao === "1.1";

export function pontua(medicao: Medicao, medidoEm = new Date()): Resultado {
  const { hibrida, troca, tlsMax, tlsMin, certificado } = medicao;
  const tem13 = tlsMax === "1.3";

  const chaves: Criterio = {
    chave: "chaves",
    maximo: 50,
    pontos: hibrida ? 50 : 0,
    estado: hibrida ? "hibrida" : tem13 ? "classica" : "sem-tls13",
    medido: hibrida ?? troca ?? "—",
  };

  /*
   * «Só antigas» é o que a versão mais alta diz, não a mais baixa. Um servidor
   * que fala do 1.0 ao 1.2 não é um servidor que os browsers abandonaram: o
   * 1.2 funciona em todos. Tem dois defeitos — falta-lhe o 1.3 e sobram-lhe as
   * antigas — e fica abaixo de quem tem só um deles.
   *
   * Dos dois defeitos, as antigas ligadas pesam mais: ficar-se pelo 1.2 é não
   * ter chegado ainda, aceitar o 1.0 é ter uma falha conhecida aberta hoje.
   * Por isso valem cinco pontos e não dez, e tiram o «preparado» lá em baixo.
   */
  const versoes: Criterio = {
    chave: "versoes",
    maximo: 20,
    ...(tem13 && !antiga(tlsMin)
      ? { pontos: 20, estado: "modernas" as const }
      : tem13
        ? { pontos: 5, estado: "antigas-ligadas" as const }
        : antiga(tlsMax)
          ? { pontos: 0, estado: "so-antigas" as const }
          : !antiga(tlsMin)
            ? { pontos: 10, estado: "so-tls12" as const }
            : { pontos: 0, estado: "tls12-e-antigas" as const }),
    medido: tlsMin === tlsMax ? `TLS ${tlsMax}` : `TLS ${tlsMin} – ${tlsMax}`,
  };

  /*
   * A cadeia incompleta não é o certificado inválido. Os browsers grandes vão
   * buscar o elo que falta e abrem o site; quem recusa são os programas que
   * não o fazem. Vale metade de uma chave sólida, e o que se pede ao alojamento
   * é a cadeia, não um certificado novo. Uma chave fraca passa à frente: essa
   * só se resolve com outro certificado, e outro certificado traz a cadeia.
   */
  const incompleta = !certificado.valido && certificado.cadeiaIncompleta;
  const doCertificado: Criterio = {
    chave: "certificado",
    maximo: 15,
    ...(!certificado.valido && !incompleta
      ? { pontos: 0, estado: "invalido" as const }
      : certificado.classe === "fraca"
        ? { pontos: 0, estado: "fraco" as const }
        : incompleta
          ? { pontos: 5, estado: "cadeia-incompleta" as const }
          : certificado.classe === "pos-quantica"
            ? { pontos: 15, estado: "pos-quantico" as const }
            : { pontos: 10, estado: "classico" as const }),
    medido: certificado.chave,
  };

  /*
   * Os degraus são os do calendário que os browsers impuseram às autoridades:
   * 200 dias desde março de 2026, 100 a partir de março de 2027, 47 em 2029.
   * Quem já está abaixo dos 100 está à frente da regra.
   */
  const validade: Criterio = {
    chave: "validade",
    maximo: 15,
    ...(certificado.dias <= 100
      ? { pontos: 15, estado: "curta" as const }
      : certificado.dias <= 200
        ? { pontos: 10, estado: "media" as const }
        : certificado.dias <= 398
          ? { pontos: 5, estado: "longa" as const }
          : { pontos: 0, estado: "muito-longa" as const }),
    medido: String(certificado.dias),
  };

  const criterios = [chaves, versoes, doCertificado, validade];
  const total = criterios.reduce((soma, c) => soma + c.pontos, 0);

  /*
   * «A meio caminho» diz, por extenso, que a troca de chaves já é
   * pós-quântica, e por isso pede-a, não a deduz da soma. Com os certificados
   * de hoje a conta sem ela fica nos 45; com um certificado pós-quântico
   * chegava aos 50 e passava a fasquia sem ter a parte que mais pesa.
   *
   * E o «preparado» pede um certificado que se conseguiu verificar até ao fim:
   * nem recusado, nem com a cadeia por fechar. Pede também que as versões
   * antigas estejam desligadas: não se diz «preparado» para o que vem a um
   * servidor que ainda aceita o que foi retirado em 2021.
   */
  const veredicto: Veredicto =
    total >= 80 && certificado.valido && !antiga(tlsMin)
      ? "preparado"
      : hibrida && total >= 50
        ? "a-caminho"
        : "por-preparar";

  return { dominio: medicao.dominio, medidoEm: medidoEm.toISOString(), total, veredicto, criterios, medicao };
}
