"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { CampoQuantico } from "@/components/CampoQuantico";
import type { CopyDoTeste } from "@/content/pos-quantico";
import { pushEvent } from "@/lib/gtm";
import { dominioDe } from "@/lib/pos-quantico/dominio";
import { autoridadesP256, cadeiasDe, type Criterio, type Resultado } from "@/lib/pos-quantico/pontuacao";
import { Contagem } from "./Contagem";

type Estado =
  | { fase: "parado" }
  | { fase: "a-medir"; dominio: string }
  | { fase: "erro"; erro: keyof CopyDoTeste["formulario"]["erros"] }
  | { fase: "feito"; resultado: Resultado };

/**
 * O teste: a caixa onde se escreve o endereço, e o resultado por baixo.
 *
 * O topo e o resultado vivem no mesmo componente porque são a mesma conversa —
 * pergunta-se em cima, responde-se em baixo, e «testar novo site» limpa as duas
 * coisas e devolve o cursor à caixa.
 *
 * O endereço testado fica escrito no URL (`?site=…`). É o que faz do resultado
 * uma coisa que se manda a alguém: quem abre o link vê o teste a correr para
 * esse site, sem ter de escrever nada. Lê-se com `window.location` dentro de
 * um efeito e não com `useSearchParams`, para a página continuar a ser gerada
 * uma vez e servida de cache — o teste é que é dinâmico, a página não.
 */
