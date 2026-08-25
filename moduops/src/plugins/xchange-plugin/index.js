/**
 * Docusaurus plugin for ModuOps Xchange.
 *
 * Creates static routes for all xchange pages at build time.
 */

const path = require('path');
const fs = require('fs');

module.exports = function xchangePlugin(context, options) {
  return {
    name: 'docusaurus-xchange-plugin',

    async loadContent() {
      const dataPath = path.join(
        context.siteDir,
        'static/xchange-data/modules.json'
      );

      if (!fs.existsSync(dataPath)) {
        console.warn(
          'Xchange data not found. Run "pnpm fetch-xchange" first.'
        );
        return { modules: [], regions: [] };
      }

      const modules = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

      // Get unique regions - including all parent paths
      const regionSet = new Set();
      for (const mod of modules) {
        const region = mod._meta.region;
        if (!region) continue;

        // Add all parent paths too
        const parts = region.split('/');
        for (let i = 1; i <= parts.length; i++) {
          regionSet.add(parts.slice(0, i).join('/'));
        }
      }
      const regions = Array.from(regionSet);

      return { modules, regions };
    },

    async contentLoaded({ content, actions }) {
      const { addRoute } = actions;
      const { modules, regions } = content;

      // Main xchange browser page
      addRoute({
        path: '/xchange',
        component: '@site/src/components/XchangeBrowser/XchangeHome',
        exact: true,
      });

      // Generate a route for each module. modules.json is deduplicated by
      // fetch-xchange-data.js, but guard here too: a duplicate id would
      // register the same path twice and make routing non-deterministic.
      const seen = new Set();
      for (const mod of modules) {
        const id = mod.module.id;
        if (seen.has(id)) continue;
        seen.add(id);

        addRoute({
          path: `/xchange/module/${id}`,
          component: '@site/src/components/XchangeBrowser/ModulePage',
          exact: true,
        });
      }

      // Generate a route for each region
      for (const regionPath of regions) {
        addRoute({
          path: `/xchange/region/${regionPath}`,
          component: '@site/src/components/XchangeBrowser/RegionPage',
          exact: true,
        });
      }

      console.log(
        `[xchange-plugin] Generated routes: 1 home, ${seen.size} modules, ${regions.length} regions`
      );
    },
  };
};
