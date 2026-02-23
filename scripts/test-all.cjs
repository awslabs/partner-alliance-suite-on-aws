#!/usr/bin/env node

/**
 * Global Test Runner — Partner Alliance Suite on AWS
 *
 * Runs all tests across the monorepo (CDK infra, Backend lambdas, Frontend)
 * and produces a clean summary table + JSON report.
 *
 * Usage: node scripts/test-all.js
 *
 * Output:
 *   - Console table with per-package results
 *   - reports/global-test-summary.json for blog data extraction
 */

const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..');
const REPORTS_DIR = path.join(ROOT, 'reports');

if (!fs.existsSync(REPORTS_DIR)) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
}

// ─── Helpers ───────────────────────────────────────────────

function runVitest(cwd, extraArgs = []) {
  const jsonPath = path.join(cwd, 'reports', '_tmp-results.json');
  const reportsDir = path.dirname(jsonPath);
  if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });
  if (fs.existsSync(jsonPath)) fs.unlinkSync(jsonPath);

  const args = ['vitest', 'run', '--reporter=json', `--outputFile.json=${jsonPath}`, ...extraArgs];

  spawnSync('npx', args, {
    cwd,
    encoding: 'utf-8',
    env: { ...process.env, NO_COLOR: '1' },
    maxBuffer: 50 * 1024 * 1024,
    shell: true,
    stdio: ['inherit', 'pipe', 'pipe'],
  });

  try {
    if (fs.existsSync(jsonPath)) {
      const raw = fs.readFileSync(jsonPath, 'utf-8');
      const parsed = JSON.parse(raw);
      fs.unlinkSync(jsonPath); // cleanup temp file
      return parsed;
    }
  } catch (_) {}
  return null;
}

function countResults(jsonData, filterFn) {
  if (!jsonData || !jsonData.testResults) return null;

  let suites = 0, suitesPass = 0, suitesFail = 0;
  let tests = 0, pass = 0, fail = 0, skip = 0;

  for (const suite of jsonData.testResults) {
    const relativePath = suite.name || '';
    if (filterFn && !filterFn(relativePath)) continue;

    suites++;
    let hasFail = false;

    for (const t of (suite.assertionResults || [])) {
      tests++;
      if (t.status === 'passed') pass++;
      else if (t.status === 'failed') { fail++; hasFail = true; }
      else skip++;
    }

    if (hasFail) suitesFail++;
    else suitesPass++;
  }

  const rate = tests > 0 ? ((pass / tests) * 100).toFixed(1) : '0.0';

  return { suites, suitesPass, suitesFail, tests, pass, fail, skip, rate };
}

// ─── ANSI ──────────────────────────────────────────────────

const R  = '\x1b[0m';
const B  = '\x1b[1m';
const D  = '\x1b[2m';
const G  = '\x1b[32m';
const RE = '\x1b[31m';
const Y  = '\x1b[33m';
const C  = '\x1b[36m';
const W  = '\x1b[37m';

function rateColor(rate) {
  const n = parseFloat(rate);
  if (n >= 95) return G;
  if (n >= 80) return Y;
  return RE;
}

// ─── Main ──────────────────────────────────────────────────

console.log(`\n${C}${B}  Partner Alliance Suite on AWS — Global Test Runner${R}`);
console.log(`${D}  Running tests across all packages...${R}\n`);

const globalStart = Date.now();
const results = {};

// 1. CDK package (contains both infra + backend)
const cdkDir = path.join(ROOT, 'packages', 'cdk');
console.log(`  ${D}[1/2]${R} Running CDK tests (infrastructure + backend)...`);
const cdkStart = Date.now();
const cdkJson = runVitest(cdkDir);
const cdkElapsed = ((Date.now() - cdkStart) / 1000).toFixed(1);

if (cdkJson) {
  // Split CDK results: test/lib/ = infra, everything else = backend
  results.infrastructure = countResults(cdkJson, (p) => {
    const rel = p.replace(/\\/g, '/');
    return rel.includes('/test/lib/') || rel.includes('\\test\\lib\\');
  });
  results.backend = countResults(cdkJson, (p) => {
    const rel = p.replace(/\\/g, '/');
    return !rel.includes('/test/lib/') && !rel.includes('\\test\\lib\\');
  });
  results.infrastructure.duration = cdkElapsed;
  results.backend.duration = cdkElapsed;
} else {
  console.log(`  ${RE}  CDK tests failed to produce results${R}`);
}

// 2. Frontend package
const frontendDir = path.join(ROOT, 'packages', 'frontend');
console.log(`  ${D}[2/2]${R} Running Frontend tests...`);
const feStart = Date.now();
const feJson = runVitest(frontendDir);
const feElapsed = ((Date.now() - feStart) / 1000).toFixed(1);

if (feJson) {
  results.frontend = countResults(feJson);
  results.frontend.duration = feElapsed;
} else {
  console.log(`  ${RE}  Frontend tests failed to produce results${R}`);
}

