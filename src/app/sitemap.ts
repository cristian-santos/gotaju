import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Fixed public pages. Requests are left out: they are short-lived and hold third-party health data. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/posso-doar", "/impacto", "/privacidade", "/termos"].map((path) => ({
    url: `${SITE}${path}`,
  }));
}
