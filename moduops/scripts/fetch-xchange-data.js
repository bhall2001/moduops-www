/**
 * Fetch ModuOps Xchange data at build time.
 *
 * This script clones/updates the moduops-xchange repository and processes
 * all JSON module files into a single data file for the Docusaurus build.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const XCHANGE_REPO = 'https://github.com/bhall2001/moduops-xchange.git';
const DATA_DIR = path.join(__dirname, '../.xchange-data');
const OUTPUT_DIR = path.join(__dirname, '../static/xchange-data');

/**
 * Clone or update the xchange repository.
 */
function updateRepository() {
  if (fs.existsSync(DATA_DIR)) {
    console.log('Updating existing moduops-xchange clone...');
    try {
      execSync('git pull origin main', {
        cwd: DATA_DIR,
        stdio: 'inherit',
      });
    } catch (error) {
      console.warn('Failed to pull, continuing with existing data...');
    }
  } else {
    console.log('Cloning moduops-xchange repository...');
    execSync(`git clone --depth 1 ${XCHANGE_REPO} "${DATA_DIR}"`, {
      stdio: 'inherit',
    });
  }
}

/**
 * Recursively process directories for JSON module files.
 */
function processDirectory(dir, regionParts = []) {
  const modules = [];
  let items;

  try {
    items = fs.readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    console.warn(`Cannot read directory: ${dir}`);
    return modules;
  }

  for (const item of items) {
    const fullPath = path.join(dir, item.name);

    if (item.isDirectory() && !item.name.startsWith('.')) {
      // Skip non-module directories
      if (['assets', 'misc', 'node_modules', '.git'].includes(item.name)) {
        continue;
      }

      // Recurse into subdirectory
      const subModules = processDirectory(fullPath, [...regionParts, item.name]);
      modules.push(...subModules);
    } else if (item.name.endsWith('.json')) {
      try {
        const content = fs.readFileSync(fullPath, 'utf-8');
        const data = JSON.parse(content);

        // Skip files without module data
        if (!data.module) {
          continue;
        }

        const region = regionParts.join('/');
        const filePath = path.relative(DATA_DIR, fullPath);

        modules.push({
          ...data,
          _meta: {
            filePath,
            region,
            fileName: item.name,
          },
        });

        console.log(`  Processed: ${filePath}`);
      } catch (error) {
        console.warn(`  Failed to parse: ${fullPath} - ${error.message}`);
      }
    }
  }

  return modules;
}

/**
 * Build region hierarchy from modules.
 */
function buildRegions(modules) {
  const regionMap = new Map();

  for (const mod of modules) {
    const region = mod._meta.region;
    if (!region) continue;

    const parts = region.split('/');
    for (let i = 0; i < parts.length; i++) {
      const regionPath = parts.slice(0, i + 1).join('/');

      if (!regionMap.has(regionPath)) {
        regionMap.set(regionPath, {
          path: regionPath,
          name: parts[i],
          depth: i,
          moduleCount: 0,
          modules: [],
        });
      }
    }

    // Add module to its direct region
    const regionData = regionMap.get(region);
    if (regionData) {
      regionData.moduleCount++;
      regionData.modules.push(mod.module.id);
    }
  }

  return Array.from(regionMap.values()).sort((a, b) =>
    a.path.localeCompare(b.path)
  );
}

/**
 * Create lightweight module list for listings.
 */
function createModuleList(modules) {
  return modules.map((mod) => ({
    id: mod.module.id,
    name: mod.module.name,
    shortName: mod.module.short_name || null,
    owner: mod.module.owner,
    city: mod.module.city || null,
    state: mod.module.state || null,
    region: mod._meta.region,
    filePath: mod._meta.filePath,
    consigneeCount: (mod.consignee || []).length,
    spotCount: (mod.spot || []).length,
    workorderCount: (mod.workorder || []).length,
    cartypeCount: (mod.carType || []).length,
  }));
}

/**
 * A problem with the upstream data that a human must fix, as opposed to an
 * unexpected crash. Reported without a stack trace.
 */
class DataError extends Error {}

/**
 * Verify every module ID appears exactly once.
 *
 * A module must live in exactly one region. The upstream repo is the single
 * source of truth, so a module filed under two region directories is a data
 * error to be fixed there - not something this pipeline papers over.
 *
 * Detail pages and routes are keyed by module ID: a duplicate would generate
 * the same route twice and render an arbitrary one of the entries. Failing
 * here keeps that bad data from ever reaching a build.
 *
 * Throws listing every offender if any ID repeats.
 */
function assertUniqueModules(modules) {
  const byId = new Map();

  for (const mod of modules) {
    const id = mod.module.id;
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id).push(mod);
  }

  const duplicates = Array.from(byId.values()).filter((e) => e.length > 1);
  if (duplicates.length === 0) return;

  const details = duplicates
    .map((entries) => {
      const { name, id } = entries[0].module;
      const locations = entries
        .map((e) => `        ${e._meta.region}  (${e._meta.filePath})`)
        .join('\n');
      return `    - ${name} (${id})\n${locations}`;
    })
    .join('\n');

  throw new DataError(
    `${duplicates.length} module${
      duplicates.length === 1 ? '' : 's'
    } filed under multiple regions:\n${details}\n\n` +
      '  Each module must be in exactly one region.\n' +
      '  Fix this in the moduops-xchange repository, then re-run.'
  );
}

/**
 * Main execution.
 */
async function main() {
  console.log('=== ModuOps Xchange Data Fetch ===\n');

  // Step 1: Clone/update repository
  updateRepository();

  // Step 2: Process all JSON files
  console.log('\nProcessing module files...');
  const modules = processDirectory(DATA_DIR);
  console.log(`\nFound ${modules.length} modules`);

  // Routes and detail pages are keyed by module ID. Stop the build if the
  // upstream data has the same module filed under more than one region.
  assertUniqueModules(modules);

  // Step 3: Create output directory
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // Step 4: Write full modules data
  const modulesPath = path.join(OUTPUT_DIR, 'modules.json');
  fs.writeFileSync(modulesPath, JSON.stringify(modules, null, 2));
  console.log(`\nWrote: ${modulesPath}`);

  // Step 5: Write lightweight module list
  const moduleList = createModuleList(modules);
  const listPath = path.join(OUTPUT_DIR, 'module-list.json');
  fs.writeFileSync(listPath, JSON.stringify(moduleList, null, 2));
  console.log(`Wrote: ${listPath}`);

  // Step 6: Write regions data
  const regions = buildRegions(modules);
  const regionsPath = path.join(OUTPUT_DIR, 'regions.json');
  fs.writeFileSync(regionsPath, JSON.stringify(regions, null, 2));
  console.log(`Wrote: ${regionsPath}`);

  // Step 7: Write individual module files for detail pages
  const modulesDir = path.join(OUTPUT_DIR, 'modules');
  fs.mkdirSync(modulesDir, { recursive: true });
  for (const mod of modules) {
    const moduleFilePath = path.join(modulesDir, `${mod.module.id}.json`);
    fs.writeFileSync(moduleFilePath, JSON.stringify(mod, null, 2));
  }
  console.log(`Wrote ${modules.length} individual module files`);

  console.log('\n=== Done ===');
}

main().catch((error) => {
  // Data-validation failures carry an actionable message; a stack trace only
  // buries it. Anything else is unexpected, so show the whole thing.
  if (error instanceof DataError) {
    console.error(`\nERROR: ${error.message}\n`);
  } else {
    console.error('Error:', error);
  }
  process.exit(1);
});
