import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

const PATHS = ["", "/features", "/templates", "/pricing", "/about", "/contact", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({ url: `${env.appUrl}${path}` }));
}
