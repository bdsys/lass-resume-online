import { describe, it, expect } from "vitest";
import {
  NEXT_ROUTER_PREFETCH_HEADER,
  NEXT_ROUTER_SEGMENT_PREFETCH_HEADER,
  NEXT_ROUTER_STATE_TREE_HEADER,
  RSC_HEADER,
} from "next/dist/client/components/app-router-headers";
import {
  ACCEPT_MARKDOWN_PATTERN,
  MARKDOWN_PAGES,
  NEXT_PAGE_VARY,
  PAGE_VARY_HEADER,
  acceptsMarkdown,
  markdownRouteFor,
} from "./markdown-negotiation";

// Next.js anchors `has` regexes (^…$); OpenNext on Workers tests them unanchored.
const nextMatch     = (v: string) => new RegExp(`^${ACCEPT_MARKDOWN_PATTERN}$`).test(v);
const openNextMatch = (v: string) => new RegExp(ACCEPT_MARKDOWN_PATTERN).test(v);

const WANTS_MARKDOWN = [
  "text/markdown",
  "text/markdown; charset=utf-8",
  "text/markdown, text/html;q=0.9, */*;q=0.8",
  "text/html, text/markdown",
  "text/html;q=0.5, text/markdown;q=0.9",
  "text/markdown;q=0.5",
];

const WANTS_HTML = [
  "",
  "*/*",
  "text/html",
  "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "application/json",
  "text/plain",
  "text/markdown;q=0",
  "text/markdown; q=0.0, text/html",
  "text/html, text/markdown;q=0",
];

describe("acceptsMarkdown", () => {
  it.each(WANTS_MARKDOWN)("returns true for %j", (accept) => {
    expect(acceptsMarkdown(accept)).toBe(true);
  });

  it.each(WANTS_HTML)("returns false for %j", (accept) => {
    expect(acceptsMarkdown(accept)).toBe(false);
  });

  it("returns false for a missing header", () => {
    expect(acceptsMarkdown(null)).toBe(false);
    expect(acceptsMarkdown(undefined)).toBe(false);
  });
});

describe("ACCEPT_MARKDOWN_PATTERN", () => {
  it.each([...WANTS_MARKDOWN, ...WANTS_HTML])(
    "gives the same answer anchored (Next.js) and unanchored (OpenNext) for %j",
    (accept) => {
      expect(nextMatch(accept)).toBe(openNextMatch(accept));
      expect(nextMatch(accept)).toBe(acceptsMarkdown(accept));
    },
  );
});

describe("markdownRouteFor", () => {
  it("maps the home page to /md", () => {
    expect(markdownRouteFor("/")).toBe("/md");
  });

  it("maps other pages under /md", () => {
    expect(markdownRouteFor("/resume")).toBe("/md/resume");
  });

  it("covers every page in the sitemap", () => {
    expect([...MARKDOWN_PAGES].sort()).toEqual(
      ["/", "/journey", "/portfolio", "/resume", "/security", "/tools"],
    );
  });
});

describe("PAGE_VARY_HEADER", () => {
  // Next.js sets this list on App Router pages (app-page module getVaryHeader).
  // If an upgrade changes it, update NEXT_PAGE_VARY to match.
  it("repeats the Vary list Next.js sets on pages", () => {
    expect([...NEXT_PAGE_VARY]).toEqual([
      RSC_HEADER,
      NEXT_ROUTER_STATE_TREE_HEADER,
      NEXT_ROUTER_PREFETCH_HEADER,
      NEXT_ROUTER_SEGMENT_PREFETCH_HEADER,
    ]);
  });

  it("adds Accept", () => {
    expect(PAGE_VARY_HEADER.split(", ")).toContain("Accept");
  });
});
