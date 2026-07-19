/**
 * Docusaurus plugin for ModuOps Xchange.
 *
 * Registers three catch-all routes. Page data is fetched client-side from the
 * Xchange API at runtime, so no build-time data is read.
 */

module.exports = function xchangePlugin() {
  return {
    name: 'docusaurus-xchange-plugin',

    async contentLoaded({ actions }) {
      const { addRoute } = actions;

      // Xchange home / browser.
      addRoute({
        path: '/xchange',
        component: '@site/src/components/XchangeBrowser/XchangeHome',
        exact: true,
      });

      // Module detail. The component reads the module id from the URL.
      addRoute({
        path: '/xchange/module/:id',
        component: '@site/src/components/XchangeBrowser/ModulePage',
        exact: true,
      });

      // Region browser. Catch-all so nested region paths (a/b/c) resolve. The
      // component reads the region path from the URL.
      addRoute({
        path: '/xchange/region',
        component: '@site/src/components/XchangeBrowser/RegionPage',
        exact: false,
      });
    },
  };
};
