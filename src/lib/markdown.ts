/**
 * src/lib/markdown.ts
 *
 * Markdown representations of the site's pages, served to agents that send
 * `Accept: text/markdown` (see src/lib/markdown-negotiation.ts).
 *
 * Each page is built from the same data as its HTML version (resume content,
 * GitHub API), not by converting rendered HTML. The output follows the layout
 * of Cloudflare's Markdown for Agents: YAML frontmatter (title, description,
 * url), then the page body without navigation, scripts, or styling.
 */

import { formatDate } from "@/lib/format-date";
import { getPinnedRepos, getRepositories, type GitHubRepo } from "@/lib/github";
import type { MarkdownPage } from "@/lib/markdown-negotiation";
import { pinnedToRepo, portfolioSections } from "@/lib/portfolio";
import { getResume, type Resume } from "@/lib/resume";

export const SITE_URL = "https://andrewlass.com";

/**
 * Value for the Content-Signal response header (contentsignals.org): the
 * site owner's AI usage preferences. Search and live AI answers are allowed,
 * training is not. Keep ai-train and search in step with the Cloudflare-managed
 * section of the live robots.txt (a dashboard setting, not in this repo).
 */
export const CONTENT_SIGNAL = "ai-train=no, search=yes, ai-input=yes";

interface Frontmatter {
  title: string;
  description: string;
  url: string;
}

/** YAML frontmatter. JSON strings are valid YAML double-quoted scalars. */
function frontmatter({ title, description, url }: Frontmatter): string {
  return [
    "---",
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    `url: ${JSON.stringify(url)}`,
    "---",
  ].join("\n");
}

/** Joins non-empty blocks with a blank line and ends with one newline. */
function doc(...blocks: (string | false | null | undefined)[]): string {
  return blocks.filter(Boolean).join("\n\n") + "\n";
}

function bullets(items: string[]): string {
  return items.map((i) => `- ${i}`).join("\n");
}

function contactLines(r: Resume): string {
  const c = r.contact;
  return bullets([
    `Location: ${c.location}`,
    `Email: [${c.email}](mailto:${c.email})`,
    `GitHub: [github.com/${c.github}](https://github.com/${c.github})`,
    ...(c.linkedin
      ? [`LinkedIn: [linkedin.com/in/${c.linkedin}](https://linkedin.com/in/${c.linkedin})`]
      : []),
    ...(c.phone ? [`Phone: ${c.phone}`] : []),
  ]);
}

function optionalList(heading: string, items: string[] | undefined): string | null {
  return items && items.length > 0 ? `## ${heading}\n\n${items.join(" · ")}` : null;
}

// ── Pages ─────────────────────────────────────────────────────────────────────

function homeMarkdown(): string {
  const r = getResume();
  return doc(
    frontmatter({
      title: `${r.name} — ${r.headline}`,
      description: `Personal portfolio of ${r.name} — ${r.headline} specializing in cloud security, networking, and infrastructure automation.`,
      url: `${SITE_URL}/`,
    }),
    `# ${r.name}`,
    `**${r.headline}**`,
    r.summary,
    r.pillars.join(" · "),
    `## Contact\n\n${contactLines(r)}`,
    optionalList("Public Clouds", r.clouds),
    optionalList("Industries Served", r.industries),
    optionalList("Frameworks", r.frameworks),
    "## Core Skills",
    ...r.skills.map(({ area, items }) => `### ${area}\n\n${bullets(items)}`),
    "## Live Demo: Cloudflare WAF in Action",
    "An isolated, intentionally-vulnerable app sits behind a real Cloudflare WAF. " +
      "Fire XSS, SQL injection, or path-traversal payloads and see the raw exploit hit " +
      "the unprotected endpoint while the WAF blocks the same request at the edge. " +
      `Try it at [${SITE_URL}/security](${SITE_URL}/security).`,
    "## What's Here",
    bullets([
      `[Portfolio](${SITE_URL}/portfolio): Live GitHub projects, categorized by type.`,
      `[Resume](${SITE_URL}/resume): Full resume, also available as a [PDF](${SITE_URL}/AndrewLass-Resume.pdf).`,
      `[Security](${SITE_URL}/security): Live Cloudflare WAF blocking XSS, SQLi, and path traversal.`,
      `[Tools](${SITE_URL}/tools): IP lookup, Claude Code plugin marketplace, and a Claude Haiku vs Gemini Flash comparison.`,
      `[Journey](${SITE_URL}/journey): An interactive walk through ${r.name}'s career.`,
    ]),
  );
}

function experienceMarkdown(r: Resume): string {
  return r.experience
    .map((e) =>
      [
        `### ${e.company} — ${e.title}`,
        `*${e.location} · ${formatDate(e.start)} – ${formatDate(e.end)}*`,
        bullets(e.bullets),
      ].join("\n\n"),
    )
    .join("\n\n");
}

function resumeMarkdown(): string {
  const r = getResume();
  return doc(
    frontmatter({
      title: `Resume | ${r.name}`,
      description: `${r.headline} — ${r.name} resume.`,
      url: `${SITE_URL}/resume`,
    }),
    `# ${r.name}`,
    `**${r.headline}**`,
    contactLines(r),
    r.pillars.join(" · "),
    "## Summary",
    r.summary,
    "## Experience",
    experienceMarkdown(r),
    "## Education",
    bullets(r.education.map((e) => `**${e.school}** — ${e.field} (${e.years})`)),
    optionalList("Frameworks", r.frameworks),
    `PDF version: [${SITE_URL}/AndrewLass-Resume.pdf](${SITE_URL}/AndrewLass-Resume.pdf)`,
  );
}

