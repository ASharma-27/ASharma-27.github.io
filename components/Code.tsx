import fs from "node:fs";
import path from "node:path";
import { codeToHtml } from "shiki";
import { site } from "@/content/site";

/**
 * A syntax-highlighted excerpt of a real source file in this repository,
 * rendered at build time. The excerpt is the code between two marker comments:
 *
 *   # region: name        (or  // region: name)
 *   ...
 *   # endregion: name     (or  // endregion: name)
 *
 * so what the page shows is always the code that actually runs.
 */
export async function Code({ file, region, caption }: { file: string; region: string; caption?: React.ReactNode }) {
  const src = fs.readFileSync(path.join(process.cwd(), file), "utf8").split("\n");
  const start = src.findIndex((l) => new RegExp(`(#|//)\\s*region: ${region}\\s*$`).test(l.trim()));
  const end = src.findIndex((l, i) => i > start && new RegExp(`(#|//)\\s*endregion: ${region}\\s*$`).test(l.trim()));
  if (start < 0 || end < 0) throw new Error(`Code region "${region}" not found in ${file}`);
  const lines = src.slice(start + 1, end);
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
  const code = lines.map((l) => l.slice(indent)).join("\n").replace(/\s+$/, "");
  const lang = file.endsWith(".py") ? "python" : "typescript";
  const html = await codeToHtml(code, {
    lang,
    themes: { light: "github-light", dark: "github-dark-dimmed" },
    defaultColor: false,
  });
  const url = `${site.links.github}/ASharma-27.github.io/blob/main/${file}#L${start + 2}-L${end}`;
  return (
    <figure className="my-8 max-w-[860px]">
      <div className="code-block rounded-[3px] border border-line bg-panel overflow-x-auto text-[0.8rem] leading-[1.6]" dangerouslySetInnerHTML={{ __html: html }} />
      <figcaption className="mt-2 flex flex-wrap justify-between gap-x-6 gap-y-1 text-[0.78rem] text-faint">
        <span>{caption}</span>
        <a href={url} className="font-mono hover:text-fg" rel="noopener">
          {file}
        </a>
      </figcaption>
    </figure>
  );
}
