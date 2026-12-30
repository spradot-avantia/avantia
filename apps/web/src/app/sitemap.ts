import type { MetadataRoute } from "next";
import { SITE_URL } from "../lib/seo";
import { ARTICULOS } from "../lib/blog/articulos";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/contacto`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/javiera`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/samuel`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/blog`, changeFrequency: "weekly", priority: 0.7 },
    ...ARTICULOS.map((a) => ({ url: `${SITE_URL}/blog/${a.slug}`, lastModified: a.fecha, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
