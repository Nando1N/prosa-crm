import type { NextConfig } from "next";

const DEV = process.env.NODE_ENV !== "production";

/**
 * Só carrega script, estilo, imagem e conexão do próprio site e do Supabase. O Next põe
 * scripts inline na página, por isso o 'unsafe-inline'; script de outro domínio não roda.
 * Em desenvolvimento o Next precisa de eval para recarregar a tela.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${DEV ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co${DEV ? " ws://localhost:*" : ""}`,
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  // Ninguém coloca o sistema dentro de outra página para roubar clique ou formulário.
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
].join("; ");

const CABECALHOS = {
  "Content-Security-Policy": CSP,
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  // O microfone fica liberado só para o próprio site: o áudio da conversa (RN-22) usa.
  "Permissions-Policy": "camera=(), microphone=(self), geolocation=()",
};

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  experimental: {
    // O áudio de até 2 minutos (RN-22) passa do 1 MB padrão. A Vercel aceita até 4,5 MB por pedido.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  headers: async () => [
    { source: "/:caminho*", headers: Object.entries(CABECALHOS).map(([key, value]) => ({ key, value })) },
  ],
};

export default nextConfig;
