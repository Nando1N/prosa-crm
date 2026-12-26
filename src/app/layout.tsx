import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prosa · o CRM que se preenche sozinho",
  description: "Cole a conversa do WhatsApp e o funil se atualiza. Dados fictícios.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      {/* Extensões do navegador às vezes põem atributos no body antes do React; isso não é erro do app. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
