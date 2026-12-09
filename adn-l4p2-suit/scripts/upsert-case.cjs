#!/usr/bin/env node
try {
  require('../assets/starter/scripts/upsert-case.cjs').main(process.argv.slice(2));
} catch (err) {
  console.error('upsert-case 失败:', err.message);
  process.exitCode = 1;
}
