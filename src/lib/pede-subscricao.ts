import { enviaEmail } from "@/lib/email";
import { cartaDeSubscricao } from "@/lib/email-subscricao";
import { DIAS_DE_VALIDADE, bilheteNovo, emSilencio } from "@/lib/subscricao";
import { SITE_URL } from "@/lib/seo";

/**
 * O primeiro gesto da subscrição: a carta com o link de confirmação.
 *
 * Não guarda nada. O contacto só nasce no Brevo quando a pessoa carregar no
 * link (ver lib/subscricao.ts e /api/subscrever). É o mesmo pedido venha de
 * onde vier — a página de subscrição ou a caixa da newsletter num formulário —
 * e por isso vive aqui, num só sítio.
 */
export async function pedeSubscricao(email: string, lingua: "pt" | "en", origem: string): Promise<{ ok: boolean; erro?: string }> {
  const bilhete = bilheteNovo(email, lingua, origem.slice(0, 120));
  const raiz = SITE_URL.replace(/\/$/, "");
  const endereco = lingua === "en" ? `${raiz}/en/subscribe/${bilhete}` : `${raiz}/subscrever/${bilhete}`;
  const carta = cartaDeSubscricao({ locale: lingua, endereco, dias: DIAS_DE_VALIDADE });
  const saiu = await enviaEmail({ to: email, subject: carta.subject, html: carta.html, text: carta.text, voz: "blog" }).catch((erro) => ({
    ok: false,
    erro: erro instanceof Error ? erro.message : String(erro),
  }));
  if (!saiu.ok) {
    console.error(`[subscrever] a carta para ${emSilencio(email)} não saiu: ${saiu.erro ?? "sem razão"}`);
    return { ok: false, erro: saiu.erro };
  }
  console.log(`[subscrever] pedido de ${emSilencio(email)} (${lingua}, ${origem})`);
  return { ok: true };
}
