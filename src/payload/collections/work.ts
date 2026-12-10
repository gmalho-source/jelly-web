import type { Block, CollectionConfig } from "payload";
import { slugDaPessoa } from "@/lib/equipa";
import { guardaSlugsAntigos } from "../hooks/slugs-antigos";
import {
  revalidateEverythingOnChange,
  revalidateEverythingOnDelete,
  revalidateOnChange,
  revalidateOnDelete,
} from "../hooks/revalidate";
import { translateStory } from "../endpoints/translate-story";
import { writeProjectSummary } from "../endpoints/write-project-summary";
import { biosPorTraduzir, translateAndSaveBio, translateBio } from "../endpoints/translate-bio";
import { kpiField, locale, oldSlugsField, slugEnField, slugField } from "../fields";
import { BIBLIOTECA, doModulo, escondeDe, doModuloComRascunhos } from "../acesso";

/*
 * Um projeto aparece também nas páginas de serviço: as marcas recentes no
 * Branding, os casos em Marketing, Tecnologia e IA. Mudar-lhe a capa tem de
 * as refazer também, e não só a homepage e a página do projeto.
 */
const projectPaths = (doc: Record<string, unknown>) => [
  "/",
  "/projetos",
  `/projetos/${doc.slug ?? ""}`,
  "/servicos/branding",
  "/servicos/marketing",
  "/servicos/tecnologia",
  "/servicos/inteligencia-artificial",
];
const servicePaths = (doc: Record<string, unknown>) => ["/", "/servicos", `/servicos/${doc.slug ?? ""}`];

/** Blocos da narrativa de um caso: é disto que uma página de projeto é feita. */
/**
 * Os blocos simples de um caso. Chamam-se simples porque não contêm outros: é
 * isto que a coluna aceita lá dentro, e é o que impede uma coluna dentro de uma
 * coluna dentro de uma coluna.
 */
const blocosSimples: Block[] = [
  {
    slug: "text",
    labels: { singular: "Texto", plural: "Textos" },
    fields: [
      // O inglês entra ao lado do português e não numa segunda história.
      // A estrutura de um caso é a mesma nas duas línguas — muda a língua, não
      // o alinhamento — e duas estruturas a manter divergem no primeiro dia em
      // que alguém acrescenta um bloco só de um lado.
      { name: "heading", label: "Título da secção", type: "text" },
      { name: "headingEn", label: "Título da secção (EN)", type: "text" },
      { name: "level", label: "Nível", type: "select", options: ["h2", "h3"], defaultValue: "h2" },
      { name: "body", label: "Texto", type: "textarea" },
      { name: "bodyEn", label: "Texto (EN)", type: "textarea" },
    ],
  },
  {
    slug: "image",
    labels: { singular: "Imagem", plural: "Imagens" },
    fields: [{ name: "image", type: "upload", relationTo: "media", required: true }],
  },
  {
    slug: "gallery",
    labels: { singular: "Galeria", plural: "Galerias" },
    fields: [
      {
        name: "images",
        type: "upload",
        relationTo: "media",
        hasMany: true,
        required: true,
        admin: {
          // Quem monta uma galeria tem de saber o que ela faz na página: a
          // ordem é a que aqui se arrasta, e cada imagem abre em cheio.
          description:
            "Uma fita que se desliza, pela ordem em que as puser aqui. Na página, cada imagem abre em cheio e passa-se com o dedo, com as setas ou com o teclado. A Legenda escrita no ficheiro aparece por baixo da imagem quando ela está aberta — sem legenda, só se vê a fotografia.",
        },
      } as Block["fields"][number],
    ],
  },
  {
    slug: "video",
    labels: { singular: "Vídeo", plural: "Vídeos" },
    fields: [
      {
        name: "ficheiro",
        label: "Vídeo",
        type: "upload",
        relationTo: "videos",
        admin: {
          description:
            "Arrasta o ficheiro para aqui. Vai direito ao armazenamento, sem o limite de 4,5 MB que trava as imagens. Um vídeo de caso deve ficar abaixo dos 10 MB — `npm run video:prep` encolhe-o sem se notar.",
        },
      },
      // Os endereços à mão continuam a valer: há trinta e quatro vídeos de casos
      // ainda servidos do site antigo, e um vídeo que já está algures não tem de
      // ser carregado outra vez só para mudar de campo.
      {
        name: "mp4",
        label: "MP4 (endereço)",
        type: "text",
        admin: { description: "Só para um vídeo que já esteja noutro sítio. Com ficheiro carregado acima, isto é ignorado." },
      },
      { name: "webm", label: "WebM (endereço)", type: "text" },
      { name: "poster", label: "Primeiro fotograma", type: "upload", relationTo: "media" },
      { name: "portrait", label: "Vertical (9:16)", type: "checkbox" },
      {
        name: "modo",
        label: "Como se vê",
        type: "select",
        defaultValue: "ambiente",
        options: [
          { label: "Ambiente — corre sozinho, sem som, em ciclo, sem controlos", value: "ambiente" },
          { label: "Filme — começa parado, com controlos e com som", value: "filme" },
        ],
        admin: {
          description:
            "Ambiente é para um fundo de sete segundos que se repete. Filme é para uma peça que alguém se senta a ver — e uma peça com som nunca deve começar sozinha.",
        },
      },
    ],
  },
  {
    slug: "embed",
    labels: { singular: "YouTube", plural: "YouTube" },
    fields: [{ name: "url", label: "Endereço", type: "text", required: true }],
  },
  {
    slug: "link",
    labels: { singular: "Botão", plural: "Botões" },
    fields: [
      { name: "label", label: "Texto", type: "text", required: true },
      { name: "labelEn", label: "Texto (EN)", type: "text" },
      { name: "href", label: "Endereço", type: "text", required: true },
    ],
  },
];

