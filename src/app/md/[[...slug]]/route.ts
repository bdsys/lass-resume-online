/**
 * GET /md/<page>
 *
 * Markdown representations of the site's pages, for AI agents.
 *
 * Agents don't need to know this path: a request for a page such as /resume
 * with `Accept: text/markdown` is rewritten here by next.config.ts. Browsers
 * (and any request without that Accept value) get the HTML page as usual.
 * See src/lib/markdown-negotiation.ts.
 */

import { renderPageMarkdown, markdownResponse } from "@/lib/markdown";
import { MARKDOWN_PAGES, type MarkdownPage } from "@/lib/markdown-negotiation";

// Portfolio content comes from the GitHub API (KV-cached) at request time.
export const dynamic = "force-dynamic";

function toPage(slug: string[] | undefined): MarkdownPage | null {
  const path = `/${(slug ?? []).join("/")}`;
  return (MARKDOWN_PAGES as readonly string[]).includes(path) ? (path as MarkdownPage) : null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug?: string[] }> },
): Promise<Response> {
  const page = toPage((await params).slug);
  if (!page) {
    return new Response("# Not Found\n\nNo Markdown version exists for this page.\n", {
      status: 404,
      headers: { "content-type": "text/markdown; charset=utf-8", "vary": "Accept" },
    });
  }
  return markdownResponse(await renderPageMarkdown(page), page);
}