const globalElapsed = ((Date.now() - globalStart) / 1000).toFixed(1);

// ─── Display Table ─────────────────────────────────────────

console.log('');

const packages = [
  { label: 'Infrastructure (CDK)', key: 'infrastructure' },
  { label: 'Backend (Lambdas)',    key: 'backend' },
  { label: 'Frontend (Svelte)',    key: 'frontend' },
];

// Column widths
const COL = { label: 24, suites: 10, tests: 10, passed: 10, failed: 10, rate: 10 };
const W_TOTAL = COL.label + COL.suites + COL.tests + COL.passed + COL.failed + COL.rate + 7; // +7 for separators

function pad(str, len, align) {
  const s = String(str);
  if (align === 'right') return s.padStart(len);
  return s.padEnd(len);
}

// Header
console.log(`  ${B}${'═'.repeat(W_TOTAL)}${R}`);
console.log(`  ${B}${pad('Package', COL.label)}${R} │ ${B}${pad('Suites', COL.suites, 'right')}${R} │ ${B}${pad('Tests', COL.tests, 'right')}${R} │ ${B}${pad('Passed', COL.passed, 'right')}${R} │ ${B}${pad('Failed', COL.failed, 'right')}${R} │ ${B}${pad('Rate', COL.rate, 'right')}${R}`);
console.log(`  ${'─'.repeat(W_TOTAL)}`);

let totalSuites = 0, totalTests = 0, totalPass = 0, totalFail = 0, totalSkip = 0;

for (const pkg of packages) {
  const r = results[pkg.key];
  if (!r) {
    console.log(`  ${pad(pkg.label, COL.label)} │ ${D}${pad('—', COL.suites, 'right')}${R} │ ${D}${pad('—', COL.tests, 'right')}${R} │ ${D}${pad('—', COL.passed, 'right')}${R} │ ${D}${pad('—', COL.failed, 'right')}${R} │ ${D}${pad('—', COL.rate, 'right')}${R}`);
    continue;
  }

  totalSuites += r.suites;
  totalTests += r.tests;
  totalPass += r.pass;
  totalFail += r.fail;
  totalSkip += r.skip;

  const rc = rateColor(r.rate);
  const fc = r.fail > 0 ? RE : G;

  console.log(`  ${pad(pkg.label, COL.label)} │ ${pad(r.suites, COL.suites, 'right')} │ ${pad(r.tests, COL.tests, 'right')} │ ${G}${pad(r.pass, COL.passed, 'right')}${R} │ ${fc}${pad(r.fail, COL.failed, 'right')}${R} │ ${rc}${B}${pad(r.rate + '%', COL.rate, 'right')}${R}`);
}

// Total row
console.log(`  ${'─'.repeat(W_TOTAL)}`);
const totalRate = totalTests > 0 ? ((totalPass / totalTests) * 100).toFixed(1) : '0.0';
const trc = rateColor(totalRate);
const tfc = totalFail > 0 ? RE : G;
console.log(`  ${B}${pad('TOTAL', COL.label)}${R} │ ${B}${pad(totalSuites, COL.suites, 'right')}${R} │ ${B}${pad(totalTests, COL.tests, 'right')}${R} │ ${G}${B}${pad(totalPass, COL.passed, 'right')}${R} │ ${tfc}${B}${pad(totalFail, COL.failed, 'right')}${R} │ ${trc}${B}${pad(totalRate + '%', COL.rate, 'right')}${R}`);
console.log(`  ${B}${'═'.repeat(W_TOTAL)}${R}`);
console.log(`  ${D}Duration: ${globalElapsed}s${R}`);

// ─── Save JSON Report ──────────────────────────────────────

const report = {
  timestamp: new Date().toISOString(),
  duration: globalElapsed + 's',
  packages: {},
  totals: {
    suites: totalSuites,
    tests: totalTests,
    passed: totalPass,
    failed: totalFail,
    skipped: totalSkip,
    passRate: totalRate + '%',
  },
};

for (const pkg of packages) {
  const r = results[pkg.key];
  if (r) {
    report.packages[pkg.key] = {
      label: pkg.label,
      suites: r.suites,
      tests: r.tests,
      passed: r.pass,
      failed: r.fail,
      skipped: r.skip,
      passRate: r.rate + '%',
    };
  }
}

const reportPath = path.join(REPORTS_DIR, 'global-test-summary.json');
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(`\n  ${D}Report saved to reports/global-test-summary.json${R}`);

// ─── Exit ──────────────────────────────────────────────────

if (totalFail === 0) {
  console.log(`\n  ${G}${B}All ${totalTests} tests passed across ${totalSuites} suites.${R}\n`);
  process.exit(0);
} else {
  console.log(`\n  ${Y}${B}${totalFail} test(s) failed. Review details above.${R}\n`);
  process.exit(1);
}
