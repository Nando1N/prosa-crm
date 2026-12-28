import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { Abertura } from "@/componentes/abertura";
import { CorDaBarra } from "@/componentes/cor-da-barra";
import { SemConexao } from "@/componentes/sem-conexao";
import "./globals.css";

// Baixadas no build e servidas pelo próprio site: nada é pedido ao Google no navegador.
const titulo = Manrope({ subsets: ["latin"], weight: ["700", "800"], variable: "--fonte-titulo", display: "swap" });
const texto = Inter({ subsets: ["latin"], variable: "--fonte-texto", display: "swap" });

export const metadata: Metadata = {
  title: "Prosa · o CRM que entende suas conversas",
  description: "Você conversa no WhatsApp, o Prosa organiza e diz o próximo passo. Dados fictícios.",
  applicationName: "prosa.",
  icons: { icon: "/brand/icons/favicon.svg?v=2", apple: "/brand/icons/apple-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  viewportFit: "cover",
};

/** Antes de pintar: aplica o tema e o menu escolhidos e mostra a abertura só na primeira tela da sessão. */
const AO_ABRIR = `try{var h=document.documentElement,t=localStorage.getItem("tema");if(t==="claro"||t==="escuro")h.dataset.tema=t;var m=localStorage.getItem("menu"),l=+localStorage.getItem("menu-largura");if(m==="recolhido"||m==="solto")h.dataset.menu=m;if(l>=216&&l<=360)h.style.setProperty("--menu-largura",l+"px");if(!sessionStorage.getItem("abriu")){sessionStorage.setItem("abriu","1");h.dataset.abertura=""}}catch(e){}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: AO_ABRIR }} />
      </head>
      {/* Extensões do navegador às vezes põem atributos no body antes do React; isso não é erro do app. */}
      <body suppressHydrationWarning>
        <CorDaBarra />
        <Abertura />
        {children}
        <SemConexao />
      </body>
    </html>
  );
}
