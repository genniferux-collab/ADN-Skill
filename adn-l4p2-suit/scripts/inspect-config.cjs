#!/usr/bin/env node
try {
  require('../assets/starter/scripts/inspect-config.cjs').main(process.argv.slice(2));
} catch (err) {
  console.error('inspect-config 失败:', err.message);
  process.exitCode = 1;
}
