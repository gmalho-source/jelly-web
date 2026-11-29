"use client";

import { useEffect, useRef, useState } from "react";
import { PerguntaDoPedido } from "@/components/PerguntaDoPedido";
import { Link } from "@/i18n/navigation";
import { pushEvent } from "@/lib/gtm";
import { INDICATIVOS, PADRAO, rotulo } from "@/lib/indicativos";
import { juntaOrigem } from "@/lib/origem-no-browser";
import type { Formulario, Pedido } from "@/lib/origem";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ARRANQUE = [
  { value: "um-mes", label: "Dentro de um mês" },
  { value: "dois-tres", label: "Dentro de dois a três meses" },
  { value: "mais-tarde", label: "Mais para a frente" },
  { value: "nao-sei", label: "Ainda não sei" },
];

const ERROS = {
  pedido: "Escolha o que procura.",
  name: "Diga-nos o seu nome.",
  company: "Falta a empresa ou marca.",
  email: "Falta o email.",
  emailInvalid: "Este email não parece completo.",
  phone: "Falta o telefone.",
  phoneShort: "O número parece curto.",
};

/**
 * O formulário de pedido de proposta das landing pages.
 *
 * Vai para o mesmo sítio que o da página de contactos (`/api/contacto`): fica
 * gravado no painel, avisa a casa por email, responde a quem escreveu e, se for
 * um pedido de proposta, abre negócio no Pipedrive. Leva consigo de que página
 * veio (`formulario`) e a origem da visita — UTM, gclid, site de onde se veio e
 * página de entrada — que o browser guardou ao chegar.
 *
 * Para o GTM, cada passo é um evento, sempre com `form_name` (a página) e
 * `tipo_pedido`:
 * — `form_start`, na primeira vez que alguém entra num campo;
 * — `form_submit` (e `form_submit_success`, o nome antigo) quando o pedido
 *   chega ao servidor; `conversao_valida` é verdadeiro só para «proposta»;
 * — `form_submit_error`, quando não chega.
 * Nunca vai o que a pessoa escreveu: isso são dados pessoais.
 *
 * Obrigatórios só os que servem para responder: o que procura, nome, empresa,
 * email e telefone. O resto ajuda a preparar a proposta, mas cada campo
 * obrigatório a mais custa envios.
 */
