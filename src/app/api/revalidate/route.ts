import { revalidatePath, revalidateTag } from "next/cache";
import { CMS_TAG } from "@/lib/cms-tag";
import { env } from "@/lib/env";
import { temOSegredo } from "@/lib/segredo-do-pedido";

/**
 * Purga manual do site. O painel já revalida sozinho o que muda (ver
 * src/payload/hooks/revalidate.ts); esta rota existe para os casos em que se
 * quer forçar tudo — uma migração, uma mudança de estrutura.
 *
 *   curl -X POST https://<host>/api/revalidate -H "Authorization: Bearer $SEGREDO"
 */
export const dynamic = "force-dynamic";


export async function POST(request: Request) {
  if (!env(process.env.REVALIDATE_SECRET)) {
    return Response.json({ ok: false, error: "REVALIDATE_SECRET não está definido." }, { status: 503 });
  }
  // O segredo só em cabeçalho, nunca em `?secret=` (ver segredo-do-pedido).
  if (!temOSegredo(request)) {
    return Response.json({ ok: false }, { status: 401 });
  }

  // A etiqueta larga as leituras guardadas; o caminho com "layout" apanha
  // tudo o que vive debaixo da raiz de cada língua.
  revalidateTag(CMS_TAG, { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/en", "layout");
  return Response.json({ ok: true, revalidated: "site" });
}
