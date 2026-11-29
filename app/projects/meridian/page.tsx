import type { Metadata } from "next";

export const metadata: Metadata = { title: "Arbor", robots: { index: false } };

/** Old address: the Arbor case study moved to /arbor/. */
export default function MovedToArbor() {
  return (
    <>
      <meta httpEquiv="refresh" content="0; url=/arbor/" />
      <p className="p-8">
        This page has moved to <a className="link" href="/arbor/">/arbor/</a>.
      </p>
    </>
  );
}
