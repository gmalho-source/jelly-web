import type { Locale } from "@/i18n/routing";
import type { Localized } from "./types";

/**
 * O teste pós-quântico: uma página onde se escreve o endereço de um site e se
 * fica a saber se a ligação a ele resiste a um computador quântico.
 *
 * É uma ferramenta e não um artigo, mas o texto conta tanto como a medição:
 * um número sem explicação é um susto ou um descanso, e nenhum dos dois ajuda
 * a decidir. Por isso cada estado de cada critério tem a sua frase — o que
 * quer dizer — e, quando há alguma coisa a fazer, o que se pede e a quem.
 *
 * Duas regras nas palavras. Não se promete mais do que se mede: a página fala
 * da ligação ao site, não do site. E não se assusta: nenhum computador
 * quântico quebra hoje a encriptação da web, e isso está escrito.
 */
export const posQuantico = {
  eyebrow: { pt: "Teste pós-quântico", en: "Post-quantum test" },
  titulo: {
    pt: "O seu site está preparado para a era pós-quântica?",
    en: "Is your website ready for the post-quantum era?",
  },
  tituloCurto: { pt: "Teste pós-quântico", en: "Post-quantum test" },
  claim: {
    pt: "Escreva o endereço. Em poucos segundos fica a saber se o que os seus visitantes enviam hoje continua privado no dia em que existirem computadores quânticos.",
    en: "Type the address. In a few seconds you will know whether what your visitors send today stays private on the day quantum computers exist.",
  },
  descricao: {
    pt: "Teste gratuito: descubra em segundos se o seu site já usa encriptação pós-quântica (ML-KEM), que versões do TLS aceita e como está o certificado. Com nota de 0 a 100 e o que pedir ao alojamento.",
    en: "Free test: find out in seconds whether your website already uses post-quantum encryption (ML-KEM), which TLS versions it accepts and how its certificate stands. Scored 0 to 100, with what to ask your host.",
  },

  formulario: {
    rotulo: { pt: "Endereço do site", en: "Website address" },
    exemplo: { pt: "exemplo.pt", en: "example.com" },
    testar: { pt: "Testar", en: "Run the test" },
    aTestar: { pt: "A testar…", en: "Testing…" },
    novo: { pt: "Testar novo site", en: "Test a new site" },
    aMedir: {
      pt: "A ligar a {dominio}. Demora uns segundos: são várias ligações curtas ao servidor.",
      en: "Connecting to {dominio}. It takes a few seconds: several short connections to the server.",
    },
    nota: {
      pt: "Gratuito e sem registo. Só se mede a ligação — nada é instalado, e o site não nota.",
      en: "Free, no sign-up. Only the connection is measured — nothing is installed, and the site will not notice.",
    },
    erros: {
      dominio: {
        pt: "Isto não parece um domínio. Escreva só o endereço do site, como exemplo.pt.",
        en: "That does not look like a domain. Type just the website address, like example.com.",
      },
      dns: {
        pt: "Não encontrámos este domínio. Confirme se está bem escrito.",
        en: "We could not find that domain. Check the spelling.",
      },
      privado: {
        pt: "Este endereço não é público, e por isso não o podemos testar.",
        en: "That address is not public, so we cannot test it.",
      },
      "sem-https": {
        pt: "O site não respondeu por HTTPS. Sem ligação segura não há o que medir — e essa é a primeira coisa a resolver.",
        en: "The site did not answer over HTTPS. Without a secure connection there is nothing to measure — and that is the first thing to fix.",
      },
      limite: {
        pt: "Fez muitos testes na última hora. Volte a tentar daqui a pouco.",
        en: "You have run a lot of tests in the last hour. Try again in a while.",
      },
      interno: {
        pt: "O teste falhou do nosso lado. Tente outra vez.",
        en: "The test failed on our side. Please try again.",
      },
    },
  },

  /*
   * A contagem do topo. A 15 de março de 2027 o Chrome deixa de aceitar
   * certificados cuja cadeia tenha uma autoridade com chave ECDSA P-256 (ver
   * `lib/pos-quantico/calendario.ts`). Até lá conta-se o que falta; a partir
   * desse dia a mesma faixa passa a dizer desde quando está em vigor, sem
   * ninguém ter de se lembrar de a mudar.
   *
   * O texto não diz «ECDSA P-256» antes do dia: quem chega ao topo ainda não
   * sabe o que isso é, e o que lhe interessa é que há certificados de hoje que
   * deixam de servir e que o teste diz se o seu é um deles.
   */
  contagem: {
    // «Falta um dia», «faltam dois»: o verbo segue a primeira casa que não está a zero.
    falta: { pt: "Falta", en: "Time left" },
    faltam: { pt: "Faltam", en: "Time left" },
    unidades: {
      dia: { pt: "dia", en: "day" },
      dias: { pt: "dias", en: "days" },
      hora: { pt: "hora", en: "hour" },
      horas: { pt: "horas", en: "hours" },
      minutos: { pt: "min", en: "min" },
      segundos: { pt: "seg", en: "sec" },
    },
    ate: {
      pt: "para {data}, o dia em que o Chrome deixa de aceitar parte dos certificados de hoje. O teste diz se o seu é um deles.",
      en: "until {data}, the day Chrome stops accepting some of today's certificates. The test tells you whether yours is one of them.",
    },
    emVigor: { pt: "Em vigor desde", en: "In force since" },
    depois: {
      pt: "O Chrome já não aceita certificados de autoridades com chave ECDSA P-256. O teste diz se o seu é um deles.",
      en: "Chrome no longer accepts certificates from authorities with an ECDSA P-256 key. The test tells you whether yours is one of them.",
    },
  },

  resultado: {
    eyebrow: { pt: "Resultado", en: "Result" },
    de: { pt: "em 100", en: "out of 100" },
    medidoEm: { pt: "Medido a {quando}", en: "Measured on {quando}" },
    maximo: {
      pt: "95 é o máximo possível hoje. Os cinco pontos que faltam são de certificados pós-quânticos, que ainda nenhuma autoridade emite para a web.",
      en: "95 is the highest score possible today. The remaining five points belong to post-quantum certificates, which no authority issues for the web yet.",
    },
    veredictos: {
      preparado: {
        titulo: { pt: "Preparado.", en: "Ready." },
        frase: {
          pt: "O que os seus visitantes enviam hoje fica protegido, mesmo de quem esteja a gravar agora para decifrar mais tarde.",
          en: "What your visitors send today is protected, even from someone recording now to decrypt later.",
        },
      },
      "a-caminho": {
        titulo: { pt: "A meio caminho.", en: "Halfway there." },
        frase: {
          pt: "A parte que mais pesa está feita: a troca de chaves já é pós-quântica. Os pontos perdem-se no resto, e está tudo na lista.",
          en: "The part that weighs most is done: the key exchange is already post-quantum. Points are lost elsewhere, and it is all in the list.",
        },
      },
      "por-preparar": {
        titulo: { pt: "Por preparar.", en: "Not ready yet." },
        frase: {
          pt: "O tráfego deste site pode ser gravado hoje e decifrado quando houver computadores quânticos. Resolve-se no alojamento, quase sempre sem tocar no site.",
          en: "This site's traffic can be recorded today and decrypted once quantum computers exist. It is fixed at the hosting level, almost always without touching the site.",
        },
      },
    },
    copiarLink: { pt: "Copiar link do resultado", en: "Copy result link" },
    copiado: { pt: "Copiado", en: "Copied" },
    outro: { pt: "Testar novo site", en: "Test a new site" },
    medido: { pt: "Medido", en: "Measured" },
    aFazer: { pt: "O que fazer", en: "What to do" },
    dias: { pt: "{n} dias", en: "{n} days" },

    /*
     * O que não é um grau da escala: a cadeia do certificado tem uma
     * autoridade com chave ECDSA P-256, que o Chrome recusa a partir de 15
     * de março de 2027. Dizem a data e mandam para a linha da lista onde
     * está o que fazer — é lá que se distingue o certificado que caduca
     * antes do que ainda está válido nesse dia. Mostram-se no lugar do
     * veredicto.
     */
    avisos: {
      prazo: {
        titulo: { pt: "Com data marcada.", en: "On a deadline." },
        frase: {
          pt: "A 15 de março de 2027 o Chrome deixa de aceitar certificados emitidos por autoridades com chave ECDSA P-256, e o deste site vem de uma. Passa à frente do resto: o que há a fazer está em «Certificado e cadeia», na lista.",
          en: "On 15 March 2027 Chrome stops accepting certificates issued by authorities with an ECDSA P-256 key, and this site's comes from one. It goes ahead of everything else: what to do is under “Certificate and chain”, in the list.",
        },
      },
      bloqueado: {
        titulo: { pt: "Recusado pelo Chrome.", en: "Rejected by Chrome." },
        frase: {
          pt: "O certificado deste site vem de uma autoridade com chave ECDSA P-256, e o Chrome deixou de as aceitar a 15 de março de 2027. Quem abre o site no Chrome vê um erro em vez da página.",
          en: "This site's certificate comes from an authority with an ECDSA P-256 key, and Chrome stopped accepting those on 15 March 2027. Anyone opening the site in Chrome sees an error instead of the page.",
        },
      },
    },
    // Quando a autoridade P-256 não está na cadeia do certificado que se
    // mostra, mas noutra que o mesmo servidor entrega.
    p256NoutraCadeia: {
      pt: "Não é o certificado principal deste teste: é outro que este servidor também entrega, conforme quem se liga, válido até {data}. As duas cadeias estão em «Ver o que foi lido».",
      en: "This is not the main certificate in this test: it is another one this server also hands out, depending on who connects, valid until {data}. Both chains are under “See what was read”.",
    },
    criterios: {
      chaves: {
        nome: { pt: "Troca de chaves pós-quântica", en: "Post-quantum key exchange" },
        estados: {
          hibrida: {
            frase: {
              pt: "O servidor aceita a troca de chaves híbrida. O que se envia hoje continua privado mesmo quando existirem computadores capazes de quebrar a encriptação atual.",
              en: "The server accepts the hybrid key exchange. What is sent today stays private even once computers exist that can break current encryption.",
            },
          },
          classica: {
            frase: {
              pt: "O servidor só faz a troca de chaves clássica. Quem gravar hoje o tráfego do site pode vir a decifrá-lo.",
              en: "The server only does the classical key exchange. Whoever records the site's traffic today may be able to decrypt it later.",
            },
            acao: {
              pt: "Peça ao alojamento para ligar o grupo X25519MLKEM768, ou ponha o site atrás de um CDN que já o tenha.",
              en: "Ask your host to enable the X25519MLKEM768 group, or put the site behind a CDN that already has it.",
            },
          },
          "sem-tls13": {
            frase: {
              pt: "O servidor não fala TLS 1.3, e a troca de chaves pós-quântica só existe nessa versão.",
              en: "The server does not speak TLS 1.3, and the post-quantum key exchange only exists in that version.",
            },
            acao: {
              pt: "Primeiro o TLS 1.3. A troca híbrida vem a seguir, e muitas vezes vem com ele.",
              en: "TLS 1.3 first. The hybrid exchange comes next, and often comes with it.",
            },
          },
        },
      },
      versoes: {
        nome: { pt: "Versões do TLS", en: "TLS versions" },
        estados: {
          modernas: {
            frase: {
              pt: "Só estão ligadas as versões recentes da ligação segura. Nada de antigo ficou por desligar.",
              en: "Only the recent versions of the secure connection are on. Nothing outdated was left switched on.",
            },
          },
          "antigas-ligadas": {
            frase: {
              pt: "O TLS 1.3 está ligado, mas o servidor ainda aceita o 1.0 ou o 1.1 — versões retiradas em 2021, com falhas conhecidas. É um defeito de hoje, com ou sem computadores quânticos, e enquanto lá estiver o site não chega a «Preparado».",
              en: "TLS 1.3 is on, but the server still accepts 1.0 or 1.1 — versions retired in 2021, with known flaws. That is a problem today, quantum computers or not, and while it is there the site does not reach “Ready”.",
            },
            acao: { pt: "Peça para desligar o TLS 1.0 e o 1.1.", en: "Ask for TLS 1.0 and 1.1 to be switched off." },
          },
          "so-tls12": {
            frase: {
              pt: "O servidor fica-se pelo TLS 1.2. É seguro hoje, mas não chega para a troca de chaves pós-quântica.",
              en: "The server stops at TLS 1.2. It is safe today, but not enough for the post-quantum key exchange.",
            },
            acao: { pt: "Peça para ligar o TLS 1.3.", en: "Ask for TLS 1.3 to be switched on." },
          },
          "tls12-e-antigas": {
            frase: {
              pt: "O servidor fica-se pelo TLS 1.2 e ainda aceita o 1.0 ou o 1.1. Os visitantes entram, porque o 1.2 funciona em todos os browsers, mas faltam duas coisas: a versão que permite a troca pós-quântica, e desligar as que têm falhas conhecidas.",
              en: "The server stops at TLS 1.2 and still accepts 1.0 or 1.1. Visitors get in, because 1.2 works in every browser, but two things are missing: the version that allows the post-quantum exchange, and switching off the ones with known flaws.",
            },
            acao: {
              pt: "Peça para ligar o TLS 1.3 e desligar o 1.0 e o 1.1.",
              en: "Ask for TLS 1.3 to be switched on, and 1.0 and 1.1 off.",
            },
          },
          "so-antigas": {
            frase: {
              pt: "O servidor só fala versões do TLS que os browsers já abandonaram. Muitos visitantes nem chegam a entrar.",
              en: "The server only speaks TLS versions that browsers have already dropped. Many visitors will not even get in.",
            },
            acao: {
              pt: "É um servidor para atualizar de raiz: TLS 1.2 e 1.3 ligados, as versões antigas desligadas.",
              en: "This server needs updating from the ground up: TLS 1.2 and 1.3 on, the old versions off.",
            },
          },
        },
      },
      certificado: {
        nome: { pt: "Certificado e cadeia", en: "Certificate and chain" },
        estados: {
          "pos-quantico": {
            frase: {
              pt: "O certificado já usa uma assinatura pós-quântica. É dos primeiros.",
              en: "The certificate already uses a post-quantum signature. It is one of the first.",
            },
          },
          classico: {
            frase: {
              pt: "Uma chave clássica e sólida, como a de quase toda a web. Um computador quântico conseguiria falsificá-la, mas só no dia em que existir — e até lá o certificado já foi trocado muitas vezes. Não há nada a fazer hoje.",
              en: "A solid classical key, like nearly all of the web. A quantum computer could forge it, but only on the day one exists — and by then the certificate will have been replaced many times. Nothing to do today.",
            },
          },
          fraco: {
            frase: {
              pt: "A chave do certificado é curta de mais, mesmo para os padrões de hoje.",
              en: "The certificate key is too short, even by today's standards.",
            },
            acao: {
              pt: "Peça um certificado novo, com chave RSA de 2048 bits ou ECDSA P-384.",
              en: "Ask for a new certificate, with a 2048-bit RSA or an ECDSA P-384 key.",
            },
          },
          /*
           * A regra do Chrome para as autoridades com chave ECDSA P-256. Três
           * frases para três tempos: o certificado que ainda está válido no
           * dia, o que caduca antes, e o dia já passado. Em todas se diz que a
           * chave do próprio site não conta, porque é a primeira confusão de
           * quem lê «P-256» no seu certificado.
           */
          "p256-apanhado": {
            frase: {
              pt: "O certificado é válido hoje, mas foi emitido por uma autoridade com chave ECDSA P-256, e a 15 de março de 2027 o Chrome deixa de aceitar essas cadeias — também para certificados emitidos antes. Este ainda está válido nesse dia: quem abrir o site no Chrome passa a ver um erro de certificado. A chave do próprio site não conta para esta regra, só as das autoridades.",
              en: "The certificate is valid today, but it was issued by an authority with an ECDSA P-256 key, and on 15 March 2027 Chrome stops accepting those chains — including for certificates issued earlier. This one is still valid on that day: anyone opening the site in Chrome will see a certificate error. The site's own key does not count for this rule, only the authorities' keys.",
            },
            acao: {
              pt: "Peça já um certificado novo, emitido por uma cadeia RSA ou ECDSA P-384. Quem trata disto é quem emite o certificado: o alojamento ou o CDN.",
              en: "Ask now for a new certificate, issued from an RSA or ECDSA P-384 chain. Whoever issues the certificate handles this: the host or the CDN.",
            },
          },
          "p256-a-renovar": {
            frase: {
              pt: "O certificado foi emitido por uma autoridade com chave ECDSA P-256, e a 15 de março de 2027 o Chrome deixa de aceitar essas cadeias. Este caduca antes desse dia, e por isso não chega a ser recusado: o que conta é de onde sai o próximo. A chave do próprio site não conta para esta regra, só as das autoridades.",
              en: "The certificate was issued by an authority with an ECDSA P-256 key, and on 15 March 2027 Chrome stops accepting those chains. This one expires before that day, so it never gets rejected: what matters is where the next one comes from. The site's own key does not count for this rule, only the authorities' keys.",
            },
            acao: {
              pt: "Confirme com o alojamento ou o CDN que a próxima renovação sai de uma cadeia RSA ou ECDSA P-384, e volte a testar depois de renovar. O Chrome avisou que pode antecipar a data.",
              en: "Check with the host or the CDN that the next renewal comes from an RSA or ECDSA P-384 chain, and test again after it renews. Chrome has warned it may bring the date forward.",
            },
          },
          "p256-bloqueado": {
            frase: {
              pt: "Desde 15 de março de 2027 o Chrome recusa certificados emitidos por autoridades com chave ECDSA P-256, e o deste site vem de uma. Quem o abre no Chrome vê um erro de certificado.",
              en: "Since 15 March 2027 Chrome rejects certificates issued by authorities with an ECDSA P-256 key, and this site's comes from one. Anyone opening it in Chrome sees a certificate error.",
            },
            acao: {
              pt: "Isto resolve-se antes de tudo o resto: um certificado novo, emitido por uma cadeia RSA ou ECDSA P-384.",
              en: "Fix this before anything else: a new certificate, issued from an RSA or ECDSA P-384 chain.",
            },
          },
          "cadeia-incompleta": {
            frase: {
              pt: "Não conseguimos seguir a cadeia deste certificado até uma autoridade reconhecida. Quase sempre é o servidor que não envia o certificado intermédio: o Chrome, o Edge e o Safari vão buscá-lo sozinhos e abrem o site sem aviso, mas outros programas — aplicações, integrações, pagamentos — recusam a ligação. Mais raro, e daqui não se distingue: o certificado vir de uma autoridade que os browsers não conhecem.",
              en: "We could not follow this certificate's chain to a recognised authority. Nearly always the server is not sending the intermediate certificate: Chrome, Edge and Safari fetch it themselves and open the site without a warning, but other software — apps, integrations, payments — refuses the connection. Rarer, and not something we can tell apart from here: the certificate coming from an authority browsers do not know.",
            },
            acao: {
              pt: "Peça para instalar a cadeia completa do certificado, com o intermédio. Se depois disso o site ainda abrir com um aviso de segurança, peça um certificado de uma autoridade pública.",
              en: "Ask for the full certificate chain to be installed, intermediate included. If the site still opens with a security warning after that, ask for a certificate from a public authority.",
            },
          },
          invalido: {
            frase: {
              pt: "Os browsers não confiam neste certificado: está fora de prazo, é de outro domínio, ou foi assinado pelo próprio servidor. Quem visita o site vê um aviso de segurança.",
              en: "Browsers do not trust this certificate: it has expired, belongs to another domain, or was signed by the server itself. Visitors see a security warning.",
            },
            acao: {
              pt: "Isto resolve-se antes de tudo o resto: um certificado válido para este domínio.",
              en: "Fix this before anything else: a valid certificate for this domain.",
            },
          },
        },
      },
      validade: {
        nome: { pt: "Renovação do certificado", en: "Certificate renewal" },
        estados: {
          curta: {
            frase: {
              pt: "O certificado renova-se de poucos em poucos meses — o que, na prática, quer dizer que se renova sozinho. Quando houver certificados pós-quânticos, este site recebe o seu sem ninguém ter de se lembrar.",
              en: "The certificate renews every few months — which in practice means it renews itself. When post-quantum certificates arrive, this site gets one without anyone having to remember.",
            },
          },
          media: {
            frase: {
              pt: "Está dentro da regra de hoje, que são 200 dias, mas acima dos 100 que os browsers passam a exigir em março de 2027.",
              en: "It is within today's rule of 200 days, but above the 100 that browsers will require from March 2027.",
            },
            acao: {
              pt: "Peça renovação automática, com certificados de 90 dias.",
              en: "Ask for automatic renewal, with 90-day certificates.",
            },
          },
          longa: {
            frase: {
              pt: "Um certificado com esta validade já não se emite: desde março de 2026 o máximo são 200 dias. Na próxima renovação, alguma coisa vai ter de mudar.",
              en: "Certificates with this lifetime are no longer issued: since March 2026 the maximum is 200 days. At the next renewal, something will have to change.",
            },
            acao: {
              pt: "Aproveite a próxima renovação para passar a automática, com certificados de 90 dias.",
              en: "Use the next renewal to switch to automatic, with 90-day certificates.",
            },
          },
          "muito-longa": {
            frase: {
              pt: "Há anos que os browsers não aceitam certificados com uma validade destas.",
              en: "Browsers have not accepted certificates with a lifetime like this for years.",
            },
            acao: {
              pt: "Peça um certificado novo, com renovação automática de 90 em 90 dias.",
              en: "Ask for a new certificate, renewed automatically every 90 days.",
            },
          },
        },
      },
    },

    mensagem: {
      titulo: { pt: "Mensagem para o seu alojamento", en: "Message for your host" },
      texto: {
        pt: "Nada disto se resolve no site: resolve-se no servidor. Copie e envie a quem o aloja.",
        en: "None of this is fixed on the site: it is fixed on the server. Copy this and send it to whoever hosts it.",
      },
      copiar: { pt: "Copiar mensagem", en: "Copy message" },
      abre: { pt: "Olá. Em {dominio}, podem por favor:", en: "Hello. On {dominio}, could you please:" },
      fecha: { pt: "Obrigado.", en: "Thank you." },
      pedidos: {
        hibrida: {
          pt: "ligar a troca de chaves híbrida pós-quântica X25519MLKEM768, no TLS 1.3",
          en: "enable the hybrid post-quantum key exchange X25519MLKEM768, on TLS 1.3",
        },
        tls13: { pt: "ligar o TLS 1.3", en: "enable TLS 1.3" },
        antigas: { pt: "desligar o TLS 1.0 e o TLS 1.1", en: "disable TLS 1.0 and TLS 1.1" },
        certificado: {
          pt: "emitir um certificado válido para este domínio, com chave RSA de 2048 bits ou ECDSA P-384",
          en: "issue a valid certificate for this domain, with a 2048-bit RSA or an ECDSA P-384 key",
        },
        p256: {
          pt: "emitir o certificado a partir de uma cadeia sem autoridades com chave ECDSA P-256 (RSA ou ECDSA P-384), porque o Chrome recusa essas cadeias a partir de 15 de março de 2027",
          en: "issue the certificate from a chain with no ECDSA P-256 authority keys (RSA or ECDSA P-384), because Chrome rejects those chains from 15 March 2027",
        },
        cadeia: {
          pt: "instalar a cadeia completa do certificado, com o certificado intermédio",
          en: "install the full certificate chain, including the intermediate certificate",
        },
        renovacao: {
          pt: "passar o certificado a renovação automática, de 90 em 90 dias",
          en: "move the certificate to automatic renewal, every 90 days",
        },
        // O mesmo pedido quando a cadeia tem uma autoridade P-256: renovar
        // mais vezes na mesma cadeia não tira o site da regra do Chrome, e
        // não se quer que o alojamento leia uma coisa pela outra.
        renovacaoComP256: {
          pt: "passar o certificado a renovação automática, de 90 em 90 dias (isto, sozinho, não resolve a regra do Chrome: a renovação tem de sair já da cadeia nova)",
          en: "move the certificate to automatic renewal, every 90 days (on its own this does not solve the Chrome rule: renewals have to come from the new chain)",
        },
      },
    },

    detalhes: {
      titulo: { pt: "Ver o que foi lido", en: "See what was read" },
      cifra: { pt: "Cifra negociada", en: "Negotiated cipher" },
      emissor: { pt: "Emitido por", en: "Issued by" },
      validoAte: { pt: "Válido até", en: "Valid until" },
      cadeia: { pt: "Cadeia de certificados", en: "Certificate chain" },
      outraCadeia: {
        pt: "Outra cadeia que este servidor também entrega, conforme quem se liga:",
        en: "Another chain this server also hands out, depending on who connects:",
      },
      papeis: {
        site: { pt: "Site", en: "Site" },
        intermedio: { pt: "Intermédio", en: "Intermediate" },
        raiz: { pt: "Raiz", en: "Root" },
      },
    },

    care: {
      eyebrow: { pt: "JellyCARE", en: "JellyCARE" },
      titulo: {
        pt: "Prefere não ter de saber nada disto?",
        en: "Would you rather not have to know any of this?",
      },
      texto: {
        pt: "É para isso que existe o JellyCARE: a manutenção e a segurança do site ficam connosco, todos os dias, e no fim do mês dizemos-lhe o que foi feito.",
        en: "That is what JellyCARE is for: the site's maintenance and security stay with us, every day, and at the end of the month we tell you what was done.",
      },
      cta: { pt: "Ver o JellyCARE", en: "See JellyCARE" },
    },
  },

  abertura: {
    titulo: { pt: "Gravar hoje, decifrar depois.", en: "Record now, decrypt later." },
    texto: [
      {
        pt: "A encriptação que protege quase toda a web assenta em problemas de matemática que um computador quântico suficientemente grande resolve. Esse computador ainda não existe. Mas o tráfego de hoje pode ser gravado hoje e guardado à espera dele — e uma palavra-passe, os dados de um cliente ou um contrato não deixam de ser sensíveis daqui a dez anos.",
        en: "The encryption that protects nearly all of the web rests on maths problems that a large enough quantum computer can solve. That computer does not exist yet. But today's traffic can be recorded today and kept waiting for it — and a password, a customer's details or a contract will be no less sensitive ten years from now.",
      },
      {
        pt: "A resposta já existe. Está normalizada desde 2024 e os principais browsers usam-na: uma troca de chaves híbrida, clássica e pós-quântica ao mesmo tempo. Falta o servidor do outro lado aceitá-la. É isso que este teste vê.",
        en: "The answer already exists. It has been a standard since 2024 and the main browsers use it: a hybrid key exchange, classical and post-quantum at once. What is missing is the server on the other end accepting it. That is what this test looks at.",
      },
    ],
  },

  medimos: {
    eyebrow: { pt: "O que se mede", en: "What is measured" },
    titulo: { pt: "Cem pontos, quatro perguntas", en: "A hundred points, four questions" },
    itens: [
      {
        nome: { pt: "Troca de chaves pós-quântica", en: "Post-quantum key exchange" },
        pontos: { pt: "50 pontos", en: "50 points" },
        corpo: {
          pt: "O servidor aceita combinar a chave da ligação com ML-KEM, o algoritmo pós-quântico que o NIST normalizou? É metade da nota porque é a única coisa que protege hoje contra quem grava para decifrar depois.",
          en: "Does the server agree the connection key using ML-KEM, the post-quantum algorithm NIST standardised? It is half the score because it is the only thing that protects today against record-now-decrypt-later.",
        },
      },
      {
        nome: { pt: "Versões do TLS", en: "TLS versions" },
        pontos: { pt: "20 pontos", en: "20 points" },
        corpo: {
          pt: "A troca pós-quântica só existe no TLS 1.3, por isso é preciso tê-lo. E as versões antigas, 1.0 e 1.1, têm de estar desligadas: são um problema já hoje.",
          en: "The post-quantum exchange only exists in TLS 1.3, so it has to be there. And the old versions, 1.0 and 1.1, have to be off: they are a problem already.",
        },
      },
      {
        nome: { pt: "Certificado e cadeia", en: "Certificate and chain" },
        pontos: { pt: "15 pontos", en: "15 points" },
        corpo: {
          pt: "O certificado é válido, tem uma chave sólida, e as autoridades que o assinam vão continuar a ser aceites? A 15 de março de 2027 o Chrome deixa de aceitar cadeias com autoridades de chave ECDSA P-256, e um site nessas condições tem veredicto próprio, seja qual for a soma. Na chave do próprio site, RSA e ECDSA valem o mesmo — para um computador quântico são a mesma porta. Os últimos cinco pontos ficam à espera dos certificados pós-quânticos.",
          en: "Is the certificate valid, with a solid key, and will the authorities that sign it keep being accepted? On 15 March 2027 Chrome stops accepting chains with ECDSA P-256 authority keys, and a site in that position gets its own verdict, whatever the sum. For the site's own key, RSA and ECDSA score the same — to a quantum computer they are the same door. The last five points wait for post-quantum certificates.",
        },
      },
      {
        nome: { pt: "Renovação do certificado", en: "Certificate renewal" },
        pontos: { pt: "15 pontos", en: "15 points" },
        corpo: {
          pt: "De quanto em quanto tempo se renova? Um certificado de 90 dias renova-se sozinho, e um site que se renova sozinho muda para um certificado pós-quântico no dia em que existirem.",
          en: "How often is it renewed? A 90-day certificate renews itself, and a site that renews itself moves to a post-quantum certificate on the day they exist.",
        },
      },
    ],
  },

  resolve: {
    eyebrow: { pt: "Onde se resolve", en: "Where it gets fixed" },
    titulo: { pt: "Depende de onde o site vive", en: "It depends on where the site lives" },
    texto: {
      pt: "Quase nunca é o site que está em causa: é o servidor que o entrega. O que há a fazer muda com o tipo de alojamento.",
      en: "It is almost never the site that is at stake: it is the server delivering it. What needs doing changes with the kind of hosting.",
    },
    itens: [
      {
        onde: { pt: "Atrás de um CDN", en: "Behind a CDN" },
        estado: { pt: "Normalmente já ligado", en: "Usually already on" },
        corpo: {
          pt: "As grandes redes de distribuição ligaram a troca híbrida por omissão. Confirme só a versão mínima do TLS.",
          en: "The large delivery networks turned the hybrid exchange on by default. Just check the minimum TLS version.",
        },
      },
      {
        onde: { pt: "Alojamento gerido", en: "Managed hosting" },
        estado: { pt: "Depende de quem aloja", en: "Depends on the host" },
        corpo: {
          pt: "Uns já a têm, outros ligam a pedido. O teste escreve a mensagem a enviar-lhes.",
          en: "Some already have it, others enable it on request. The test writes the message to send them.",
        },
      },
      {
        onde: { pt: "Servidor próprio", en: "Your own server" },
        estado: { pt: "Precisa de OpenSSL 3.5", en: "Needs OpenSSL 3.5" },
        corpo: {
          pt: "Num VPS com Nginx ou Apache, atualiza-se o OpenSSL e o servidor web. Com versões recentes, a troca híbrida vem ligada.",
          en: "On a VPS running Nginx or Apache, update OpenSSL and the web server. With recent versions, the hybrid exchange comes switched on.",
        },
      },
      {
        onde: { pt: "Alojamento partilhado antigo", en: "Older shared hosting" },
        estado: { pt: "Quase sempre desligado", en: "Almost always off" },
        corpo: {
          pt: "E raramente há quem o ligue. Põe-se o site atrás de um CDN, ou planeia-se a mudança para um alojamento atual.",
          en: "And there is rarely anyone to turn it on. Put the site behind a CDN, or plan a move to current hosting.",
        },
      },
    ],
  },

  faqTitulo: { pt: "Perguntas que se fazem", en: "Questions people ask" },
  faq: [
    {
      pergunta: { pt: "O que é a criptografia pós-quântica?", en: "What is post-quantum cryptography?" },
      resposta: {
        pt: "São algoritmos de encriptação que correm nos computadores de hoje mas que se mantêm seguros contra um computador quântico. O NIST, o instituto norte-americano de normas, publicou os primeiros em agosto de 2024. O que a web adotou para a troca de chaves chama-se ML-KEM, e usa-se em conjunto com um algoritmo clássico: se um dos dois falhar, o outro ainda segura a ligação.",
        en: "It is a set of encryption algorithms that run on today's computers but stay secure against a quantum computer. NIST, the US standards institute, published the first ones in August 2024. The one the web adopted for key exchange is called ML-KEM, and it is used together with a classical algorithm: if one of the two fails, the other still holds the connection.",
      },
    },
    {
      pergunta: {
        pt: "Os computadores quânticos já conseguem quebrar a encriptação?",
        en: "Can quantum computers already break encryption?",
      },
      resposta: {
        pt: "Não. Os que existem estão longe de ter a dimensão necessária, e ninguém sabe ao certo quando a terão. O risco de hoje é outro: o tráfego pode ser gravado agora e guardado até lá. Por isso a troca de chaves se resolve primeiro e os certificados depois — uma chave gravada pode ser quebrada mais tarde, um certificado só se falsifica na altura.",
        en: "No. The ones that exist are far from the size required, and nobody knows for certain when they will get there. Today's risk is a different one: traffic can be recorded now and kept until then. That is why the key exchange is dealt with first and certificates later — a recorded key can be broken afterwards, a certificate can only be forged at the time.",
      },
    },
    {
      pergunta: {
        pt: "O meu site não tem nada de secreto. Isto interessa-me?",
        en: "My site has nothing secret on it. Does this matter to me?",
      },
      resposta: {
        pt: "Se o site tem um formulário, uma área de cliente, uma loja ou um painel de administração, tem dados que passam pela ligação: nomes, moradas, palavras-passe, encomendas. São de quem os enviou, e a responsabilidade por eles é de quem os recebe. Para um site só de leitura, sem nada que se envie, pesa menos — mas ligar a troca híbrida não custa nada e não tem contrapartida.",
        en: "If the site has a form, a customer area, a shop or an admin panel, it has data travelling over the connection: names, addresses, passwords, orders. They belong to whoever sent them, and responsibility for them lies with whoever receives them. For a read-only site, with nothing being sent, it weighs less — but turning on the hybrid exchange costs nothing and has no downside.",
      },
    },
    {
      pergunta: { pt: "Tenho de mexer no site?", en: "Do I have to change the site?" },
      resposta: {
        pt: "Quase nunca. A ligação segura é feita pelo servidor, ou pela rede que está à frente dele, antes de o site entrar em cena. Resolve-se com um pedido ao alojamento, com uma atualização do servidor ou pondo o site atrás de um CDN. O conteúdo, o desenho e o endereço ficam como estão.",
        en: "Almost never. The secure connection is made by the server, or by the network in front of it, before the site comes into play. It is fixed with a request to the host, a server update, or by putting the site behind a CDN. Content, design and address stay as they are.",
      },
    },
    {
      pergunta: { pt: "O que muda a 15 de março de 2027?", en: "What changes on 15 March 2027?" },
      resposta: {
        pt: "Duas coisas, no mesmo dia. A que pode deitar um site abaixo: o Chrome deixa de aceitar certificados cuja cadeia tenha uma autoridade de certificação, raiz ou intermédia, com chave ECDSA P-256. A chave do próprio site não conta, e a regra apanha também os certificados emitidos antes — quem ainda tiver um nesse dia passa a mostrar um erro de certificado no Chrome. O Chrome anunciou-o em dezembro de 2026, como passo para algoritmos mais fortes a caminho do pós-quântico, e avisou que pode antecipar a data. A Google Trust Services, uma das autoridades com mais certificados nestas condições, avisou por sua vez que revoga as suas intermédias P-256 até esse dia, e pode ser antes. Na altura eram cerca de um quarto dos certificados em uso, quase todos a caducar antes do dia: a maior parte resolve-se na renovação, desde que a autoridade já tenha mudado de cadeia. A outra: o prazo máximo de um certificado novo desce de 200 para 100 dias. O teste vê as duas — a cadeia em «Certificado e cadeia», o prazo em «Renovação do certificado».",
        en: "Two things, on the same day. The one that can take a site down: Chrome stops accepting certificates whose chain includes a certificate authority, root or intermediate, with an ECDSA P-256 key. The site's own key does not count, and the rule also catches certificates issued earlier — anyone still using one that day starts showing a certificate error in Chrome. Chrome announced it in December 2026, as a step towards stronger algorithms on the way to post-quantum, and warned it may bring the date forward. Google Trust Services, one of the authorities with the most certificates in this position, said in turn that it will revoke its P-256 intermediates on or before that day. At the time that was about a quarter of the certificates in use, nearly all due to expire before the day: most are sorted at renewal, as long as the authority has moved to another chain by then. The other: the maximum lifetime of a new certificate drops from 200 to 100 days. The test looks at both — the chain under “Certificate and chain”, the lifetime under “Certificate renewal”.",
      },
    },
    {
      pergunta: { pt: "A cadeia é a mesma para toda a gente?", en: "Is the chain the same for everyone?" },
      resposta: {
        pt: "Nem sempre. Um servidor pode ter mais de uma cadeia de certificados e escolher qual entrega conforme quem se liga: a um browser atual dá uma, a um programa mais antigo dá outra, mais compatível. Alguns dos maiores sites do mundo fazem-no. Por isso o teste liga-se de quatro maneiras — a apresentar-se exatamente como o Chrome se apresenta, como um cliente atual, a pedir só assinaturas ECDSA e como um cliente antigo — e avisa se alguma das cadeias que recebe tiver uma autoridade com chave ECDSA P-256. O certificado que se mostra é o que foi entregue à ligação feita como o Chrome, sempre que ela chega ao fim; as cadeias diferentes aparecem todas em «Ver o que foi lido». Ainda assim, não é o mesmo que abrir o site no seu Chrome: há servidores que escolhem por região, e isso de fora não se imita.",
        en: "Not always. A server can hold more than one certificate chain and choose which one to hand out depending on who connects: a current browser gets one, an older program gets another, more compatible one. Some of the largest sites in the world do this. So the test connects in four ways — introducing itself exactly as Chrome does, as a current client, asking for ECDSA signatures only, and as an old client — and warns if any chain it receives has an authority with an ECDSA P-256 key. The certificate shown is the one handed to the Chrome-like connection, whenever it completes; the chains that differ are all listed under “See what was read”. Even so, it is not the same as opening the site in your own Chrome: some servers choose by region, and that cannot be imitated from outside.",
      },
    },
    {
      pergunta: { pt: "Porque é que ninguém tem 100?", en: "Why does nobody score 100?" },
      resposta: {
        pt: "Porque os últimos cinco pontos são de certificados com assinatura pós-quântica, e nenhuma autoridade de certificação os emite ainda para a web. Quando emitirem, um site com renovação automática recebe o seu na renovação seguinte. Até lá, 95 é ter tudo o que há para ter.",
        en: "Because the last five points belong to certificates with a post-quantum signature, and no certificate authority issues them for the web yet. When they do, a site with automatic renewal gets one at its next renewal. Until then, 95 means having everything there is to have.",
      },
    },
    {
      pergunta: { pt: "O que é que o teste faz ao meu site?", en: "What does the test do to my site?" },
      resposta: {
        pt: "Abre algumas ligações curtas ao servidor, como um browser faria, e lê como ele responde: que versões aceita, que troca de chaves propõe, que certificado apresenta. Não entra no site, não envia nada e não instala nada. É o mesmo que qualquer visitante vê ao chegar.",
        en: "It opens a few short connections to the server, as a browser would, and reads how it answers: which versions it accepts, which key exchange it offers, which certificate it presents. It does not log in, send anything or install anything. It is what any visitor sees on arrival.",
      },
    },
  ],

  fecho: {
    titulo: {
      pt: "Um site seguro não é uma coisa que se faz uma vez.",
      en: "A secure site is not something you do once.",
    },
    texto: {
      pt: "O pós-quântico é a regra desta década; daqui a dois anos é outra. O JellyCARE trata do que muda sem ninguém ter de pedir: checkup de segurança diário, atualizações, cópias de segurança e um relatório todos os meses.",
      en: "Post-quantum is this decade's rule; two years from now there will be another. JellyCARE handles what changes without anyone having to ask: a daily security checkup, updates, backups and a report every month.",
    },
    cta: { pt: "Conhecer o JellyCARE", en: "Meet JellyCARE" },
  },
} as const;

