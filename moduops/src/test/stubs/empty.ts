// Default stub for Docusaurus-only module aliases (@docusaurus/*, @theme/*,
// @site/*) under Vitest. Provides an inert default export plus a proxy for
// arbitrary named imports so bare `import X from "@theme/Y"` resolves without
// pulling in the Docusaurus build runtime. Tests needing real behavior should
// `vi.mock()` the specific module.
const handler: ProxyHandler<Record<string, unknown>> = {
  get: () => () => null,
};

const proxy = new Proxy({}, handler);

export default proxy;
export const __esModule = true;