export function TestePosQuantico({
  copy,
  locale,
  careHref,
}: {
  copy: CopyDoTeste;
  locale: "pt" | "en";
  careHref: string;
}) {
  const [estado, setEstado] = useState<Estado>({ fase: "parado" });
  const [valor, setValor] = useState("");
  const caixa = useRef<HTMLInputElement>(null);
  const resposta = useRef<HTMLElement>(null);
  // Cada teste tem o seu número: se alguém pedir outro antes de o primeiro
  // acabar, a resposta atrasada do primeiro não se escreve por cima.
  const vez = useRef(0);

  const testa = useCallback(async (escrito: string, origem: "caixa" | "link") => {
    const dominio = dominioDe(escrito);
    if (!dominio) return setEstado({ fase: "erro", erro: "dominio" });

    const esta = ++vez.current;
    setValor(dominio);
    setEstado({ fase: "a-medir", dominio });
    const endereco = new URL(window.location.href);
    endereco.searchParams.set("site", dominio);
    window.history.replaceState(null, "", endereco);

    try {
      const pedido = await fetch(`/api/pos-quantico?site=${encodeURIComponent(dominio)}`);
      const corpo = (await pedido.json().catch(() => null)) as
        | { ok: true; resultado: Resultado }
        | { ok: false; erro: string }
        | null;
      if (esta !== vez.current) return;
      if (!corpo?.ok) {
        const erro = corpo?.erro && corpo.erro in copy.formulario.erros ? corpo.erro : "interno";
        return setEstado({ fase: "erro", erro: erro as keyof CopyDoTeste["formulario"]["erros"] });
      }
      setEstado({ fase: "feito", resultado: corpo.resultado });
      // O domínio não vai no evento: é o que alguém escreveu, e fica cá.
      pushEvent("teste_pos_quantico", {
        // Quando há aviso, é ele que a pessoa vê no lugar do veredicto.
        veredicto: corpo.resultado.aviso ?? corpo.resultado.veredicto,
        nota: corpo.resultado.total,
        origem,
      });
    } catch {
      if (esta === vez.current) setEstado({ fase: "erro", erro: "interno" });
    }
  }, [copy.formulario.erros]);

  // Quem chega por um link partilhado traz o site no endereço. O teste parte
  // um instante depois de a página montar, e não dentro do próprio efeito: em
  // desenvolvimento o React monta duas vezes, e assim a primeira desmarca-se
  // em vez de fazer um teste a mais.
  useEffect(() => {
    const site = new URLSearchParams(window.location.search).get("site");
    if (!site) return;
    const parte = setTimeout(() => void testa(site, "link"), 0);
    return () => clearTimeout(parte);
  }, [testa]);

  // O resultado aparece abaixo da dobra: leva-se lá quem o pediu.
  const fase = estado.fase;
  useEffect(() => {
    if (fase !== "feito") return;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resposta.current?.scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "start" });
  }, [fase]);

  // Começar de novo: a caixa vazia, o resultado fora, o endereço sem o site.
  // Sobe a vez, para um teste que ainda esteja a caminho não voltar a escrever.
  const novo = () => {
    vez.current++;
    setValor("");
    setEstado({ fase: "parado" });
    const endereco = new URL(window.location.href);
    endereco.searchParams.delete("site");
    window.history.replaceState(null, "", endereco);
    caixa.current?.scrollIntoView({ block: "center" });
    caixa.current?.focus();
  };

  const aMedir = estado.fase === "a-medir";

  return (
    <>
      {/* O topo. Sem fotografia nem vídeo: o assunto desta página é a caixa.
          Por trás fica só a grelha do `CampoQuantico`, parada até o rato lhe
          passar por cima. As medidas são as do `ServiceHero`, para o título
          cair no sítio onde cai nas outras. */}
      <header className="surface-ink relative isolate -mt-6 flex min-h-[clamp(440px,70svh,760px)] flex-col justify-end overflow-hidden pb-14 pt-[104px] sm:-mt-24">
        <CampoQuantico className="absolute inset-0 -z-10 h-full w-full" />
        <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8">
          <span className="eyebrow text-red">{copy.eyebrow}</span>
          <h1 className="editorial mt-5 max-w-[22ch] font-display text-[clamp(32px,5.2vw,76px)] leading-[1.02] tracking-[-0.025em]">
            {copy.titulo}
          </h1>
          <p className="subtitle mt-6 max-w-[56ch]">{copy.claim}</p>

          {/* Por baixo do fio, duas colunas com a mesma pauta — rótulo, peça,
              nota: a caixa de um lado, e do outro a contagem para o dia em que
              o Chrome deixa de aceitar parte dos certificados de hoje. Em ecrã
              estreito a contagem desce para baixo da caixa. */}
          <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-7 border-t border-line pt-8 lg:grid-cols-[minmax(0,1fr)_340px]">
            <form
              noValidate
              onSubmit={(evento) => {
                evento.preventDefault();
                void testa(valor, "caixa");
              }}
            >
              <label htmlFor="site" className="eyebrow block text-fg-soft">
                {copy.formulario.rotulo}
              </label>
              {/* Uma peça só: a caixa e o botão dentro da mesma cápsula, que é a
                  forma dos botões da casa. À volta, a aura de lavanda
                  (`capsula-aura`, no globals.css): é ela o contorno de foco, da
                  cápsula e não da caixa, para se ver inteiro — e passa a
                  vermelho no erro. A cápsula cede largura quando «testar novo
                  site» aparece ao lado, em vez de o atirar para a linha de
                  baixo. */}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
                <div
                  data-erro={estado.fase === "erro" ? "" : undefined}
                  className="capsula-aura flex min-w-0 max-w-[640px] flex-1 basis-[300px] items-center rounded-full bg-paper p-1.5 pl-6"
                >
                  <input
                    ref={caixa}
                    id="site"
                    name="site"
                    type="text"
                    inputMode="url"
                    autoComplete="url"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    placeholder={copy.formulario.exemplo}
                    value={valor}
                    onChange={(evento) => {
                      setValor(evento.target.value);
                      if (estado.fase === "erro") setEstado({ fase: "parado" });
                    }}
                    aria-invalid={estado.fase === "erro"}
                    aria-describedby={estado.fase === "erro" ? "erro-site" : "nota-site"}
                    // O browser pinta de azul o que preenche sozinho. A sombra por
                    // dentro tapa-o com a cor da cápsula.
                    className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 text-md text-ink outline-none placeholder:text-ink/45 autofill:shadow-[inset_0_0_0_100px_var(--color-paper)] autofill:[-webkit-text-fill-color:var(--color-ink)]"
                  />
                  {/* Em ecrã estreito fica só a seta: o endereço precisa do espaço. */}
                  <button
                    type="submit"
                    disabled={aMedir}
                    className="btn-pill btn-pill-ink shrink-0 justify-center max-sm:px-[18px] sm:px-7 disabled:opacity-60"
                  >
                    <span className="max-sm:sr-only">{aMedir ? copy.formulario.aTestar : copy.formulario.testar}</span>
                    <span aria-hidden="true" className={aMedir ? "sm:hidden" : ""}>
                      {aMedir ? "…" : "→"}
                    </span>
                  </button>
                </div>
                {estado.fase === "feito" ? (
                  <button type="button" onClick={novo} className="btn-pill btn-pill-line px-4 py-2.5 text-[10px]">
                    <span aria-hidden="true">↺</span>
                    {copy.formulario.novo}
                  </button>
                ) : null}
              </div>

              {/* Uma linha só por baixo da caixa, que muda com o que se passa:
                  a nota, o que está a acontecer, ou o que correu mal. */}
              <div className="mt-4 min-h-[3lh] max-w-[62ch] text-sm sm:min-h-[2lh]" aria-live="polite">
                {estado.fase === "erro" ? (
                  <p id="erro-site" role="alert" className="text-coral">
                    {copy.formulario.erros[estado.erro]}
                  </p>
                ) : aMedir ? (
                  <p className="text-fg">
                    {copy.formulario.aMedir.replace("{dominio}", estado.dominio)}
                  </p>
                ) : (
                  <p id="nota-site" className="text-fg-soft">
                    {copy.formulario.nota}
                  </p>
                )}
              </div>
            </form>
            <Contagem
              copy={copy.contagem}
              locale={locale}
              className="max-lg:border-t max-lg:border-line max-lg:pt-7 lg:border-l lg:border-line lg:pl-12"
            />
          </div>
        </div>
      </header>

      {estado.fase === "feito" ? (
        <Resposta
          ref={resposta}
          resultado={estado.resultado}
          copy={copy.resultado}
          locale={locale}
          careHref={careHref}
          outro={novo}
        />
      ) : null}
    </>
  );
}

