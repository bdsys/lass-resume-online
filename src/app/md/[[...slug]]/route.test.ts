import { describe, it, expect } from "vitest";
import { GET } from "./route";

const call = (slug?: string[]) =>
  GET(new Request("http://localhost/md"), { params: Promise.resolve({ slug }) });

describe("GET /md/[[...slug]]", () => {
  it("serves the home page at /md", async () => {
    const res = await call(undefined);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(await res.text()).toContain('url: "https://andrewlass.com/"');
  });

  it("serves a page by slug", async () => {
    const res = await call(["resume"]);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("## Experience");
  });

  it("returns a Markdown 404 for unknown pages", async () => {
    const res = await call(["api", "ip"]);
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
  });
});
