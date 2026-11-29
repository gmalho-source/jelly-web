import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { BotaoFlutuanteDaProposta, ChamadaParaProposta } from "@/components/ChamadaParaProposta";
import { FaixaDeParceiros } from "@/components/FaixaDeParceiros";
import { FormularioDeProposta } from "@/components/FormularioDeProposta";
import { JellyWordmark } from "@/components/JellyLogo";
import { LigacaoWhatsApp } from "@/components/LigacaoWhatsApp";
import { PreferenciasDeCookies } from "@/components/PreferenciasDeCookies";
import { agentesLeads } from "@/content/agentes-leads";
import { LANDING_PAGES, landingPage } from "@/content/landing-pages";
import { ligacaoWhatsApp } from "@/content/whatsapp";
import { getArchivedProjects, getClientLogos, getMilestones, getProjectGrid, getProjects, getTeam } from "@/lib/cms";
import { subtituloNaLingua } from "@/lib/projeto-na-lingua";

/**
 * Uma landing page de campanha paga (ver src/content/landing-pages.ts).
 *
 * Uma saída só: o formulário de pedido de proposta, no topo, ao lado da
 * promessa, e de volta a ele em cada apelo à ação da página. Sem o menu nem o
 * rodapé do site (ver ForaDasCampanhas): um cabeçalho com o logo, o telefone e
 * o botão, e um rodapé com o legal. O WhatsApp fica, porque é uma conversa.
 *
 * A ordem é a de quem chega de um anúncio e ainda não conhece a casa: a
 * promessa e o formulário; quem já confiou em nós (os logos dos clientes); o
 * problema que resolvemos; o que fazemos; a prova, com números validados pelos
 * clientes; como trabalhamos; as objeções, respondidas; e o pedido outra vez.
 *
 * Fora do Google (noindex) e só em português: a versão inglesa dá 404.
 */

const TELEFONE = { href: "tel:+351915098769", texto: "+351 915 098 769" };

export const dynamicParams = false;

export function generateStaticParams() {
  return LANDING_PAGES.map((pagina) => ({ locale: "pt", slug: pagina.slug }));
}

async function anosDeCasa() {
  const marcos = await getMilestones();
  return new Date().getFullYear() - Number(marcos[0]?.year ?? "2010");
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const pagina = landingPage(slug);
  if (!pagina || locale !== "pt") return {};
  const anos = String(await anosDeCasa());
  return {
    title: pagina.meta.titulo,
    description: pagina.meta.descricao.replace("{anos}", anos),
    // Fora do Google: estas páginas são o destino dos anúncios, não da pesquisa.
    // O AdsBot do Google Ads lê-as na mesma (o noindex não o trava).
    robots: { index: false, follow: false },
    openGraph: { type: "website", title: pagina.meta.titulo, description: pagina.meta.descricao.replace("{anos}", anos), images: [{ url: pagina.topo.poster }] },
  };
}

/**
 * Um título de secção. Por omissão parte as linhas pela largura (até 24
 * letras por linha); se o texto trouxer `\n`, parte aí e só aí — é quem
 * escreve que sabe onde a frase respira («…em vendas, / não em gostos.»).
 * No telemóvel, uma linha que não caiba continua a partir sozinha.
 */
function Titulo({ texto }: { texto: string }) {
  const linhas = texto.split("\n");
  if (linhas.length === 1) return <h2 className="mt-4 max-w-[24ch] text-chapter">{texto}</h2>;
  return (
    <h2 className="mt-4 text-chapter">
      {linhas.map((linha, indice) => (
        <span key={indice} className="sm:block">
          {linha}
          {indice < linhas.length - 1 ? " " : null}
        </span>
      ))}
    </h2>
  );
}

