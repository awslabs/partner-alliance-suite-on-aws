#!/usr/bin/env node

/**
 * Complete HTML Test Report Generator for Backend Tests
 * - Detailed Coverage
 * - TypeScript Compilation Errors
 * - Failed Tests
 * - HTML Report saved in reports/
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuration
const REPORTS_DIR = path.join(__dirname, '..', 'reports');
const COVERAGE_DIR = path.join(__dirname, '..', 'coverage');

// Terminal colors
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

class TestReportGenerator {
    constructor() {
        this.reportData = {
            timestamp: new Date().toISOString(),
            coverage: null,
            compilationErrors: [],
            testFailures: [],
            globalScore: null,
            errorCount: 0
        };
    }

    ensureReportsDirectory() {
        if (!fs.existsSync(REPORTS_DIR)) {
            fs.mkdirSync(REPORTS_DIR, { recursive: true });
        }
    }

    async runTests() {
        console.log(`${colors.blue}🧪 Running tests with coverage...${colors.reset}`);

        try {
            // Execute Jest with coverage and full capture
            const result = execSync('npx jest --coverage --verbose', {
                cwd: path.join(__dirname, '..'),
                encoding: 'utf8',
                stdio: ['pipe', 'pipe', 'pipe']
            });

            // If it passes, no failures to capture
            console.log(`${colors.green}✅ All tests pass${colors.reset}`);

        } catch (error) {
            // Jest returns error code even with failing tests
            let fullOutput = '';

            if (error.stdout) {
                fullOutput += error.stdout;
            }

            if (error.stderr) {
                fullOutput += '\n' + error.stderr;
            }

            if (fullOutput) {
                // Try to parse JSON first if it exists
                try {
                    const jsonMatch = fullOutput.match(/\{[\s\S]*"success"[\s\S]*\}/);
                    if (jsonMatch) {
                        const testResults = JSON.parse(jsonMatch[0]);
                        this.processTestResults(testResults);
                    }
                } catch (parseError) {
                    // Ignore JSON parsing error
                }

                // Always parse detailed output to capture failures
                this.parseDetailedTestOutput(fullOutput);

                // Fallback to capture at least the summary
                this.parseTestErrorsFromOutput(fullOutput);
            } else {
                console.error(`${colors.red}❌ No test output to analyze${colors.reset}`);
            }
        }
    }

    processTestResults(testResults) {
        if (!testResults) {
            console.log(`${colors.yellow}⚠️  No test results to process${colors.reset}`);
            return;
        }

        // Process test failures
        if (testResults.testResults && Array.isArray(testResults.testResults)) {
            testResults.testResults.forEach(suiteResult => {
                if (suiteResult.assertionResults && Array.isArray(suiteResult.assertionResults)) {
                    suiteResult.assertionResults.forEach(testResult => {
                        if (testResult.status === 'failed') {
                            this.reportData.testFailures.push({
                                suite: path.basename(suiteResult.name || 'Unknown'),
                                test: testResult.title || 'Unknown test',
                                error: Array.isArray(testResult.failureMessages)
                                    ? testResult.failureMessages.join('\n')
                                    : (testResult.failureMessages || 'No error message'),
                                duration: testResult.duration || 0,
                                file: suiteResult.name
                            });
                        }
                    });
                }

                // Process compilation errors at suite level
                if (suiteResult.message && suiteResult.message.includes('error TS')) {
                    this.parseCompilationErrorsFromMessage(suiteResult.message, suiteResult.name);
                }
            });
        }

        // Log summary
        if (testResults.numFailedTests !== undefined) {
            console.log(`${colors.cyan}📊 Jest Summary: ${testResults.numPassedTests || 0} passed, ${testResults.numFailedTests} failed${colors.reset}`);
        }
    }

    parseCompilationErrorsFromMessage(message, fileName) {
        if (!message) return;

        const cleanMessage = this.cleanAnsiCodes(message);
        const lines = cleanMessage.split('\n');

        lines.forEach(line => {
            if (line.includes('error TS')) {
                // Try different TypeScript error patterns
                let tsMatch = line.match(/(.+?)\((\d+),(\d+)\):\s*error\s+(TS\d+):\s*(.+)/);
                if (!tsMatch) {
                    tsMatch = line.match(/(.+?):(\d+):(\d+)\s*-\s*error\s+(TS\d+):\s*(.+)/);
                }
                if (!tsMatch) {
                    tsMatch = line.match(/(TS\d+):\s*(.+)/);
                    if (tsMatch) {
                        this.reportData.compilationErrors.push({
                            file: fileName || 'Unknown',
                            line: 0,
                            column: 0,
                            code: tsMatch[1],
                            message: this.cleanAnsiCodes(tsMatch[2])
                        });
                    }
                } else {
                    this.reportData.compilationErrors.push({
                        file: this.cleanAnsiCodes(tsMatch[1]),
                        line: parseInt(tsMatch[2]) || 0,
                        column: parseInt(tsMatch[3]) || 0,
                        code: tsMatch[4],
                        message: this.cleanAnsiCodes(tsMatch[5])
                    });
                }
            }
        });
    }

    parseDetailedTestOutput(output) {
        if (!output) return;

        const cleanOutput = this.cleanAnsiCodes(output);
        const lines = cleanOutput.split('\n');
        let currentSuite = null;
        let currentTest = null;
        let inErrorBlock = false;
        let errorLines = [];
        let captureNext = false;

        lines.forEach((line, index) => {
            const cleanLine = line.trim();

            // Detect failing test suites
            if (cleanLine.includes('FAIL') && (cleanLine.includes('.test.ts') || cleanLine.includes('.test.js'))) {
                const match = cleanLine.match(/FAIL.*?([^\s]+\.test\.[tj]s)/);
                if (match) {
                    currentSuite = path.basename(match[1]);
                }
            }

            // Detect individual failing tests with ●
            if (cleanLine.startsWith('●')) {
                // Save previous test if it exists
                if (currentTest && errorLines.length > 0) {
                    this.addDetailedTestFailure(currentSuite, currentTest, errorLines.join('\n'));
                }

                // New failing test
                currentTest = cleanLine.replace(/^●\s*/, '').trim();
                inErrorBlock = true;
                errorLines = [];
                captureNext = true;
            }

            // Capture error details
            if (inErrorBlock && currentTest) {
                // Capture important errors
                if (cleanLine.includes('expect(') || cleanLine.includes('Expected:') || cleanLine.includes('Received:') ||
                    cleanLine.includes('TypeError:') || cleanLine.includes('Error:') || cleanLine.includes('is not a function') ||
                    cleanLine.match(/^\s*>\s*\d+\s*\|/) || cleanLine.match(/^\s*\d+\s*\|/) ||
                    (captureNext && cleanLine.length > 5)) {

                    errorLines.push(cleanLine);
                    captureNext = false;
                }

                // End of error block
                if (cleanLine.startsWith('●') || cleanLine.includes('FAIL') ||
                    (cleanLine === '' && errorLines.length > 2) || index === lines.length - 1) {

                    if (currentTest && errorLines.length > 0) {
                        this.addDetailedTestFailure(currentSuite, currentTest, errorLines.join('\n'));
                    }

                    if (!cleanLine.startsWith('●')) {
                        inErrorBlock = false;
                        currentTest = null;
                        errorLines = [];
                    }
                }
            }
        });

        // Add last test if it exists
        if (currentTest && errorLines.length > 0) {
            this.addDetailedTestFailure(currentSuite, currentTest, errorLines.join('\n'));
        }
    }

    addDetailedTestFailure(suite, test, errorDetails) {
        // Avoid duplicates
        const existingFailure = this.reportData.testFailures.find(f =>
            f.suite === suite && f.test === test
        );

        if (!existingFailure) {
            this.reportData.testFailures.push({
                suite: suite || 'Unknown Suite',
                test: test,
                error: errorDetails || 'Test failed - no detailed error captured',
                file: suite
            });
        }
    }

    parseTestErrorsFromOutput(output) {
        // Simplified fallback method
        if (!output) return;

        const cleanOutput = this.cleanAnsiCodes(output);
        if (cleanOutput.includes('Tests:') && cleanOutput.includes('failed')) {
            const summaryMatch = cleanOutput.match(/(\d+)\s+failed/);
            if (summaryMatch) {
                const failedCount = parseInt(summaryMatch[1]);
                if (failedCount > 0 && this.reportData.testFailures.length === 0) {
                    this.reportData.testFailures.push({
                        suite: 'Jest Summary',
                        test: 'Tests Failed',
                        error: `${failedCount} test(s) failed - run 'npm test' to see details`,
                        file: 'Multiple files'
                    });
                }
            }
        }
    }

    checkTypeScriptErrors() {
        console.log(`${colors.blue}🔍 Checking TypeScript errors...${colors.reset}`);

        try {
            execSync('npx tsc --noEmit', {
                cwd: path.join(__dirname, '..'),
                stdio: 'pipe'
            });
        } catch (error) {
            const errorOutput = error.stdout?.toString() || error.stderr?.toString() || '';
            const cleanOutput = this.cleanAnsiCodes(errorOutput);
            const lines = cleanOutput.split('\n').filter(line => line.trim());

            lines.forEach(line => {
                if (line.includes('error TS')) {
                    // Pattern for standard TypeScript errors
                    const match = line.match(/^(.+?)\((\d+),(\d+)\): error (TS\d+): (.+)$/);
                    if (match) {
                        this.reportData.compilationErrors.push({
                            file: this.cleanAnsiCodes(match[1]),
                            line: parseInt(match[2]),
                            column: parseInt(match[3]),
                            code: match[4],
                            message: this.cleanAnsiCodes(match[5])
                        });
                    } else {
                        // Alternative pattern for errors with different format
                        const altMatch = line.match(/(.+?):(\d+):(\d+)\s*-\s*error\s+(TS\d+):\s*(.+)/);
                        if (altMatch) {
                            this.reportData.compilationErrors.push({
                                file: this.cleanAnsiCodes(altMatch[1]),
                                line: parseInt(altMatch[2]),
                                column: parseInt(altMatch[3]),
                                code: altMatch[4],
                                message: this.cleanAnsiCodes(altMatch[5])
                            });
                        }
                    }
                }
            });
        }
    }

    loadCoverageData() {
        console.log(`${colors.blue}📊 Loading coverage data...${colors.reset}`);

        const coverageJsonPath = path.join(COVERAGE_DIR, 'coverage-final.json');

        if (!fs.existsSync(coverageJsonPath)) {
            console.log(`${colors.yellow}⚠️  No coverage data found${colors.reset}`);
            return;
        }

        try {
            const coverageData = JSON.parse(fs.readFileSync(coverageJsonPath, 'utf8'));
            this.reportData.coverage = this.processCoverageData(coverageData);
            this.reportData.globalScore = this.calculateGlobalScore(coverageData);
        } catch (error) {
            console.error(`${colors.red}❌ Error loading coverage:${colors.reset}`, error.message);
        }
    }

    processCoverageData(coverageData) {
        const processedData = {
            files: [],
            summary: {
                totalFiles: 0,
                statements: { total: 0, covered: 0, percent: 0 },
                functions: { total: 0, covered: 0, percent: 0 },
                branches: { total: 0, covered: 0, percent: 0 },
                lines: { total: 0, covered: 0, percent: 0 }
            }
        };

        Object.entries(coverageData).forEach(([filePath, fileCoverage]) => {
            const normalizedPath = filePath.replace(/\\/g, '/');

            // Extract meaningful directory path
            let directory = path.dirname(normalizedPath);

            // Clean up directory paths for better display
            if (directory === '.') {
                directory = 'Root';
            } else if (directory.startsWith('./')) {
                directory = directory.substring(2);
            } else if (directory.startsWith('/')) {
                directory = directory.substring(1);
            }

            // Simplify common paths
            if (directory.includes('src/')) {
                directory = directory.substring(directory.indexOf('src/'));
            }

            // Calculate metrics for this file
            const statements = Object.keys(fileCoverage.s || {});
            const coveredStmts = Object.values(fileCoverage.s || {}).filter(count => count > 0);
            const stmtsPercent = statements.length > 0 ? (coveredStmts.length / statements.length) * 100 : 0;

            const functions = Object.keys(fileCoverage.f || {});
            const coveredFuncs = Object.values(fileCoverage.f || {}).filter(count => count > 0);
            const funcsPercent = functions.length > 0 ? (coveredFuncs.length / functions.length) * 100 : 0;

            const branches = Object.keys(fileCoverage.b || {});
            let branchCount = 0, coveredBranchCount = 0;
            branches.forEach(branchKey => {
                const branchArray = fileCoverage.b[branchKey];
                branchCount += branchArray.length;
                coveredBranchCount += branchArray.filter(count => count > 0).length;
            });
            const branchesPercent = branchCount > 0 ? (coveredBranchCount / branchCount) * 100 : 0;

            // Lines are in statementMap, not in 'l'
            const lines = Object.keys(fileCoverage.statementMap || {});
            const coveredLns = Object.values(fileCoverage.s || {}).filter(count => count > 0);
            const linesPercent = lines.length > 0 ? (coveredLns.length / lines.length) * 100 : 0;

            // Add to processed data
            processedData.files.push({
                path: normalizedPath,
                name: path.basename(normalizedPath),
                directory: directory,
                statements: { total: statements.length, covered: coveredStmts.length, percent: stmtsPercent },
                functions: { total: functions.length, covered: coveredFuncs.length, percent: funcsPercent },
                branches: { total: branchCount, covered: coveredBranchCount, percent: branchesPercent },
                lines: { total: lines.length, covered: coveredLns.length, percent: linesPercent }
            });

            // Accumulate totals
            processedData.summary.statements.total += statements.length;
            processedData.summary.statements.covered += coveredStmts.length;
            processedData.summary.functions.total += functions.length;
            processedData.summary.functions.covered += coveredFuncs.length;
            processedData.summary.branches.total += branchCount;
            processedData.summary.branches.covered += coveredBranchCount;
            processedData.summary.lines.total += lines.length;
            processedData.summary.lines.covered += coveredLns.length;
        });

        // Calculate global percentages
        processedData.summary.totalFiles = processedData.files.length;
        processedData.summary.statements.percent = processedData.summary.statements.total > 0
            ? (processedData.summary.statements.covered / processedData.summary.statements.total) * 100 : 0;
        processedData.summary.functions.percent = processedData.summary.functions.total > 0
            ? (processedData.summary.functions.covered / processedData.summary.functions.total) * 100 : 0;
        processedData.summary.branches.percent = processedData.summary.branches.total > 0
            ? (processedData.summary.branches.covered / processedData.summary.branches.total) * 100 : 0;
        processedData.summary.lines.percent = processedData.summary.lines.total > 0
            ? (processedData.summary.lines.covered / processedData.summary.lines.total) * 100 : 0;

        return processedData;
    }

    calculateGlobalScore(coverageData) {
        let totalStatements = 0, coveredStatements = 0;
        let totalFunctions = 0, coveredFunctions = 0;
        let totalBranches = 0, coveredBranches = 0;
        let totalLines = 0, coveredLines = 0;

        Object.values(coverageData).forEach(fileCoverage => {
            totalStatements += Object.keys(fileCoverage.s || {}).length;
            coveredStatements += Object.values(fileCoverage.s || {}).filter(count => count > 0).length;

            totalFunctions += Object.keys(fileCoverage.f || {}).length;
            coveredFunctions += Object.values(fileCoverage.f || {}).filter(count => count > 0).length;

            const branches = Object.keys(fileCoverage.b || {});
            branches.forEach(branchKey => {
                const branchArray = fileCoverage.b[branchKey];
                totalBranches += branchArray.length;
                coveredBranches += branchArray.filter(count => count > 0).length;
            });

            totalLines += Object.keys(fileCoverage.statementMap || {}).length;
            coveredLines += Object.values(fileCoverage.s || {}).filter(count => count > 0).length;
        });

        const statementsPercent = totalStatements > 0 ? (coveredStatements / totalStatements) * 100 : 0;
        const functionsPercent = totalFunctions > 0 ? (coveredFunctions / totalFunctions) * 100 : 0;
        const branchesPercent = totalBranches > 0 ? (coveredBranches / totalBranches) * 100 : 0;
        const linesPercent = totalLines > 0 ? (coveredLines / totalLines) * 100 : 0;

        return (statementsPercent + functionsPercent + branchesPercent + linesPercent) / 4;
    }

    generateHtmlReport() {
        console.log(`${colors.blue}📝 Generating HTML report...${colors.reset}`);

        const html = this.buildHtmlContent();
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const reportPath = path.join(REPORTS_DIR, `test-report-${timestamp}.html`);
        const latestReportPath = path.join(REPORTS_DIR, 'latest-test-report.html');

        fs.writeFileSync(reportPath, html, 'utf8');
        fs.writeFileSync(latestReportPath, html, 'utf8');

        return { reportPath, latestReportPath };
    }

    buildHtmlContent() {
        const globalScore = this.reportData.globalScore || 0;
        const errorCount = this.reportData.compilationErrors.length + this.reportData.testFailures.length;

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Backend Test Report - ${new Date(this.reportData.timestamp).toLocaleString('en-US')}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        .header { background: white; padding: 30px; border-radius: 10px; margin-bottom: 20px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header h1 { color: #2563eb; margin-bottom: 10px; }
        .header .meta { color: #666; font-size: 14px; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-bottom: 30px; }
        .summary-card { background: white; padding: 25px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); text-align: center; }
        .summary-card h3 { margin-bottom: 15px; color: #374151; }
        .score { font-size: 3em; font-weight: bold; margin: 10px 0; }
        .score.excellent { color: #10b981; }
        .score.good { color: #06b6d4; }
        .score.warning { color: #f59e0b; }
        .score.danger { color: #ef4444; }
        .error-count { font-size: 2em; font-weight: bold; color: #ef4444; }
        .section { background: white; margin-bottom: 20px; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .section-header { background: #f8fafc; padding: 20px; border-bottom: 1px solid #e5e7eb; }
        .section-header h2 { color: #374151; }
        .section-content { padding: 20px; }
        table { width: 100%; border-collapse: collapse; background: white; }
        .coverage-table { box-shadow: 0 1px 3px rgba(0,0,0,0.1); border-radius: 8px; overflow: hidden; }
        .coverage-table tbody tr:hover { background-color: #f9fafb; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
        th { background: #f8fafc; font-weight: 600; color: #374151; }
        .folder-header { background: #e5e7eb; font-weight: bold; color: #374151; font-style: italic; }
        .folder-header td { padding: 8px 12px; font-size: 14px; }
        .percent-cell { 
          font-family: 'Monaco', 'Menlo', 'Consolas', monospace; 
          font-weight: bold; 
          text-align: right; 
          padding: 12px;
          color: #1f2937;
        }
        .percent-cell.excellent { background-color: #d1fae5; border-left: 4px solid #10b981; }
        .percent-cell.good { background-color: #e0f2fe; border-left: 4px solid #06b6d4; }
        .percent-cell.warning { background-color: #fef3c7; border-left: 4px solid #f59e0b; }
        .percent-cell.danger { background-color: #fee2e2; border-left: 4px solid #ef4444; }
        .file-name { font-family: 'Monaco', 'Menlo', 'Consolas', monospace; font-size: 13px; padding-left: 20px; }
        .coverage-table th:first-child { text-align: left; }
        .coverage-table th:not(:first-child) { text-align: right; }
        .summary-percent { 
          font-family: 'Monaco', 'Menlo', 'Consolas', monospace; 
          font-weight: bold; 
          padding: 4px 8px;
          border-radius: 4px;
          color: #1f2937;
        }
        .summary-percent.excellent { background-color: #d1fae5; border: 1px solid #10b981; }
        .summary-percent.good { background-color: #e0f2fe; border: 1px solid #06b6d4; }
        .summary-percent.warning { background-color: #fef3c7; border: 1px solid #f59e0b; }
        .summary-percent.danger { background-color: #fee2e2; border: 1px solid #ef4444; }
        .error-item { background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 15px; margin-bottom: 15px; }
        .error-item h4 { color: #dc2626; margin-bottom: 8px; }
        .error-item .error-details { font-family: 'Monaco', 'Menlo', monospace; font-size: 13px; color: #666; background: #f9fafb; padding: 10px; border-radius: 4px; margin-top: 8px; overflow-x: auto; }
        .no-data { text-align: center; color: #6b7280; padding: 40px; }
        .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; }
        .badge.success { background: #d1fae5; color: #065f46; }
        .badge.warning { background: #fef3c7; color: #92400e; }
        .badge.danger { background: #fee2e2; color: #991b1b; }
        .progress-bar { width: 100%; height: 8px; background: #e5e7eb; border-radius: 4px; overflow: hidden; }
        .progress-fill { height: 100%; transition: width 0.3s ease; }
        .progress-fill.excellent { background: #10b981; }
        .progress-fill.good { background: #06b6d4; }
        .progress-fill.warning { background: #f59e0b; }
        .progress-fill.danger { background: #ef4444; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🧪 Backend Test Report</h1>
            <div class="meta">
                Generated on ${new Date(this.reportData.timestamp).toLocaleString('en-US')} • 
                AWS Partner Alliance Suite
            </div>
        </div>

        <div class="summary">
            <div class="summary-card">
                <h3>📊 Global Coverage Score</h3>
                <div class="score ${this.getScoreClass(globalScore)}">${globalScore.toFixed(1)}%</div>
                <div class="progress-bar">
                    <div class="progress-fill ${this.getScoreClass(globalScore)}" style="width: ${globalScore}%"></div>
                </div>
            </div>
            <div class="summary-card">
                <h3>🐛 Identified Errors</h3>
                <div class="error-count">${errorCount}</div>
                <div style="margin-top: 10px;">
                    <span class="badge ${errorCount === 0 ? 'success' : 'danger'}">
                        ${errorCount === 0 ? 'No errors' : errorCount + ' error(s)'}
                    </span>
                </div>
            </div>
        </div>

        ${this.buildCoverageSection()}
        ${this.buildCompilationErrorsSection()}
        ${this.buildTestFailuresSection()}
    </div>
</body>
</html>`;
    }

    buildCoverageSection() {
        if (!this.reportData.coverage) {
            return `
        <div class="section">
            <div class="section-header">
                <h2>📊 Test Coverage</h2>
            </div>
            <div class="section-content">
                <div class="no-data">No coverage data available</div>
            </div>
        </div>`;
        }

        const coverage = this.reportData.coverage;
        const summary = coverage.summary;

        // Group files by directory and sort them
        const filesByDirectory = {};
        coverage.files.forEach(file => {
            const dir = file.directory === '.' ? 'Root' : file.directory;
            if (!filesByDirectory[dir]) {
                filesByDirectory[dir] = [];
            }
            filesByDirectory[dir].push(file);
        });

        // Sort directories and files within each directory
        const sortedDirectories = Object.keys(filesByDirectory).sort();

        let filesTable = '';
        sortedDirectories.forEach(directory => {
            // Add folder header
            filesTable += `
        <tr class="folder-header">
            <td colspan="5">📁 ${this.escapeHtml(directory)}</td>
        </tr>`;

            // Sort files within directory
            const sortedFiles = filesByDirectory[directory].sort((a, b) => a.name.localeCompare(b.name));

            // Add files in this directory
            sortedFiles.forEach(file => {
                filesTable += `
          <tr>
              <td class="file-name">${this.escapeHtml(file.name)}</td>
              <td class="percent-cell ${this.getPercentClass(file.statements.percent)}">${file.statements.percent.toFixed(1)}%</td>
              <td class="percent-cell ${this.getPercentClass(file.functions.percent)}">${file.functions.percent.toFixed(1)}%</td>
              <td class="percent-cell ${this.getPercentClass(file.branches.percent)}">${file.branches.percent.toFixed(1)}%</td>
              <td class="percent-cell ${this.getPercentClass(file.lines.percent)}">${file.lines.percent.toFixed(1)}%</td>
          </tr>`;
            });
        });

        return `
        <div class="section">
            <div class="section-header">
                <h2>📊 Test Coverage</h2>
            </div>
            <div class="section-content">
                <div style="margin-bottom: 30px;">
                    <h3 style="margin-bottom: 15px;">Global Summary</h3>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px;">
                        <div style="background: #f9fafb; padding: 15px; border-radius: 8px; border: 1px solid #e5e7eb;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <strong>Statements:</strong> 
                                <span class="summary-percent ${this.getPercentClass(summary.statements.percent)}">${summary.statements.percent.toFixed(1)}%</span>
                            </div>
                            <div style="font-size: 13px; color: #6b7280; margin-bottom: 8px;">${summary.statements.covered}/${summary.statements.total} covered</div>
                            <div class="progress-bar">
                                <div class="progress-fill ${this.getPercentClass(summary.statements.percent)}" style="width: ${summary.statements.percent}%"></div>
                            </div>
                        </div>
                        <div style="background: #f9fafb; padding: 15px; border-radius: 8px; border: 1px solid #e5e7eb;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <strong>Functions:</strong>
                                <span class="summary-percent ${this.getPercentClass(summary.functions.percent)}">${summary.functions.percent.toFixed(1)}%</span>
                            </div>
                            <div style="font-size: 13px; color: #6b7280; margin-bottom: 8px;">${summary.functions.covered}/${summary.functions.total} covered</div>
                            <div class="progress-bar">
                                <div class="progress-fill ${this.getPercentClass(summary.functions.percent)}" style="width: ${summary.functions.percent}%"></div>
                            </div>
                        </div>
                        <div style="background: #f9fafb; padding: 15px; border-radius: 8px; border: 1px solid #e5e7eb;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <strong>Branches:</strong>
                                <span class="summary-percent ${this.getPercentClass(summary.branches.percent)}">${summary.branches.percent.toFixed(1)}%</span>
                            </div>
                            <div style="font-size: 13px; color: #6b7280; margin-bottom: 8px;">${summary.branches.covered}/${summary.branches.total} covered</div>
                            <div class="progress-bar">
                                <div class="progress-fill ${this.getPercentClass(summary.branches.percent)}" style="width: ${summary.branches.percent}%"></div>
                            </div>
                        </div>
                        <div style="background: #f9fafb; padding: 15px; border-radius: 8px; border: 1px solid #e5e7eb;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <strong>Lines:</strong>
                                <span class="summary-percent ${this.getPercentClass(summary.lines.percent)}">${summary.lines.percent.toFixed(1)}%</span>
                            </div>
                            <div style="font-size: 13px; color: #6b7280; margin-bottom: 8px;">${summary.lines.covered}/${summary.lines.total} covered</div>
                            <div class="progress-bar">
                                <div class="progress-fill ${this.getPercentClass(summary.lines.percent)}" style="width: ${summary.lines.percent}%"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <h3 style="margin-bottom: 15px;">File Details</h3>
                <table class="coverage-table">
                    <thead>
                        <tr>
                            <th style="text-align: left;">File</th>
                            <th style="text-align: right;">Statements</th>
                            <th style="text-align: right;">Functions</th>
                            <th style="text-align: right;">Branches</th>
                            <th style="text-align: right;">Lines</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filesTable}
                    </tbody>
                </table>
            </div>
        </div>`;
    }

    buildCompilationErrorsSection() {
        const errors = this.reportData.compilationErrors;

        if (errors.length === 0) {
            return `
        <div class="section">
            <div class="section-header">
                <h2>🔧 TypeScript Compilation Errors</h2>
            </div>
            <div class="section-content">
                <div class="no-data">
                    <span class="badge success">✅ No compilation errors</span>
                </div>
            </div>
        </div>`;
        }

        // Group errors by file for better readability
        const errorsByFile = {};
        errors.forEach(error => {
            const fileName = path.basename(error.file || 'Unknown');
            if (!errorsByFile[fileName]) {
                errorsByFile[fileName] = [];
            }
            errorsByFile[fileName].push(error);
        });

        let errorsHtml = '';
        Object.entries(errorsByFile).forEach(([fileName, fileErrors]) => {
            errorsHtml += `
        <div class="error-item">
          <h4>🔴 ${this.escapeHtml(fileName)} (${fileErrors.length} error${fileErrors.length > 1 ? 's' : ''})</h4>
          <div style="margin-bottom: 10px;">
            <span class="badge danger">${fileErrors.length} error${fileErrors.length > 1 ? 's' : ''}</span>
          </div>`;

            fileErrors.forEach(error => {
                const location = error.line && error.column
                    ? `Line ${error.line}, Column ${error.column}`
                    : 'Unknown position';

                errorsHtml += `
          <div style="margin-bottom: 15px; padding-left: 15px; border-left: 3px solid #ef4444;">
            <div style="margin-bottom: 5px;">
              <span class="badge warning">${this.escapeHtml(error.code || 'TS Error')}</span>
              <span style="margin-left: 8px; font-size: 12px; color: #6b7280;">${location}</span>
            </div>
            <div class="error-details">${this.escapeHtml(error.message || 'Error message not available')}</div>
          </div>`;
            });

            errorsHtml += `</div>`;
        });

        return `
        <div class="section">
            <div class="section-header">
                <h2>🔧 TypeScript Compilation Errors</h2>
                <div style="margin-top: 8px;">
                    <span class="badge danger">${errors.length} error${errors.length > 1 ? 's' : ''} found</span>
                </div>
            </div>
            <div class="section-content">
                ${errorsHtml}
            </div>
        </div>`;
    }

    buildTestFailuresSection() {
        const failures = this.reportData.testFailures;

        if (failures.length === 0) {
            return `
        <div class="section">
            <div class="section-header">
                <h2>🧪 Test Failures</h2>
            </div>
            <div class="section-content">
                <div class="no-data">
                    <span class="badge success">✅ All tests pass</span>
                </div>
            </div>
        </div>`;
        }

        // Group failures by test suite
        const failuresBySuite = {};
        failures.forEach(failure => {
            const suiteName = failure.suite || 'Unknown suite';
            if (!failuresBySuite[suiteName]) {
                failuresBySuite[suiteName] = [];
            }
            failuresBySuite[suiteName].push(failure);
        });

        let failuresHtml = '';
        Object.entries(failuresBySuite).forEach(([suiteName, suiteFailures]) => {
            failuresHtml += `
        <div class="error-item">
          <h4>🔴 ${this.escapeHtml(suiteName)} (${suiteFailures.length} failure${suiteFailures.length > 1 ? 's' : ''})</h4>
          <div style="margin-bottom: 10px;">
            <span class="badge danger">${suiteFailures.length} test${suiteFailures.length > 1 ? 's' : ''} failed</span>
            <span style="margin-left: 10px; font-family: 'Monaco', 'Menlo', monospace; font-size: 12px; color: #6b7280;">
              ${this.escapeHtml(suiteFailures[0].file || 'Unknown file')}
            </span>
          </div>`;

            suiteFailures.forEach(failure => {
                const duration = failure.duration ? `${failure.duration}ms` : 'Unknown duration';

                failuresHtml += `
          <div style="margin-bottom: 15px; padding-left: 15px; border-left: 3px solid #ef4444;">
            <div style="margin-bottom: 5px;">
              <strong>${this.escapeHtml(failure.test || 'Unknown test')}</strong>
              <span class="badge warning" style="margin-left: 8px;">${duration}</span>
            </div>
            <div class="error-details">${this.escapeHtml(failure.error || 'Error message not available')}</div>
          </div>`;
            });

            failuresHtml += `</div>`;
        });

        return `
        <div class="section">
            <div class="section-header">
                <h2>🧪 Test Failures</h2>
                <div style="margin-top: 8px;">
                    <span class="badge danger">${failures.length} test${failures.length > 1 ? 's' : ''} failed</span>
                </div>
            </div>
            <div class="section-content">
                ${failuresHtml}
            </div>
        </div>`;
    }

    getScoreClass(score) {
        if (score >= 90) return 'excellent';
        if (score >= 80) return 'good';
        if (score >= 70) return 'warning';
        return 'danger';
    }

    getPercentClass(percent) {
        if (percent >= 90) return 'excellent';
        if (percent >= 80) return 'good';
        if (percent >= 70) return 'warning';
        return 'danger';
    }

    escapeHtml(text) {
        if (!text) return '';

        // Clean ANSI escape codes (terminal colors)
        const cleanText = text.replace(/\x1b\[[0-9;]*m/g, '');

        // Escape HTML characters
        return cleanText.replace(/[&<>"']/g, (m) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[m]));
    }

    cleanAnsiCodes(text) {
        if (!text) return '';
        // Remove all ANSI escape codes - complete regex
        return text
            .replace(/\x1b\[[0-9;]*[mGKHF]/g, '')  // Standard ESC codes
            .replace(/\[[\d;]*m/g, '')             // Codes without ESC
            .replace(/\[\d+m/g, '')                // Simple codes
            .replace(/\[0m/g, '')                  // Specific reset
            .replace(/\[\d{1,3}m/g, '');           // Color codes
    }

    displayTerminalSummary() {
        const globalScore = this.reportData.globalScore || 0;
        const errorCount = this.reportData.compilationErrors.length + this.reportData.testFailures.length;

        let scoreColor = colors.red;
        let scoreIcon = '🔴';

        if (globalScore >= 90) {
            scoreColor = colors.green;
            scoreIcon = '✅';
        } else if (globalScore >= 80) {
            scoreColor = colors.cyan;
            scoreIcon = '🟢';
        } else if (globalScore >= 70) {
            scoreColor = colors.yellow;
            scoreIcon = '🟡';
        }

        let errorColor = colors.green;
        let errorIcon = '✅';

        if (errorCount > 0) {
            errorColor = colors.red;
            errorIcon = '❌';
        }

        console.log(`\n${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}`);
        console.log(`${colors.bright}${colors.blue}                    📊 REPORT SUMMARY                        ${colors.reset}`);
        console.log(`${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}`);
        console.log(`${colors.bright}📊 Global Coverage Score: ${scoreColor}${globalScore.toFixed(1)}%${colors.reset} ${scoreIcon}`);
        console.log(`${colors.bright}🐛 Identified Errors:     ${errorColor}${errorCount}${colors.reset} ${errorIcon}`);
        console.log(`${colors.bright}═══════════════════════════════════════════════════════════════${colors.reset}\n`);
    }

    async generate() {
        try {
            this.ensureReportsDirectory();

            // Run tests and collect data
            await this.runTests();
            this.checkTypeScriptErrors();
            this.loadCoverageData();

            // Calculate total error count
            this.reportData.errorCount = this.reportData.compilationErrors.length + this.reportData.testFailures.length;

            // Generate HTML report
            const { reportPath, latestReportPath } = this.generateHtmlReport();

            // Display summary in terminal
            this.displayTerminalSummary();

            console.log(`${colors.green}✅ HTML report generated:${colors.reset}`);
            console.log(`   📄 ${reportPath}`);
            console.log(`   🔗 ${latestReportPath}`);

            return {
                success: true,
                reportPath,
                latestReportPath,
                globalScore: this.reportData.globalScore,
                errorCount: this.reportData.errorCount
            };

        } catch (error) {
            console.error(`${colors.red}❌ Error generating report:${colors.reset}`, error.message);
            return {
                success: false,
                error: error.message
            };
        }
    }
}

// Script execution
async function main() {
    const generator = new TestReportGenerator();
    const result = await generator.generate();

    if (!result.success) {
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { TestReportGenerator };