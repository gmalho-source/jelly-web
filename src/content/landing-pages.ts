import type { Formulario } from "@/lib/origem";

/**
 * As landing pages das campanhas pagas: uma por grupo de anúncios.
 *
 * Só em português, e fora do Google (noindex): são a continuação de um
 * anúncio, não páginas para serem encontradas — as páginas de serviço é que
 * respondem à pesquisa orgânica, e duas páginas da casa a disputar a mesma
 * pesquisa só se atrapalhavam.
 *
 * O título de cada uma usa as palavras do grupo de anúncios a que responde:
 * quem pesquisou «agência Google Ads» e carregou no anúncio tem de ler isso no
 * topo da página, e o Google mede essa coerência no Índice de Qualidade.
 *
 * Todas acabam no mesmo sítio: o formulário de pedido de proposta, com a
 * pergunta «O que procura?» (só «proposta» conta como conversão).
 *
 * `{anos}` é substituído pelos anos de casa, contados a partir do primeiro
 * marco no painel.
 */

export type Cartao = { titulo: string; corpo: string };
export type Passo = { nome: string; corpo: string };
export type Pergunta = { pergunta: string; resposta: string };

export type LandingPage = {
  slug: string;
  formulario: Formulario;
  meta: { titulo: string; descricao: string };
  /** O vídeo do topo, que já existe no site (a mesma textura das páginas de serviço). */
  topo: { video: string; poster: string };
  eyebrow: string;
  titulo: string;
  subtitulo: string;
  /** As razões curtas ao lado do formulário. O que vai entre `**` sai a negrito (o nome do serviço). */
  pontos: string[];
  dores: { eyebrow: string; titulo: string; cartoes: Cartao[] };
  servicos: { eyebrow: string; titulo: string; lista: Cartao[] };
  /** Projetos da casa que provam o que a página diz, pelo slug. */
  projetos?: { eyebrow: string; titulo: string; slugs: string[] };
  processo: { eyebrow: string; titulo: string; passos: Passo[] };
  perguntas: Pergunta[];
  fecho: { titulo: string; corpo: string };
  formularioCopy: {
    titulo: string;
    subtitulo: string;
    /** As opções de interesse, para escolher várias. */
    interesses: string[];
    orcamento: { rotulo: string; opcoes: string[] };
  };
};

const ORCAMENTO_DESCONHECIDO = "Ainda não sei";

