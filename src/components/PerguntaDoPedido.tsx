"use client";

import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { PEDIDOS, type Pedido } from "@/lib/origem";

const TEXTOS = {
  pt: {
    pergunta: "O que procura?",
    emprego: "Para candidaturas, as vagas abertas estão em",
    recrutamento: "Recrutamento",
    oupode: ". Também pode deixar aqui o seu contacto.",
  },
  en: {
    pergunta: "What are you looking for?",
    emprego: "For applications, open positions are listed under",
    recrutamento: "Careers",
    oupode: ". You can also leave your details here.",
  },
};

/**
 * «O que procura?» — a primeira pergunta dos formulários, e obrigatória.
 *
 * Separa quem pede uma proposta de quem quer vender à Jelly ou trabalhar nela.
 * As três respostas chegam à casa; só a primeira conta como conversão nas
 * campanhas (o GTM recebe-a como `tipo_pedido`) e abre negócio no Pipedrive.
 *
 * Três botões de escolha à vista, e não um menu: uma pergunta que decide o
 * resto lê-se melhor inteira, e no telemóvel é um toque em vez de dois.
 */
export function PerguntaDoPedido({
  locale,
  valor,
  onChange,
  erro,
}: {
  locale: Locale;
  valor: Pedido | "";
  onChange: (pedido: Pedido) => void;
  erro?: string;
}) {
  const t = TEXTOS[locale];
  return (
    <fieldset className="grid gap-2" aria-describedby={erro ? "erro-pedido" : undefined}>
      <legend className="eyebrow mb-1.5 text-fg-soft">{t.pergunta}</legend>
      <div className="grid gap-2">
        {PEDIDOS.map((pedido) => {
          const escolhido = valor === pedido.value;
          return (
            <label
              key={pedido.value}
              className={`flex cursor-pointer items-center gap-3 rounded-[6px] border px-3.5 py-3 text-sm transition-colors duration-200 ${
                escolhido ? "border-red bg-red/10 text-fg" : erro ? "border-red/70 text-fg" : "border-line text-fg hover:border-fg-soft"
              }`}
            >
              <input
                type="radio"
                name="pedido"
                value={pedido.value}
                required
                checked={escolhido}
                onChange={() => onChange(pedido.value)}
                className="h-4 w-4 shrink-0 accent-[var(--color-red)]"
              />
              <span>{pedido.label[locale]}</span>
            </label>
          );
        })}
      </div>
      {erro ? (
        <p id="erro-pedido" className="text-xs text-coral" role="alert">
          {erro}
        </p>
      ) : null}
      {valor === "emprego" ? (
        <p className="text-xs text-fg-soft">
          {t.emprego}{" "}
          <Link href="/recrutamento" className="underline underline-offset-2 hover:text-fg">
            {t.recrutamento}
          </Link>
          {t.oupode}
        </p>
      ) : null}
    </fieldset>
  );
}
