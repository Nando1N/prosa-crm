import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";

// Baixadas no build e servidas pelo próprio site: nada é pedido ao Google no navegador.
const titulo = Manrope({ subsets: ["latin"], weight: ["700", "800"], variable: "--fonte-titulo", display: "swap" });
const texto = Inter({ subsets: ["latin"], variable: "--fonte-texto", display: "swap" });

export const metadata: Metadata = {
  title: "Prosa · o CRM que entende suas conversas",
  description: "Você conversa no WhatsApp, o Prosa organiza e diz o próximo passo. Dados fictícios.",
  applicationName: "prosa.",
  icons: { icon: "/brand/icons/favicon.svg", apple: "/brand/icons/apple-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  // A moldura do app é carbono nos dois temas.
  themeColor: "#0f0f12",
  viewportFit: "cover",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`}>
      {/* Extensões do navegador às vezes põem atributos no body antes do React; isso não é erro do app. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