function repoLine(repo: GitHubRepo): string {
  const meta = [
    repo.language,
    repo.stargazers_count > 0 ? `★ ${repo.stargazers_count}` : null,
  ].filter(Boolean);
  return [
    `[${repo.name}](${repo.html_url})`,
    repo.description ? `: ${repo.description}` : "",
    meta.length > 0 ? ` (${meta.join(", ")})` : "",
  ].join("");
}

async function portfolioMarkdown(): Promise<string> {
  const [repos, pinned] = await Promise.all([getRepositories(), getPinnedRepos()]);
  const sections = portfolioSections(repos);
  const count = `${repos.length} public ${repos.length === 1 ? "repository" : "repositories"}`;
  return doc(
    frontmatter({
      title: "Portfolio | Andrew Lass",
      description: "GitHub projects — cloud automation, security tooling, and web applications.",
      url: `${SITE_URL}/portfolio`,
    }),
    "# Portfolio",
    `${count} on GitHub ([github.com/bdsys](https://github.com/bdsys)): personal projects, cloud automation, and web applications.`,
    pinned.length > 0 &&
      `## Featured\n\n${bullets(pinned.map((p) => repoLine(pinnedToRepo(p))))}`,
    ...sections.map((s) => `## ${s.label}\n\n${bullets(s.repos.map(repoLine))}`),
  );
}

function securityMarkdown(): string {
  return doc(
    frontmatter({
      title: "Security Demo | Andrew Lass",
      description:
        "Live WAF demo — watch a real Cloudflare WAF block XSS, SQL injection, and path traversal attacks.",
      url: `${SITE_URL}/security`,
    }),
    "# Security / WAF Demo",
    "A real Cloudflare WAF sits in front of an isolated, intentionally-vulnerable app " +
      "on Fly.io. Each attack is fired as a live request through two paths: the raw " +
      "exploit against the unprotected endpoint, and the same request through the " +
      "WAF-protected route. No staged screenshots.",
    "## Attacks you can run",
    bullets([
      "**XSS Attack**: a script-injection payload.",
      "**SQL Injection**: a query-manipulation payload.",
      "**Path Traversal**: a `../` file-access payload.",
      "**Benign Request**: a normal request, to show legitimate traffic passes.",
    ]),
    "## How it's built",
    bullets([
      "WAF rules are managed as code with OpenTofu.",
      "The vulnerable backend runs in isolation on Fly.io.",
      "The demo is interactive and runs in the browser: open the HTML page to fire attacks.",
    ]),
  );
}

function toolsMarkdown(): string {
  return doc(
    frontmatter({
      title: "Tools | Andrew Lass",
      description:
        "Interactive demos — find your IP address and compare Claude Haiku vs Gemini Flash side by side.",
      url: `${SITE_URL}/tools`,
    }),
    "# Tools",
    "A few interactive gimmicks: live network tools and an LLM comparison demo.",
    "## What's My IP?",
    "Returns the caller's public IP address.\n\n" +
      bullets([
        "Plain text: `curl https://ip.andrewlass.com`",
        "JSON with geo and network details: `curl \"https://ip.andrewlass.com?format=json\"`",
      ]),
    "## Claude Code Plugin Marketplace",
    "The **lass-labs** marketplace adds Claude Code plugins for the tools on this site. " +
      `Agent setup instructions: [${SITE_URL}/tools/prompt.md](${SITE_URL}/tools/prompt.md)`,
    "## Claude Haiku vs Gemini Flash",
    "Sends one prompt to Claude Haiku and Gemini Flash and shows the answers side by side. " +
      "Interactive and rate-limited: open the HTML page to use it.",
  );
}

function journeyMarkdown(): string {
  const r = getResume();
  return doc(
    frontmatter({
      title: "Journey | Andrew Lass",
      description:
        "An interactive walk through Andrew Lass's career — animated DMZ packet flow, a self-deploying CI/CD pipeline, the career backbone, and live impact telemetry.",
      url: `${SITE_URL}/journey`,
    }),
    "# Journey",
    "The HTML version of this page is an animated, interactive walk through " +
      `${r.name}'s career. This is its text content.`,
    "## The career backbone",
    bullets(
      r.experience.map(
        (e) => `**${e.company}**: ${e.title} (${formatDate(e.start)} – ${formatDate(e.end)})`,
      ),
    ),
    `Full details: [${SITE_URL}/resume](${SITE_URL}/resume)`,
    "## Get in touch",
    contactLines(r),
  );
}

/** Returns the Markdown representation of a page. */
export async function renderPageMarkdown(page: MarkdownPage): Promise<string> {
  switch (page) {
    case "/":          return homeMarkdown();
    case "/resume":    return resumeMarkdown();
    case "/portfolio": return portfolioMarkdown();
    case "/security":  return securityMarkdown();
    case "/tools":     return toolsMarkdown();
    case "/journey":   return journeyMarkdown();
  }
}

/**
 * Rough token count for the x-markdown-tokens header: about four characters
 * per token, the same heuristic Cloudflare uses for its Markdown analytics.
 */
export function estimateTokens(markdown: string): number {
  return Math.ceil(markdown.length / 4);
}

/** Builds the Markdown HTTP response for a page. */
export function markdownResponse(markdown: string, page: MarkdownPage): Response {
  const canonical = page === "/" ? `${SITE_URL}/` : `${SITE_URL}${page}`;
  return new Response(markdown, {
    status: 200,
    headers: {
      "content-type":      "text/markdown; charset=utf-8",
      "vary":              "Accept",
      "cache-control":     "public, max-age=3600",
      "x-markdown-tokens": String(estimateTokens(markdown)),
      "content-signal":    CONTENT_SIGNAL,
      "link":              `<${canonical}>; rel="canonical"`,
    },
  });
}
