#!/usr/bin/env node

/**
 * Test runner with coverage reporting.
 * Runs vitest with coverage enabled (configured in vitest.config.ts)
 * and outputs results to reports/ directory.
 */

const { execSync } = require('child_process');
const path = require('path');

const projectRoot = path.resolve(__dirname, '../..');

try {
  console.log('🧪 Running tests with coverage...\n');
  execSync('npx vitest run', {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...process.env }
  });
  console.log('\n✅ Tests completed successfully.');
} catch (error) {
  console.log('\n⚠️  Tests completed with failures.');
  process.exit(error.status || 1);
}
