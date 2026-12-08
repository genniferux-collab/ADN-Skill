#!/usr/bin/env node
try {
  require('../assets/starter/scripts/patch-config.cjs').main(process.argv.slice(2));
} catch (err) {
  console.error('patch-config 失败:', err.message);
  process.exitCode = 1;
}
