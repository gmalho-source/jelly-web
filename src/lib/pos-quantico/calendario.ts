/**
 * O dia em que o Chrome deixa de aceitar certificados cuja cadeia tenha uma
 * autoridade — raiz ou intermédia — com chave ECDSA P-256: 15 de março de
 * 2027, à meia-noite UTC. Anunciado pelo Chrome Root Program a 4 de dezembro
 * de 2026, para o Chrome 164 em diante. A chave do próprio site não conta, e
 * a regra apanha também os certificados emitidos antes.
 *
 * É a data que o topo da página conta e a que a pontuação usa para decidir o
 * que dizer de uma cadeia com uma autoridade dessas. Vive num sítio só, sem
 * mais nada, porque a lê tanto o servidor como o browser.
 *
 * Se o Chrome a antecipar — avisou que pode —, muda-se aqui.
 */
export const CHROME_RECUSA_P256 = Date.UTC(2027, 2, 15);
