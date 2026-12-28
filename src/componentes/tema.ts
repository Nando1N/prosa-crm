export type Tema = "auto" | "claro" | "escuro";

/** O tema aplicado mora no <html>; o script do layout o põe lá antes de pintar. */
export const lerTema = (): Tema => (document.documentElement.dataset.tema as Tema | undefined) ?? "auto";

/** Avisa quando o tema muda: no Perfil ou no próprio aparelho. */
export function observarTema(avisar: () => void) {
  const olheiro = new MutationObserver(avisar);
  olheiro.observe(document.documentElement, { attributeFilter: ["data-tema"] });
  const aparelho = matchMedia("(prefers-color-scheme: dark)");
  aparelho.addEventListener("change", avisar);
  return () => {
    olheiro.disconnect();
    aparelho.removeEventListener("change", avisar);
  };
}

/** O que está valendo agora, contando a escolha do aparelho. */
export const estaEscuro = () => lerTema() === "escuro" || (lerTema() === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);

/** Troca o tema neste aparelho e guarda a escolha. */
export function mudarTema(tema: Tema) {
  if (tema === "auto") delete document.documentElement.dataset.tema;
  else document.documentElement.dataset.tema = tema;
  try {
    if (tema === "auto") localStorage.removeItem("tema");
    else localStorage.setItem("tema", tema);
  } catch {
    // Navegador sem armazenamento: vale até fechar a página.
  }
}
