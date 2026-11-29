import Link from "next/link";
import { Page } from "@/components/Layout";

export default function NotFound() {
  return (
    <Page>
      <div className="py-32">
        <div className="font-mono text-sm text-faint">404</div>
        <h1 className="mt-3 font-serif text-4xl">This page doesn&apos;t exist.</h1>
        <Link href="/" className="link mt-6 inline-block">Back to the homepage</Link>
      </div>
    </Page>
  );
}
