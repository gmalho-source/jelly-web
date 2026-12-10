import type { Block, CollectionConfig } from "payload";
import { BlocksFeature, EXPERIMENTAL_TableFeature, UploadFeature, lexicalEditor } from "@payloadcms/richtext-lexical";
import {
  revalidateEverythingOnChange,
  revalidateEverythingOnDelete,
  revalidateOnChange,
  revalidateOnDelete,
} from "../hooks/revalidate";
import { locale, oldSlugsField, rico, slugEnField, slugField } from "../fields";
import { importMarkdown } from "../endpoints/markdown-import";
import { categoryCounts, tagCounts } from "../endpoints/category-counts";
import { gravaOArtigoFalado } from "../hooks/audio";
import { slugDaEtiqueta } from "../hooks/slug-etiqueta";
import { guardaSlugsAntigos } from "../hooks/slugs-antigos";
import { translatePost } from "../endpoints/translate-post";
import { writeExcerpt } from "../endpoints/write-excerpt";
import { BIBLIOTECA, doModulo, escondeDe, doModuloComRascunhos } from "../acesso";

/*
 * Um artigo vive no blog ou no newsroom (o campo «Onde aparece»). Os dois
 * endereços refazem-se sempre: quem muda um artigo de sítio tem de ver a
 * página velha passar a redirecionar e a nova aparecer.
 */
const postPaths = (doc: Record<string, unknown>) => [
  "/",
  "/blog",
  `/blog/${doc.slug ?? ""}`,
  "/newsroom",
  `/newsroom/${doc.slug ?? ""}`,
];

/**
 * Vídeo no corpo de um artigo.
 *
 * Duas maneiras, uma ou outra. O ficheiro: carrega-se um vídeo nosso (ou
 * escolhe-se um que já esteja em «Vídeos»), que vai do browser direito ao
 * armazenamento, sem o limite de 4,5 MB das imagens, e o site toca-o ali mesmo,
 * sem plataforma nem cookies de terceiros. Ou o endereço, que é o que quem
 * escreve tem à mão: cola-se o que está na barra do browser, ou o que o botão
 * «partilhar» dá, e o site reconhece o YouTube, o Vimeo e um ficheiro nosso.
 * Não se pede o código de
 * `<iframe>` a ninguém — colar HTML num campo de texto é a porta pela qual
 * entram os problemas que depois não se sabe de onde vieram.
 *
 * Colar o endereço sozinho num parágrafo também funciona, e é o que faz os
 * ficheiros Markdown importados trazerem vídeo. O bloco existe para que se veja
 * que é possível, e para que possa levar legenda.
 */
const videoBlock: Block = {
  slug: "video",
  labels: { singular: "Vídeo", plural: "Vídeos" },
  fields: [
    {
      name: "ficheiro",
      label: "Vídeo carregado",
      type: "upload",
      relationTo: "videos",
      admin: {
        description:
          "Um vídeo nosso (.mp4 ou .webm), carregado aqui ou escolhido da coleção «Vídeos». Se houver, ganha ao endereço. Vale a pena comprimir antes: um minuto em 1080p cabe em 10 a 20 MB.",
      },
    },
    {
      name: "url",
      label: "…ou o endereço do vídeo",
      type: "text",
      admin: {
        description:
          "YouTube, Vimeo ou um ficheiro .mp4 noutro sítio. Cola o endereço tal como está na barra do browser — por exemplo https://www.youtube.com/watch?v=XXXXXXXXXXX",
      },
      validate: (valor: unknown, { siblingData }: { siblingData: Record<string, unknown> }) =>
        valor || siblingData?.ficheiro ? true : "Carrega um vídeo ou cola um endereço.",
    },
    {
      name: "capa",
      label: "Imagem de capa",
      type: "upload",
      relationTo: "media",
      admin: {
        description: "Só para o vídeo carregado: o que se vê antes de carregar no play. Sem ela, aparece o primeiro fotograma.",
        condition: (_dados: unknown, irmaos: Record<string, unknown>) => Boolean(irmaos?.ficheiro),
      },
    },
    {
      name: "caption",
      label: "Legenda",
      type: "text",
      admin: { description: "Aparece debaixo do vídeo, e é o que os leitores de ecrã anunciam." },
    },
  ],
};