/**
 * Blocos lado a lado.
 *
 * Duas a quatro colunas, e dentro de cada uma os blocos do costume — texto,
 * imagem, vídeo, lista. É o que faltava para pôr um antes e um depois lado a
 * lado, ou três ecrãs de uma aplicação em fila.
 *
 * Não se aninha: uma coluna só aceita blocos simples, e por isso não há maneira
 * de meter colunas dentro de colunas. É uma limitação de propósito — uma
 * história de um caso que precise de duas grelhas encaixadas está a pedir outra
 * coisa, e essa outra coisa não é um editor mais fundo.
 *
 * No telemóvel não há colunas: empilham-se. Três imagens lado a lado num ecrã de
 * 390 são três selos.
 */
const colunasBlock: Block = {
  slug: "colunas",
  labels: { singular: "Colunas", plural: "Colunas" },
  fields: [
    {
      name: "colunas",
      label: "Colunas",
      type: "array",
      minRows: 2,
      maxRows: 4,
      admin: {
        description: "Duas a quatro. No telemóvel empilham-se, por esta ordem.",
        initCollapsed: false,
      },
      fields: [{ name: "blocos", label: "Conteúdo", type: "blocks", blocks: blocosSimples }],
    },
  ],
};

/**
 * Um separador: espaço entre dois blocos, com ou sem uma linha a meio.
 *
 * Os blocos têm a sua margem, e na maior parte das histórias chega. Mas há
 * mudanças de assunto — de uma galeria para o capítulo seguinte, do trabalho
 * para os resultados — que pedem mais ar do que a margem dá, e isso é uma
 * decisão de quem escreve, não uma regra do desenho.
 *
 * Só na história, não nas colunas: dentro de uma coluna o espaço é o da
 * grelha, e um separador lá dentro desalinhava as colunas umas das outras.
 */
const separadorBlock: Block = {
  slug: "separador",
  labels: { singular: "Separador", plural: "Separadores" },
  fields: [
    {
      name: "tamanho",
      label: "Espaço",
      type: "select",
      defaultValue: "medio",
      options: [
        { label: "Pequeno", value: "pequeno" },
        { label: "Médio", value: "medio" },
        { label: "Grande", value: "grande" },
      ],
      admin: { description: "É o espaço todo entre o bloco de cima e o de baixo. No telemóvel encolhe um pouco." },
    },
    { name: "linha", label: "Com linha a meio", type: "checkbox", defaultValue: false },
  ],
};

const storyBlocks: Block[] = [...blocosSimples, colunasBlock, separadorBlock];

