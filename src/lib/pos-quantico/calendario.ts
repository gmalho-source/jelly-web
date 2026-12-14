/**
 * O dia em que o Chrome deixa de aceitar certificados cuja cadeia tenha uma
 * autoridade — raiz ou intermédia — com chave ECDSA P-256: 15 de março de
 * 2027, à meia-noite UTC. Anunciado pelo Chrome Root Program a 4 de dezembro
 * de 2026, para o Chrome 164 em diante. A chave do próprio site não conta, e
 * a regra apanha também os certificados emitidos antes.
 *
 * É a data que o topo da página conta e a que a pontuação usa para decidir o
 * que dizer de uma cadeia com uma autoridade dessas. Vive num ficheiro seu,
 * sem mais nada, porque a lê tanto o servidor como o browser.
 *
 * Se o Chrome a antecipar — avisou que pode —, muda-se aqui e nos textos: os
 * veredictos, as frases do certificado, o pedido ao alojamento e a pergunta
 * sobre o dia, em `content/pos-quantico.ts`, dizem «15 de março de 2027» por
 * extenso. A contagem e a conta seguem esta linha sozinhas; as frases não.
 */
export const CHROME_RECUSA_P256 = Date.UTC(2027, 2, 15);
