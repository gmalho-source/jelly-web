import { NextResponse, type NextRequest } from "next/server";
import { analisa, FalhaDeAnalise } from "@/lib/pos-quantico/analise";
import { dominioDe } from "@/lib/pos-quantico/dominio";
import { pontua, type Resultado } from "@/lib/pos-quantico/pontuacao";
import { withinRateLimitOrPass } from "@/lib/billing/store";

export const runtime = "nodejs";
// Quatro ou cinco ligações a um servidor que pode estar lento: no pior caso,
// uns dezassete segundos. O limite por omissão cortava a meio.
export const maxDuration = 30;

/**
 * O teste pós-quântico de um site.
 *
 * É um `GET` com o domínio no endereço, e não um `POST`, por uma razão só: a
 * resposta de um `GET` pode ficar guardada na rede da Vercel. Quem testa o
 * mesmo site na hora seguinte recebe a resposta que já existe, sem que esta
 * função corra nem que o servidor testado veja mais cinco ligações. O limite
 * de pedidos conta, por isso, o que interessa contar: os testes que se fazem
 * mesmo, não as vezes que alguém abre um link partilhado.
 *
 * Uma hora, e não um dia: quem pede ao alojamento para ligar a troca de chaves
 * quer ver a nota mudar quando voltar, não amanhã.
 */
const GUARDA = 60 * 60;

/*
 * Uma segunda guarda, dentro da própria função: a rede só guarda respostas
 * com o endereço escrito exactamente da mesma maneira, e fora da Vercel (em
 * desenvolvimento) não há rede nenhuma. Vive enquanto a instância viver.
 */
const recentes = new Map<string, { ate: number; resultado: Resultado }>();

const recusa = (erro: string, status: number) =>
  NextResponse.json({ ok: false, erro }, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: NextRequest) {
  const dominio = dominioDe(request.nextUrl.searchParams.get("site") ?? "");
  if (!dominio) return recusa("dominio", 400);

  const agora = Date.now();
  for (const [chave, guardado] of recentes) if (guardado.ate <= agora) recentes.delete(chave);

  let resultado = recentes.get(dominio)?.resultado;
  if (!resultado) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconhecido";
    const dentro = await withinRateLimitOrPass(`pos-quantico:${ip}`, 20, 60 * 60);
    if (!dentro) return recusa("limite", 429);

    try {
      resultado = pontua(await analisa(dominio));
    } catch (error) {
      if (error instanceof FalhaDeAnalise) return recusa(error.motivo, 422);
      console.error(`[pos-quantico] a análise de ${dominio} rebentou`, error);
      return recusa("interno", 500);
    }
    recentes.set(dominio, { ate: agora + GUARDA * 1000, resultado });
  }

  return NextResponse.json(
    { ok: true, resultado },
    { headers: { "Cache-Control": `public, max-age=0, s-maxage=${GUARDA}` } },
  );
}
