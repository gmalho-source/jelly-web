import { NextResponse, after, type NextRequest } from "next/server";
import { getPayload } from "payload";
import config from "@/../payload.config";
import { destinatarios, enviaEmail } from "@/lib/email";
import { cartaDeContacto } from "@/lib/email-contacto";
import { avisoDeContacto } from "@/lib/email-aviso";
import { indicativoDe } from "@/lib/indicativos";
import { abreNegocio } from "@/lib/pipedrive";
import { absoluto } from "@/lib/email-aviso";
import { isValidEmail, normalizeEmail } from "@/lib/billing/auth";
import { withinRateLimitOrPass } from "@/lib/billing/store";
import { envOr } from "@/lib/env";
import { pedeSubscricao } from "@/lib/pede-subscricao";
import { CAMPOS_DE_ORIGEM, etiquetaNoPipedrive, NOME_DO_FORMULARIO, PEDIDOS, eFormulario, ePedido, fonteDe, origemDoFormulario, ROTULOS_DA_ORIGEM } from "@/lib/origem";

export const runtime = "nodejs";

/**
 * Briefing curto da página de contactos.
 *
 * Grava primeiro, avisa depois: o email é o aviso, não o arquivo. Antes isto só
 * enviava, e um email que se perdesse levava o pedido com ele.
 *
 * Saem dois emails: um para a casa, com o briefing, e um para quem escreveu, a
 * dizer que chegou e quando terá resposta. O segundo é o que evita a dúvida de
 * quem carrega em enviar e não vê nada acontecer.
 */
