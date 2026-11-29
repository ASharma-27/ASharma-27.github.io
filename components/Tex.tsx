import katex from "katex";

/** Server-rendered KaTeX. Use <Tex>{"..."}</Tex> inline or <Tex block>{"..."}</Tex> for display maths. */
export function Tex({ children, block = false }: { children: string; block?: boolean }) {
  const html = katex.renderToString(children, { displayMode: block, throwOnError: true, strict: "ignore" });
  return block ? (
    <div className="my-6" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  );
}
