/** Compatibility entry point: generates dist with minified CSS and JS. */
require('../tools/build.cjs')().catch(error => { console.error(error); process.exitCode = 1; });