/*
 * O corpo dos artigos leva as funcionalidades de origem mais o bloco de vídeo.
 * `defaultFeatures` primeiro, e não uma lista escrita à mão: assim os títulos,
 * as listas, os links e as imagens continuam todos lá quando o Payload lhes
 * mexer.
 */
/*
 * A imagem no meio do texto ganha dois campos próprios, escolhidos imagem a
 * imagem: onde fica e o que diz por baixo.
 *
 * O contorno só acontece quando a coluna de texto tem largura para duas coisas
 * lado a lado — e quem decide isso é a coluna, não o tamanho do ecrã. Num
 * telemóvel a imagem volta sozinha à largura toda, que é o que se quer: texto a
 * contornar uma imagem numa medida de trinta caracteres não se lê.
 */
const imagemDoCorpo = UploadFeature({
  collections: {
    media: {
      fields: [
        {
          name: "align",
          label: "Posição",
          type: "select",
          defaultValue: "full",
          options: [
            { label: "Na largura do texto", value: "full" },
            { label: "À esquerda, com o texto a contornar", value: "left" },
            { label: "À direita, com o texto a contornar", value: "right" },
          ],
          admin: {
            description:
              "A contornar, a imagem fica com pouco menos de metade da coluna. Em ecrãs estreitos volta à largura toda — não há contorno que se leia numa coluna de telemóvel.",
          },
        },
        {
          name: "caption",
          label: "Legenda",
          type: "text",
          admin: { description: "Aparece debaixo da imagem, em letra pequena. O texto alternativo continua a ser o da biblioteca." },
        },
      ],
    },
  },
});

/*
 * As tabelas. A Payload chama-lhes «experimentais», e o que isso quer dizer é o
 * menu de editar linhas e colunas, que ainda pode mudar de cara: o que fica
 * gravado são linhas e células do Lexical, que não mudam. Sem células fundidas
 * nem cores por célula, e o site também não as desenha — uma tabela de artigo
 * é para comparar números, não para paginar.
 */
/**
 * Galeria no corpo de um artigo: a mesma dos projetos — uma fita que se
 * desliza, e cada imagem abre em cheio. Fica guardada dentro do texto do
 * artigo, como o vídeo, e por isso não precisou de mexer na base.
 */
const galeriaBlock: Block = {
  slug: "gallery",
  labels: { singular: "Galeria", plural: "Galerias" },
  fields: [
    {
      name: "images",
      label: "Imagens",
      type: "upload",
      relationTo: "media",
      hasMany: true,
      required: true,
      admin: {
        description:
          "Uma fita que se desliza, pela ordem em que as puser aqui. No artigo, cada imagem abre em cheio e passa-se com o dedo, com as setas ou com o teclado. A Legenda escrita no ficheiro aparece por baixo da imagem quando ela está aberta.",
      },
    },
  ],
};

const corpoDeArtigo = lexicalEditor({
  // A funcionalidade das imagens vem depois das de origem de propósito: é a
  // mesma, com os campos acrescentados, e a última é a que fica.
  features: ({ defaultFeatures }) => [
    ...defaultFeatures,
    imagemDoCorpo,
    BlocksFeature({ blocks: [videoBlock, galeriaBlock] }),
    EXPERIMENTAL_TableFeature(),
  ],
});

/*
 * Autores e categorias aparecem em muitos artigos, e por isso limpam tudo — o
 * gancho `revalidateEverything*` abaixo.
 *
 * Faltava-lhes gancho nenhum, e o efeito era o pior possível: silencioso. A
 * fotografia entrava na ficha do autor, ficava lá gravada, e o site continuava a
 * servir a versão guardada sem ela. Nada falhava; só não mudava.
 */

