import type { Metadata, Viewport } from "next";
import { Geist, Inter } from "next/font/google";
import "./globals.css";

// Baixadas no build e servidas pelo próprio site: nada é pedido ao Google no navegador.
const titulo = Geist({ subsets: ["latin"], variable: "--fonte-titulo", display: "swap" });
const texto = Inter({ subsets: ["latin"], variable: "--fonte-texto", display: "swap" });

export const metadata: Metadata = {
  title: "Prosa · o CRM que entende suas conversas",
  description: "Você conversa no WhatsApp, o Prosa organiza e diz o próximo passo. Dados fictícios.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f2f8" },
    { media: "(prefers-color-scheme: dark)", color: "#11131b" },
  ],
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`}>
      {/* Extensões do navegador às vezes põem atributos no body antes do React; isso não é erro do app. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
