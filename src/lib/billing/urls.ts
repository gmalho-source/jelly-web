import { BILLING_HOST, isBillingHost } from "@/lib/hosts";

/**
 * Constrói URLs da área de faturação. Em produção o host é billing.jelly.pt e as
 * rotas internas /billing/* aparecem sem prefixo; em desenvolvimento o prefixo
 * fica visível (localhost:3000/billing/...).
 */
/** Os hosts de quem desenvolve na própria máquina. */
const LOCAL = /^(localhost|127\.0\.0\.1|billing\.localhost)(:\d+)?$/i;

/**
 * O deploy de produção, venha o pedido por onde vier: pelo domínio, ou por um
 * dos endereços `*.vercel.app` que a Vercel dá ao mesmo deploy.
 */
const emProducao = () => process.env.VERCEL_ENV === "production" || (!process.env.VERCEL_ENV && process.env.NODE_ENV === "production");

/**
 * Um endereço absoluto da área de faturação — o do magic link, que vai por
 * email, e o dos redireccionamentos depois de entrar e de sair.
 *
 * Em produção é sempre `https://billing.jelly.pt`, e não o host do pedido. O
 * token do link não está preso ao domínio: um pedido que entrasse por um
 * endereço `*.vercel.app` (ou com um Host forjado) mandava no email um link
 * para esse endereço, com um token que vale no domínio verdadeiro. Fora de
 * produção — na máquina de quem desenvolve e nos deploys de pré-visualização —
 * fica o host do pedido, senão o fluxo de teste levava para o site a sério.
 */
export function billingUrl(request: Request, path: string): string {
  const host = request.headers.get("host") ?? BILLING_HOST;
  if (emProducao() && !LOCAL.test(host)) return `https://${BILLING_HOST}${isBillingHost(BILLING_HOST) ? "" : "/billing"}${path}`;
  const protocol = LOCAL.test(host) ? "http" : "https";
  const prefix = isBillingHost(host) ? "" : "/billing";
  return `${protocol}://${host}${prefix}${path}`;
}

export function billingPath(request: Request, path: string): string {
  const host = request.headers.get("host") ?? BILLING_HOST;
  return isBillingHost(host) ? path : `/billing${path}`;
}