export const Categories: CollectionConfig = {
  slug: "categories",
  labels: { singular: "Categoria", plural: "Categorias" },
  // O título tem de ser texto simples: o painel desenha-o em colunas e num
  // grupo { pt, en } o React recebia um objeto onde esperava uma string.
  admin: { useAsTitle: "titlePt", group: "Editorial", hidden: escondeDe("editorial"), defaultColumns: ["titlePt", "slug", "artigos"] },
  access: doModulo(["editorial"], { leituraPublica: true }),
  hooks: { afterChange: [revalidateEverythingOnChange], afterDelete: [revalidateEverythingOnDelete] },
  endpoints: [{ path: "/contagens", method: "get", handler: categoryCounts }],
  fields: [
    {
      type: "row",
      fields: [
        { name: "titlePt", label: "Nome (PT)", type: "text", required: true },
        { name: "titleEn", label: "Nome (EN)", type: "text" },
      ],
    },
    slugField,
    // Quantos artigos usam esta categoria, e o link para eles. É `ui` porque não
    // é um campo: não se grava nem se edita, lê-se dos artigos. Só existe na
    // lista — dentro da ficha de uma categoria não acrescentava nada que a lista
    // não diga melhor.
    {
      name: "artigos",
      label: "Artigos",
      type: "ui",
      admin: { components: { Cell: "@/payload/components/ContagemArtigos#ContagemArtigos" } },
    },
  ],
};

/**
 * Etiquetas: aquilo de que o artigo fala.
 *
 * A categoria é a prateleira — uma, exclusiva, e é ela que aparece na etiqueta
 * do cartão e no último degrau da migalha de pão. As etiquetas são o assunto, e
 * um artigo pode ter vários: um texto sobre automação de campanhas está na
 * prateleira do Marketing e fala de marketing e de tecnologia.
 *
 * É esta a resposta a «e quando um artigo é as duas coisas?». A alternativa —
 * várias categorias por artigo — parte a migalha de pão, que passaria a ter de
 * escolher uma ao acaso, e transforma a categoria numa etiqueta com mais passos.
 *
 * Ainda não têm página própria, e por isso ainda não são links: aparecem no fim
 * do artigo como contexto, e servem de critério aos artigos relacionados. É
 * também sobre elas que a pesquisa do blog vai assentar.
 */
export const Tags: CollectionConfig = {
  slug: "tags",
  labels: { singular: "Etiqueta", plural: "Etiquetas" },
  admin: { useAsTitle: "titlePt", group: "Editorial", hidden: escondeDe("editorial"), defaultColumns: ["titlePt", "slug", "artigos"] },
  access: doModulo(["editorial"], { leituraPublica: true }),
  hooks: { afterChange: [revalidateEverythingOnChange], afterDelete: [revalidateEverythingOnDelete] },
  endpoints: [{ path: "/contagens", method: "get", handler: tagCounts }],
  fields: [
    {
      type: "row",
      fields: [
        { name: "titlePt", label: "Nome (PT)", type: "text", required: true },
        { name: "titleEn", label: "Nome (EN)", type: "text" },
      ],
    },
    {
      name: "slug",
      label: "Slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      // Não se pergunta: sai do nome. Uma etiqueta escreve-se no meio de um
      // artigo, e pedir a quem está a escrever que invente um endereço para a
      // palavra «tecnologia» é fricção por nada — ainda por cima quando a
      // etiqueta ainda não tem página nenhuma. Fica à vista, e só de leitura,
      // porque no dia em que a pesquisa do blog o puser no endereço convém que
      // se saiba qual é.
      admin: {
        readOnly: true,
        position: "sidebar",
        description: "Sai do nome. Vai ao endereço quando a pesquisa do blog existir.",
      },
      hooks: { beforeValidate: [slugDaEtiqueta] },
    },
    {
      name: "artigos",
      label: "Artigos",
      type: "ui",
      admin: { components: { Cell: "@/payload/components/ContagemArtigos#ContagemEtiqueta" } },
    },
  ],
};

