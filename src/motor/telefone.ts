/**
 * Telefone brasileiro gravado como `+55DDDNÚMERO` e mostrado como `(11) 98765-4321`.
 */

/** Devolve `+55DDDNÚMERO` ou null se não for um telefone brasileiro válido. */
export function normalizarTelefone(texto: string): string | null {
  let digitos = texto.replace(/\D/g, "");
  if (digitos.startsWith("00")) digitos = digitos.slice(2);
  if ((digitos.length === 11 || digitos.length === 12) && digitos.startsWith("0")) digitos = digitos.slice(1); // 0 de longa distância
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) digitos = digitos.slice(2);
  if (digitos.length !== 10 && digitos.length !== 11) return null;
  const ddd = Number(digitos.slice(0, 2));
  if (ddd < 11 || ddd > 99) return null;
  if (digitos.length === 11 && digitos[2] !== "9") return null; // celular começa com 9
  if (digitos.length === 10 && !"2345".includes(digitos[2] ?? "")) return null; // fixo começa com 2 a 5
  return `+55${digitos}`;
}

export function formatarTelefone(normalizado: string): string {
  const local = normalizado.replace(/^\+55/, "");
  const ddd = local.slice(0, 2);
  const numero = local.slice(2);
  const corte = numero.length - 4;
  return `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`;
}

/** RN-21: link que abre a conversa no WhatsApp com a mensagem pronta. */
export function linkWhatsApp(telefone: string, mensagem: string): string | null {
  const normalizado = normalizarTelefone(telefone);
  if (!normalizado) return null;
  const numero = normalizado.slice(1);
  const texto = mensagem.trim();
  return texto ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}` : `https://wa.me/${numero}`;
}
