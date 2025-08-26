#!/usr/bin/env node

const fs = require('fs');

const filePath = 'src/routes/dashboard/cvp/[id]/end-to-end.test.ts';

if (fs.existsSync(filePath)) {
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Corriger les multiVersionResponse manquants
  content = content.replace(
    /(const multiVersionResponse: NarrativeResponse = \{\s*narrative: mockPressReleaseNarrative,\s*versions: \[[^\]]+\])\s*\}/g,
    `$1,
        sourceType: 'cvp',
        sourceName: 'Test CVP'
      }`
  );
  
  fs.writeFileSync(filePath, content);
  console.log('✅ Corrections finales appliquées');
} else {
  console.log('❌ Fichier non trouvé');
}