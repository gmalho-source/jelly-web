import type { CollectionConfig } from "payload";
import { doModulo } from "../acesso";
import { escondeDe } from "../acesso";
import { PEDIDOS } from "@/lib/origem";

/**
 * O que chega pelo formulário de contactos.
 *
 * Antes só ia por email: se o email falhasse, ou se alguém o apagasse sem
 * querer, o pedido desaparecia. Agora fica gravado primeiro e o email é o
 * aviso, não o arquivo.
 *
 * Ninguém escreve aqui de fora: quem submete passa pela rota do site, que
 * valida, limita o ritmo e grava. A coleção só se lê e se responde.
 */
export const Messages: CollectionConfig = {
  slug: "messages",
  labels: { singular: "Mensagem", plural: "Mensagens" },
  admin: {
    useAsTitle: "name",
    group: "Casa", hidden: escondeDe("mensagens"),
    defaultColumns: ["name", "company", "pedido", "origin", "status", "createdAt"],
    // Procurar por email: a caixa da lista só olha para o campo do título, e
    // quem vem procurar uma mensagem sabe muitas vezes o endereço e não o nome.
    listSearchableFields: ["name", "email"],
    description: "Os briefings da página de contactos, os pedidos das landing pages das campanhas e as subscrições do JellyCARE.",
  },
  access: { ...doModulo(["mensagens"]), create: () => false },
  fields: [
    {
      type: "row",
      fields: [
        { name: "name", label: "Nome", type: "text", required: true, admin: { readOnly: true } },
        { name: "company", label: "Empresa", type: "text", admin: { readOnly: true } },
        { name: "email", label: "Email", type: "email", required: true, admin: { readOnly: true } },
      ],
    },
    // O telefone chega já com o indicativo à frente, montado no formulário: um
    // número sem indicativo não se marca de fora do país, e é de fora do país
    // que vem parte destes pedidos.
    { name: "phone", label: "Telefone", type: "text", admin: { readOnly: true } },
    /*
     * De onde veio o pedido.
     *
     * A caixa é uma só de propósito: quem responde não tem de andar por duas
     * coleções. Estes dois campos é que dizem se a mensagem é um briefing da
     * página de contactos ou uma subscrição do JellyCARE — e, nesse caso, com
     * que plano e para que site.
     */
    {
      type: "row",
      fields: [
        {
          name: "origin",
          label: "Origem",
          type: "select",
          defaultValue: "contacto",
          admin: { readOnly: true },
          options: [
            { label: "Contactos", value: "contacto" },
            { label: "JellyCARE", value: "jellycare" },
            { label: "Landing · Marketing digital", value: "lp-marketing" },
            { label: "Landing · Paid media", value: "lp-paid-media" },
            { label: "Landing · Inteligência artificial", value: "lp-ia" },
          ],
        },
        /*
         * «O que procura?» — a pergunta obrigatória dos formulários. Só um
         * pedido de proposta conta como conversão nas campanhas e abre negócio
         * no Pipedrive; as parcerias e as candidaturas chegam na mesma, mas
         * ficam por aqui. Vazio nas mensagens de antes da pergunta.
         */
        {
          name: "pedido",
          label: "O que procura",
          type: "select",
          admin: { readOnly: true },
          options: PEDIDOS.map((pedido) => ({ label: pedido.label.pt, value: pedido.value })),
        },
        { name: "plan", label: "Plano", type: "text", admin: { readOnly: true, condition: (data) => data?.origin === "jellycare" } },
        { name: "site", label: "Website", type: "text", admin: { readOnly: true, condition: (data) => Boolean(data?.site) } },
      ],
    },
    {
      type: "row",
      admin: { condition: (data) => Boolean(data?.budget || data?.services) },
      fields: [
        { name: "budget", label: "Orçamento", type: "text", admin: { readOnly: true } },
        { name: "services", label: "Interesse", type: "text", admin: { readOnly: true } },
      ],
    },
    /*
     * De onde veio o contacto: as UTM e o gclid da primeira página da visita,
     * o site de onde a pessoa chegou e a página onde entrou. O site guarda-os
     * no browser ao chegar e manda-os com o formulário (ver lib/origem.ts).
     * O site de origem conta quando não há UTM: o ChatGPT nem sempre as põe.
     */
    {
      type: "collapsible",
      label: "Origem do contacto",
      admin: { initCollapsed: false, condition: (data) => Boolean(data?.utmSource || data?.gclid || data?.referrer || data?.landingPage) },
      fields: [
        {
          type: "row",
          fields: [
            { name: "utmSource", label: "utm_source", type: "text", admin: { readOnly: true } },
            { name: "utmMedium", label: "utm_medium", type: "text", admin: { readOnly: true } },
            { name: "utmCampaign", label: "utm_campaign", type: "text", admin: { readOnly: true } },
          ],
        },
        {
          type: "row",
          fields: [
            { name: "utmTerm", label: "utm_term", type: "text", admin: { readOnly: true } },
            { name: "utmContent", label: "utm_content", type: "text", admin: { readOnly: true } },
            { name: "gclid", label: "gclid", type: "text", admin: { readOnly: true } },
          ],
        },
        {
          type: "row",
          fields: [
            { name: "referrer", label: "Site de origem", type: "text", admin: { readOnly: true } },
            { name: "landingPage", label: "Página de entrada", type: "text", admin: { readOnly: true } },
          ],
        },
      ],
    },
    { name: "message", label: "O que precisa", type: "textarea", admin: { readOnly: true } },
    {
      type: "row",
      fields: [
        {
          name: "start",
          label: "Quando quer arrancar",
          type: "select",
          admin: { readOnly: true },
          options: [
            { label: "Dentro de um mês", value: "um-mes" },
            { label: "Dentro de dois a três meses", value: "dois-tres" },
            { label: "Mais para a frente", value: "mais-tarde" },
            { label: "Ainda não sabe", value: "nao-sei" },
          ],
        },
        { name: "brief", label: "Briefing", type: "upload", relationTo: "attachments", admin: { readOnly: true } },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "status",
          label: "Estado",
          type: "select",
          defaultValue: "nova",
          options: [
            { label: "Nova", value: "nova" },
            { label: "Respondida", value: "respondida" },
            { label: "Arquivada", value: "arquivada" },
          ],
        },
        { name: "locale", label: "Língua", type: "text", admin: { readOnly: true } },
      ],
    },
    { name: "notes", label: "Notas", type: "textarea", admin: { description: "Para quem responde: o que ficou combinado." } },
  ],
};