export const Projects: CollectionConfig = {
  slug: "projects",
  labels: { singular: "Projeto", plural: "Projetos" },
  admin: {
    useAsTitle: "client",
    group: "Trabalho", hidden: escondeDe("paginas"),
    defaultColumns: ["client", "year", "written", "_status"],
    livePreview: { url: ({ data }) => `/projetos/${data?.slug ?? ""}` },
  },
  versions: { drafts: true },
  // Com rascunhos: sem sessão do módulo só se lê o publicado (ver acesso.ts).
  access: doModuloComRascunhos(["paginas"]),
  hooks: { beforeChange: [guardaSlugsAntigos], afterChange: [revalidateOnChange(projectPaths)], afterDelete: [revalidateOnDelete(projectPaths)] },
  endpoints: [
    // A história em inglês, escrita pelo Claude. Vai e volta uma lista de
    // textos: a estrutura da história nunca sai daqui.
    { path: "/traduzir-historia", method: "post", handler: translateStory },
    // O resumo nas duas línguas, a partir do contexto de quem escreve. Não
    // leva id: funciona também num projeto ainda por gravar.
    { path: "/resumo", method: "post", handler: writeProjectSummary },
  ],
  fields: [
    { name: "client", label: "Cliente", type: "text", required: true },
    // O logo vem da parede «Clientes», que é onde as marcas já estão
    // carregadas: escolhe-se, não se carrega outra vez. A lista é de imagens e
    // não de nomes porque dois terços dos logos dessa parede não têm nome.
    {
      name: "clientLogo",
      label: "Logo do cliente",
      type: "relationship",
      relationTo: "logos",
      filterOptions: { "wall.slug": { equals: "clientes" } },
      admin: {
        description: "Opcional. Aparece na página do projeto, por cima da ficha, a branco sobre a página escura. Vem da parede «Clientes»; um logo que lá não esteja acrescenta-se em Casa → Logos.",
        components: { Field: "@/payload/components/LogoDoCliente#LogoDoCliente" },
      },
    },
    {
      name: "clientLogoCores",
      label: "Mostrar o logo a cores",
      type: "checkbox",
      defaultValue: false,
      admin: {
        condition: (data) => Boolean(data?.clientLogo),
        description:
          "No site o logo aparece a branco, sobre a página escura. Ligar só para logos com fundo próprio no ficheiro — um quadrado de cor, como o da Savills — que a branco ficariam um quadrado vazio.",
      },
    },
    slugField,
    slugEnField,
    oldSlugsField,
    {
      type: "row",
      fields: [
        { name: "year", label: "Ano", type: "text" },
        { name: "date", label: "Data", type: "date", admin: { date: { pickerAppearance: "dayOnly" } } },
        { name: "order", label: "Ordem", type: "number", defaultValue: 100 },
      ],
    },
    {
      name: "written",
      label: "Caso escrito",
      type: "checkbox",
      admin: { description: "Ligado, entra na lista de casos. Desligado, fica no arquivo." },
    },
    // A linha de apoio e as disciplinas eram só portuguesas, e o site inglês
    // abria o caso com «Web Design, Marketing e Audiovisuais» por cima do
    // título. Têm agora o par inglês ao lado; vazio, o site inglês usa o
    // português, como em tudo o resto.
    {
      type: "row",
      fields: [
        { name: "subtitle", label: "Linha de apoio", type: "text" },
        { name: "subtitleEn", label: "Linha de apoio (English)", type: "text" },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "disciplines", label: "Disciplinas", type: "text", hasMany: true },
        {
          name: "disciplinesEn",
          label: "Disciplinas (English)",
          type: "text",
          hasMany: true,
          admin: { description: "Pela mesma ordem das portuguesas." },
        },
      ],
    },
    locale("title", "Título"),
    locale("summary", "Resumo", { long: true }),
    {
      name: "resumoIA",
      type: "ui",
      admin: { components: { Field: "@/payload/components/ResumoDoProjetoIA#ResumoDoProjetoIA" } },
    },
    locale("team", "Equipa"),
    { name: "cover", label: "Capa", type: "upload", relationTo: "media" },
    {
      name: "heroImage",
      label: "Imagem do topo",
      type: "upload",
      relationTo: "media",
      admin: {
        description:
          "Opcional. A página do caso abre com uma imagem grande e o título por cima; vazio, essa imagem é a capa. Serve para quando a capa identifica bem o projeto — na grelha, no índice, como primeiro fotograma dos vídeos — mas não aguenta um topo de 560px, que é o caso das capas que são um logótipo num fundo liso.",
      },
    },
    { name: "story", label: "História", type: "blocks", blocks: storyBlocks },
    {
      name: "numbersValidated",
      label: "Números validados com o cliente",
      type: "checkbox",
      admin: { description: "Sem isto, a faixa de números não vai para o ecrã." },
    },
    kpiField("headline", "Número principal"),
    kpiField("kpis", "Números", true),
    {
      name: "quote",
      label: "Citação do cliente",
      type: "group",
      admin: {
        description: "Aparece na página do projeto, seja caso escrito ou não. Sem texto ou sem «Quem», não aparece.",
      },
      fields: [
        locale("text", "Texto", { long: true }),
        { name: "author", label: "Quem", type: "text" },
        locale("role", "Cargo"),
        {
          name: "photo",
          label: "Fotografia",
          type: "upload",
          relationTo: "media",
          admin: {
            description: "Opcional. No site aparece num círculo e a preto e branco, seja qual for a fotografia. Um retrato de cara, enquadrado ao centro.",
          },
        },
      ],
    },
    // O botão que passa o caso inteiro a inglês: título, resumo, equipa,
    // linha de apoio, disciplinas, números, citação e história. Fica no fim,
    // depois de tudo o que traduz. Anda pelos campos do formulário, e por isso
    // serve também um caso ainda por gravar.
    {
      name: "traduzirHistoria",
      type: "ui",
      admin: { components: { Field: "@/payload/components/TraduzirHistoria#TraduzirHistoria" } },
    },
    { name: "legacyPath", label: "URL antigo", type: "text", admin: { readOnly: true } },
  ],
};

