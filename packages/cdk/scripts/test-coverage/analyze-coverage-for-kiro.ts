#!/usr/bin/env node

/**
 * Script d'analyse de couverture optimisé pour Kiro
 * 
 * Lit coverage-final.json et génère un rapport JSON concis
 * contenant uniquement les lignes/branches non couvertes.
 * 
 * Usage: npm run coverage:kiro
 * Output: coverage/kiro-analysis.json
 */

import * as fs from 'fs';
import * as path from 'path';

const COVERAGE_FILE = path.join(__dirname, '../../coverage/coverage-final.json');
const OUTPUT_FILE = path.join(__dirname, '../../coverage/kiro-analysis.json');

interface CoverageData {
  [filePath: string]: {
    s: { [key: string]: number };
    b: { [key: string]: number[] };
    statementMap: { [key: string]: { start: { line: number } } };
    branchMap: {
      [key: string]: {
        type: string;
        locations: Array<{ start: { line: number } }>;
      };
    };
  };
}

interface UncoveredBranch {
  line: number;
  type: string;
}

interface FileAnalysis {
  path: string;
  coverage: string;
  uncoveredLines: number[];
  uncoveredBranches: string[];
}

interface Analysis {
  timestamp: string;
  summary: {
    totalFiles: number;
    filesWithIssues: number;
    uncoveredLines: number;
    uncoveredBranches: number;
  };
  files: FileAnalysis[];
}

function analyzeCoverage(): void {
  // Lecture du fichier de couverture
  if (!fs.existsSync(COVERAGE_FILE)) {
    console.error('❌ Fichier coverage-final.json introuvable. Lancez d\'abord: npm test');
    process.exit(1);
  }

  const coverageData: CoverageData = JSON.parse(fs.readFileSync(COVERAGE_FILE, 'utf8'));
  
  const analysis: Analysis = {
    timestamp: new Date().toISOString(),
    summary: {
      totalFiles: 0,
      filesWithIssues: 0,
      uncoveredLines: 0,
      uncoveredBranches: 0
    },
    files: []
  };

  // Analyse de chaque fichier
  for (const [filePath, fileData] of Object.entries(coverageData)) {
    // Ignorer node_modules et fichiers de test
    if (filePath.includes('node_modules') || filePath.includes('.test.')) {
      continue;
    }

    analysis.summary.totalFiles++;

    const uncoveredLines: number[] = [];
    const uncoveredBranches: UncoveredBranch[] = [];

    // Analyser les lignes non couvertes
    for (const [lineNum, count] of Object.entries(fileData.s)) {
      if (count === 0) {
        const line = parseInt(fileData.statementMap[lineNum].start.line.toString());
        uncoveredLines.push(line);
      }
    }

    // Analyser les branches non couvertes
    for (const [branchNum, branch] of Object.entries(fileData.b)) {
      branch.forEach((count, index) => {
        if (count === 0) {
          const branchData = fileData.branchMap[branchNum];
          const line = branchData.locations[index].start.line;
          uncoveredBranches.push({
            line,
            type: branchData.type
          });
        }
      });
    }

    // Ajouter uniquement les fichiers avec des problèmes
    if (uncoveredLines.length > 0 || uncoveredBranches.length > 0) {
      analysis.summary.filesWithIssues++;
      analysis.summary.uncoveredLines += uncoveredLines.length;
      analysis.summary.uncoveredBranches += uncoveredBranches.length;

      // Calculer le pourcentage de couverture
      const totalStatements = Object.keys(fileData.s).length;
      const coveredStatements = Object.values(fileData.s).filter(c => c > 0).length;
      const coverage = totalStatements > 0 
        ? Math.round((coveredStatements / totalStatements) * 100) 
        : 100;

      analysis.files.push({
        path: filePath.replace(process.cwd(), '').replace(/\\/g, '/'),
        coverage: `${coverage}%`,
        uncoveredLines: uncoveredLines.sort((a, b) => a - b),
        uncoveredBranches: uncoveredBranches
          .sort((a, b) => a.line - b.line)
          .map(b => `${b.line} (${b.type})`)
      });
    }
  }

  // Trier les fichiers par nombre de lignes non couvertes (décroissant)
  analysis.files.sort((a, b) => 
    b.uncoveredLines.length - a.uncoveredLines.length
  );

  // Écrire le résultat
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(analysis, null, 2));

  // Affichage minimal dans la console
  console.log('✅ Analyse terminée');
  console.log(`📊 ${analysis.summary.filesWithIssues}/${analysis.summary.totalFiles} fichiers avec couverture incomplète`);
  console.log(`📝 ${analysis.summary.uncoveredLines} lignes non couvertes`);
  console.log(`🔀 ${analysis.summary.uncoveredBranches} branches non couvertes`);
  console.log(`📄 Rapport: ${OUTPUT_FILE.replace(process.cwd(), '.')}`);
}

try {
  analyzeCoverage();
} catch (error) {
  console.error('❌ Erreur:', (error as Error).message);
  process.exit(1);
}
