import Script from "next/script";

// Google Analytics (GA4) via the Google tag. Fas asked for visitor analytics on
// the Nov 29 call (docs/meetings/2026-11-29-actions.md item 1); Xian created the
// web stream Nov 30 in GA property "Fas Lebbie › faslebbie.com". Public ID, not
// a secret. Enhanced measurement (incl. browser-history page changes) counts
// client-side navigations, so nothing else is needed per route.
const GOOGLE_TAG_ID = "GTM-5RVX2QH6";

// Only the production site sends data: not localhost, not the Vercel preview,
// not any other host.
const GOOGLE_TAG_HOSTS = ["faslebbie.com", "www.faslebbie.com"];

// Google's "Install manually" snippet, run only on the hosts above and never
// in Sanity Studio (/studio…). The checks run in the browser, so the same
// build behaves correctly on every host.
const GOOGLE_TAG_CODE = `(function () {
  var hosts = ${JSON.stringify(GOOGLE_TAG_HOSTS)};
  if (hosts.indexOf(location.hostname) === -1) return;
  var path = location.pathname;
  if (path === "/studio" || path.indexOf("/studio/") === 0) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}";
  document.head.appendChild(s);
})();`;

/** In the root layout; Next runs it once per page load (afterInteractive is
 *  the strategy the Next docs recommend for tag managers and analytics). */
export default function GoogleTag() {
  return (
    <Script id="google-tag" strategy="afterInteractive">
      {GOOGLE_TAG_CODE}
    </Script>
  );
}