/**
 * Quem escreve.
 *
 * Tabela própria, sem relação com os utilizadores do painel — e isso é a
 * decisão, não um atalho. Quem assina um artigo não é necessariamente quem tem
 * sessão no backoffice: há textos da casa assinados «Jelly», há quem escreva
 * uma vez e nunca mais entre aqui, e há quem administre o site sem nunca
 * escrever. Amarrar as duas coisas obrigava a criar uma conta de acesso a cada
 * pessoa que assina uma peça.
 */
export const Authors: CollectionConfig = {
  slug: "authors",
  labels: { singular: "Autor", plural: "Autores" },
  admin: { useAsTitle: "name", group: "Editorial", hidden: escondeDe("editorial"), defaultColumns: ["name", "role"] },
  access: doModulo(["editorial"], { leituraPublica: true }),
  hooks: { afterChange: [revalidateEverythingOnChange], afterDelete: [revalidateEverythingOnDelete] },
  fields: [
    {
      type: "row",
      fields: [
        { name: "name", label: "Nome", type: "text", required: true },
        {
          name: "role",
          label: "Função",
          type: "text",
          admin: { description: "Como aparece debaixo do nome: «CEO», «Head of Paid Media»." },
        },
      ],
    },
    {
      name: "photo",
      label: "Fotografia",
      type: "upload",
      relationTo: "media",
      admin: { description: "De rosto e quadrada, se possível: é assim que sai no artigo." },
    },
    rico("bio", "Uma linha", {
      linha: true,
      descricao:
        "Opcional. Uma frase, não um currículo — é o que cabe no fim de um artigo. " +
        "Aceita negrito, itálico e links, e os links abrem sempre em separador novo.",
    }),
  ],
};

