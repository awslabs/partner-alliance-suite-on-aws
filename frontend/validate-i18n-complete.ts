#!/usr/bin/env tsx

/**
 * Script de validation complète du système i18n
 * Combine tous les tests de validation, structure et chargement
 */

import { TranslationValidator } from './src/lib/i18n/tools/validate';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';

async function runCompleteValidation() {
  console.log('🚀 VALIDATION COMPLÈTE DU SYSTÈME I18N');
  console.log('=' .repeat(60));
  console.log();

  let totalErrors = 0;
  let totalWarnings = 0;

  try {
    // Créer le dossier reports s'il n'existe pas
    if (!existsSync('reports')) {
      mkdirSync('reports', { recursive: true });
    }

    // 1. Validation avec TranslationValidator
    console.log('1️⃣ VALIDATION AVEC TRANSLATIONVALIDATOR');
    console.log('-' .repeat(50));
    
    const localesPath = './src/lib/i18n/locales';
    const report = await TranslationValidator.validateAll(localesPath);

    console.log(`📁 Langues validées: ${report.metadata.validatedLocales.join(', ')}`);
    console.log(`🔑 Clés totales: ${report.summary.totalKeys}`);
    console.log(`❌ Erreurs: ${report.errors.length}`);
    console.log(`⚠️  Avertissements: ${report.warnings.length}`);
    console.log(`ℹ️  Informations: ${report.info.length}`);
    console.log(`⏱️  Durée: ${report.metadata.validationDuration}ms`);

    totalErrors += report.errors.length;
    totalWarnings += report.warnings.length;

    // Afficher les erreurs critiques
    if (report.errors.length > 0) {
      console.log('\n❌ ERREURS CRITIQUES:');
      report.errors.slice(0, 5).forEach((error, index) => {
        console.log(`   ${index + 1}. [${error.type}] ${error.locale ? `(${error.locale}) ` : ''}${error.key}: ${error.message}`);
      });
      if (report.errors.length > 5) {
        console.log(`   ... et ${report.errors.length - 5} autres erreurs`);
      }
    }

    // Exporter les rapports
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const jsonPath = join('reports', `validation-report-${timestamp}.json`);
    const htmlPath = join('reports', `validation-report-${timestamp}.html`);
    
    writeFileSync(jsonPath, TranslationValidator.exportReportAsJSON(report));
    writeFileSync(htmlPath, TranslationValidator.exportReportAsHTML(report));
    
    console.log(`\n📄 Rapports exportés:`);
    console.log(`   JSON: ${jsonPath}`);
    console.log(`   HTML: ${htmlPath}`);

    console.log('\n');

    // 2. Test de structure
    console.log('2️⃣ TEST DE STRUCTURE DES TRADUCTIONS');
    console.log('-' .repeat(50));
    
    try {
      execSync('npx tsx test-translation-structure.ts', { 
        stdio: 'inherit',
        cwd: process.cwd()
      });
      console.log('✅ Test de structure réussi');
    } catch (error) {
      console.log('❌ Test de structure échoué');
      totalErrors++;
    }

    console.log('\n');

    // 3. Tests unitaires
    console.log('3️⃣ TESTS UNITAIRES DE CHARGEMENT');
    console.log('-' .repeat(50));
    
    try {
      execSync('npm run test -- src/lib/i18n/tests/translation-loading.test.ts --run --reporter=verbose', { 
        stdio: 'inherit',
        cwd: process.cwd()
      });
      console.log('✅ Tests unitaires réussis');
    } catch (error) {
      console.log('❌ Tests unitaires échoués');
      totalErrors++;
    }

    console.log('\n');

    // 4. Résumé final
    console.log('📊 RÉSUMÉ FINAL');
    console.log('=' .repeat(60));
    
    if (totalErrors === 0) {
      console.log('🎉 VALIDATION COMPLÈTE RÉUSSIE !');
      console.log('✅ Toutes les validations sont passées avec succès');
      console.log('✅ Les traductions sont prêtes à être utilisées');
      
      if (totalWarnings > 0) {
        console.log(`⚠️  ${totalWarnings} avertissement(s) détecté(s) - à examiner mais non bloquant`);
      }
    } else {
      console.log('❌ VALIDATION ÉCHOUÉE');
      console.log(`💥 ${totalErrors} erreur(s) critique(s) détectée(s)`);
      console.log('🔧 Veuillez corriger les erreurs avant de continuer');
    }

    // Statistiques détaillées
    console.log('\n📈 STATISTIQUES DÉTAILLÉES:');
    for (const [locale, completeness] of Object.entries(report.summary.completeness)) {
      const translated = report.summary.translatedKeys[locale] || 0;
      const total = report.summary.totalKeys;
      console.log(`   ${locale.toUpperCase()}: ${translated}/${total} clés (${completeness}%)`);
    }

    // Recommandations
    console.log('\n💡 PROCHAINES ÉTAPES:');
    if (totalErrors === 0) {
      console.log('   1. ✅ Les traductions sont validées et prêtes');
      console.log('   2. 🚀 Vous pouvez commencer à remplacer les textes codés en dur');
      console.log('   3. 🧪 Testez le chargement des traductions dans l\'application');
      console.log('   4. 📝 Consultez les rapports HTML pour plus de détails');
    } else {
      console.log('   1. 🔧 Corrigez les erreurs critiques identifiées');
      console.log('   2. 🔄 Relancez cette validation');
      console.log('   3. 📝 Consultez les rapports pour plus de détails');
    }

    process.exit(totalErrors === 0 ? 0 : 1);

  } catch (error) {
    console.error('💥 Erreur lors de la validation complète:', error);
    process.exit(1);
  }
}

// Exécuter la validation complète
runCompleteValidation().catch(console.error);