export async function POST(request: NextRequest) {
  // Chega como formulário, porque pode traz um briefing em ficheiro. O JSON
  // ficou para trás: um ficheiro em base64 dentro de JSON é um terço mais de
  // peso por nada.
  let dados: FormData;
  try {
    dados = await request.formData();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  // A armadilha do formulário: um campo que ninguém vê e que só um robô
  // preenche. Responde-se com um sim — um «apanhei-te» é uma aula de como
  // passar à próxima.
  if (String(dados.get("empresa_") ?? "").trim()) return NextResponse.json({ ok: true });

  const texto = (chave: string, limite: number) => String(dados.get(chave) ?? "").trim().slice(0, limite);
  const name = texto("name", 120);
  const company = texto("company", 120);
  const email = normalizeEmail(texto("email", 160));
  const message = texto("message", 4000);
  const start = texto("start", 20);
  // O indicativo vem por código ISO e não pelo número: um "+1" não diz se é dos
  // Estados Unidos ou do Canadá, e o que se guarda é o número já montado.
  const numero = texto("phone", 30).replace(/[^\d\s]/g, "").trim();
  const phone = numero ? `${indicativoDe(texto("dial", 2).toUpperCase()).codigo} ${numero}` : "";
  const brief = dados.get("brief");

  /*
   * O que chegou com o formulário além do briefing: de que formulário veio
   * (a página de contactos ou uma landing page), o que a pessoa procura, e o
   * que as landing pages perguntam a mais. E a origem da visita (UTM, gclid,
   * site de onde veio, página de entrada), que o browser guardou ao chegar.
   */
  const formularioPedido = texto("formulario", 30);
  const formulario = eFormulario(formularioPedido) ? formularioPedido : "contacto";
  const pedidoPedido = texto("pedido", 20);
  // Sem pedido só um separador aberto antes da pergunta existir: conta como
  // briefing, que era o que o formulário era.
  const pedido = ePedido(pedidoPedido) ? pedidoPedido : undefined;
  const site = texto("site", 200);
  const budget = texto("budget", 80);
  const services = dados
    .getAll("services")
    .map((valor) => String(valor).trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 12)
    .join(", ");
  const origem = origemDoFormulario(dados);
  // A caixa da newsletter: opcional e desmarcada. Quem a marca recebe a carta de
  // confirmação, e só entra na lista do Brevo quando carregar no link dela.
  const newsletter = texto("newsletter", 5) === "sim";
  const eLanding = formulario !== "contacto";

  // A mesma regra do formulário, aqui outra vez: a validação do browser é uma
  // cortesia, não uma garantia — um pedido pode chegar sem ela. A mensagem é
  // obrigatória nos contactos; nas landing pages é opcional — o pedido de
  // proposta já diz o essencial, e cada campo a mais custa envios.
  if (!name || !company || (!message && !eLanding) || !isValidEmail(email) || numero.replace(/\D/g, "").length < 6) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconhecido";
  if (!(await withinRateLimitOrPass(`contacto:${ip}`, 5, 60 * 60))) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  const JANELAS: Record<"pt" | "en", Record<string, string>> = {
    pt: {
      "um-mes": "dentro de um mês",
      "dois-tres": "dentro de dois a três meses",
      "mais-tarde": "mais para a frente",
      "nao-sei": "ainda não sabe",
    },
    en: {
      "um-mes": "within a month",
      "dois-tres": "in two to three months",
      "mais-tarde": "further ahead",
      "nao-sei": "not sure yet",
    },
  };

  const locale = request.headers.get("referer")?.includes("/en/") ? "en" : "pt";

  // O registo primeiro. Se a base falhar, o pedido não se perde por isso: o
  // email sai a seguir de qualquer maneira.
  // O id do anexo é numérico nesta base; o campo da janela só aceita os quatro
  // valores da lista, e o que vier de fora dela não entra.
  let anexo: number | undefined;
  // O briefing segue com o aviso à casa. Fica em memória de propósito: ir
  // buscá-lo outra vez ao armazenamento para o anexar era uma viagem à rede por
  // um ficheiro que já se tem na mão.
  let briefing:
    | { nome: string; url: string; bytes: number; segue: boolean; base64?: string; conteudo?: Buffer; tipo?: string }
    | undefined;
  let registoId: string | number | undefined;
  const JANELAS_VALIDAS = ["um-mes", "dois-tres", "mais-tarde", "nao-sei"] as const;
  const janela = (JANELAS_VALIDAS as readonly string[]).includes(start)
    ? (start as (typeof JANELAS_VALIDAS)[number])
    : undefined;
  try {
    const payload = await getPayload({ config });

    if (brief instanceof File && brief.size > 0) {
      if (brief.size > 4_000_000) return NextResponse.json({ ok: false, erro: "ficheiro grande" }, { status: 413 });
      // Em caixa própria: um ficheiro que o servidor recuse — um PDF que não é
      // um PDF — não pode levar consigo o pedido inteiro.
      const conteudo = Buffer.from(await brief.arrayBuffer());
      try {
        const guardado = await payload.create({
          collection: "attachments",
          data: { note: `Briefing de ${name}${company ? ` (${company})` : ""}` },
          file: {
            name: brief.name,
            data: conteudo,
            mimetype: brief.type || "application/pdf",
            size: brief.size,
          },
        });
        anexo = Number(guardado.id);
        // Acima disto o anexo é grande para seguir por email — em base64 cresce
        // um terço — e o risco é o fornecedor recusar a mensagem inteira. Um
        // aviso sem ficheiro serve; um aviso que não chega, não.
        const segue = brief.size <= 3_500_000;
        briefing = {
          nome: brief.name,
          // Do nome, não do `url` devolvido: o sufixo aleatório do Blob entra no
          // nome depois do create, e o `url` devolvido ainda é o antigo.
          url: `/api/attachments/file/${encodeURIComponent(String(guardado.filename ?? brief.name))}`,
          bytes: brief.size,
          segue,
          ...(segue ? { base64: conteudo.toString("base64") } : {}),
          // Para o Pipedrive vão sempre os bytes, seja qual for o tamanho: o
          // limite de 3,5 MB é do email, não dele.
          conteudo,
          tipo: brief.type || "application/pdf",
        };
      } catch (error) {
        console.error("[contacto] o briefing não entrou", error);
      }
    }

    const registo = await payload.create({
      collection: "messages",
      data: {
        name,
        company,
        email,
        phone,
        message,
        locale,
        status: "nova",
        start: janela,
        brief: anexo,
        origin: formulario,
        ...(pedido ? { pedido } : {}),
        ...(site ? { site } : {}),
        ...(budget ? { budget } : {}),
        ...(services ? { services } : {}),
        utmSource: origem.utm_source,
        utmMedium: origem.utm_medium,
        utmCampaign: origem.utm_campaign,
        utmTerm: origem.utm_term,
        utmContent: origem.utm_content,
        gclid: origem.gclid,
        referrer: origem.referrer,
        landingPage: origem.landing,
      },
    });
    registoId = registo.id;
  } catch (error) {
    console.error("[contacto] não gravou a mensagem", error);
  }

  const paraCasa = envOr(process.env.CONTACT_TO_EMAIL, "gmalho@jelly.pt");
  // Quem recebe o aviso: o endereço da casa (ou os da variável, separados por
  // vírgula) e a Maria Costa, que acompanha os pedidos que chegam por aqui.
  // Fica escrita no código para receber seja qual for a variável na Vercel.
  const avisados = destinatarios(`${paraCasa}, mcosta@jelly.pt`).join(", ");
  // A resposta à confirmação vai para um endereço só: o primeiro.
  const responderA = destinatarios(paraCasa)[0];

  const nomeDoPedido = pedido ? (PEDIDOS.find((item) => item.value === pedido)?.label.pt ?? "") : "";
  const paraCasaCarta = avisoDeContacto({
    nome: name,
    empresa: company,
    email,
    telefone: phone,
    janela: janela ? (JANELAS.pt[janela] ?? "") : "",
    mensagem: message,
    mensagemId: registoId,
    ...(briefing ? { briefing } : {}),
    ...(pedido ? { pedido } : {}),
    extras: [
      { rotulo: "O que procura", valor: nomeDoPedido },
      { rotulo: "Formulário", valor: NOME_DO_FORMULARIO[formulario] },
      { rotulo: "Website", valor: site },
      { rotulo: "Interesse", valor: services },
      { rotulo: "Orçamento", valor: budget },
      { rotulo: "Newsletter", valor: newsletter ? "Pediu para receber (falta confirmar pelo email)" : "" },
    ],
    origem: [
      { rotulo: "Fonte", valor: fonteDe(origem) },
      ...CAMPOS_DE_ORIGEM.map((campo) => ({ rotulo: ROTULOS_DA_ORIGEM[campo], valor: origem[campo] ?? "" })),
    ],
  });

  const aviso = await enviaEmail({
    voz: "cliente",
    to: avisados,
    replyTo: email,
    ...paraCasaCarta,
    ...(briefing?.base64 ? { anexos: [{ nome: briefing.nome, base64: briefing.base64 }] } : {}),
  });

  // Sem chave de email — em desenvolvimento — o texto fica no log e o pedido
  // conta como aceite. Com chave e com recusa, é outra coisa: o pedido está
  // gravado mas ninguém foi avisado, e quem submeteu tem de saber que precisa
  // de insistir por outro caminho.
  if (!aviso.ok && aviso.via !== "log") {
    console.error(`[contacto] o aviso à casa não saiu (${aviso.via}): ${aviso.erro}`);
    return NextResponse.json({ ok: false, erro: "email" }, { status: 502 });
  }

  const confirmacao = cartaDeContacto({
    locale,
    nome: name,
    empresa: company,
    telefone: phone,
    janela: janela ? (JANELAS[locale][janela] ?? "") : "",
    mensagem: message,
    temAnexo: anexo !== undefined,
  });

  // A confirmação a quem escreveu. Falhar aqui não invalida o pedido, que já
  // está gravado e já foi avisado — por isso não devolve erro.
  const recibo = await enviaEmail({ voz: "cliente", to: email, replyTo: responderA, ...confirmacao });
  if (!recibo.ok) console.error(`[contacto] a confirmação não saiu (${recibo.via}): ${recibo.erro}`);

  // O negócio no Pipedrive abre-se depois da resposta. São três chamadas a um
  // servidor de fora e quem submeteu não tem de esperar por elas — e se
  // falharem, o pedido está gravado e avisado de qualquer maneira.
  if (newsletter) after(async () => void (await pedeSubscricao(email, locale, `formulario:${formulario}`)));

  // Só um pedido de proposta abre negócio: uma parceria ou uma candidatura no
  // pipeline comercial era ruído a limpar à mão. A nota do negócio leva a
  // origem, para se ver no Pipedrive de que campanha veio.
  const abreNoPipedrive = !pedido || pedido === "proposta";
  const comOrigem = [
    message,
    [
      nomeDoPedido ? `O que procura: ${nomeDoPedido}` : "",
      `Formulário: ${NOME_DO_FORMULARIO[formulario]}`,
      site ? `Website: ${site}` : "",
      services ? `Interesse: ${services}` : "",
      budget ? `Orçamento: ${budget}` : "",
      newsletter ? "Newsletter: pediu para receber (falta confirmar pelo email)" : "",
    ]
      .filter(Boolean)
      .join("\n"),
    [
      `Fonte: ${fonteDe(origem)}`,
      ...CAMPOS_DE_ORIGEM.filter((campo) => origem[campo]).map((campo) => `${ROTULOS_DA_ORIGEM[campo]}: ${origem[campo]}`),
    ].join("\n"),
  ]
    .filter(Boolean)
    .join("\n\n");

  if (abreNoPipedrive) after(async () => {
    await abreNegocio({
      nome: name,
      empresa: company,
      email,
      telefone: phone,
      janela: janela ? (JANELAS.pt[janela] ?? "") : "",
      mensagem: comOrigem,
      ...(briefing ? { briefingUrl: absoluto(briefing.url) } : {}),
      ...(briefing?.conteudo
        ? { ficheiro: { nome: briefing.nome, bytes: briefing.conteudo, tipo: briefing.tipo ?? "application/pdf" } }
        : {}),
      ...(registoId !== undefined ? { mensagemId: registoId } : {}),
      ...(etiquetaNoPipedrive(formulario, origem) ? { etiqueta: etiquetaNoPipedrive(formulario, origem) } : {}),
    });
  });

  // O `via` diz por onde saiu — brevo, resend, ou o log de desenvolvimento. Não
  // é segredo nenhum e poupa uma ida aos registos do servidor quando alguém
  // pergunta se o email saiu.
  return NextResponse.json({ ok: true, via: aviso.via, recibo: recibo.via });
}