export const Services: CollectionConfig = {
  slug: "services",
  labels: { singular: "Serviço", plural: "Serviços" },
  admin: { useAsTitle: "namePt", group: "Trabalho", hidden: escondeDe("paginas"), defaultColumns: ["namePt", "order"] },
  access: doModulo(["paginas"], { leituraPublica: true }),
  // Um histórico, sem rascunhos, como nas páginas: cada gravação guarda uma
  // versão, e o separador «Versões» deixa comparar e restaurar.
  versions: { maxPerDoc: 50 },
  hooks: { beforeChange: [guardaSlugsAntigos], afterChange: [revalidateOnChange(servicePaths)], afterDelete: [revalidateOnDelete(servicePaths)] },
  fields: [
    {
      type: "row",
      fields: [
        { name: "namePt", label: "Nome (PT)", type: "text", required: true },
        { name: "nameEn", label: "Nome (EN)", type: "text" },
      ],
    },
    slugField,
    slugEnField,
    oldSlugsField,
    { name: "order", label: "Ordem", type: "number", defaultValue: 100 },
    locale("claim", "Claim", { long: true }),
    // O título grande do topo da página do serviço. Vivia dentro da «Página
    // longa», que abre fechada, e quem procurava o título da página não o
    // encontrava. A secção é só arrumação: mudá-lo de sítio não mexe em dados.
    {
      ...locale("heroTitle", "Título de topo", { long: true }),
      admin: { description: "O título grande no topo da página do serviço. Vazio, o topo mostra o nome do serviço." },
    } as ReturnType<typeof locale>,
    locale("link", "Nome curto"),
    locale("promise", "Promessa", { long: true }),
    { name: "includes", label: "O que inclui", type: "array", fields: [locale("item", "Linha")] },
    { name: "phases", label: "Fases", type: "array", fields: [locale("name", "Nome"), locale("body", "Descrição", { long: true })] },
    { name: "cases", label: "Casos", type: "relationship", relationTo: "projects", hasMany: true },
    { name: "accent", label: "Cor de acento", type: "select", options: ["lavender", "chartreuse", "coral"] },

    /**
     * Daqui para baixo é a página longa, e é tudo opcional: um serviço sem nada
     * disto fica com a página curta que já tinha. Foi feito para receber o
     * conteúdo das páginas do site antigo, que têm vídeo no topo, uma frase de
     * impacto, as áreas onde a casa ajuda, e um texto de fecho.
     */
    {
      type: "collapsible",
      label: "Página longa",
      admin: { initCollapsed: true, description: "Vídeo de topo, frase de impacto, áreas e texto. Tudo opcional." },
      fields: [
        {
          name: "heroVideo",
          label: "Vídeo de topo",
          type: "text",
          admin: {
            description:
              "Endereço do MP4 no armazenamento. Sem áudio, curto, e leve: um fundo de 7 segundos deve ficar abaixo de 1 MB (npm run video:prep encolhe-o).",
          },
        },
        { name: "heroPoster", label: "Primeiro fotograma", type: "upload", relationTo: "media", admin: { description: "O que se vê antes de o vídeo começar, e o que fica para quem pediu menos movimento." } },
        {
          name: "heroHeight",
          label: "Altura do topo",
          type: "select",
          defaultValue: "medio",
          options: [
            { label: "Curto", value: "curto" },
            { label: "Médio", value: "medio" },
            { label: "Alto", value: "alto" },
          ],
          admin: { description: "Quanto do ecrã ocupa a faixa de topo. Médio é o que se usa; alto é quase o ecrã todo." },
        },
        {
          name: "statement",
          label: "Frase de impacto",
          type: "group",
          admin: { description: "Duas linhas: a afirmação, e a volta que ela dá." },
          fields: [locale("first", "Primeira linha", { long: true }), locale("second", "Segunda linha", { long: true })],
        },
        {
          name: "areas",
          label: "Onde podemos ajudar",
          type: "array",
          fields: [locale("title", "Título"), locale("body", "Descrição", { long: true })],
        },
        locale("essayTitle", "Título do texto"),
        { name: "essay", label: "Texto", type: "array", fields: [locale("body", "Parágrafo", { long: true })] },
        { name: "essayImage", label: "Imagem do texto", type: "upload", relationTo: "media" },
        {
          name: "closing",
          label: "Fecho",
          type: "group",
          fields: [locale("question", "Pergunta", { long: true }), locale("answer", "Resposta")],
        },
      ],
    },
  ],
};

