import type { MetadataRoute } from "next";
import fs from "node:fs";
import path from "node:path";
import { site } from "@/content/site";

export const dynamic = "force-static";

/** Routes kept out of search (they are noindex redirects or stubs). */
const EXCLUDE = new Set(["/projects/meridian/"]);

/** Every page.tsx under app/ becomes one sitemap entry, so new pages are picked up automatically. */
function routes(dir = path.join(process.cwd(), "app"), base = ""): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory() && !e.name.startsWith("_") && !e.name.startsWith("(") && !e.name.startsWith("[")) {
      out.push(...routes(path.join(dir, e.name), `${base}/${e.name}`));
    } else if (e.name === "page.tsx") {
      out.push(`${base}/`);
    }
  }
  return out;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return routes()
    .filter((r) => !EXCLUDE.has(r))
    .sort()
    .map((r) => ({
      url: `${site.url}${r}`,
      lastModified: now,
      priority: r === "/" ? 1 : r.split("/").length <= 3 ? 0.8 : 0.6,
    }));
}
