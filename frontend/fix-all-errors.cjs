#!/usr/bin/env node

const fs = require('fs');

// Fichiers à corriger
const filesToFix = [
  'src/routes/dashboard/cvp/[id]/end-to-end.test.ts',
  'src/routes/dashboard/cvp/[id]/e2e-validation.test.ts'
];

function fixAllErrors(content) {
  // 1. Ajouter les propriétés manquantes à WorkingBackwardsAnalysis
  content = content.replace(
    /(const mockCompleteWorkingBackwards: WorkingBackwardsAnalysis = \{[^}]+postIts: \[[^\]]+\],)/,
    `$1
    connections: [],
    currentStep: 'customer',
    isCompleted: true,`
  );

  // 2. Compléter PackagedOffering
  content = content.replace(
    /(const mockPackagedOffering: PackagedOffering = \{[^}]+targetAudience: \[[^\]]+\],)/,
    `$1
    version: '1.0',
    category: 'analytics',
    features: ['Real-time analytics', 'AI-powered insights'],
    prerequisites: ['AWS Account', 'Data sources'],
    deliverables: ['Analytics platform', 'Training materials'],
    duration: { min: 4, max: 8, unit: 'weeks' },
    pricing: { model: 'fixed', amount: 100000, currency: 'USD' },
    tags: ['analytics', 'ai', 'enterprise'],
    customerReferenceIds: [],`
  );

  // 3. Ajouter description aux BedrockModel
  content = content.replace(
    /(\{\s*id: '[^']+',\s*name: '[^']+',\s*provider: '[^']+',\s*maxTokens: \d+,\s*supportsStreaming: (?:true|false))\s*\}/g,
    `$1,
      description: 'AI model for text generation'
    }`
  );

  // 4. Corriger la pagination dans CVPStore
  content = content.replace(
    /pagination: \{ page: 1, limit: 10, total: 0 \}/,
    'pagination: { page: 1, limit: 10, total: 0, totalPages: 0 }'
  );

  // 5. Corriger les filters dans CVPStore
  content = content.replace(
    /filters: \{\}/,
    'filters: { search: "", status: "" }'
  );

  // 6. Ajouter sourceType et sourceName à tous les NarrativeResponse
  content = content.replace(
    /(const \w+Response: NarrativeResponse = \{\s*narrative: [^}]+},\s*versions: [^\]]+\])\s*\}/g,
    `$1,
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      }`
  );

  // 7. Corriger les objets NarrativeResponse inline
  content = content.replace(
    /(\w+Response: NarrativeResponse = \{\s*narrative: [^}]+},\s*versions: [^\]]+\])\s*\}/g,
    `$1,
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      }`
  );

  // 8. Corriger les beforeEach avec NarrativeResponse
  content = content.replace(
    /(const narrativeResponse: NarrativeResponse = \{\s*narrative: [^,]+,\s*versions: [^\]]+\])\s*\}/g,
    `$1,
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      }`
  );

  return content;
}

// Traiter chaque fichier
filesToFix.forEach(filePath => {
  if (fs.existsSync(filePath)) {
    console.log(`Correction de ${filePath}...`);
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Appliquer les corrections
    content = fixAllErrors(content);
    
    // Écrire le fichier corrigé
    fs.writeFileSync(filePath, content);
    console.log(`✅ ${filePath} corrigé`);
  } else {
    console.log(`❌ Fichier non trouvé: ${filePath}`);
  }
});

console.log('🎉 Correction terminée !');