/**
 * O mesmo conteúdo, numa língua só.
 *
 * O teste corre no browser, e para lá vai só a língua de quem lê: mandar as
 * duas era dobrar o peso do que a página descarrega para escolher metade.
 */
type NaLingua<T> = T extends Localized
  ? string
  : T extends readonly (infer U)[]
    ? NaLingua<U>[]
    : T extends object
      ? { -readonly [K in keyof T]: NaLingua<T[K]> }
      : T;

export function naLingua<T>(valor: T, locale: Locale): NaLingua<T> {
  if (Array.isArray(valor)) return valor.map((item) => naLingua(item, locale)) as NaLingua<T>;
  if (valor && typeof valor === "object") {
    const objeto = valor as Record<string, unknown>;
    const chaves = Object.keys(objeto);
    if (chaves.length === 2 && typeof objeto.pt === "string" && typeof objeto.en === "string") {
      return objeto[locale] as NaLingua<T>;
    }
    return Object.fromEntries(chaves.map((chave) => [chave, naLingua(objeto[chave], locale)])) as NaLingua<T>;
  }
  return valor as NaLingua<T>;
}

export type CopyDoTeste = NaLingua<Pick<typeof posQuantico, "eyebrow" | "titulo" | "claim" | "formulario" | "contagem" | "resultado">>;