export const Posts: CollectionConfig = {
  slug: "posts",
  labels: { singular: "Artigo", plural: "Artigos" },
  admin: {
    useAsTitle: "titlePt",
    group: "Editorial", hidden: escondeDe("editorial"),
    defaultColumns: ["titlePt", "date", "category", "_status"],
    // Escrever e ver ao lado: é a razão de estarmos no Payload.
    livePreview: { url: ({ data }) => `/${data?.seccao === "newsroom" ? "newsroom" : "blog"}/${data?.slug ?? ""}` },
  },
  versions: { drafts: true },
  // Com rascunhos: sem sessão do módulo só se lê o publicado (ver acesso.ts).
  access: doModuloComRascunhos(["editorial"]),
  hooks: {
    beforeChange: [guardaSlugsAntigos],
    afterChange: [revalidateOnChange(postPaths), gravaOArtigoFalado],
    afterDelete: [revalidateOnDelete(postPaths)],
  },
  // Um Markdown a povoar o artigo. O trabalho é do servidor porque é lá que as
  // imagens entram na biblioteca.
  endpoints: [
    { path: "/markdown", method: "post", handler: importMarkdown },
    // O resumo escrito pelo Claude. Não leva id: o corpo do artigo vem do
    // editor, para isto servir também um artigo ainda por gravar.
    { path: "/resumo", method: "post", handler: writeExcerpt },
    // A tradução para inglês. Vai em pedaços e sem id, pelas mesmas razões: o
    // texto vem do editor, e um artigo inteiro não cabe nos sessenta segundos
    // que a função tem.
    { path: "/traduzir", method: "post", handler: translatePost },
  ],
  fields: [
    {
      type: "row",
      fields: [
        { name: "titlePt", label: "Título (PT)", type: "text", required: true },
        { name: "titleEn", label: "Título (EN)", type: "text" },
      ],
    },
    slugField,
    slugEnField,
    oldSlugsField,
    {
      type: "row",
      fields: [
        { name: "date", label: "Data", type: "date", required: true, admin: { date: { pickerAppearance: "dayOnly" } } },
        { name: "authorRef", label: "Autor", type: "relationship", relationTo: "authors" },
        {
          name: "author",
          label: "Autor (texto antigo)",
          type: "text",
          admin: {
            readOnly: true,
            description: "O que veio do site antigo. Fica para conferência; quem manda é o campo acima.",
          },
        },
        { name: "readingMinutes", label: "Minutos de leitura", type: "number" },
      ],
    },
    /*
     * Onde o artigo vive. O blog é a voz editorial da casa — opinião, método,
     * o que vale durante anos; o newsroom é a casa a falar de si — anúncios,
     * eventos, imprensa. O mesmo editor, a mesma importação de Word, a mesma
     * tradução e o mesmo áudio; muda a lista onde aparece e o endereço:
     * /blog/… ou /newsroom/…. Mudar de um para o outro redireciona o endereço
     * antigo para o novo.
     */
    {
      name: "seccao",
      label: "Onde aparece",
      type: "select",
      defaultValue: "blog",
      options: [
        { label: "Blog", value: "blog" },
        { label: "Newsroom", value: "newsroom" },
      ],
      admin: {
        position: "sidebar",
        description: "Blog: artigos de opinião e método. Newsroom: notícias da Jelly — anúncios, eventos, imprensa.",
      },
    },
    { name: "category", label: "Categoria", type: "relationship", relationTo: "categories" },
    {
      name: "tags",
      label: "Etiquetas",
      type: "relationship",
      relationTo: "tags",
      hasMany: true,
      admin: {
        description:
          "Aquilo de que o artigo fala. A categoria é uma só — a prateleira; as etiquetas são quantas forem precisas.",
        // Escreve-se aqui, com vírgula ou enter, e a etiqueta é criada se ainda
        // não existir. O campo de relação normal abre uma gaveta por cada
        // etiqueta nova, e uma gaveta a meio de escrever um artigo é o que faz
        // com que ninguém etiquete nada.
        components: { Field: "@/payload/components/CampoEtiquetas#CampoEtiquetas" },
      },
    },
    {
      name: "excerpt",
      label: "Resumo",
      type: "group",
      admin: {
        description:
          "A primeira linha do artigo na página e a description que sai no Google. Até 155 caracteres.",
      },
      fields: [
        {
          name: "pt",
          label: "Português",
          type: "textarea",
          admin: {
            components: {
              afterInput: [
                { path: "@/payload/components/ResumoIA#ResumoIA", clientProps: { lingua: "pt" } },
              ],
            },
          },
        },
        {
          name: "en",
          label: "English",
          type: "textarea",
          admin: {
            components: {
              afterInput: [
                { path: "@/payload/components/ResumoIA#ResumoIA", clientProps: { lingua: "en" } },
              ],
            },
          },
        },
      ],
    },
    { name: "cover", label: "Capa", type: "upload", relationTo: "media" },
    /*
     * A capa inglesa, quando a portuguesa não serve.
     *
     * Quase sempre serve: uma fotografia não tem língua. Serve mal quando tem
     * texto lá dentro — o artigo dos ChatGPT Ads abre com um telemóvel a
     * mostrar uma conversa em português, e no site inglês isso lê-se como um
     * descuido. Vazio, o inglês usa a capa portuguesa, como em todo o resto.
     */
    {
      name: "coverEn",
      label: "Capa (EN)",
      type: "upload",
      relationTo: "media",
      admin: { description: "Só quando a capa portuguesa tem texto lá dentro. Vazio, o inglês usa a portuguesa." },
    },
    {
      name: "body",
      label: "Corpo (PT)",
      type: "richText",
      editor: corpoDeArtigo,
      admin: {
        components: {
          beforeInput: [
            { path: "@/payload/components/MarkdownImport#MarkdownImport", clientProps: { campo: "body" } },
          ],
        },
      },
    },
    /* O botão que passa o artigo a inglês: título, resumo e corpo de uma vez.
       Fica aqui, entre os dois corpos, porque é aqui que se dá pela falta —
       quem desce o artigo português até ao fim encontra a seguir o campo
       inglês vazio. Anda pelos campos do formulário, e por isso serve também
       um artigo acabado de escrever, ainda por gravar. */
    {
      name: "traduzirArtigo",
      type: "ui",
      admin: { components: { Field: "@/payload/components/TraduzirArtigo#TraduzirArtigo" } },
    },
    {
      name: "bodyEn",
      label: "Corpo (EN)",
      type: "richText",
      editor: corpoDeArtigo,
      admin: {
        description: "Tradução do corpo. Vazio, o site em inglês mostra o texto português.",
        components: {
          beforeInput: [
            { path: "@/payload/components/MarkdownImport#MarkdownImport", clientProps: { campo: "bodyEn" } },
          ],
        },
      },
    },
    { name: "lang", label: "Língua do original", type: "select", options: ["pt", "en"], defaultValue: "pt" },
    { name: "legacyPath", label: "URL antigo", type: "text", admin: { readOnly: true, description: "Serve o redirecionamento 301." } },

    /*
     * O artigo lido em voz alta.
     *
     * Escreve-o o guião `npm run audio` — daí ser tudo só de leitura aqui. O
     * que fica é o endereço do ficheiro no Blob, a duração para o leitor a
     * poder mostrar antes de descarregar seja o que for, a voz que o disse, e
     * a impressão digital do texto que foi lido.
     *
     * A impressão digital é o que evita gastar uma segunda vez: o guião
     * compara-a com o corpo atual e só volta a falar o que mudou. Sem ela, uma
     * correção de vírgula num artigo obrigava a escolher entre pagar tudo
     * outra vez e nunca mais acertar nada.
     */
    {
      type: "collapsible",
      label: "Áudio",
      admin: { initCollapsed: true, description: "Gerado pelo guião de leitura. Não se escreve à mão." },
      fields: [
        {
          type: "row",
          fields: [
            { name: "audioPt", label: "Áudio (PT)", type: "text", admin: { readOnly: true } },
            { name: "audioPtSegundos", label: "Duração (PT)", type: "number", admin: { readOnly: true } },
            { name: "audioPtVoz", label: "Voz (PT)", type: "text", admin: { readOnly: true } },
            { name: "audioPtHash", label: "Texto lido (PT)", type: "text", admin: { readOnly: true, description: "Impressão digital do corpo que foi lido." } },
          ],
        },
        {
          type: "row",
          fields: [
            { name: "audioEn", label: "Áudio (EN)", type: "text", admin: { readOnly: true } },
            { name: "audioEnSegundos", label: "Duração (EN)", type: "number", admin: { readOnly: true } },
            { name: "audioEnVoz", label: "Voz (EN)", type: "text", admin: { readOnly: true } },
            { name: "audioEnHash", label: "Texto lido (EN)", type: "text", admin: { readOnly: true } },
          ],
        },
      ],
    },
  ],
};

