#!/usr/bin/env node
try {
  require('../assets/starter/scripts/verify-build.cjs').main(process.argv.slice(2));
} catch (err) {
  console.error(`RESULT: FAIL | ${err.message || String(err)}`);
  process.exitCode = 1;
}
