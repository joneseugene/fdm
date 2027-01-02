import type { MetadataRoute } from "next";

import { serverEnv } from "@/server/env";

/** The landing page (its sections are anchors on it) and the past services archive. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: new URL("/", serverEnv.APP_URL).toString(), changeFrequency: "weekly", priority: 1 },
    { url: new URL("/past-services", serverEnv.APP_URL).toString(), changeFrequency: "weekly", priority: 0.7 },
  ];
}
