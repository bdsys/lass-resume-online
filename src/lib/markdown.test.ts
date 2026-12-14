import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/github", () => ({
  getRepositories: vi.fn(async () => [
    {
      name: "waf-rules",
      description: "Cloudflare WAF rules as code",
      html_url: "https://github.com/bdsys/waf-rules",
      homepage: null,
      language: "HCL",
      stargazers_count: 3,
      pushed_at: "2026-01-01T00:00:00Z",
      topics: ["security"],
    },
    {
      name: "misc",
      description: null,
      html_url: "https://github.com/bdsys/misc",
      homepage: null,
      language: null,
      stargazers_count: 0,
      pushed_at: "2026-01-01T00:00:00Z",
      topics: [],
    },
  ]),
  getPinnedRepos: vi.fn(async () => [
    {
      name: "pinned-repo",
      description: "A pinned project",
      url: "https://github.com/bdsys/pinned-repo",
      primaryLanguage: { name: "TypeScript", color: "#3178c6" },
      stargazerCount: 7,
      pushedAt: "2026-01-01T00:00:00Z",
    },
  ]),
}));

import { MARKDOWN_PAGES } from "./markdown-negotiation";
import {
  CONTENT_SIGNAL,
  estimateTokens,
  markdownResponse,
  renderPageMarkdown,
} from "./markdown";
import { getResume } from "./resume";

const resume = getResume();

describe("renderPageMarkdown", () => {
  it.each(MARKDOWN_PAGES)("%s starts with frontmatter and has one h1", async (page) => {
    const md = await renderPageMarkdown(page);
    expect(md).toMatch(/^---\ntitle: ".+"\ndescription: ".+"\nurl: "https:\/\/andrewlass\.com\/.*"\n---\n\n# /);
    expect(md.match(/^# /gm)).toHaveLength(1);
    expect(md.endsWith("\n")).toBe(true);
    expect(md).not.toMatch(/<\/?[a-z][^>]*>/i); // no HTML tags
  });

  it("home page has the summary, skills, and contact", async () => {
    const md = await renderPageMarkdown("/");
    expect(md).toContain(resume.summary);
    expect(md).toContain(`### ${resume.skills[0].area}`);
    expect(md).toContain(`mailto:${resume.contact.email}`);
  });

  it("resume page lists every job and school", async () => {
    const md = await renderPageMarkdown("/resume");
    for (const e of resume.experience) {
      expect(md).toContain(`### ${e.company} — ${e.title}`);
      expect(md).toContain(`- ${e.bullets[0]}`);
    }
    for (const e of resume.education) expect(md).toContain(e.school);
    expect(md).toContain("AndrewLass-Resume.pdf");
  });

  it("portfolio page lists pinned and topic-grouped repos", async () => {
    const md = await renderPageMarkdown("/portfolio");
    expect(md).toContain("2 public repositories");
    expect(md).toContain("## Featured\n\n- [pinned-repo](https://github.com/bdsys/pinned-repo): A pinned project (TypeScript, ★ 7)");
    expect(md).toContain("## Security\n\n- [waf-rules](https://github.com/bdsys/waf-rules): Cloudflare WAF rules as code (HCL, ★ 3)");
    expect(md).toContain("## Other\n\n- [misc](https://github.com/bdsys/misc)\n");
  });

  it("tools page points to the agent setup file", async () => {
    expect(await renderPageMarkdown("/tools")).toContain("https://andrewlass.com/tools/prompt.md");
  });

  it("escapes frontmatter values as YAML strings", async () => {
    const md = await renderPageMarkdown("/journey");
    expect(md).toContain(`title: "Journey | Andrew Lass"`);
    expect(md).toContain(`description: "An interactive walk through Andrew Lass's career`);
  });
});

describe("estimateTokens", () => {
  it("is about four characters per token, rounded up", () => {
    expect(estimateTokens("")).toBe(0);
    expect(estimateTokens("abcd")).toBe(1);
    expect(estimateTokens("abcde")).toBe(2);
  });
});

describe("CONTENT_SIGNAL", () => {
  // Must agree with the Content-Signal in the live robots.txt, which Cloudflare
  // manages (it is not in this repo): training is refused there too.
  it("allows search and AI input but refuses AI training", () => {
    expect(CONTENT_SIGNAL).toBe("ai-train=no, search=yes, ai-input=yes");
  });
});

describe("markdownResponse", () => {
  it("sets the Markdown for Agents headers", async () => {
    const res = markdownResponse("# Hi\n", "/resume");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("vary")).toBe("Accept");
    expect(res.headers.get("x-markdown-tokens")).toBe("2");
    expect(res.headers.get("content-signal")).toBe(CONTENT_SIGNAL);
    expect(res.headers.get("link")).toBe('<https://andrewlass.com/resume>; rel="canonical"');
    expect(await res.text()).toBe("# Hi\n");
  });

  it("uses the site root as the home page's canonical URL", () => {
    expect(markdownResponse("", "/").headers.get("link")).toBe('<https://andrewlass.com/>; rel="canonical"');
  });
});