/** A cor de cada veredicto. Escritas por inteiro: o Tailwind lê o código. */
const COR = {
  preparado: "bg-chartreuse",
  "a-caminho": "bg-lavender",
  "por-preparar": "bg-red",
} as const;

function Resposta({
  ref,
  resultado,
  copy,
  locale,
  careHref,
  outro,
}: {
  ref: React.Ref<HTMLElement>;
  resultado: Resultado;
  copy: CopyDoTeste["resultado"];
  locale: "pt" | "en";
  careHref: string;
  outro: () => void;
}) {
  const { medicao, criterios, total, veredicto } = resultado;
  /*
   * O que se diz em grande: o aviso, quando há, e senão o veredicto. As duas
   * leituras têm rede: a resposta vem sempre do código mais recente, e uma
   * página aberta desde antes pode receber um nome que ainda não conhece. Não
   * o saber dizer não é razão para deitar a página abaixo.
   */
  const aviso = resultado.aviso ? copy.avisos[resultado.aviso] : undefined;
  const cabeca = aviso ?? copy.veredictos[veredicto] ?? copy.veredictos["por-preparar"];
  const data = new Intl.DateTimeFormat(locale === "pt" ? "pt-PT" : "en-GB", { dateStyle: "long", timeStyle: "short" });
  const dia = new Intl.DateTimeFormat(locale === "pt" ? "pt-PT" : "en-GB", { dateStyle: "long" });

  /*
   * O que há a pedir ao alojamento, pela ordem em que pesa. A linha do
   * certificado mostra um estado só — o pior —, mas os pedidos saem do que se
   * mediu: um certificado fora de prazo debaixo de uma autoridade P-256 tem
   * dois problemas, e quem o renovar na mesma cadeia resolve um e fica com o
   * outro. O mesmo para a cadeia por fechar.
   */
  const estado = (chave: Criterio["chave"]) => criterios.find((c) => c.chave === chave)?.estado;
  const recusadas = cadeiasDe(medicao).flatMap(autoridadesP256);
  /*
   * A autoridade P-256 pode estar só numa das outras cadeias. As frases da
   * linha do certificado falam «do certificado» e do dia em que caduca, e o
   * que se mostra como principal é outro: diz-se de qual se está a falar, com
   * a data dele.
   */
  const noutraCadeia =
    recusadas.length && !autoridadesP256(medicao.cadeia).length
      ? Math.max(
          ...(medicao.outrasCadeias ?? [])
            .filter((cadeia) => autoridadesP256(cadeia).length)
            .map((cadeia) => Date.parse(cadeia[0]?.ate ?? "") || 0),
        )
      : null;
  const pedidos = [
    estado("certificado") === "invalido" || estado("certificado") === "fraco" ? copy.mensagem.pedidos.certificado : null,
    recusadas.length ? copy.mensagem.pedidos.p256 : null,
    medicao.certificado.cadeiaIncompleta && estado("certificado") !== "invalido" ? copy.mensagem.pedidos.cadeia : null,
    estado("chaves") === "sem-tls13" ? copy.mensagem.pedidos.tls13 : null,
    estado("chaves") !== "hibrida" ? copy.mensagem.pedidos.hibrida : null,
    ["antigas-ligadas", "tls12-e-antigas", "so-antigas"].includes(estado("versoes") ?? "") ? copy.mensagem.pedidos.antigas : null,
    // Com uma autoridade P-256 na cadeia, renovar mais vezes não chega: diz-se.
    estado("validade") !== "curta"
      ? recusadas.length
        ? copy.mensagem.pedidos.renovacaoComP256
        : copy.mensagem.pedidos.renovacao
      : null,
  ].filter((pedido): pedido is string => Boolean(pedido));
  const mensagem = [
    copy.mensagem.abre.replace("{dominio}", medicao.dominio),
    ...pedidos.map((pedido) => `— ${pedido};`),
    copy.mensagem.fecha,
  ].join("\n");

  return (
    <section ref={ref} id="resultado" className="surface-paper scroll-mt-20" aria-live="polite">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-24">
        <span className="eyebrow text-red">{copy.eyebrow}</span>

        {/* A nota de um lado, o que ela quer dizer do outro. */}
        <div className="mt-6 grid gap-10 border-t border-line pt-10 lg:grid-cols-[minmax(0,38%)_minmax(0,1fr)] lg:gap-20">
          <div>
            <p className="flex items-baseline gap-3 font-display leading-[0.8] tracking-[-0.04em] text-ink">
              <span className="text-[clamp(104px,15vw,208px)] tabular-nums">{total}</span>
              <span className="text-lg tracking-normal text-fg-soft">{copy.de}</span>
            </p>
            {/* A régua: até onde a nota chega, e o traço dos 95, que é onde
                hoje se pode chegar. */}
            <div className="relative mt-8 h-1.5 w-full max-w-[340px] bg-paper-3" aria-hidden="true">
              <span
                className={`absolute inset-y-0 left-0 ${aviso ? "bg-red" : (COR[veredicto] ?? "bg-red")}`}
                style={{ width: `${total}%` }}
              />
              <span className="absolute -inset-y-1.5 left-[95%] w-px bg-ink" />
            </div>
            <p className="mt-4 max-w-[38ch] text-xs text-fg-soft">{copy.maximo}</p>
          </div>

          <div>
            {/* O aviso vai a vermelho: não é um grau da escala. */}
            <h2
              className={`font-display text-[clamp(34px,4.6vw,64px)] leading-[0.98] tracking-[-0.03em] ${
                aviso ? "text-red-texto" : "text-ink"
              }`}
            >
              {cabeca.titulo}
            </h2>
            <p className="reading mt-5 max-w-[52ch] text-md text-fg-soft">{cabeca.frase}</p>
            <p className="mt-6 text-sm text-fg-soft">
              <span className="font-semibold text-ink">{medicao.dominio}</span>
              <span aria-hidden="true"> · </span>
              {copy.medidoEm.replace("{quando}", data.format(new Date(resultado.medidoEm)))}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Copia
                className="btn-pill btn-pill-ink"
                texto={() => window.location.href}
                rotulo={copy.copiarLink}
                feito={copy.copiado}
              />
              <button type="button" onClick={outro} className="btn-pill btn-pill-line">
                {copy.outro}
              </button>
            </div>
          </div>
        </div>

        {/* Os quatro critérios. Uma lista e não cartões: são linhas de uma
            mesma conta, e é a soma que está lá em cima. */}
        <ol className="mt-16 border-t border-line">
          {criterios.map((criterio) => {
            const textos = copy.criterios[criterio.chave];
            const deste = (textos.estados as Record<string, { frase: string; acao?: string }>)[criterio.estado];
            const medido =
              criterio.chave === "validade" ? copy.dias.replace("{n}", criterio.medido) : criterio.medido;
            return (
              <li
                key={criterio.chave}
                className="grid gap-x-10 gap-y-4 border-b border-line py-8 lg:grid-cols-[minmax(0,150px)_minmax(0,1fr)_minmax(0,34%)]"
              >
                <p className="font-display leading-none tabular-nums text-ink">
                  <span className="text-[clamp(40px,4.4vw,60px)] tracking-[-0.03em]">{criterio.pontos}</span>
                  <span className="text-md text-fg-soft"> / {criterio.maximo}</span>
                </p>
                <div>
                  <h3 className="editorial text-xl lg:text-2xl">{textos.nome}</h3>
                  <p className="mt-3 max-w-[58ch] text-md text-fg-soft">{deste?.frase}</p>
                  {criterio.chave === "certificado" && criterio.estado.startsWith("p256-") && noutraCadeia ? (
                    <p className="mt-3 max-w-[58ch] text-md text-fg-soft">
                      {copy.p256NoutraCadeia.replace("{data}", dia.format(new Date(noutraCadeia)))}
                    </p>
                  ) : null}
                </div>
                <dl className="grid content-start gap-4 text-sm">
                  <div>
                    <dt className="eyebrow text-fg-soft">{copy.medido}</dt>
                    <dd className="mt-1.5 break-words font-semibold text-ink">{medido}</dd>
                  </div>
                  {deste?.acao ? (
                    <div>
                      <dt className="eyebrow text-red">{copy.aFazer}</dt>
                      <dd className="mt-1.5 max-w-[40ch] text-ink">{deste.acao}</dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            );
          })}
        </ol>

        {/* A mensagem para o alojamento, só quando há o que pedir. */}
        {pedidos.length ? (
          <div className="mt-14 grid gap-8 lg:grid-cols-[minmax(0,38%)_minmax(0,1fr)] lg:gap-20">
            <div>
              <h3 className="editorial text-xl lg:text-2xl">{copy.mensagem.titulo}</h3>
              <p className="mt-3 max-w-[40ch] text-md text-fg-soft">{copy.mensagem.texto}</p>
            </div>
            <div className="rounded-[6px] border border-line bg-white p-6 sm:p-8">
              <p className="whitespace-pre-line text-md text-ink">{mensagem}</p>
              <Copia
                className="btn-pill btn-pill-ink mt-6"
                texto={() => mensagem}
                rotulo={copy.mensagem.copiar}
                feito={copy.copiado}
              />
            </div>
          </div>
        ) : null}

        {/* O que foi lido, para quem quer conferir. Fechado: é a prova, não a
            conclusão. */}
        <details className="group mt-14 border-y border-line py-5">
          <summary className="flex cursor-pointer list-none items-baseline gap-4 text-md font-semibold text-ink transition-colors duration-200 group-hover:text-red">
            <span className="flex-1">{copy.detalhes.titulo}</span>
            <span aria-hidden="true" className="shrink-0 text-red transition-transform duration-200 group-open:rotate-45">
              +
            </span>
          </summary>
          <dl className="mt-6 grid gap-x-10 gap-y-5 text-sm sm:grid-cols-3">
            <div>
              <dt className="eyebrow text-fg-soft">{copy.detalhes.cifra}</dt>
              <dd className="mt-1.5 break-words text-ink">{medicao.cifra}</dd>
            </div>
            <div>
              <dt className="eyebrow text-fg-soft">{copy.detalhes.emissor}</dt>
              <dd className="mt-1.5 text-ink">{medicao.certificado.emissor || "—"}</dd>
            </div>
            <div>
              <dt className="eyebrow text-fg-soft">{copy.detalhes.validoAte}</dt>
              <dd className="mt-1.5 text-ink">{dia.format(new Date(medicao.certificado.ate))}</dd>
            </div>
          </dl>
          {/* A cadeia que se mostra lá em cima e, quando o servidor entrega
              outras a quem se apresenta de outra maneira, essas também. */}
          {cadeiasDe(medicao).map((cadeia, qual) => (
            <Fragment key={qual}>
              <p className={qual ? "mt-8 max-w-[70ch] text-sm text-fg-soft" : "eyebrow mt-8 text-fg-soft"}>
                {qual ? copy.detalhes.outraCadeia : copy.detalhes.cadeia}
              </p>
              <ul className="mt-3 border-t border-line text-sm">
                {cadeia.map((certificado, indice) => (
                  <li
                    key={`${certificado.nome}-${indice}`}
                    className="grid gap-x-6 gap-y-1 border-b border-line py-3 sm:grid-cols-[minmax(0,110px)_minmax(0,1fr)_minmax(0,140px)_minmax(0,180px)]"
                  >
                    <span className="text-fg-soft">{copy.detalhes.papeis[certificado.papel]}</span>
                    <span className="break-words font-semibold text-ink">{certificado.nome || "—"}</span>
                    {/* A vermelho, a chave da autoridade que o Chrome recusa. */}
                    <span className={recusadas.includes(certificado) ? "font-semibold text-red-texto" : "text-ink"}>
                      {certificado.chave}
                    </span>
                    <span className="text-fg-soft">{dia.format(new Date(certificado.ate))}</span>
                  </li>
                ))}
              </ul>
            </Fragment>
          ))}
        </details>

        {/* A chamada. Um cartão com fio vermelho, como as chamadas das páginas
            de serviço: é uma porta para outra página, e desenha-se como tal. */}
        <a
          href={careHref}
          className="card group mt-14 flex flex-col gap-6 border-l-2 border-l-red p-7 sm:p-9 lg:flex-row lg:items-end lg:justify-between lg:gap-12"
        >
          <div>
            <span className="eyebrow text-red">{copy.care.eyebrow}</span>
            <p className="mt-4 max-w-[24ch] font-display text-[clamp(24px,3.2vw,42px)] leading-[1.06] tracking-[-0.02em] transition-colors duration-200 group-hover:text-red">
              {copy.care.titulo}
            </p>
            <p className="mt-4 max-w-[52ch] text-md text-fg-soft">{copy.care.texto}</p>
          </div>
          <span className="btn-pill btn-pill-ink shrink-0">
            {copy.care.cta} <span aria-hidden="true">→</span>
          </span>
        </a>
      </div>
    </section>
  );
}

/** Um botão que copia, e que diz que copiou. */
function Copia({
  texto,
  rotulo,
  feito,
  className,
}: {
  texto: () => string;
  rotulo: string;
  feito: string;
  className: string;
}) {
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    if (!copiado) return;
    const volta = setTimeout(() => setCopiado(false), 2200);
    return () => clearTimeout(volta);
  }, [copiado]);

  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto());
          setCopiado(true);
        } catch {
          // Sem acesso à área de transferência (um browser antigo, uma página
          // sem HTTPS): o texto está no ecrã e copia-se à mão.
        }
      }}
    >
      <span aria-live="polite">{copiado ? feito : rotulo}</span>
    </button>
  );
}