export const NewsItems: CollectionConfig = {
  slug: "news",
  labels: { singular: "Notícia", plural: "Newsroom" },
  admin: { useAsTitle: "titlePt", group: "Editorial", hidden: escondeDe("editorial"), defaultColumns: ["titlePt", "kind", "date"] },
  access: doModulo(["editorial"], { leituraPublica: true }),
  hooks: {
    afterChange: [revalidateOnChange(() => ["/newsroom"])],
    afterDelete: [revalidateOnDelete(() => ["/newsroom"])],
  },
  fields: [
    {
      type: "row",
      fields: [
        { name: "titlePt", label: "Título (PT)", type: "text", required: true },
        { name: "titleEn", label: "Título (EN)", type: "text" },
      ],
    },
    slugField,
    {
      type: "row",
      fields: [
        { name: "date", label: "Data", type: "date", required: true, admin: { date: { pickerAppearance: "dayOnly" } } },
        {
          name: "kind",
          label: "Tipo",
          type: "select",
          required: true,
          defaultValue: "noticia",
          options: [
            { label: "Notícia", value: "noticia" },
            { label: "Evento", value: "evento" },
            { label: "Press", value: "press" },
          ],
        },
        { name: "outlet", label: "Meio", type: "text", admin: { description: "Só para press: onde saiu." } },
      ],
    },
    locale("summary", "Resumo", { long: true }),
    {
      name: "post",
      label: "Artigo do blog",
      type: "relationship",
      relationTo: "posts",
      admin: { description: "Se a notícia tem artigo no site, é para lá que a linha leva." },
    },
    { name: "link", label: "Link externo", type: "text", admin: { description: "Usado quando não há artigo: notícia na imprensa, inscrição num evento." } },
  ],
};
