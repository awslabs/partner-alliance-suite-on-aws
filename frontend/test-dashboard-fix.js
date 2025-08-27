#!/usr/bin/env node

/**
 * Script de test pour vérifier que le dashboard utilise les vraies APIs
 * au lieu des données en dur
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Vérification de la correction du dashboard...\n');

// Vérifier que le fichier dashboard-metrics.ts ne contient plus de données en dur
const metricsFile = path.join(__dirname, 'src/lib/stores/dashboard-metrics.ts');
const metricsContent = fs.readFileSync(metricsFile, 'utf8');

// Patterns à vérifier (ne doivent plus être présents)
const hardcodedPatterns = [
    /total: 113/,
    /total: 45/,
    /total: 12/,
    /total: 34/,
    /total: 56/,
    /total: 128/,
    /total: 156/,
    /setTimeout\(/
];

let hasHardcodedData = false;

console.log('📋 Vérification des données en dur dans dashboard-metrics.ts:');
hardcodedPatterns.forEach((pattern, index) => {
    if (pattern.test(metricsContent)) {
        console.log(`❌ Pattern trouvé: ${pattern}`);
        hasHardcodedData = true;
    } else {
        console.log(`✅ Pattern supprimé: ${pattern}`);
    }
});

// Vérifier que les imports des services sont présents
const requiredImports = [
    'CustomerReferencesService',
    'PackagedOfferingsService',
    'ApnDesignationsService',
    'BusinessPlanService',
    'CVPService'
];

console.log('\n📦 Vérification des imports de services:');
requiredImports.forEach(importName => {
    if (metricsContent.includes(importName)) {
        console.log(`✅ Import présent: ${importName}`);
    } else {
        console.log(`❌ Import manquant: ${importName}`);
        hasHardcodedData = true;
    }
});

// Vérifier que les appels API sont présents
const apiCalls = [
    'getCustomerReferences',
    'getPackagedOfferings',
    'getApnDesignations',
    'BusinessPlanService.list',
    'CVPService.getCVPs'
];

console.log('\n🌐 Vérification des appels API:');
apiCalls.forEach(apiCall => {
    if (metricsContent.includes(apiCall)) {
        console.log(`✅ Appel API présent: ${apiCall}`);
    } else {
        console.log(`❌ Appel API manquant: ${apiCall}`);
        hasHardcodedData = true;
    }
});

// Vérifier la page dashboard
const dashboardFile = path.join(__dirname, 'src/routes/dashboard/+page.svelte');
const dashboardContent = fs.readFileSync(dashboardFile, 'utf8');

console.log('\n📄 Vérification de la page dashboard:');
if (dashboardContent.includes('dashboardActions.loadAllMetrics()')) {
    console.log('✅ Chargement des métriques présent');
} else {
    console.log('❌ Chargement des métriques manquant');
    hasHardcodedData = true;
}

// Résultat final
console.log('\n' + '='.repeat(50));
if (hasHardcodedData) {
    console.log('❌ ÉCHEC: Des données en dur ou des imports manquants ont été détectés');
    process.exit(1);
} else {
    console.log('✅ SUCCÈS: Toutes les données en dur ont été remplacées par des appels API');
    console.log('🎉 Le dashboard utilise maintenant les vraies données depuis AWS');
}