/**
 * Os setores da página de Clientes: o nome nas duas línguas e a ordem.
 *
 * O `slug` é o identificador que não muda. Não aparece no site; serve para os
 * setores continuarem a ser os mesmos se alguém mudar o nome — «Retalho» que
 * passou a «Retalho e consumo» é o mesmo setor, com os mesmos clientes.
 */
export const Sectors: CollectionConfig = {
  slug: "sectors",
  labels: { singular: "Setor", plural: "Setores" },
  admin: {
    useAsTitle: "namePt",
    group: "Casa", hidden: escondeDe("paginas"),
    defaultColumns: ["namePt", "order"],
    description: "Os setores da página de Clientes, pela ordem do campo «Ordem». Um setor sem clientes não aparece.",
  },
  defaultSort: "order",
  access: doModulo(["paginas"], { leituraPublica: true }),
  hooks: {
    afterChange: [revalidateOnChange(() => ["/clientes"])],
    afterDelete: [revalidateOnDelete(() => ["/clientes"])],
  },
  fields: [
    {
      type: "row",
      fields: [
        { name: "namePt", label: "Nome (PT)", type: "text", required: true },
        { name: "nameEn", label: "Nome (EN)", type: "text", admin: { description: "Vazio, o site inglês usa o português." } },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "slug",
          label: "Identificador",
          type: "text",
          required: true,
          unique: true,
          index: true,
          admin: { description: "Uma palavra, sem espaços nem acentos (ex.: automovel). Não aparece no site." },
        },
        { name: "order", label: "Ordem", type: "number", defaultValue: 100, admin: { description: "Mais baixo aparece primeiro." } },
      ],
    },
  ],
};

