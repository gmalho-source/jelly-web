/**
 * Do que alguém escreve na caixa ao nome que se vai testar.
 *
 * Quem cola um endereço cola-o como o tem: com `https://`, com caminho, com
 * maiúsculas, com um espaço no fim. Aqui fica só o nome do servidor, em
 * minúsculas — e `null` quando o que sobra não é um domínio público.
 *
 * Não tem nada do Node de propósito: corre no browser, para a caixa recusar o
 * que o servidor ia recusar, e corre no servidor, que não acredita no browser.
 */
export function dominioDe(entrada: string): string | null {
  const texto = entrada.trim().toLowerCase();
  if (!texto || texto.length > 300) return null;

  let nome: string;
  try {
    // O `URL` trata do resto: tira o caminho e a porta, e passa um domínio com
    // acentos para a forma que o DNS conhece (`xn--…`).
    nome = new URL(/^[a-z][a-z0-9+.-]*:\/\//.test(texto) ? texto : `https://${texto}`).hostname;
  } catch {
    return null;
  }
  nome = nome.replace(/\.$/, "");

  // Um endereço IP não é um site: é uma máquina, e testar máquinas à escolha
  // de quem escreve é exactamente o que esta página não pode ser.
  if (nome.includes(":") || nome.includes("[") || /^[\d.]+$/.test(nome)) return null;
  if (nome.length > 253 || !nome.includes(".")) return null;

  const partes = nome.split(".");
  if (!partes.every((parte) => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(parte))) return null;

  // O fim do nome tem de ser uma terminação a sério: letras, ou `xn--…`. E não
  // uma das que só existem dentro de uma rede.
  const fim = partes[partes.length - 1];
  if (!/^([a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(fim)) return null;
  if (["local", "localhost", "internal", "lan", "home", "corp", "test", "invalid", "example", "onion"].includes(fim)) {
    return null;
  }

  return nome;
}
