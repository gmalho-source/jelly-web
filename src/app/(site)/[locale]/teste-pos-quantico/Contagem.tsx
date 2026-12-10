"use client";

import { useSyncExternalStore } from "react";
import type { CopyDoTeste } from "@/content/pos-quantico";

/**
 * O dia em que os certificados novos passam a durar 100 dias no máximo: 15 de
 * março de 2027, à meia-noite UTC, que é a hora a que as regras do CA/Browser
 * Forum mudam — e, nessa altura do ano, também a meia-noite de Lisboa.
 */
const DIA = Date.UTC(2027, 2, 15);

/*
 * O relógio. Acerta-se pelo virar do segundo em vez de contar de mil em mil
 * milissegundos: um intervalo atrasa-se aos poucos e, de vez em quando, a
 * contagem saltava um número.
 */
const aoSegundo = (avisa: () => void) => {
  let relogio: ReturnType<typeof setTimeout>;
  const marca = () => {
    relogio = setTimeout(() => {
      avisa();
      marca();
    }, 1000 - (Date.now() % 1000) + 4);
  };
  marca();
  return () => clearTimeout(relogio);
};
const agora = () => Math.floor(Date.now() / 1000);
const semHora = () => null;

const dois = (n: number) => String(n).padStart(2, "0");

/**
 * A contagem para os certificados de 100 dias, ao lado da caixa do teste.
 *
 * Até ao dia, conta o que falta. A partir dele diz desde quando a regra está
 * em vigor — a troca faz-se sozinha, no relógio de quem está a ver.
 *
 * A página gera-se uma vez e serve-se de cache, e por isso o servidor não sabe
 * que horas são: o que ele escreve é o lugar da contagem, invisível, e os
 * números chegam com o browser. Um número de recurso seria um número errado
 * à vista, e um número errado lê-se como um facto.
 *
 * Os segundos são a única coisa aqui que se mexe sem ninguém lhe tocar. A quem
 * pediu menos movimento a contagem pára nos minutos.
 */
export function Contagem({
  copy,
  locale,
  className = "",
}: {
  copy: CopyDoTeste["contagem"];
  locale: "pt" | "en";
  className?: string;
}) {
  const segundo = useSyncExternalStore(aoSegundo, agora, semHora);
  const falta = segundo === null ? null : DIA / 1000 - segundo;
  const data = new Intl.DateTimeFormat(locale === "pt" ? "pt-PT" : "en-GB", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(DIA);

  if (falta !== null && falta <= 0) {
    return (
      <div className={className}>
        <p className="eyebrow text-fg-soft">{copy.emVigor}</p>
        <p className="mt-3 flex min-h-[66px] items-center font-display text-[clamp(26px,2.5vw,34px)] leading-[1.05] tracking-[-0.02em] text-lavender">
          <time dateTime="2027-03-15">{data}</time>
        </p>
        <p className="mt-4 max-w-[38ch] text-sm text-fg-soft">{copy.depois}</p>
      </div>
    );
  }

  const resto = falta ?? 0;
  const dias = Math.floor(resto / 86400);
  const horas = Math.floor((resto % 86400) / 3600);
  const { unidades } = copy;
  const casas = [
    { chave: "dias", valor: String(dias), unidade: dias === 1 ? unidades.dia : unidades.dias, cor: "text-lavender", some: "" },
    { chave: "horas", valor: dois(horas), unidade: horas === 1 ? unidades.hora : unidades.horas, cor: "", some: "" },
    { chave: "minutos", valor: dois(Math.floor((resto % 3600) / 60)), unidade: unidades.minutos, cor: "", some: "" },
    { chave: "segundos", valor: dois(resto % 60), unidade: unidades.segundos, cor: "", some: "motion-reduce:hidden" },
  ];
  // A primeira casa que não está a zero. É ela que decide entre «falta» e
  // «faltam», e é ela que se lê a quem ouve a página: a parte maior do que
  // falta, uma vez, e não um número a mudar a cada segundo.
  const maior = casas.find((casa) => Number(casa.valor) > 0) ?? casas[3];
  const um = Number(maior.valor) === 1;

  return (
    <div className={`${className} ${falta === null ? "invisible" : ""}`}>
      <p className="eyebrow text-fg-soft">{um ? copy.falta : copy.faltam}</p>
      <p className="sr-only">
        {Number(maior.valor)} {maior.unidade}
      </p>
      <div aria-hidden="true" className="mt-3 flex min-h-[66px] items-start gap-x-6">
        {casas.map((casa) => (
          <span key={casa.chave} className={`flex flex-col ${casa.some}`}>
            <span
              className={`font-display text-[clamp(38px,3.4vw,46px)] leading-none tracking-[-0.02em] tabular-nums ${casa.cor}`}
            >
              {casa.valor}
            </span>
            <span className="eyebrow mt-2 text-[10px] text-fg-soft">{casa.unidade}</span>
          </span>
        ))}
      </div>
      <p className="mt-4 max-w-[38ch] text-sm text-fg-soft">
        {copy.ate.replace("{data}", data)}
      </p>
    </div>
  );
}