export const Clients: CollectionConfig = {
  slug: "clients",
  labels: { singular: "Cliente", plural: "Clientes" },
  admin: { useAsTitle: "name", group: "Casa", hidden: escondeDe("paginas"), defaultColumns: ["name", "sector", "order"] },
  access: doModulo(["paginas"], { leituraPublica: true }),
  hooks: { afterChange: [revalidateOnChange(() => ["/", "/clientes"])], afterDelete: [revalidateOnDelete(() => ["/", "/clientes"])] },
  fields: [
    { name: "name", label: "Nome", type: "text", required: true },
    {
      name: "sector",
      label: "Setor",
      type: "relationship",
      relationTo: "sectors",
      required: true,
      // Era uma lista fechada no código e um enum na base: cada setor novo
      // pedia um deploy e uma linha de SQL. Passou a ser a coleção «Setores»,
      // e cria-se um setor como se cria um cliente.
      admin: { description: "Para criar um setor novo: Casa → Setores." },
    },
    { name: "logo", label: "Logo", type: "upload", relationTo: "media" },
    { name: "gallery", label: "Parede", type: "text", admin: { description: "Nome da galeria a que pertence." } },
    { name: "link", label: "Site", type: "text" },
    { name: "order", label: "Ordem", type: "number" },
  ],
};

/**
 * Parede de logos. Fica à parte dos clientes de propósito: o export do Smart
 * Logo não traz nomes, por isso não há forma de casar um logo com um cliente
 * sem inventar. Quem quiser ligar os dois faz isso à mão, no painel.
 */
/**
 * As paredes: os temas por onde os logos se arrumam.
 *
 * Era um campo de texto dentro de cada logo, e um campo de texto escreve-se de
 * maneira diferente de cada vez — «Tecnologias Web» num registo, «tecnologias
 * web» no seguinte, e ficam duas paredes onde devia haver uma. Aqui o nome da
 * parede existe uma vez só e cada logo aponta para ele: mudar o nome muda-o em
 * todo o lado, e não há como escrevê-lo mal a meio de uma lista de quarenta.
 *
 * O slug é o que liga a parede à página. É por ele que a homepage pede
 * `clientes` e a página de Marketing pede `parceiros-marketing`. Nenhuma parede
 * tem página própria, por isso mudá-lo não parte endereço nenhum — tira é a
 * parede do sítio onde ela aparece, e isso não dá erro: dá uma faixa vazia.
 */
export const LogoWalls: CollectionConfig = {
  slug: "logo-walls",
  labels: { singular: "Parede", plural: "Paredes de logos" },
  admin: {
    useAsTitle: "name",
    group: "Casa", hidden: escondeDe("paginas"),
    defaultColumns: ["name", "slug"],
    description: "Os temas por onde os logos se arrumam. Cada página mostra a parede que lhe corresponde.",
  },
  defaultSort: "name",
  access: doModulo(["paginas"], { leituraPublica: true }),
  hooks: { afterChange: [revalidateEverythingOnChange], afterDelete: [revalidateEverythingOnDelete] },
  fields: [
    { name: "name", label: "Nome", type: "text", required: true },
    // Escrito por extenso, e não o `slugField` da casa: aquele avisa que mudar
    // um slug parte endereços, e aqui não há endereço nenhum para partir. O que
    // se parte é a ligação entre a parede e a página que a mostra.
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { description: "É por aqui que uma página escolhe a parede que mostra. Mudar isto deixa essa página sem parede." },
    },
  ],
};

export const Logos: CollectionConfig = {
  slug: "logos",
  labels: { singular: "Logo", plural: "Logos" },
  admin: { useAsTitle: "name", group: "Casa", hidden: escondeDe("paginas"), defaultColumns: ["name", "wall", "order"] },
  defaultSort: "order",
  access: doModulo(["paginas"], { leituraPublica: true }),
  // Uma parede aparece em mais do que uma página, e as paredes de parceiros
  // aparecem em páginas que isto não sabe nomear. Revalida-se tudo.
  hooks: { afterChange: [revalidateEverythingOnChange], afterDelete: [revalidateEverythingOnDelete] },
  fields: [
    { name: "name", label: "Nome", type: "text" },
    {
      name: "wall",
      label: "Parede",
      type: "relationship",
      relationTo: "logo-walls",
      required: true,
      admin: { description: "Em que parede esta marca aparece." },
    },
    {
      name: "image",
      label: "Imagem",
      type: "upload",
      relationTo: "media",
      admin: { description: "Sem imagem, a marca aparece escrita — é o que serve enquanto o logo não existir." },
    },
    { name: "link", label: "Site", type: "text" },
    { name: "order", label: "Ordem", type: "number" },
  ],
};

