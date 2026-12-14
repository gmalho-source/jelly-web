import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Grelha } from "@/components/Grelha";
import { naLingua, posQuantico } from "@/content/pos-quantico";
import { getService } from "@/lib/cms";
import { alternates, SITE_URL } from "@/lib/seo";
import { slugFor } from "@/lib/slugs";
import { TestePosQuantico } from "./TestePosQuantico";

const ROTA = "/teste-pos-quantico" as const;
/** A área debaixo da qual esta página vive. */
const SERVICO = "tecnologia";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: posQuantico.titulo[locale],
    description: posQuantico.descricao[locale],
    // O endereço com `?site=…` é o mesmo documento: o canónico é a página, e
    // um resultado partilhado não vira uma página a mais no Google.
    alternates: alternates(ROTA, locale),
    openGraph: {
      type: "website",
      title: posQuantico.titulo[locale],
      description: posQuantico.descricao[locale],
    },
  };
}

/**
 * O teste pós-quântico.
 *
 * Uma ferramenta, com uma página à volta. O teste está no topo, porque é ao
 * que se vem; o que explica o teste vem a seguir, porque um número sozinho
 * não se percebe — e porque é o texto, e não a caixa, que faz esta página ser
 * encontrada por quem pesquisa o assunto.
 *
 * A página gera-se uma vez. O que é dinâmico é o teste, e esse corre no
 * browser contra `/api/pos-quantico`.
 */
