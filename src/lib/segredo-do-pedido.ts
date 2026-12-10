import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/**
 * Se o pedido traz o segredo das rotas de manutenção (`REVALIDATE_SECRET`).
 *
 * Só em cabeçalho — `Authorization: Bearer …` ou `x-jelly-secret` — e nunca na
 * query string: um `?secret=` fica nos registos do servidor e dos proxies, no
 * histórico do browser e no `Referer` da página seguinte.
 *
 * Comparação de tempo constante: com `!==`, o tempo da resposta deixa adivinhar
 * o segredo letra a letra. Os dois lados passam primeiro por um resumo de
 * tamanho fixo, para que nem o comprimento do segredo se revele.
 */
export function temOSegredo(request: Request): boolean {
  const segredo = env(process.env.REVALIDATE_SECRET);
  if (!segredo) return false;
  const autorizacao = request.headers.get("authorization") ?? "";
  const dado = /^Bearer\s+/i.test(autorizacao)
    ? autorizacao.replace(/^Bearer\s+/i, "")
    : (request.headers.get("x-jelly-secret") ?? "");
  if (!dado) return false;
  const esperado = Buffer.from(segredo);
  const recebido = Buffer.from(dado);
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado);
}
