import type { Metadata } from "next";
import NextNotFound from "next/dist/client/components/builtin/not-found";

// 404 page: Next's own "404 | This page could not be found." screen, as
// before, with its own title instead of the site title (sheet PAGE TRACKER
// audit row 150). No canonical: it isn't a page (Next adds noindex itself).
// `metadata` sets the title in the served HTML (search engines, link
// previews); the <title> below is what the browser tab shows, because Next's
// screen brings its own "404: This page could not be found." title and the
// browser shows the first <title> in <head>.

const TITLE = "Page not found — Fas Lebbie, Ph.D.";

export const metadata: Metadata = {
  title: TITLE,
  alternates: null,
};

export default function NotFound() {
  return (
    <>
      <NextNotFound />
      {/* After Next's screen: React puts each body <title> at the top of
          <head>, so the later one ends up first. */}
      <title>{TITLE}</title>
    </>
  );
}
