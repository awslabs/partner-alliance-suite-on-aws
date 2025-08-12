#!/usr/bin/env ts-node

/**
 * Script de vérification des corrections apportées au frontend
 */

import * as fs from 'fs';
import * as path from 'path';

interface FixVerification {
  file: string;
  description: string;
  pattern: string;
  found: boolean;
  content?: string;
}

const fixes: FixVerification[] = [
  {
    file: 'frontend/src/lib/services/solution-matrix.service.ts',
    description: 'Correction de getByBusinessPlanId pour utiliser getPaginated',
    pattern: 'apiService.getPaginated\\(`\\$\\{this.BASE_PATH\\}`, \\{ businessPlanId \\}\\)',
    found: false
  },
  {
    file: 'frontend/src/lib/services/tab-data-manager.service.ts',
    description: 'Gestion des erreurs 404 pour matrix data',
    pattern: 'No matrix found.*returning null',
    found: false
  },
  {
    file: 'frontend/src/lib/services/tab-data-manager.service.ts',
    description: 'Gestion des erreurs 404 pour roadmap data',
    pattern: 'No roadmap found.*returning null',
    found: false
  },
  {
    file: 'frontend/src/lib/services/tab-data-manager.service.ts',
    description: 'Gestion des erreurs 404 pour SWOT data',
    pattern: 'No SWOT data found.*returning empty array',
    found: false
  },
  {
    file: 'frontend/src/lib/components/domains/business-plan/BusinessPlanTabs.svelte',
    description: 'Utilisation de debouncedLoadTabData pour éviter les boucles',
    pattern: 'debouncedLoadTabData\\(activeTab, 100\\)',
    found: false
  }
];

function verifyFrontendFixes() {
  console.log('🔍 Vérification des corrections apportées au frontend\n');

  let allFixesFound = true;

  for (const fix of fixes) {
    const filePath = path.join(process.cwd(), '..', fix.file);
    
    try {
      if (!fs.existsSync(filePath)) {
        console.log(`❌ Fichier non trouvé: ${fix.file}`);
        fix.found = false;
        allFixesFound = false;
        continue;
      }

      const content = fs.readFileSync(filePath, 'utf-8');
      const regex = new RegExp(fix.pattern, 'i');
      
      if (regex.test(content)) {
        console.log(`✅ ${fix.description}`);
        fix.found = true;
        
        // Extraire le contexte autour de la correction
        const lines = content.split('\n');
        const matchingLineIndex = lines.findIndex(line => regex.test(line));
        if (matchingLineIndex !== -1) {
          const start = Math.max(0, matchingLineIndex - 1);
          const end = Math.min(lines.length, matchingLineIndex + 2);
          fix.content = lines.slice(start, end).join('\n');
        }
      } else {
        console.log(`❌ ${fix.description}`);
        console.log(`   Pattern non trouvé: ${fix.pattern}`);
        fix.found = false;
        allFixesFound = false;
      }
    } catch (error) {
      console.log(`❌ Erreur lors de la lecture de ${fix.file}: ${error}`);
      fix.found = false;
      allFixesFound = false;
    }
  }

  console.log('\n📊 Résumé des corrections:');
  const foundCount = fixes.filter(f => f.found).length;
  console.log(`   ✅ Corrections trouvées: ${foundCount}/${fixes.length}`);
  
  if (allFixesFound) {
    console.log('\n🎉 Toutes les corrections ont été appliquées avec succès !');
    console.log('\n🚀 Prêt pour le test:');
    console.log('   1. cd frontend && npm run dev');
    console.log('   2. Ouvrez http://localhost:5173/dashboard/business-plan/6bb9303e-e5b8-422f-8ffc-d7e741b92de0');
    console.log('   3. Testez les onglets SWOT, Matrice et Roadmap');
  } else {
    console.log('\n⚠️ Certaines corrections sont manquantes. Vérifiez les fichiers ci-dessus.');
  }

  // Afficher les détails des corrections trouvées
  console.log('\n📝 Détails des corrections appliquées:');
  fixes.filter(f => f.found && f.content).forEach(fix => {
    console.log(`\n🔧 ${fix.description}:`);
    console.log('```');
    console.log(fix.content);
    console.log('```');
  });

  return allFixesFound;
}

// Exécution du script
if (require.main === module) {
  const success = verifyFrontendFixes();
  process.exit(success ? 0 : 1);
}