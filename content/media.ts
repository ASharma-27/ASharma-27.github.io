/**
 * Photos and videos for project galleries. Only add real, original media.
 * Put files in public/images/<project>/ and public/video/<project>/, then list them here.
 * Leave a list empty and the gallery is hidden.
 */
export type Media =
  | { type: "image"; src: string; alt: string; caption: string; date?: string }
  | { type: "video"; src: string; poster?: string; caption: string; date?: string }
  | { type: "youtube"; id: string; caption: string; date?: string };

export const media: Record<string, Media[]> = {
  rocketry: [
    { type: "image", src: "/images/rocketry/rocket-bench.jpg", alt: "Finished model rocket standing on a school lab bench: white nose cone, cardboard body tube, balsa fins", caption: "The finished rocket before launch.", date: "June 2026" },
    { type: "image", src: "/images/rocketry/launch-field-2.jpg", alt: "Open grass field used as the launch site", caption: "Launch site: an open field with a wide clear area for recovery." },
    { type: "image", src: "/images/rocketry/launch-field-3.jpg", alt: "Wide view of the launch field under clear sky", caption: "Preparing for launch." },
    { type: "image", src: "/images/rocketry/launch-field-1.jpg", alt: "Person standing in the launch field", caption: "Recovery." },
    // { type: "image", src: "/images/rocketry/fins.jpg", alt: "Balsa fins after sanding", caption: "Fins sanded thin", date: "2025-xx" },
    // { type: "video", src: "/video/rocketry/launch.mp4", poster: "/images/rocketry/launch-poster.jpg", caption: "Launch", date: "2025-xx" },
  ],
  "engineering-club": [],
  "vedic-sadhana": [],
  biomechanics: [],
};
