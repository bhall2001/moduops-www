// Ambient decls so the Docusaurus-only module aliases (@docusaurus/*, @theme/*,
// @site/*) — which Vitest resolves to runtime stubs — also typecheck under the
// repo's base tsconfig, which has no knowledge of Docusaurus module resolution.
declare module "@docusaurus/*" {
  const value: unknown;
  export default value;
}

declare module "@theme/*" {
  const value: unknown;
  export default value;
}

declare module "@site/*" {
  const value: unknown;
  export default value;
}

// The repo base tsconfig omits the `dom` lib, but the Vitest `jsdom`
// environment supplies these browser globals at runtime. Declare the minimal
// surface the harness smoke test touches so it typechecks without pulling the
// full DOM lib into the whole package.
declare const document: {
  createElement(tag: string): {
    textContent: string | null;
    [key: string]: unknown;
  };
  body: { appendChild(node: unknown): unknown };
  [key: string]: unknown;
};
