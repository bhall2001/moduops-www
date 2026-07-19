import { describe, expect, it } from "vitest";

// Alias resolution smoke check: these specifiers only resolve because
// vitest.config.ts stubs the Docusaurus-only module aliases.
import theme from "@theme/Layout";
import site from "@site/static/anything.json";
import docusaurus from "@docusaurus/Link";

describe("test harness smoke", () => {
  it("runs basic assertions", () => {
    expect(1 + 1).toBe(2);
  });

  it("has a jsdom document available", () => {
    expect(typeof document).toBe("object");
    expect(document).toBeDefined();
  });

  it("exposes jest-dom matchers", () => {
    const el = document.createElement("div");
    el.textContent = "hello";
    document.body.appendChild(el);
    expect(el).toBeInTheDocument();
    expect(el).toHaveTextContent("hello");
  });

  it("resolves @docusaurus/*, @theme/*, and @site/* aliases", () => {
    expect(theme).toBeDefined();
    expect(site).toBeDefined();
    expect(docusaurus).toBeDefined();
  });
});
