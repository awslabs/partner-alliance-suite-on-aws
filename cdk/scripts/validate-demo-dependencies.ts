#!/usr/bin/env ts-node

/**
 * Script de validation des dépendances des données de démonstration
 * 
 * Ce script vérifie que l'ordre de génération respecte les dépendances :
 * 1. PREMIÈRE VAGUE : refs clients, offres packagées, designations APN
 * 2. DEUXIÈME VAGUE : business plans
 * 3. TROISIÈME VAGUE : swot, matrices, roadmaps, narratives (dépendent des BP)
 * 4. QUATRIÈME VAGUE : CVP (dernière vague)
 * 
 * Usage: npm run validate-demo-dependencies
 */

interface DependencyRule {
  name: string;
  wave: number;
  dependencies: string[];
  description: string;
}

const DEPENDENCY_RULES: DependencyRule[] = [
  // PREMIÈRE VAGUE - Données de base (sans dépendances)
  {
    name: 'CustomerReferences',
    wave: 1,
    dependencies: [],
    description: 'Références clients - données de base sans dépendances'
  },
  {
    name: 'PackagedOfferings', 
    wave: 1,
    dependencies: ['CustomerReferences'],
    description: 'Offres packagées - référencent les clients'
  },
  {
    name: 'APNDesignations',
    wave: 1, 
    dependencies: ['CustomerReferences', 'PackagedOfferings'],
    description: 'Désignations APN - référencent clients et offres'
  },

  // DEUXIÈME VAGUE - Business Plans
  {
    name: 'BusinessPlans',
    wave: 2,
    dependencies: [],
    description: 'Business Plans - indépendants des autres contenus'
  },

  // TROISIÈME VAGUE - Contenus dépendants des BP
  {
    name: 'SwotItems',
    wave: 3,
    dependencies: ['BusinessPlans'],
    description: 'Éléments SWOT - liés à un Business Plan'
  },
  {
    name: 'SolutionMatrix',
    wave: 3,
    dependencies: ['BusinessPlans', 'CustomerReferences', 'PackagedOfferings'],
    description: 'Matrices de solution - liées à un Business Plan et référencent clients/offres'
  },
  {
    name: 'Narratives',
    wave: 3,
    dependencies: ['BusinessPlans', 'SwotItems'],
    description: 'Narratives - liés à un Business Plan et intègrent les SWOT'
  },

  // QUATRIÈME VAGUE - CVP (dernière vague)
  {
    name: 'CVP',
    wave: 4,
    dependencies: ['PackagedOfferings'],
    description: 'Customer Value Propositions - référencent les offres packagées'
  },
  {
    name: 'WorkingBackwardsAnalysis',
    wave: 4,
    dependencies: ['CVP'],
    description: 'Analyses Working Backwards - liées aux CVP'
  },
  {
    name: 'WorkingBackwardsPostIts',
    wave: 4,
    dependencies: ['WorkingBackwardsAnalysis'],
    description: 'Post-its Working Backwards - liés aux analyses'
  }
];

function validateDependencyOrder(): boolean {
  console.log('🔍 Validation de l\'ordre des dépendances...\n');
  
  let isValid = true;
  const processedEntities = new Set<string>();

  // Grouper par vague
  const waveGroups = DEPENDENCY_RULES.reduce((acc, rule) => {
    if (!acc[rule.wave]) acc[rule.wave] = [];
    acc[rule.wave].push(rule);
    return acc;
  }, {} as Record<number, DependencyRule[]>);

  // Valider chaque vague
  for (let wave = 1; wave <= 4; wave++) {
    const waveRules = waveGroups[wave] || [];
    console.log(`📋 VAGUE ${wave}:`);
    
    for (const rule of waveRules) {
      console.log(`   • ${rule.name}: ${rule.description}`);
      
      // Vérifier que toutes les dépendances ont été traitées dans les vagues précédentes
      for (const dependency of rule.dependencies) {
        if (!processedEntities.has(dependency)) {
          console.error(`   ❌ ERREUR: ${rule.name} dépend de ${dependency} qui n'a pas encore été traité`);
          isValid = false;
        }
      }
      
      if (rule.dependencies.length > 0) {
        console.log(`      → Dépendances: ${rule.dependencies.join(', ')}`);
      }
      
      processedEntities.add(rule.name);
    }
    console.log('');
  }

  return isValid;
}

function displayDependencyGraph(): void {
  console.log('📊 Graphique des dépendances:\n');
  
  const waveGroups = DEPENDENCY_RULES.reduce((acc, rule) => {
    if (!acc[rule.wave]) acc[rule.wave] = [];
    acc[rule.wave].push(rule);
    return acc;
  }, {} as Record<number, DependencyRule[]>);

  for (let wave = 1; wave <= 4; wave++) {
    const waveRules = waveGroups[wave] || [];
    console.log(`VAGUE ${wave}:`);
    
    for (const rule of waveRules) {
      if (rule.dependencies.length === 0) {
        console.log(`├── ${rule.name} (indépendant)`);
      } else {
        console.log(`├── ${rule.name}`);
        rule.dependencies.forEach((dep, index) => {
          const isLast = index === rule.dependencies.length - 1;
          console.log(`│   ${isLast ? '└' : '├'}── dépend de: ${dep}`);
        });
      }
    }
    console.log('│');
  }
}

function main(): void {
  console.log('🚀 Validation des dépendances des données de démonstration\n');
  
  displayDependencyGraph();
  
  const isValid = validateDependencyOrder();
  
  if (isValid) {
    console.log('✅ L\'ordre des dépendances est correct !');
    console.log('\n💡 Ordre recommandé pour la génération:');
    console.log('   1. PREMIÈRE VAGUE: CustomerReferences → PackagedOfferings → APNDesignations');
    console.log('   2. DEUXIÈME VAGUE: BusinessPlans');
    console.log('   3. TROISIÈME VAGUE: SwotItems → SolutionMatrix → Narratives');
    console.log('   4. QUATRIÈME VAGUE: CVP → WorkingBackwardsAnalysis → WorkingBackwardsPostIts');
  } else {
    console.error('❌ L\'ordre des dépendances contient des erreurs !');
    process.exit(1);
  }
}

// Exécution du script
if (require.main === module) {
  main();
}