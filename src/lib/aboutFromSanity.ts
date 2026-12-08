import { stripExpansionKeywordPrefix } from '@/lib/aboutExpansionNormalize'
import type { PortableTextBlock } from '@portabletext/types'
import type { SanityAboutPage } from '@/sanity/types'
import { aboutLogos, type AboutToken } from '@/lib/content'
import type { AccessScope } from '@/lib/access'
import {
  aboutFileHref,
  aboutLinkLocked,
  lockedLinkFor,
} from '@/lib/protectedFiles'

export interface AboutLink {
  label: string
  href: string
  passwordProtected?: boolean
  /** CV / Resume: own password when Studio's "CV password" / "Resume password" is set. */
  access?: AccessScope
}


export interface AboutContentData {
  headline: string
  intro: AboutToken[][]
  paragraphs: AboutToken[][]
  expansions: Record<string, AboutToken[]>
  links: AboutLink[]
}

interface Child {
  _type?: string
  _key?: string
  text?: string
  marks?: string[]
  words?: string[]
  name?: string
  src?: string
  alt?: string
}

interface MarkDef {
  _key?: string
  _type?: string
  href?: string
  kind?: string
}

const LOGO_NAMES = new Set(Object.keys(aboutLogos))

function childToToken(child: Child, markDefs: MarkDef[]): AboutToken | null {
  if (child._type === 'aboutTyper')
    return child.words?.length ? { t: 'typer', words: child.words } : null

  if (child._type === 'aboutLogo')
    return child.name && LOGO_NAMES.has(child.name)
      ? { t: 'logo', name: child.name as keyof typeof aboutLogos }
      : null

  if (child._type === 'aboutPhoto')
    return child.src ? { t: 'photo', src: child.src, alt: child.alt ?? '' } : null

  const text = child.text
  if (!text) return null

  const mark = (child.marks ?? [])
    .map(k => markDefs.find(d => d._key === k))
    .find(Boolean)

  if (mark?._type === 'pill') return { t: 'key', text, tone: 'gray' }
  if (mark?._type === 'redKey') {
    // "Web page (new tab)": e.g. "free monthly" → Fas's cal.com booking (Nov 24).
    if (mark.kind === 'url') {
      const href = mark.href?.trim()
      return href ? { t: 'key', text, popup: 'url', href } : { t: 'text', text }
    }
    const kind = mark.kind === 'contact' ? 'contact' : 'testimonials'
    return { t: 'key', text, popup: kind }
  }
  if (mark?._type === 'link' && mark.href)
    return { t: 'link', text, href: mark.href }

  return { t: 'text', text }
}

function blocksToParagraphs(blocks?: PortableTextBlock[]): AboutToken[][] {
  if (!blocks?.length) return []
  const paras: AboutToken[][] = []
  for (const block of blocks) {
    if (block._type !== 'block') continue
    const markDefs = (block.markDefs ?? []) as MarkDef[]
    const tokens = ((block.children ?? []) as Child[])
      .map(c => childToToken(c, markDefs))
      .filter((t): t is AboutToken => t !== null)
    if (tokens.length) paras.push(tokens)
  }
  return paras
}

function blocksToTokens(blocks?: PortableTextBlock[]): AboutToken[] {
  return blocksToParagraphs(blocks).flat()
}

const empty: AboutContentData = {
  headline: '',
  intro: [],
  paragraphs: [],
  expansions: {},
  links: [],
}

/** Sanity About page only — no in-code seed fallback. */
export function aboutFromSanity(
  data: SanityAboutPage | null | undefined,
): AboutContentData {
  if (!data) return empty

  const headline = data.headline?.trim() ?? ''
  const intro = blocksToParagraphs(data.intro)
  const paragraphs = blocksToParagraphs(data.bio)

  const expansions: Record<string, AboutToken[]> = {}
  for (const e of data.expansions ?? []) {
    if (!e.keyword) continue
    const body = stripExpansionKeywordPrefix(
      e.keyword,
      blocksToTokens(e.body),
    )
    if (body.length) expansions[e.keyword] = body
  }

  const links: AboutLink[] = []
  for (const l of data.links ?? []) {
    if (!l.label) continue
    const locked = aboutLinkLocked(l.label, l.passwordProtected)
    const lockedLink = lockedLinkFor(l.label)
    const fileId = lockedLink ?? l._key ?? ''
    let href: string
    if (locked || (l.hasPdf && !l.pdfUrl)) {
      // D3 (Dec 7): a locked link's real address (PDF or Studio URL) stays on
      // the server; /api/file/about/<cv|resume|_key> checks the unlock cookie
      // and serves it. An unset switch on a non-CV link with a PDF lands here
      // too (the query only sends the PDF address when the switch is off) —
      // the route sees it isn't locked and redirects straight to the file.
      href = (l.hasPdf || l.href?.trim()) && fileId ? aboutFileHref(fileId) : ''
    } else {
      href = (l.pdfUrl || l.href || '').trim()
      if (
        !/^[a-z][a-z0-9+.-]*:/i.test(href) &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(href)
      ) {
        href = `mailto:${href}`
      }
    }
    if (!href) continue
    links.push({
      label: l.label,
      href,
      passwordProtected: locked,
      access: lockedLink
        ? {
            link: lockedLink,
            own: Boolean(
              lockedLink === 'cv'
                ? data.cvHasOwnPassword
                : data.resumeHasOwnPassword,
            ),
          }
        : undefined,
    })
  }

  return { headline, intro, paragraphs, expansions, links }
}
