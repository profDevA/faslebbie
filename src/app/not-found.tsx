import type { Metadata } from "next";
import { NavPill } from "@/components/InlineToken";
import Nav from "@/components/Nav";

// 404 page (D2 R3, Dec 8): the site's nav + one short line and links back,
// laid out like the placeholder section page (`[section]/page.tsx`) with the
// same components — was Next's own white "404 | This page could not be
// found." screen with no way back. No Figma frame for it. Title as before
// (sheet PAGE TRACKER audit row 150). No canonical: it isn't a page (Next
// adds noindex itself). `metadata` sets the title in the served HTML (search
// engines, link previews); in the browser the layout's site title comes back
// after load, so the <title> below (React puts it first in <head>) keeps the
// tab on "Page not found", as before.

const TITLE = "Page not found — Fas Lebbie, Ph.D.";

export const metadata: Metadata = {
  title: TITLE,
  alternates: null,
};

export default function NotFound() {
  return (
    <>
      <title>{TITLE}</title>
      <Nav dark />
      <main className="mx-auto flex w-full max-w-272 flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <h1 className="font-grotesk text-[32px] font-bold leading-[1.35] tracking-[0.04em] md:text-[40px] lg:text-[48px]">
          Page not found
          <span className="text-accent">.</span>
        </h1>
        <p className="mt-6 font-grotesk text-[16px] font-medium tracking-[0.06em]">
          This page doesn&rsquo;t exist or has moved.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 font-grotesk text-[16px] font-medium">
          <NavPill href="/">Home</NavPill>
          <NavPill href="/work">Work</NavPill>
        </div>
      </main>
    </>
  );
}