export const LANDING_PAGES: LandingPage[] = [
  /* ── 1. Agência de marketing digital: marca e estratégia global ──────────── */
  {
    slug: "agencia-marketing-digital",
    formulario: "lp-marketing",
    meta: {
      titulo: "Agência de marketing digital em Lisboa",
      descricao:
        "Agência de marketing digital com {anos} anos: estratégia, redes sociais, visibilidade IA (GEO/SEO), conteúdo e campanhas numa só equipa, com objetivos medidos. Peça uma proposta.",
    },
    topo: { video: "/media/marketing-hero.mp4", poster: "/media/marketing-hero-poster.webp" },
    eyebrow: "Agência de marketing digital · Lisboa",
    titulo: "A agência de marketing digital que liga estratégia a resultados.",
    subtitulo: "Ajudamos empresas a comunicar e a desempenhar melhor.",
    pontos: [
      "**Estratégia de marketing digital** com objetivos e métricas definidos à partida",
      "**Conteúdos para redes sociais**: linha editorial, produção e publicação com cadência",
      "**Paid Media**: gestão de anúncios no Google, Meta, LinkedIn e TikTok, com foco em qualidade e conversão",
      "**Visibilidade IA (GEO/SEO)**: a sua marca encontrada no Google e nas respostas do ChatGPT, Gemini e Perplexity",
      "**Relatórios claros**: quanto investiu, o que voltou e o que muda a seguir",
    ],
    dores: {
      eyebrow: "Porque a Jelly",
      // O `\n` é onde a linha parte no ecrã largo (ver Titulo, na página).
      titulo: "Marketing que se mede em vendas,\nnão em gostos.",
      cartoes: [
        {
          titulo: "Uma equipa, não cinco fornecedores",
          corpo:
            "Estratégia, criatividade, media e tecnologia na mesma casa. Ninguém passa a culpa a ninguém, e a sua marca fala a uma só voz em todos os canais.",
        },
        {
          titulo: "Estratégia antes da tática",
          corpo:
            "Antes de publicar ou anunciar, percebemos o negócio, o público e a concorrência. Cada canal entra no plano com um papel e um número a atingir.",
        },
        {
          titulo: "Contas à vista",
          corpo:
            "Medimos do clique à venda: custo por lead, taxa de conversão, receita. Todos os meses sabe o que funcionou, o que não funcionou e o que vamos mudar.",
        },
        {
          titulo: "IA no processo, pessoas na decisão",
          corpo:
            "Usamos inteligência artificial para analisar, produzir e otimizar mais depressa. As decisões e a criatividade continuam a ser de quem conhece a sua marca.",
        },
      ],
    },
    servicos: {
      eyebrow: "O que fazemos",
      titulo: "Tudo o que o seu marketing digital precisa, numa só conta.",
      lista: [
        { titulo: "Estratégia de marketing digital", corpo: "Diagnóstico, objetivos, públicos, canais, orçamento e KPIs, num plano que se cumpre." },
        { titulo: "Gestão de redes sociais", corpo: "Linha editorial, conteúdos, publicação, comunidade e anúncios nas redes." },
        {
          titulo: "Visibilidade IA (GEO/SEO)",
          corpo: "Ser encontrado no Google e nas respostas do ChatGPT, Gemini, Perplexity e dos resumos de IA do Google, e medir quantas vezes a marca é citada.",
        },
        { titulo: "Campanhas pagas", corpo: "Google Ads, Meta, LinkedIn e TikTok, geridos como um só orçamento." },
        { titulo: "Conteúdo e vídeo", corpo: "Artigos, newsletters e produção audiovisual com o Jelly.Studio." },
        { titulo: "Automação e CRM", corpo: "Jornadas de email e nurturing ligadas ao CRM, do primeiro contacto à venda." },
        { titulo: "Branding", corpo: "Posicionamento e identidade para uma marca que se reconhece e se escolhe." },
        { titulo: "Analytics e CRO", corpo: "Medição limpa, atribuição honesta e testes que aumentam a conversão." },
      ],
    },
    projetos: {
      eyebrow: "Trabalho",
      titulo: "Marcas que nos confiaram os seus resultados.",
      slugs: ["to-be-by-teresa-branco", "stronddo", "native-acai", "agriloja", "slide-and-splash", "herois-pme"],
    },
    processo: {
      eyebrow: "Como trabalhamos",
      titulo: "Quatro fases. A ordem importa.",
      passos: [
        { nome: "Diagnóstico", corpo: "Analisamos a marca, os canais, a concorrência e os dados que já existem." },
        { nome: "Estratégia", corpo: "Definimos objetivos, públicos, mensagens, canais, orçamento e as métricas que contam." },
        { nome: "Execução", corpo: "Produzimos, publicamos e anunciamos, com otimização contínua." },
        { nome: "Medição", corpo: "Relatório mensal, conversa sobre os números e ajuste do plano." },
      ],
    },
    perguntas: [
      {
        pergunta: "Quanto custa contratar uma agência de marketing digital?",
        resposta:
          "Depende dos canais, do volume de trabalho e dos objetivos. Trabalhamos normalmente com uma avença mensal, separada do investimento em anúncios. A proposta chega depois de percebermos o que precisa, com o âmbito e o valor por escrito.",
      },
      {
        pergunta: "O que inclui a proposta?",
        resposta:
          "Uma leitura do ponto de partida, a estratégia recomendada, os serviços e entregas de cada mês, as métricas que vamos acompanhar e o investimento. Sem compromisso.",
      },
      {
        pergunta: "Em quanto tempo vejo resultados?",
        resposta:
          "Os anúncios dão sinais nas primeiras semanas. O SEO e o conteúdo constroem-se em meses. No plano fica escrito o que esperar em cada fase, para não haver surpresas.",
      },
      {
        pergunta: "Têm experiência no meu setor?",
        resposta:
          "Trabalhámos com imobiliário, automóvel, seguros, saúde, retalho, restauração, indústria e serviços B2B, entre outros. Se o seu setor for novo para nós, dizemo-lo e mostramos como o abordaríamos.",
      },
      {
        pergunta: "Trabalham só com empresas de Lisboa?",
        resposta: "Não. Estamos em Lisboa e trabalhamos com empresas de todo o país, com reuniões presenciais ou por videochamada.",
      },
    ],
    fecho: {
      titulo: "Vamos pôr o seu marketing digital a trabalhar para as vendas?",
      corpo: "Conte-nos onde quer chegar. Respondemos com uma primeira leitura e uma proposta à medida.",
    },
    formularioCopy: {
      titulo: "Peça uma proposta",
      subtitulo: "Respondemos com uma primeira leitura do seu caso.",
      interesses: ["Estratégia", "Redes sociais", "Visibilidade IA (GEO/SEO)", "Anúncios online", "Conteúdo e vídeo", "Branding", "Website", "Automação e CRM"],
      orcamento: {
        rotulo: "Orçamento mensal previsto",
        opcoes: ["Até 1.500 € / mês", "1.500 € a 3.000 € / mês", "3.000 € a 6.000 € / mês", "Mais de 6.000 € / mês", ORCAMENTO_DESCONHECIDO],
      },
    },
  },

  /* ── 2. Paid media e performance ─────────────────────────────────────────── */
  {
    slug: "agencia-google-ads-meta-ads",
    formulario: "lp-paid-media",
    meta: {
      titulo: "Agência Google Ads e Meta Ads: gestão de campanhas pagas",
      descricao:
        "Gestão de campanhas Google Ads, Meta Ads (Facebook e Instagram), LinkedIn Ads e TikTok Ads, com conversões medidas e foco em qualidade e conversão. Google Partner. Peça uma proposta.",
    },
    topo: { video: "/media/marketing-paid-topo.mp4", poster: "/media/marketing-paid-topo-poster.webp" },
    eyebrow: "Agência de performance · Google Partner · Meta Business Partner",
    titulo: "Gestão de campanhas Google Ads e Meta Ads com foco em qualidade e conversão.",
    subtitulo:
      "Planeamos, criamos e otimizamos anúncios no Google, Facebook, Instagram, LinkedIn e TikTok, com as conversões medidas de ponta a ponta e um relatório que mostra quanto custa cada lead e cada venda.",
    pontos: [
      "Google Partner e Meta Business Partner",
      "Se já investe em anúncios, começamos por auditar as contas que tem",
      "Conversões medidas a sério: GA4, Tag Manager e Consent Mode",
    ],
    dores: {
      eyebrow: "O problema",
      titulo: "Investir mais em anúncios não é o mesmo que vender mais.",
      cartoes: [
        {
          titulo: "Cliques que não viram clientes",
          corpo:
            "Campanhas otimizadas para cliques baratos trazem tráfego, não vendas. Otimizamos para o que interessa: leads válidas e receita.",
        },
        {
          titulo: "Conversões mal medidas",
          corpo:
            "Sem tracking bem montado, o algoritmo aprende com os dados errados. Corrigimos a medição antes de mexer no orçamento.",
        },
        {
          titulo: "Canais geridos em silos",
          corpo:
            "Google de um lado, Meta do outro, ninguém a olhar para o todo. Gerimos todos os canais como um só orçamento, a favor do que rende mais.",
        },
        {
          titulo: "Relatórios que não dizem nada",
          corpo:
            "Impressões e cliques não pagam salários. Todos os meses mostramos o custo por lead, por cliente e o retorno do investimento.",
        },
      ],
    },
    servicos: {
      eyebrow: "Canais",
      titulo: "Os anúncios certos, onde o seu cliente está.",
      lista: [
        { titulo: "Google Ads", corpo: "Pesquisa, Performance Max, Display e YouTube, com palavras-chave e lances geridos por quem os percebe." },
        { titulo: "Meta Ads", corpo: "Publicidade no Facebook e no Instagram, com públicos, criativos e testes contínuos." },
        { titulo: "LinkedIn Ads", corpo: "Campanhas B2B por cargo, setor e empresa, com geração de leads qualificadas." },
        { titulo: "TikTok Ads", corpo: "Formatos nativos e criativos pensados para o feed, não adaptados de outro lado." },
        { titulo: "Tracking e conversões", corpo: "GA4, Google Tag Manager, Consent Mode e conversões offline ligadas ao CRM." },
        { titulo: "Criativos e landing pages", corpo: "Anúncios e páginas de destino desenhados para converter, testados em A/B." },
      ],
    },
    projetos: {
      eyebrow: "Resultados",
      titulo: "Campanhas que já fizeram crescer marcas.",
      slugs: ["agriloja", "to-be-by-teresa-branco", "slide-and-splash", "stronddo", "native-acai", "herois-pme"],
    },
    processo: {
      eyebrow: "Como gerimos",
      titulo: "Do diagnóstico à otimização semanal.",
      passos: [
        { nome: "Auditoria", corpo: "Contas, estrutura, palavras-chave, públicos, criativos e tracking: o que está a desperdiçar orçamento." },
        { nome: "Plano de media", corpo: "Canais, orçamento por canal, metas de custo por lead e por venda, calendário de testes." },
        { nome: "Lançamento", corpo: "Campanhas, criativos e medição montados e verificados antes de gastar o primeiro euro." },
        { nome: "Otimização", corpo: "Ajustes semanais de lances, públicos e anúncios; relatório e reunião mensais." },
      ],
    },
    perguntas: [
      {
        pergunta: "Quanto devo investir em anúncios?",
        resposta:
          "Depende do mercado, do custo por clique do setor e do objetivo. Na proposta recomendamos um investimento por canal e o que esperar dele, para decidir com números.",
      },
      {
        pergunta: "Como cobram a gestão das campanhas?",
        resposta:
          "Com uma avença mensal de gestão, separada do investimento em anúncios, que é pago diretamente às plataformas. O valor depende dos canais e do volume de campanhas, e fica escrito na proposta.",
      },
      {
        pergunta: "Já tenho campanhas ativas. Podem pegar nelas?",
        resposta:
          "Sim. Começamos por auditar as contas que existem, aproveitamos o histórico que tiver valor e corrigimos o que estiver a desperdiçar orçamento.",
      },
      {
        pergunta: "Em quanto tempo há resultados?",
        resposta:
          "As primeiras semanas servem para as plataformas aprenderem e para testarmos. A partir do segundo mês, com dados, a otimização ganha ritmo. Fica tudo previsto no plano de media.",
      },
      {
        pergunta: "Trabalham campanhas B2B?",
        resposta:
          "Sim: LinkedIn Ads, Google Ads para pesquisas de empresa e geração de leads B2B com dados da Informa D&B, ligadas ao seu CRM.",
      },
    ],
    fecho: {
      titulo: "Quer anúncios que tragam contactos de qualidade e que convertam?",
      corpo: "Diga-nos onde investe hoje e o que quer alcançar. Respondemos com uma proposta e um plano de media.",
    },
    formularioCopy: {
      titulo: "Peça uma proposta",
      subtitulo: "Se já investe em anúncios, diga-nos em que canais.",
      interesses: ["Google Ads", "Meta Ads (Facebook e Instagram)", "LinkedIn Ads", "TikTok Ads", "YouTube", "Tracking e conversões", "Landing pages", "Website"],
      orcamento: {
        rotulo: "Investimento mensal previsto em anúncios",
        opcoes: [
          "1.000 € a 2.500 € / mês",
          "2.500 € a 5.000 € / mês",
          "5.000 € a 10.000 € / mês",
          "10.000 € a 20.000 € / mês",
          "Mais de 20.000 € / mês",
          ORCAMENTO_DESCONHECIDO,
        ],
      },
    },
  },

  /* ── 3. Inteligência artificial para empresas ────────────────────────────── */
  {
    slug: "inteligencia-artificial-empresas",
    formulario: "lp-ia",
    meta: {
      titulo: "Inteligência artificial para empresas: agentes de IA e automação",
      descricao:
        "Agentes de IA, automação ligada ao CRM, pré-qualificação de leads, atendimento ao cliente e IA aplicada ao marketing. Consultoria e implementação de IA. Peça uma proposta.",
    },
    topo: { video: "/media/agentes-topo.mp4", poster: "/media/agentes-topo-poster.webp" },
    eyebrow: "Inteligência artificial para empresas",
    titulo: "Inteligência artificial para empresas: agentes de IA, automação e CRM a trabalhar por si.",
    subtitulo:
      "Implementamos IA que trabalha no seu negócio: agentes que atendem e qualificam leads 24 horas por dia, automações ligadas ao CRM e IA aplicada ao marketing e aos conteúdos. Do diagnóstico à operação, numa só equipa.",
    pontos: [
      "Agentes de IA no WhatsApp, email e site, no tom da sua marca",
      "Integração com o seu CRM e fluxos de automação",
      "Do kickoff ao lançamento em 4 a 6 semanas, num projeto típico",
    ],
    dores: {
      eyebrow: "Onde a IA paga a conta",
      titulo: "Não vendemos IA. Implementamos sistemas que entregam resultados.",
      cartoes: [
        {
          titulo: "Nenhum lead sem resposta",
          corpo: "Um agente de IA responde em segundos, 24/7, incluindo os contactos que chegam à noite e ao fim de semana.",
        },
        {
          titulo: "A equipa comercial só fala com quem compra",
          corpo: "O agente qualifica com os seus critérios, marca reuniões e entrega ao comercial a conversa já resumida.",
        },
        {
          titulo: "Menos trabalho manual",
          corpo: "Automações ligam formulários, email, WhatsApp e CRM: os dados entram sozinhos e as tarefas repetitivas deixam de existir.",
        },
        {
          titulo: "Marketing mais rápido e mais medido",
          corpo: "IA aplicada a conteúdos, campanhas e GEO, com um editor humano no fim e números para provar o que resulta.",
        },
      ],
    },
    servicos: {
      eyebrow: "O que implementamos",
      titulo: "IA aplicada onde se nota no negócio.",
      lista: [
        { titulo: "Agentes de IA para empresas", corpo: "Agentes conversacionais parametrizados à medida, com informação aprovada por si e passagem para humano." },
        { titulo: "Pré-qualificação de leads", corpo: "Resposta imediata, perguntas de qualificação, scoring e agendamento na própria conversa." },
        { titulo: "Atendimento ao cliente", corpo: "Respostas a perguntas frequentes, triagem e encaminhamento, no WhatsApp, email e site." },
        { titulo: "Integração CRM e automação", corpo: "Fluxos entre formulários, email, WhatsApp, agenda e CRM; se ainda não tem CRM, estruturamos um." },
        { titulo: "IA aplicada ao marketing", corpo: "Conteúdos assistidos por IA, GEO e jornadas automáticas que escolhem o próximo toque." },
        { titulo: "Consultoria e implementação de IA", corpo: "Onde a IA gera impacto real no seu negócio, por onde começar e como medir o retorno." },
      ],
    },
    processo: {
      eyebrow: "Implementação",
      titulo: "Do diagnóstico ao agente em produção.",
      passos: [
        { nome: "Diagnóstico e desenho", corpo: "Processos, canais, dados e critérios de qualificação; o que automatizar primeiro." },
        { nome: "Parametrização e integração", corpo: "O agente aprende o seu negócio e liga-se ao CRM, à agenda e aos canais." },
        { nome: "Testes supervisionados", corpo: "Conversas reais acompanhadas pela equipa antes de abrir a todos." },
        { nome: "Lançamento e otimização", corpo: "Lançamento faseado e afinação mensal das perguntas, dos fluxos e do scoring." },
      ],
    },
    perguntas: [
      {
        pergunta: "Os agentes de IA vão substituir a minha equipa?",
        resposta:
          "Não. Substituem a parte repetitiva do trabalho: a triagem e as respostas iniciais. A relação e o fecho continuam humanos, com mais tempo e melhor contexto.",
      },
      {
        pergunta: "E se o agente disser um disparate a um cliente?",
        resposta:
          "O agente responde apenas com base em informação aprovada por si e passa a conversa a uma pessoa quando sai desse perímetro. Toda a conversa fica registada.",
      },
      {
        pergunta: "Funciona com o meu CRM?",
        resposta: "Sim. Integramos com os principais CRM do mercado. E se ainda não tem CRM, estruturamos um como parte do projeto.",
      },
      {
        pergunta: "Quanto tempo demora a implementar?",
        resposta:
          "Um projeto típico vai do kickoff ao lançamento em 4 a 6 semanas: diagnóstico e desenho, parametrização e integração, testes supervisionados e lançamento faseado.",
      },
      {
        pergunta: "Quanto custa implementar IA na minha empresa?",
        resposta:
          "Depende dos canais, das integrações e do volume. O investimento divide-se num projeto de implementação e num acompanhamento mensal de otimização, dimensionados na proposta.",
      },
    ],
    fecho: {
      titulo: "Quer perceber onde a IA pode gerar impacto real no seu negócio?",
      corpo: "Conte-nos o processo que lhe tira mais tempo ou mais clientes. Respondemos com uma primeira leitura e uma proposta.",
    },
    formularioCopy: {
      titulo: "Peça uma proposta",
      subtitulo: "Diga-nos o processo que quer pôr a trabalhar com IA.",
      interesses: ["Agente de IA para leads", "Atendimento ao cliente", "Integração CRM e automação", "IA no marketing e conteúdos", "Website", "Consultoria de IA"],
      orcamento: {
        rotulo: "Orçamento previsto para o projeto",
        opcoes: ["Até 5.000 €", "5.000 € a 15.000 €", "15.000 € a 25.000 €", "25.000 € a 50.000 €", "Mais de 50.000 €", ORCAMENTO_DESCONHECIDO],
      },
    },
  },
];

export const landingPage = (slug: string) => LANDING_PAGES.find((pagina) => pagina.slug === slug);
