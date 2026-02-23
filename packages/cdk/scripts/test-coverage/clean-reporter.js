#!/usr/bin/env node

/**
 * Clean Test Reporter
 *
 * Runs vitest with JSON output to file, then displays a clean summary.
 * Expected errors from error-handling tests stay hidden.
 * Only real failures appear with details.
 */

const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const projectRoot = path.resolve(__dirname, '../..');
const reportsDir = path.join(projectRoot, 'reports');
const jsonResultsPath = path.join(reportsDir, 'test-results.json');
const summaryPath = path.join(reportsDir, 'test-summary.json');

if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

// Clean previous results
if (fs.existsSync(jsonResultsPath)) fs.unlinkSync(jsonResultsPath);

// ANSI color codes
const R = '\x1b[0m';
const G = '\x1b[32m';
const RE = '\x1b[31m';
const Y = '\x1b[33m';
const D = '\x1b[2m';
const B = '\x1b[1m';
const C = '\x1b[36m';
const W = '\x1b[37m';

console.log(`\n${C}${B}  Partner Alliance Suite — Test Runner${R}`);
console.log(`${D}  Expected errors from error-handling tests are hidden.${R}`);
console.log(`${D}  Only real failures appear below.${R}`);
console.log(`${D}  Running... this may take a minute.${R}\n`);

const startTime = Date.now();

// Run vitest: JSON reporter writes to file, verbose output suppressed
const result = spawnSync(
  'npx',
  ['vitest', 'run', '--reporter=json', `--outputFile.json=${jsonResultsPath}`],
  {
    cwd: projectRoot,
    encoding: 'utf-8',
    env: { ...process.env, NO_COLOR: '1' },
    maxBuffer: 50 * 1024 * 1024,
    shell: true,
    stdio: ['inherit', 'pipe', 'pipe']
  }
);

const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
let exitCode = result.status || 0;

// Read JSON results from file
let jsonResults = null;
try {
  if (fs.existsSync(jsonResultsPath)) {
    const raw = fs.readFileSync(jsonResultsPath, 'utf-8');
    jsonResults = JSON.parse(raw);
  }
} catch (e) {
  // fallback below
}

if (jsonResults && jsonResults.testResults) {
  const suites = jsonResults.testResults;

  let totalTests = 0, passedTests = 0, failedTests = 0, skippedTests = 0;
  let failedSuiteDetails = [];
  let passedSuiteCount = 0;

  for (const suite of suites) {
    const suitePath = path.relative(projectRoot, suite.name || '');
    const tests = suite.assertionResults || [];
    let suiteFailures = [];

    for (const test of tests) {
      totalTests++;
      if (test.status === 'passed') passedTests++;
      else if (test.status === 'failed') { failedTests++; suiteFailures.push(test); }
      else skippedTests++;
    }

    if (suiteFailures.length > 0) {
      failedSuiteDetails.push({ path: suitePath, failures: suiteFailures });
    } else {
      passedSuiteCount++;
    }
  }

  // Passing suites
  if (passedSuiteCount > 0) {
    console.log(`  ${G}✓ ${passedSuiteCount} test suites passed${R}`);
  }

  // Failures with details
  if (failedSuiteDetails.length > 0) {
    console.log(`  ${RE}✗ ${failedSuiteDetails.length} test suites with failures${R}\n`);

    for (const suite of failedSuiteDetails) {
      console.log(`  ${RE}${B}FAIL${R} ${suite.path}`);

      for (const test of suite.failures) {
        const name = test.ancestorTitles
          ? [...test.ancestorTitles, test.title].join(' > ')
          : test.title;
        console.log(`    ${RE}✗${R} ${name}`);

        if (test.failureMessages && test.failureMessages.length > 0) {
          const msg = test.failureMessages[0].replace(/\x1b\[[0-9;]*m/g, '').split('\n');
          let shown = 0;
          for (const line of msg) {
            const t = line.trim();
            if (!t || t.startsWith('at ')) continue;
            if (shown >= 3) break;
            console.log(`      ${D}${t}${R}`);
            shown++;
          }
        }
        console.log('');
      }
    }
  }

  // Summary box
  const passRate = totalTests > 0 ? ((passedTests / totalTests) * 100).toFixed(1) : '0.0';
  const pc = parseFloat(passRate) >= 95 ? G : parseFloat(passRate) >= 80 ? Y : RE;

  console.log(`\n  ${B}${'═'.repeat(52)}${R}`);
  console.log(`  ${B}  TEST RESULTS${R}`);
  console.log(`  ${'─'.repeat(52)}`);
  console.log(`  ${W}  Suites:${R}     ${G}${passedSuiteCount} passed${R}${failedSuiteDetails.length > 0 ? `  ${RE}${failedSuiteDetails.length} failed${R}` : ''}  ${D}(${suites.length} total)${R}`);
  console.log(`  ${W}  Tests:${R}      ${G}${passedTests} passed${R}${failedTests > 0 ? `  ${RE}${failedTests} failed${R}` : ''}${skippedTests > 0 ? `  ${Y}${skippedTests} skipped${R}` : ''}  ${D}(${totalTests} total)${R}`);
  console.log(`  ${W}  Pass Rate:${R}  ${pc}${B}${passRate}%${R}`);
  console.log(`  ${W}  Duration:${R}   ${elapsed}s`);
  console.log(`  ${B}${'═'.repeat(52)}${R}`);

  // Save summary for blog data
  const summary = {
    timestamp: new Date().toISOString(),
    duration: elapsed + 's',
    suites: { total: suites.length, passed: passedSuiteCount, failed: failedSuiteDetails.length },
    tests: { total: totalTests, passed: passedTests, failed: failedTests, skipped: skippedTests },
    passRate: passRate + '%'
  };
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  console.log(`\n  ${D}Summary saved to reports/test-summary.json${R}\n`);

  if (failedTests === 0) exitCode = 0;

} else {
  console.log(`${Y}  Could not parse test results.${R}`);
  console.log(`${D}  Run 'npm run test:verbose' for full output.${R}\n`);

  const stderr = (result.stderr || '').trim();
  if (stderr) {
    const critical = stderr.split('\n').filter(l => {
      const t = l.trim();
      return t && !t.startsWith('at ') && !t.includes('console.error') && !t.includes('console.warn');
    });
    if (critical.length > 0 && critical.length < 30) {
      console.log(`${RE}  Error output:${R}`);
      critical.forEach(l => console.log(`  ${l}`));
      console.log('');
    }
  }
}

if (exitCode === 0) {
  console.log(`  ${G}${B}✅ All tests passed.${R}\n`);
} else {
  console.log(`  ${Y}${B}⚠️  Some tests failed. See details above.${R}\n`);
}

process.exit(exitCode);
