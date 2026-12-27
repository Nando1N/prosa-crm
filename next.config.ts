import type { NextConfig } from "next";

const CABECALHOS = {
  // Ninguém coloca o sistema dentro de outra página para roubar clique ou formulário.
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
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