export function FormularioDeProposta({
  formulario,
  titulo,
  subtitulo,
  interesses,
  orcamento,
}: {
  formulario: Formulario;
  titulo: string;
  subtitulo: string;
  interesses: string[];
  orcamento: { rotulo: string; opcoes: string[] };
}) {
  const [estado, setEstado] = useState<"livre" | "a-enviar" | "enviado" | "erro">("livre");
  const [pedido, setPedido] = useState<Pedido | "">("");
  const [nome, setNome] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const forma = useRef<HTMLFormElement>(null);
  const aviso = useRef<HTMLDivElement>(null);
  const comecou = useRef(false);

  useEffect(() => {
    if (estado === "enviado") aviso.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [estado]);

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const valor = (campo: string) => String(dados.get(campo) ?? "").trim();

    const falta: Record<string, string> = {};
    if (!pedido) falta.pedido = ERROS.pedido;
    if (!valor("name")) falta.name = ERROS.name;
    if (!valor("company")) falta.company = ERROS.company;
    if (!valor("email")) falta.email = ERROS.email;
    else if (!EMAIL.test(valor("email"))) falta.email = ERROS.emailInvalid;
    if (!valor("phone")) falta.phone = ERROS.phone;
    else if (valor("phone").replace(/\D/g, "").length < 6) falta.phone = ERROS.phoneShort;

    if (Object.keys(falta).length) {
      setErros(falta);
      const primeiro = ["pedido", "name", "company", "email", "phone"].find((campo) => falta[campo]);
      const alvo = primeiro ? forma.current?.querySelector<HTMLElement>(`[name="${primeiro}"]`) : null;
      alvo?.focus();
      alvo?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setErros({});

    const medida = { form_name: formulario, tipo_pedido: pedido };
    dados.set("formulario", formulario);
    juntaOrigem(dados);
    setNome(valor("name").split(/\s+/)[0]);
    setEstado("a-enviar");
    try {
      const resposta = await fetch("/api/contacto", { method: "POST", body: dados });
      if (!resposta.ok) {
        setEstado("erro");
        pushEvent("form_submit_error", { ...medida, form_error: `http_${resposta.status}` });
        return;
      }
      setEstado("enviado");
      const sucesso = { ...medida, conversao_valida: pedido === "proposta", newsletter: dados.get("newsletter") === "sim" };
      pushEvent("form_submit", sucesso);
      pushEvent("form_submit_success", sucesso);
    } catch {
      setEstado("erro");
      pushEvent("form_submit_error", { ...medida, form_error: "rede" });
    }
  }

  if (estado === "enviado") {
    return (
      <div ref={aviso} role="status" className="surface-ink rounded-[20px] p-6 sm:p-8">
        <p className="font-display text-2xl leading-tight">Obrigado{nome ? `, ${nome}` : ""}. O pedido chegou.</p>
        <p className="mt-3 text-sm leading-relaxed text-fg-soft">
          Vamos ler com atenção e responder com uma primeira leitura do seu caso. Enviámos-lhe também um email com o resumo do
          que nos disse.
        </p>
      </div>
    );
  }

  const campo =
    "w-full min-w-0 rounded-[4px] border border-line bg-white px-3.5 py-3 text-sm text-ink shadow-xs outline-none transition-colors duration-200 placeholder:text-ink/45 focus:border-red";
  const marca = (nomeDoCampo: string) =>
    erros[nomeDoCampo] ? `${campo} border-red shadow-[inset_0_0_0_1px_var(--color-red)]` : campo;
  const recado = (nomeDoCampo: string) =>
    erros[nomeDoCampo] ? (
      <p id={`erro-${nomeDoCampo}`} className="text-xs text-coral" role="alert">
        {erros[nomeDoCampo]}
      </p>
    ) : null;
  const limpa = (nomeDoCampo: string) =>
    setErros((atual) => {
      if (!atual[nomeDoCampo]) return atual;
      const { [nomeDoCampo]: _, ...resto } = atual;
      return resto;
    });
  const rotuloDe = "eyebrow text-fg-soft";
  const opcional = <span className="normal-case tracking-normal text-fg-soft/80"> (opcional)</span>;

  return (
    <div className="surface-ink rounded-[20px] p-5 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)] sm:p-7">
      <p className="font-display text-2xl leading-tight">{titulo}</p>
      <p className="mt-2 text-sm text-fg-soft">{subtitulo}</p>

      <form
        ref={forma}
        onSubmit={enviar}
        noValidate
        className="mt-6 grid gap-4"
        onFocus={() => {
          if (comecou.current) return;
          comecou.current = true;
          pushEvent("form_start", { form_name: formulario });
        }}
      >
        <PerguntaDoPedido
          locale="pt"
          valor={pedido}
          erro={erros.pedido}
          onChange={(escolha) => {
            setPedido(escolha);
            limpa("pedido");
          }}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <label htmlFor="lp-name" className={rotuloDe}>Nome</label>
            <input id="lp-name" name="name" autoComplete="name" className={marca("name")} aria-invalid={Boolean(erros.name)}
              aria-describedby={erros.name ? "erro-name" : undefined} onInput={() => limpa("name")} />
            {recado("name")}
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="lp-company" className={rotuloDe}>Empresa</label>
            <input id="lp-company" name="company" autoComplete="organization" className={marca("company")} aria-invalid={Boolean(erros.company)}
              aria-describedby={erros.company ? "erro-company" : undefined} onInput={() => limpa("company")} />
            {recado("company")}
          </div>
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="lp-email" className={rotuloDe}>Email profissional</label>
          <input id="lp-email" name="email" type="email" autoComplete="email" className={marca("email")} aria-invalid={Boolean(erros.email)}
            aria-describedby={erros.email ? "erro-email" : undefined} onInput={() => limpa("email")} />
          {recado("email")}
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="lp-phone" className={rotuloDe}>Telefone</label>
          <div className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] gap-2">
            <select name="dial" defaultValue={PADRAO} aria-label="Indicativo" className={campo}>
              {INDICATIVOS.map((indicativo) => (
                <option key={indicativo.iso} value={indicativo.iso}>
                  {rotulo(indicativo)}
                </option>
              ))}
            </select>
            <input id="lp-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="912 345 678"
              className={marca("phone")} aria-invalid={Boolean(erros.phone)} aria-describedby={erros.phone ? "erro-phone" : undefined}
              onInput={() => limpa("phone")} />
          </div>
          {recado("phone")}
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="lp-site" className={rotuloDe}>Website{opcional}</label>
          <input id="lp-site" name="site" type="text" inputMode="url" autoComplete="url" placeholder="www.empresa.pt" className={campo} />
        </div>

        <fieldset className="grid gap-2">
          <legend className={`${rotuloDe} mb-1.5`}>Em que podemos ajudar{opcional}</legend>
          <div className="flex flex-wrap gap-2">
            {interesses.map((interesse) => (
              <label key={interesse} className="cursor-pointer">
                <input type="checkbox" name="services" value={interesse} className="peer sr-only" />
                <span className="inline-block rounded-full border border-line px-3 py-1.5 text-xs text-fg transition-colors duration-200 hover:border-fg-soft peer-checked:border-red peer-checked:bg-red/15 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-red">
                  {interesse}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <label htmlFor="lp-budget" className={rotuloDe}>{orcamento.rotulo}</label>
            <select id="lp-budget" name="budget" defaultValue="" className={campo}>
              <option value="">Escolher</option>
              {orcamento.opcoes.map((opcao) => (
                <option key={opcao} value={opcao}>
                  {opcao}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="lp-start" className={rotuloDe}>Quando quer começar</label>
            <select id="lp-start" name="start" defaultValue="" className={campo}>
              <option value="">Escolher</option>
              {ARRANQUE.map((opcao) => (
                <option key={opcao.value} value={opcao.value}>
                  {opcao.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="lp-message" className={rotuloDe}>O que quer alcançar{opcional}</label>
          <textarea id="lp-message" name="message" rows={3} placeholder="Ex.: mais pedidos de orçamento, lançar um produto, responder mais depressa aos leads…" className={campo} />
        </div>

        {/* A newsletter: opcional e desmarcada, à parte do pedido. O aviso de
            privacidade em baixo chega para responder ao pedido; para enviar
            novidades é preciso este consentimento, dado de propósito. Quem a
            marca recebe um email para confirmar antes de entrar na lista. */}
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug text-fg-soft">
          <input type="checkbox" name="newsletter" value="sim" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-red)]" />
          <span>Quero receber novidades e conteúdos da Jelly por email. Pode sair a qualquer momento.</span>
        </label>

        {/* A armadilha para robôs, como no formulário de contactos. */}
        <input type="text" name="empresa_" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />

        <button
          type="submit"
          disabled={estado === "a-enviar"}
          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-red-texto px-6 py-4 text-sm font-semibold uppercase tracking-[0.08em] text-white transition-colors duration-200 hover:bg-red-deep disabled:opacity-60"
        >
          {estado === "a-enviar" ? "A enviar…" : "Pedir proposta"} <span aria-hidden="true">→</span>
        </button>
        {estado === "erro" ? (
          <p className="text-sm text-coral" role="alert">
            Não conseguimos enviar. Tente outra vez, ou escreva para{" "}
            <a href="mailto:hello@jelly.pt" className="underline">hello@jelly.pt</a>.
          </p>
        ) : null}
        <p className="text-xs leading-relaxed text-fg-soft">
          Sem compromisso. Usamos os seus dados só para responder a este pedido (
          {/* Num separador novo: quem vai ler a política a meio do formulário não perde o que já escreveu. */}
          <Link href={{ pathname: "/legal/[slug]", params: { slug: "politica-de-privacidade" } }} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-fg">
            política de privacidade
          </Link>
          ).
        </p>
      </form>
    </div>
  );
}