export default async function TestePosQuanticoPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const nav = await getTranslations("nav");
  const t = await getTranslations("services");
  const servico = await getService(SERVICO);
  const slugServico = servico ? slugFor(servico, locale) : SERVICO;
  const endereco = `${SITE_URL}${getPathname({ href: ROTA, locale })}`;

  /*
   * O que a máquina lê: que isto é uma aplicação que se usa de graça, e as
   * perguntas, de forma que um motor de respostas as possa citar.
   */
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: posQuantico.tituloCurto[locale],
      description: posQuantico.descricao[locale],
      url: endereco,
      inLanguage: locale === "pt" ? "pt-PT" : "en",
      applicationCategory: "SecurityApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" },
      publisher: { "@type": "Organization", name: "Jelly", url: SITE_URL },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: posQuantico.faq.map((item) => ({
        "@type": "Question",
        name: item.pergunta[locale],
        acceptedAnswer: { "@type": "Answer", text: item.resposta[locale] },
      })),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <TestePosQuantico
        locale={locale}
        careHref={getPathname({ href: "/jellycare", locale })}
        copy={{
          eyebrow: posQuantico.eyebrow[locale],
          titulo: posQuantico.titulo[locale],
          claim: posQuantico.claim[locale],
          formulario: naLingua(posQuantico.formulario, locale),
          contagem: naLingua(posQuantico.contagem, locale),
          resultado: naLingua(posQuantico.resultado, locale),
        }}
      />

      {/* A abertura, em papel: a frase de um lado, o que ela quer dizer do
          outro. Não se anima — num ecrã alto está à vista quando a página
          abre, e o que já lá está não chega. */}
      <section className="surface-paper border-t border-line">
        <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-24">
          <Breadcrumbs
            items={[
              { label: nav("home"), href: "/", path: locale === "pt" ? "/" : "/en" },
              { label: t("eyebrow"), href: "/servicos", path: getPathname({ href: "/servicos", locale }) },
              {
                label: servico?.name[locale] ?? "Tecnologia",
                href: { pathname: "/servicos/[slug]", params: { slug: slugServico } },
                path: getPathname({
                  href: { pathname: "/servicos/[slug]", params: { slug: slugServico } },
                  locale,
                }),
              },
              { label: posQuantico.tituloCurto[locale] },
            ]}
          />

          <div className="mt-12 grid gap-10 border-t border-line pt-12 lg:grid-cols-[minmax(0,46%)_minmax(0,1fr)] lg:gap-20">
            <h2 className="max-w-[12ch] font-display text-[clamp(30px,4.2vw,60px)] leading-[0.98] tracking-[-0.03em] text-ink">
              {posQuantico.abertura.titulo[locale]}
            </h2>
            <div>
              <span aria-hidden="true" className="block h-px w-full max-w-[72px] bg-red" />
              {posQuantico.abertura.texto.map((paragrafo) => (
                <p key={paragrafo.pt} className="reading mt-6 max-w-[54ch] text-md text-fg-soft">
                  {paragrafo[locale]}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* O que se mede, na grelha de fios que se desenham. Quatro células em
          duas colunas, e os pontos de cada uma a negrito: é a conta à vista. */}
      <section className="surface-paper border-t border-line">
        <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-24">
          <span className="eyebrow text-red">{posQuantico.medimos.eyebrow[locale]}</span>
          <h2 className="entra mt-4 max-w-[26ch] text-chapter">{posQuantico.medimos.titulo[locale]}</h2>
          <Grelha
            className="mt-12"
            colunas={2}
            celulas={posQuantico.medimos.itens.map((item) => ({
              chave: item.nome.pt,
              titulo: item.nome[locale],
              destaque: item.pontos[locale],
              corpo: item.corpo[locale],
            }))}
          />
        </div>
      </section>

      {/* Onde se resolve, em tinta: é aqui que se decide o que fazer. Linhas e
          não cartões — sobre tinta, o que separa é o espaço e o fio. */}
      <section className="surface-ink">
        <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-24">
          <span className="eyebrow text-red">{posQuantico.resolve.eyebrow[locale]}</span>
          <h2 className="entra mt-4 max-w-[24ch] text-chapter">{posQuantico.resolve.titulo[locale]}</h2>
          <p className="entra mt-5 max-w-[56ch] text-md text-fg-soft">{posQuantico.resolve.texto[locale]}</p>

          <ul className="mt-12 border-t border-line">
            {posQuantico.resolve.itens.map((item) => (
              <li
                key={item.onde.pt}
                className="entra grid items-baseline gap-x-10 gap-y-2 border-b border-line py-7 lg:grid-cols-[minmax(0,26ch)_minmax(0,22ch)_minmax(0,1fr)]"
              >
                <h3 className="font-display text-xl lg:text-2xl">{item.onde[locale]}</h3>
                <p className="text-sm font-semibold text-chartreuse">{item.estado[locale]}</p>
                <p className="max-w-[52ch] text-md text-fg-soft">{item.corpo[locale]}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* As perguntas, fechadas. A lista entra como um bloco só: uma lista que
          cresce quando se abre uma linha não se anima linha a linha — ver
          docs/MOVIMENTO.md. */}
      <section className="surface-paper">
        <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-24">
          <h2 className="entra text-chapter">{posQuantico.faqTitulo[locale]}</h2>
          <div className="entra mt-10 border-t border-line">
            {posQuantico.faq.map((item) => (
              <details key={item.pergunta.pt} className="group border-b border-line py-5">
                <summary className="flex cursor-pointer list-none items-baseline gap-4 text-md font-semibold text-ink transition-colors duration-200 group-hover:text-red">
                  <span className="flex-1">{item.pergunta[locale]}</span>
                  <span
                    aria-hidden="true"
                    className="shrink-0 text-red transition-transform duration-200 group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="reading mt-4 max-w-[68ch] text-md text-fg-soft">{item.resposta[locale]}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* A chamada, em vermelho. */}
      <section className="surface-red py-16 lg:py-24">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-5 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="max-w-[26ch] font-display text-[clamp(26px,3.6vw,52px)] leading-[1.04] tracking-[-0.025em]">
              {posQuantico.fecho.titulo[locale]}
            </p>
            <p className="mt-4 max-w-[58ch] text-md">{posQuantico.fecho.texto[locale]}</p>
          </div>
          <Link href="/jellycare" className="btn-pill btn-pill-ink shrink-0">
            {posQuantico.fecho.cta[locale]} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      {/* O caminho de volta. Esta página não está no menu: quem chegou por uma
          pesquisa ou por um link tem de ter por onde subir. */}
      {servico ? (
        <section className="surface-ink">
          <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-20">
            <h2 className="entra-perto eyebrow">{t("eyebrow")}</h2>
            <Link
              href={{ pathname: "/servicos/[slug]", params: { slug: slugServico } }}
              className="entra-perto row-flip group mt-5 grid items-baseline gap-x-6 gap-y-2 border-t border-line py-6 hover:pl-3 sm:grid-cols-[minmax(0,22ch)_minmax(0,1fr)_auto]"
            >
              <span className="font-display text-xl transition-colors duration-200 group-hover:text-red lg:text-2xl">
                {servico.name[locale]}
              </span>
              <span className="max-w-[52ch] text-sm text-fg-soft">{servico.claim[locale]}</span>
              <span className="text-sm font-semibold text-red">{servico.link[locale]} →</span>
            </Link>
          </div>
        </section>
      ) : null}
    </>
  );
}
