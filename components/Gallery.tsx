import { media } from "@/content/media";

export function Gallery({ id }: { id: keyof typeof media | string }) {
  const items = media[id] ?? [];
  if (!items.length) return null;
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {items.map((m, i) => (
        <figure key={i}>
          <div className="overflow-hidden rounded-[3px] border border-line bg-panel">
            {m.type === "image" && <img src={m.src} alt={m.alt} loading="lazy" className="w-full h-auto block" />}
            {m.type === "video" && <video src={m.src} poster={m.poster} controls preload="none" className="w-full h-auto block" />}
            {m.type === "youtube" && (
              <iframe
                className="w-full aspect-video"
                src={`https://www.youtube-nocookie.com/embed/${m.id}`}
                title={m.caption}
                loading="lazy"
                allow="encrypted-media; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>
          <figcaption className="mt-2 text-sm text-muted">
            {m.date && <span className="font-mono text-faint mr-2">{m.date}</span>}
            {m.caption}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
