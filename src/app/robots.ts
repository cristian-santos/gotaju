import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Personal and technical areas do not need to show up in search engines.
      disallow: ["/perfil", "/boas-vindas", "/entrar", "/auth/", "/api/", "/descadastrar", "/pedidos/novo"],
    },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
