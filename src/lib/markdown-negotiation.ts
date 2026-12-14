/**
 * src/lib/markdown-negotiation.ts
 *
 * Content negotiation for "Markdown for Agents".
 *
 * A request for one of MARKDOWN_PAGES whose `Accept` header asks for
 * `text/markdown` is rewritten (next.config.ts, beforeFiles) to the internal
 * route handler at /md/<path>, which returns a Markdown rendering of the page.
 * Every other request, including all browser requests, gets the HTML page.
 *
 * This module is imported by next.config.ts, so it must stay free of
 * `@/` path aliases and heavy dependencies.
 *
 * Spec: https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/
 */

/** Page paths that have a Markdown representation. */
export const MARKDOWN_PAGES = [
  "/",
  "/resume",
  "/portfolio",
  "/security",
  "/tools",
  "/journey",
] as const;

export type MarkdownPage = (typeof MARKDOWN_PAGES)[number];

/** Internal route prefix that serves the Markdown representations. */
export const MARKDOWN_ROUTE_PREFIX = "/md";

/**
 * Regex for the `Accept` header value, used in a rewrite `has` condition.
 *
 * Matches when `text/markdown` appears in the header, unless it is explicitly
 * refused with `q=0`. It is written to give the same answer whether the router
 * anchors it (Next.js wraps it in `^…$`) or not (OpenNext calls `.test()`).
 */
export const ACCEPT_MARKDOWN_PATTERN =
  "^(?!.*text/markdown\\s*;\\s*q=0(?:\\.0*)?\\s*(?:,|$)).*text/markdown.*";

const ACCEPT_MARKDOWN_RE = new RegExp(ACCEPT_MARKDOWN_PATTERN);

/**
 * Vary header for the pages in MARKDOWN_PAGES, so caches keep the HTML and
 * Markdown responses apart.
 *
 * On Workers, OpenNext lets next.config.ts headers override the response's
 * own, so this must repeat the Vary list Next.js sets on App Router pages
 * (its RSC request headers) and add Accept. A unit test checks the list
 * against Next.js's constants so an upgrade that changes it fails loudly.
 * (`next start` keeps its own Vary and drops this one; that only affects
 * local runs.)
 */
export const NEXT_PAGE_VARY = [
  "rsc",
  "next-router-state-tree",
  "next-router-prefetch",
  "next-router-segment-prefetch",
] as const;
export const PAGE_VARY_HEADER = [...NEXT_PAGE_VARY, "Accept"].join(", ");

/** True when the `Accept` header value asks for Markdown. */
export function acceptsMarkdown(accept: string | null | undefined): boolean {
  // No case folding: this must agree exactly with the rewrite condition.
  return !!accept && ACCEPT_MARKDOWN_RE.test(accept);
}

/**
 * Maps a page path to its internal Markdown route,
 * e.g. "/" → "/md" and "/resume" → "/md/resume".
 */
export function markdownRouteFor(page: MarkdownPage): string {
  return page === "/" ? MARKDOWN_ROUTE_PREFIX : `${MARKDOWN_ROUTE_PREFIX}${page}`;
}
