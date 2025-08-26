#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

// Fonction pour corriger les mocks de NarrativeListResponse
function fixNarrativeListResponseMocks(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  // Pattern pour trouver les mocks incomplets
  const pattern = /vi\.mocked\(narrativeService\.getNarrativesBySourceType\)\.mockResolvedValue\(\{\s*narratives:\s*([^}]+)\s*\}\)/g;
  
  content = content.replace(pattern, (match, narratives) => {
    modified = true;
    return `vi.mocked(narrativeService.getNarrativesBySourceType).mockResolvedValue({
      narratives: ${narratives.trim()},
      sourceType: 'cvp',
      sourceName: 'Test CVP'
    })`;
  });

  // Pattern pour corriger les NarrativeMetadata manquants
  const metadataPattern = /\{\s*id:\s*'([^']+)',\s*version:\s*(\d+),\s*createdAt:\s*'([^']+)',\s*isGenerated:\s*(true|false)\s*\}/g;
  
  content = content.replace(metadataPattern, (match, id, version, createdAt, isGenerated) => {
    modified = true;
    return `{
        id: '${id}',
        version: ${version},
        createdAt: '${createdAt}',
        isGenerated: ${isGenerated},
        createdBy: 'test-user'
      }`;
  });

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✅ Fixed: ${filePath}`);
  }
}

// Trouver tous les fichiers de test
function findTestFiles(dir) {
  const files = [];
  const items = fs.readdirSync(dir);
  
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      files.push(...findTestFiles(fullPath));
    } else if (item.endsWith('.test.ts')) {
      files.push(fullPath);
    }
  }
  
  return files;
}

// Exécuter les corrections
const testFiles = findTestFiles('./src');
console.log(`🔍 Found ${testFiles.length} test files`);

for (const file of testFiles) {
  try {
    fixNarrativeListResponseMocks(file);
  } catch (error) {
    console.error(`❌ Error processing ${file}:`, error.message);
  }
}

console.log('🎉 Test mock fixes completed!');