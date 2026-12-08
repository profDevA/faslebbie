"use client";

import Image from "next/image";
import type { ReactNode, RefObject } from "react";
import { ExternalTextLink } from "@/components/InlineToken";
import BlogArticleBody, { isPortableTextBody } from "@/components/BlogArticleBody";
import BlogArticleFooter from "@/components/BlogArticleFooter";
import type { BlogBlock, BlogInline, BlogPost } from "@/lib/blogs";

function RichText({ parts, text }: { parts?: BlogInline[]; text: string }) {
  if (!parts?.length) return <>{text}</>;
  return (
    <>
      {parts.map((p, i) => {
        if (!p.text) return null;
        let node: ReactNode = p.text;
        if (p.code)
          node = (
            <code className="rounded bg-black/5 px-1 font-mono text-[0.92em]">
              {node}
            </code>
          );
        if (p.sup) node = <sup>{node}</sup>;
        if (p.sub) node = <sub>{node}</sub>;
        if (p.bold) node = <strong className="font-medium">{node}</strong>;
        if (p.italic) node = <em>{node}</em>;
        if (p.underline) node = <span className="underline">{node}</span>;
        if (p.strike) node = <span className="line-through">{node}</span>;
        if (p.highlight)
          node = (
            <mark
              style={{ backgroundColor: p.highlight }}
              className="rounded-sm px-0.5"
            >
              {node}
            </mark>
          );
        if (p.href)
          node = (
            <a
              href={p.href}
              target={p.linkBlank === false ? undefined : "_blank"}
              rel={
                p.linkBlank === false ? undefined : "noopener noreferrer"
              }
              data-cursor="hover"
              className="text-accent underline underline-offset-2"
            >
              {node}
            </a>
          );
        if (p.color) node = <span style={{ color: p.color }}>{node}</span>;
        return <span key={i}>{node}</span>;
      })}
    </>
  );
}

const IMG_WIDTH: Record<string, string> = {
  full: "w-full",
  medium: "w-[85%]",
  small: "w-[60%]",
};

const IMG_ALIGN: Record<string, string> = {
  left: "mr-auto ml-0",
  center: "mx-auto",
  right: "ml-auto mr-0",
};