export default async function LandingPagePage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const pagina = landingPage(slug);
  if (!pagina || locale !== "pt") notFound();
  setRequestLocale(locale);

  const [anos, arquivo, clientes, equipa, grelha, projetos] = await Promise.all([
    anosDeCasa(),
    getArchivedProjects(),
    getClientLogos(),
    getTeam(),
    getProjectGrid(),
    getProjects(),
  ]);
  const comAnos = (texto: string) => texto.replace("{anos}", String(anos));

  // Os logos sem ligação para fora: cada clique que sai daqui é um clique pago perdido.
  const semLigacao = <T extends { link: string | null }>(logos: T[]) => logos.map((logo) => ({ ...logo, link: null }));

  const numeros =
    pagina.formulario === "lp-ia"
      ? agentesLeads.numeros.map((numero) => ({ valor: `${numero.valor}${numero.unidade}`, texto: numero.texto.pt }))
      : [
          { valor: `${anos}`, texto: "anos a fazer marketing digital" },
          { valor: `${arquivo.filter((projeto) => projeto.cover?.src).length}`, texto: "projetos entregues" },
          { valor: `${clientes.length}+`, texto: "marcas que nos confiaram o trabalho" },
          { valor: `${equipa.length}`, texto: "pessoas numa só equipa" },
        ];

  // A prova: os projetos escolhidos, com a capa e os números — só os que o
  // cliente validou, como no resto do site.
  const casos = (pagina.projetos?.slugs ?? [])
    .map((slugDoProjeto) => {
      const doArquivo = grelha.find((projeto) => projeto.slug === slugDoProjeto);
      const comNumeros = projetos.find((projeto) => projeto.slug === slugDoProjeto);
      if (!doArquivo?.cover?.src) return null;
      const kpis = comNumeros?.numbersValidated ? comNumeros.kpis.slice(0, 2) : [];
      return { slug: slugDoProjeto, cliente: doArquivo.client, subtitulo: subtituloNaLingua(doArquivo, "pt"), capa: doArquivo.cover.src, kpis };
    })
    .filter((caso): caso is NonNullable<typeof caso> => Boolean(caso))
    .slice(0, 6);

  const botao =
    "inline-flex items-center justify-center gap-2 rounded-full bg-red-texto px-6 py-4 text-sm font-semibold uppercase tracking-[0.08em] text-white transition-colors duration-200 hover:bg-red-deep";

  return (
    <div className="-mt-12 sm:-mt-24">
      {/* ── Cabeçalho mínimo ─────────────────────────────────────────────── */}
      <header className="surface-ink absolute inset-x-0 top-0 z-30 bg-transparent">
        <div className="mx-auto flex h-[88px] max-w-[1320px] items-center justify-between gap-4 pr-5 sm:pr-8">
          <span className="grid h-[88px] w-[88px] shrink-0 place-items-center bg-red sm:ml-8" aria-label="Jelly" role="img">
            <JellyWordmark className="w-[68px] text-paper" />
          </span>
          <div className="flex items-center gap-5">
            <a href={TELEFONE.href} className="hidden text-sm font-semibold text-paper/85 transition-colors hover:text-paper sm:inline">
              {TELEFONE.texto}
            </a>
            <ChamadaParaProposta posicao="cabecalho" className="rounded-full bg-paper px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-red-texto hover:text-white">
              Pedir proposta
            </ChamadaParaProposta>
          </div>
        </div>
      </header>

      {/* ── Topo: a promessa e o formulário ─────────────────────────────────
          O vídeo é a textura das páginas de serviço, escurecido até o texto
          mandar. O formulário está aqui e não no fim: quem vem de um anúncio
          já decidiu ver o que oferecemos, e a primeira dobra tem de deixar
          pedir. Acima da dobra, e por isso não se anima. */}
      <section className="surface-cover relative isolate overflow-hidden bg-ink pb-16 pt-[120px] lg:pb-24 lg:pt-[150px]">
        <Image src={pagina.topo.poster} alt="" fill priority fetchPriority="high" sizes="100vw" className="-z-30 object-cover" />
        <video
          className="video-fundo absolute inset-0 -z-20 h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={pagina.topo.poster}
          aria-hidden="true"
          tabIndex={-1}
        >
          <source src={pagina.topo.video} type="video/mp4" />
        </video>
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/90 via-ink/85 to-ink/95" />

        <div className="mx-auto grid max-w-[1320px] items-start gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-14">
          <div className="lg:pt-6">
            <span className="eyebrow text-red-claro">{pagina.eyebrow}</span>
            <h1 className="mt-5 font-display text-[clamp(34px,4.6vw,64px)] leading-[1.02] tracking-[-0.025em]">{pagina.titulo}</h1>
            <p className="subtitle mt-6 max-w-[56ch] text-paper/85">{comAnos(pagina.subtitulo)}</p>
            <ul className="mt-8 grid gap-3">
              {pagina.pontos.map((ponto) => (
                <li key={ponto} className="flex gap-3 text-[15px] leading-snug text-paper/90">
                  <span aria-hidden="true" className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-red-texto text-[11px] text-white">
                    ✓
                  </span>
                  <span>
                    {/* O nome do serviço, entre `**` no conteúdo, a negrito. */}
                    {ponto.split(/\*\*(.+?)\*\*/).map((parte, indice) =>
                      indice % 2 ? (
                        <strong key={indice} className="font-semibold text-paper">
                          {parte}
                        </strong>
                      ) : (
                        parte
                      ),
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 lg:hidden">
              <ChamadaParaProposta posicao="topo" className={botao}>
                Pedir proposta <span aria-hidden="true">→</span>
              </ChamadaParaProposta>
            </div>
            <p className="mt-9 text-sm text-paper/70">
              <strong className="font-semibold text-paper">{anos} anos</strong> · <strong className="font-semibold text-paper">{clientes.length}+ marcas</strong> ·
              Lisboa, para todo o país
            </p>
          </div>

          <div id="proposta" className="scroll-mt-6">
            <FormularioDeProposta
              formulario={pagina.formulario}
              titulo={pagina.formularioCopy.titulo}
              subtitulo={pagina.formularioCopy.subtitulo}
              interesses={pagina.formularioCopy.interesses}
              orcamento={pagina.formularioCopy.orcamento}
            />
          </div>
        </div>
      </section>

      {/* ── Quem já confiou ──────────────────────────────────────────────
          Em papel e não em tinta: quase todos os logos são desenhados para
          fundo claro, e sobre a tinta os escuros desapareciam. Clareá-los
          (inverter) estragava os que trazem cor e fundo próprios. */}
      <section className="surface-paper border-b border-line py-10">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <FaixaDeParceiros eyebrow="Confiaram-nos a marca" logos={semLigacao(clientes)} maior />
        </div>
      </section>

      {/* ── O problema que resolvemos ───────────────────────────────────── */}
      <section className="surface-paper py-20 lg:py-28">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <span className="eyebrow">{pagina.dores.eyebrow}</span>
          <Titulo texto={pagina.dores.titulo} />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {pagina.dores.cartoes.map((cartao) => (
              <article key={cartao.titulo} className="entra rounded-[16px] border border-line bg-white p-6">
                <span aria-hidden="true" className="block h-0.5 w-10 bg-red" />
                <h3 className="mt-5 font-display text-xl leading-tight">{cartao.titulo}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-fg-soft">{cartao.corpo}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Os números ──────────────────────────────────────────────────── */}
      <section className="surface-red py-14">
        <div className="mx-auto grid max-w-[1320px] gap-8 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
          {numeros.map((numero) => (
            <div key={numero.texto}>
              <p className="font-display text-[clamp(44px,5vw,72px)] leading-none tracking-[-0.03em]">{numero.valor}</p>
              <p className="mt-3 max-w-[26ch] text-sm leading-snug">{numero.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── O que fazemos ───────────────────────────────────────────────── */}
      <section className="surface-ink py-20 lg:py-28">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <span className="eyebrow text-red-claro">{pagina.servicos.eyebrow}</span>
          <h2 className="mt-4 max-w-[26ch] text-chapter">{pagina.servicos.titulo}</h2>
          <div className="mt-12 grid gap-x-10 gap-y-2 md:grid-cols-2">
            {pagina.servicos.lista.map((servico, indice) => (
              <div key={servico.titulo} className="entra grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 border-t border-line py-6">
                <span className="font-display text-lg text-red-claro tabular-nums">{String(indice + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-display text-xl leading-tight">{servico.titulo}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-fg-soft">{servico.corpo}</p>
                </div>
              </div>
            ))}
          </div>
          <ChamadaParaProposta posicao="meio" className={`${botao} mt-12`}>
            Pedir proposta <span aria-hidden="true">→</span>
          </ChamadaParaProposta>
        </div>
      </section>

      {/* ── A prova ─────────────────────────────────────────────────────── */}
      {pagina.projetos && casos.length ? (
        <section className="surface-paper py-20 lg:py-28">
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
            <span className="eyebrow">{pagina.projetos.eyebrow}</span>
            <h2 className="mt-4 max-w-[24ch] text-chapter">{pagina.projetos.titulo}</h2>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {casos.map((caso) => (
                <article key={caso.slug} className="entra overflow-hidden rounded-[16px] border border-line bg-white">
                  <div className="relative aspect-[4/3]">
                    <Image src={caso.capa} alt={caso.cliente} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px" className="object-cover" />
                  </div>
                  <div className="p-6">
                    <h3 className="font-display text-xl leading-tight">{caso.cliente}</h3>
                    {caso.subtitulo ? <p className="mt-1 text-sm text-fg-soft">{caso.subtitulo}</p> : null}
                    {caso.kpis.length ? (
                      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5">
                        {caso.kpis.map((kpi) => (
                          <div key={kpi.value + kpi.label.pt}>
                            <dt className="font-display text-2xl leading-none text-red-texto">{kpi.value}</dt>
                            <dd className="mt-1.5 text-xs leading-snug text-fg-soft">{kpi.label.pt}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ── Como trabalhamos ────────────────────────────────────────────── */}
      <section className={`${pagina.projetos && casos.length ? "surface-ink" : "surface-paper"} py-20 lg:py-28`}>
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <span className="eyebrow">{pagina.processo.eyebrow}</span>
          <h2 className="mt-4 max-w-[24ch] text-chapter">{pagina.processo.titulo}</h2>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {pagina.processo.passos.map((passo, indice) => (
              <li key={passo.nome} className="entra border-t-2 border-red pt-5">
                <span className="font-display text-sm text-fg-soft tabular-nums">Fase {indice + 1}</span>
                <h3 className="mt-2 font-display text-xl leading-tight">{passo.nome}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-soft">{passo.corpo}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Perguntas ───────────────────────────────────────────────────── */}
      <section className="surface-paper py-20 lg:py-28">
        <div className="mx-auto grid max-w-[1320px] gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <span className="eyebrow">Perguntas frequentes</span>
            <h2 className="mt-4 text-chapter">Antes de pedir a proposta.</h2>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {pagina.perguntas.map((item) => (
              <details key={item.pergunta} className="group py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-display text-lg leading-snug">
                  {item.pergunta}
                  <span aria-hidden="true" className="mt-1 text-red-texto transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-fg-soft">{item.resposta}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── O pedido, outra vez ─────────────────────────────────────────── */}
      <section className="surface-red py-20 lg:py-24">
        <div className="mx-auto max-w-[1000px] px-5 text-center sm:px-8">
          <h2 className="text-chapter">{pagina.fecho.titulo}</h2>
          <p className="mx-auto mt-5 max-w-[52ch] text-lg leading-relaxed">{pagina.fecho.corpo}</p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <ChamadaParaProposta
              posicao="fecho"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-7 py-4 text-sm font-semibold uppercase tracking-[0.08em] text-paper transition-colors duration-200 hover:bg-paper hover:text-ink"
            >
              Pedir proposta <span aria-hidden="true">→</span>
            </ChamadaParaProposta>
            <LigacaoWhatsApp
              href={ligacaoWhatsApp("pt")}
              origem="landing_page"
              className="inline-flex items-center gap-2 rounded-full px-5 py-4 text-sm font-semibold uppercase tracking-[0.08em] underline-offset-4 hover:underline"
            >
              Ou fale connosco no WhatsApp
            </LigacaoWhatsApp>
          </div>
          <p className="mt-6 text-sm">
            Prefere ligar? <a href={TELEFONE.href} className="font-semibold underline underline-offset-2">{TELEFONE.texto}</a>
          </p>
        </div>
      </section>

      {/* O botão que flutua ao fundo do ecrã enquanto o formulário não se vê. */}
      <BotaoFlutuanteDaProposta />

      {/* ── Rodapé mínimo ───────────────────────────────────────────────── */}
      <footer className="surface-ink py-8">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-5 text-xs text-fg-soft sm:px-8">
          <p>© {new Date().getFullYear()} Jelly · Agência de marketing digital e inteligência artificial · Lisboa</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href={{ pathname: "/legal/[slug]", params: { slug: "politica-de-privacidade" } }} target="_blank" rel="noopener" className="hover:text-fg">Política de privacidade</Link>
            <Link href={{ pathname: "/legal/[slug]", params: { slug: "politica-de-cookies" } }} target="_blank" rel="noopener" className="hover:text-fg">Política de cookies</Link>
            <PreferenciasDeCookies rotulo="Preferências de cookies" politica="/legal/politica-de-cookies" className="hover:text-fg" />
          </div>
        </div>
      </footer>
    </div>
  );
}
