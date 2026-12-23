// Run both pinned Prisma generators with the JS client and WASM schema parser.
// No native query or migration engine is needed for generation.
const { getGenerators } = require('@prisma/internals');
const path = require('node:path');

function rpc(entry) {
  return { type: 'rpc', isNode: true, generatorPath: path.resolve(__dirname, 'node_modules', entry) };
}

async function generate() {
  const generators = await getGenerators({
    schemaPath: path.resolve(__dirname, 'prisma/schema/main.prisma'),
    registry: {
      'prisma-client-js': rpc('@prisma/client/generator-build/index.js'),
      'prisma-json-types-generator': rpc('prisma-json-types-generator/index.js')
    }
  });
  try {
    for (const generator of generators) await generator.generate();
  } finally {
    for (const generator of generators) generator.stop();
  }
}
generate().catch(error => { console.error(error); process.exitCode = 1; });