/** Onde uma pessoa aparece, nas duas línguas. */
function paginasDaPessoa(doc: Record<string, unknown>) {
  const slug = slugDaPessoa(String(doc.name ?? ""));
  return ["/", "/sobre", "/equipa", "/team", `/equipa/${slug}`, `/team/${slug}`];
}

export const TeamMembers: CollectionConfig = {
  slug: "team",
  labels: { singular: "Pessoa", plural: "Equipa" },
  // Sem campo de ordem: a grelha do site é de A a Z, pelo nome. Uma ordem à mão
  // numa lista de vinte e uma pessoas é uma coisa que alguém tem de manter e que
  // ninguém lê — e um campo que o site ignora é pior do que campo nenhum.
  //
  // A lista do painel segue a mesma ordem, com a cara ao lado do nome: por
  // ordem de criação, encontrar alguém obriga a percorrer três páginas.
  admin: {
    useAsTitle: "name",
    group: "Casa", hidden: escondeDe("paginas"),
    defaultColumns: ["name", "photo"],
    // O aviso por cima da lista, enquanto houver apresentações sem inglês.
    // Desaparece sozinho quando não houver nada a fazer.
    components: { beforeListTable: ["@/payload/components/PreencherEquipa#PreencherEquipa"] },
  },
  defaultSort: "name",
  access: doModulo(["paginas"], { leituraPublica: true }),
  hooks: {
    // Mexer numa pessoa refaz a grelha, a página dela e o cartaz do Sobre. O
    // endereço inglês da grelha e da pessoa é outro (/team), e por isso vai
    // escrito: a purga põe a língua à frente do caminho, não traduz o caminho.
    afterChange: [revalidateOnChange((doc) => paginasDaPessoa(doc))],
    afterDelete: [revalidateOnDelete((doc) => paginasDaPessoa(doc))],
  },
  endpoints: [
    // A apresentação inglesa, escrita pelo Claude a partir da portuguesa. Não
    // leva id: o texto vem do formulário, para isto servir também uma pessoa
    // ainda por gravar.
    { path: "/traduzir", method: "post", handler: translateBio },
    // A mesma tradução, mas gravada: é o que o botão de traduzir todas usa,
    // onde não há ficha aberta para receber o texto.
    { path: "/traduzir-e-gravar", method: "post", handler: translateAndSaveBio },
    // O que falta traduzir, para o aviso por cima da lista.
    { path: "/por-traduzir", method: "get", handler: biosPorTraduzir },
  ],
  fields: [
    { name: "name", label: "Nome", type: "text", required: true },
    locale("role", "Função"),
    // Dois retratos por pessoa, como na página antiga: o preto e branco é o que
    // se vê na grelha, o de cor aparece quando se abre a pessoa.
    { name: "photo", label: "Retrato (preto e branco)", type: "upload", relationTo: "media" },
    { name: "photoColor", label: "Retrato (cor)", type: "upload", relationTo: "media" },
    {
      name: "bio",
      label: "Apresentação",
      type: "group",
      admin: {
        description:
          "O texto que aparece na página da pessoa. Uma linha por parágrafo — o site separa-os por onde a linha acaba.",
      },
      fields: [
        { name: "pt", label: "Português", type: "textarea" },
        {
          name: "en",
          label: "English",
          type: "textarea",
          admin: {
            components: {
              afterInput: [{ path: "@/payload/components/TraduzirIA#TraduzirIA" }],
            },
          },
        },
      ],
    },
    { name: "linkedin", label: "LinkedIn", type: "text" },
  ],
};

export const Milestones: CollectionConfig = {
  slug: "milestones",
  labels: { singular: "Marco", plural: "Marcos" },
  admin: { useAsTitle: "year", group: "Casa", hidden: escondeDe("paginas"), defaultColumns: ["year"] },
  access: doModulo(["paginas"], { leituraPublica: true }),
  hooks: { afterChange: [revalidateOnChange(() => ["/", "/sobre"])], afterDelete: [revalidateOnDelete(() => ["/", "/sobre"])] },
  fields: [
    { name: "year", label: "Ano", type: "text", required: true },
    locale("body", "Texto", { long: true }),
  ],
};