function ArticleFigure({ block }: { block: BlogBlock }) {
  const w = IMG_WIDTH[block.size ?? "full"];
  const align = IMG_ALIGN[block.align ?? "center"];
  return (
    <figure className={`my-8 ${align} max-w-full`}>
      <Image
        src={block.text}
        alt={block.alt ?? block.caption ?? ""}
        width={1200}
        height={800}
        sizes="(max-width: 768px) 90vw, 440px"
        className={`${w} h-auto`}
      />
      {block.caption ? (
        <figcaption className="mt-2 reckless-prose text-[13px] leading-snug text-black/55">
          {block.caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

function LegacyArticleBody({ blocks }: { blocks: BlogBlock[] }) {
  return (
    <article className="mx-auto w-full max-w-[420px] px-6 py-12 [counter-reset:blog-oli] md:max-w-[488px] lg:max-w-[440px] lg:px-0 lg:py-16">
      {blocks.map((b, i) => {
        if (b.kind === "h2")
          return (
            <h3
              key={i}
              className="mt-10 mb-1 reckless-prose text-[22px] font-bold leading-snug text-black first:mt-0 md:text-[25px] md:leading-[1.2]"
            >
              <RichText parts={b.parts} text={b.text} />
            </h3>
          );
        if (b.kind === "h3")
          return (
            <p
              key={i}
              className="mt-7 reckless-prose text-[17px] font-normal italic leading-snug text-black/70 md:text-[19px]"
            >
              <RichText parts={b.parts} text={b.text} />
            </p>
          );
        if (b.kind === "h4")
          return (
            <p
              key={i}
              className="mt-6 reckless-prose text-[17px] font-bold leading-snug text-black/85 md:text-[19px]"
            >
              <RichText parts={b.parts} text={b.text} />
            </p>
          );
        if (b.kind === "lead")
          return (
            <p
              key={i}
              className="mt-4 reckless-prose text-[19px] leading-[1.5] text-black/90 md:text-[22px] md:leading-[1.35]"
            >
              <RichText parts={b.parts} text={b.text} />
            </p>
          );
        if (b.kind === "center")
          return (
            <p
              key={i}
              className="mt-4 text-center reckless-prose text-[17px] leading-[1.6] text-black/80 md:text-[19px]"
            >
              <RichText parts={b.parts} text={b.text} />
            </p>
          );
        if (b.kind === "right")
          return (
            <p
              key={i}
              className="mt-4 text-right reckless-prose text-[17px] leading-[1.6] text-black/80 md:text-[19px]"
            >
              <RichText parts={b.parts} text={b.text} />
            </p>
          );
        if (b.kind === "small")
          return (
            <p
              key={i}
              className="mt-3 reckless-prose text-[13px] leading-[1.65] text-black/65"
            >
              <RichText parts={b.parts} text={b.text} />
            </p>
          );
        if (b.kind === "li")
          return (
            <p
              key={i}
              className="relative mt-2 pl-5 reckless-prose text-[15px] leading-[1.7] text-black/80 before:absolute before:left-1 before:content-['•']"
            >
              <RichText parts={b.parts} text={b.text} />
            </p>
          );
        if (b.kind === "oli")
          return (
            <p
              key={i}
              className="relative mt-2 pl-6 reckless-prose text-[15px] leading-[1.7] text-black/80 [counter-increment:blog-oli] before:absolute before:left-0 before:w-5 before:text-right before:content-[counter(blog-oli)'.']"
            >
              <RichText parts={b.parts} text={b.text} />
            </p>
          );
        if (b.kind === "quote")
          return (
            <blockquote
              key={i}
              className="mt-6 border-l-2 border-black/20 pl-4 reckless-prose text-[15px] italic leading-[1.7] text-black/70"
            >
              <RichText parts={b.parts} text={b.text} />
            </blockquote>
          );
        if (b.kind === "hr")
          return b.divider === "space" ? (
            <div key={i} className="my-10" aria-hidden />
          ) : (
            <hr key={i} className="my-10 border-black/15" />
          );
        if (b.kind === "img") return <ArticleFigure key={i} block={b} />;
        return (
          <p
            key={i}
            className="mt-4 reckless-prose text-[17px] leading-[1.6] text-black/80 md:text-[19px]"
          >
            <RichText parts={b.parts} text={b.text} />
          </p>
        );
      })}
    </article>
  );
}

/** Shared blog article chrome — popup shell or full page route. */
export default function BlogArticleLayout({
  post,
  shareUrl,
  defaultAuthorAvatar = "/portrait-master.png",
  className = "grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-2 lg:overflow-hidden",
  rightScrollRef,
}: {
  post: BlogPost;
  shareUrl: string;
  defaultAuthorAvatar?: string;
  className?: string;
  /** Modal: reset scroll on the right column when paging posts. */
  rightScrollRef?: RefObject<HTMLDivElement | null>;
}) {
  const hasBody = Boolean(post.body?.length);

  return (
    <div className={className}>
      <div
        className="relative order-2 min-h-[240px] sm:min-h-[280px] lg:order-1 lg:h-full lg:min-h-0 lg:self-stretch lg:overflow-hidden"
        style={{ backgroundColor: post.coverBg }}
      >
        {post.cover && (
          <Image
            src={post.cover}
            alt={post.title}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        )}
      </div>

      <div
        ref={rightScrollRef}
        className="contents lg:order-2 lg:flex lg:min-h-0 lg:flex-col lg:overflow-y-auto lg:bg-close"
      >
        {/* Desktop text widths follow Ade's BLOG Figma (pPaaz2hCLREu8tFaiO9oJ7
            683:17, 1440w): title 656 wide, description 415 wide in the 720
            column — so the title wraps to two lines and the description stays
            within two (Israel, "Blog header fixes" PDF, Nov 12). The side
            padding is 16px rather than Figma's 32 because the page and column
            scrollbars eat ~32px of the column on Windows; the max-widths keep
            the text at the Figma widths. Desktop type is Figma + 2px on all
            three lines — kicker 16, title 48, description 16 (Fas, Nov 18
            evening: "too tiny… increase this two pixels… so it maintains the
            hierarchy… apply it to all the blogs"). Mobile unchanged.
            Since Dec 1 the two boxes are wider for the +2 px type, title
            656 → 685 (≈ the column on a Mac; the column caps it at ~666 on
            Windows) and description 415 → 475, so the lines run across the
            column as before the +2 px (Fas, New Thoughts row 12: "extending
            the text across the section rather [than] cut to the next line";
            Israel's 2-line description rule, Nov 12). */}
        <div
          className="order-1 flex shrink-0 flex-col items-center justify-center gap-5 px-7 py-12 text-center max-lg:min-h-[min(62svh,calc(100dvh-var(--blog-mobile-chrome,0rem)-var(--blog-cover-peek,24svh)))] lg:order-none lg:min-h-full lg:px-4 lg:py-14"
          style={{ backgroundColor: post.panelBg, color: post.panelText }}
        >
          <p className="reckless-prose text-[12px] uppercase tracking-[0.14em] opacity-80 lg:text-[16px]">
            {post.kicker}
          </p>
          <h1 className="reckless-prose text-[34px] font-normal leading-[1.08] lg:max-w-[685px] lg:text-[48px]">
            {post.title}
          </h1>
          <p className="mx-auto max-w-[34ch] reckless-prose text-[13px] leading-[1.6] opacity-80 lg:max-w-[475px] lg:text-[16px]">
            {post.description}
          </p>
        </div>

        <div className="order-3 bg-close lg:order-none">
          {hasBody && isPortableTextBody(post.body) ? (
            <BlogArticleBody value={post.body} />
          ) : hasBody ? (
            <LegacyArticleBody blocks={post.body as BlogBlock[]} />
          ) : null}

          {hasBody && shareUrl ? (
            <BlogArticleFooter
              publishedAt={post.publishedAt}
              authorName={post.authorName ?? "Fas Lebbie"}
              authorAvatar={post.authorAvatar ?? defaultAuthorAvatar}
              shareUrl={shareUrl}
            />
          ) : null}

          {!hasBody && post.url ? (
            <div className="pb-12 text-center">
              <ExternalTextLink
                href={post.url}
                className="reckless-prose text-[14px] font-normal"
              >
                Read on faslebbie.com
              </ExternalTextLink>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
