#!/usr/bin/env node

const fs = require('fs');

// Fichiers à corriger
const filesToFix = [
  'src/routes/dashboard/cvp/[id]/end-to-end.test.ts',
  'src/routes/dashboard/cvp/[id]/e2e-validation.test.ts'
];

function fixWorkingBackwardsPostIts(content) {
  // Remplacer les objets PostIt incomplets par des objets complets
  const postItPattern = /{\s*id:\s*'(\d+)',\s*question:\s*'(\w+)',\s*content:\s*'([^']+)',\s*position:\s*{\s*x:\s*\d+,\s*y:\s*\d+\s*}\s*}/g;
  
  return content.replace(postItPattern, (match, id, question, content) => {
    return `{
        id: '${id}',
        analysisId: 'wb-e2e-test',
        content: '${content}',
        question: '${question}',
        votes: 0,
        position: { x: ${parseInt(id) * 100}, y: 100 },
        connections: [],
        connectionsRight: [],
        connectionsLeft: [],
        stackChildren: [],
        stackOrder: 0,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      }`;
  });
}

function fixQuestionTypes(content) {
  // Remplacer les questions invalides par des questions valides
  return content
    .replace(/question:\s*'solution'/g, "question: 'validation'")
    .replace(/question:\s*'benefits'/g, "question: 'experience'")
    .replace(/question:\s*'risks'/g, "question: 'customer'");
}

function fixStoreSubscriptions(content) {
  // Corriger les mocks de store
  content = content.replace(
    /vi\.mocked\(cvpStore\)\.subscribe = vi\.fn\(\(callback\) => {\s*callback\(\{\s*error:\s*null,\s*loading:\s*false\s*\}\);/g,
    `vi.mocked(cvpStore).subscribe = vi.fn((callback) => {
      callback({ 
        items: [], 
        pagination: { page: 1, limit: 10, total: 0 }, 
        filters: {}, 
        error: null, 
        loading: false 
      });`
  );
  
  content = content.replace(
    /vi\.mocked\(workingBackwardsStore\)\.subscribe = vi\.fn\(\(callback\) => {\s*callback\(\{\s*currentAnalysis:\s*mockCompleteWorkingBackwards,\s*loadedCvpId:\s*'cvp-e2e-test',\s*loading:\s*false,\s*error:\s*null\s*\}\);/g,
    `vi.mocked(workingBackwardsStore).subscribe = vi.fn((callback) => {
      callback({
        currentAnalysis: mockCompleteWorkingBackwards,
        loadedCvpId: 'cvp-e2e-test',
        postIts: mockCompleteWorkingBackwards.postIts,
        editMode: false,
        currentStep: 'customer',
        selectedPostIt: null,
        loading: false,
        error: null
      });`
  );
  
  return content;
}

function fixApiResponses(content) {
  // Ajouter timestamp aux réponses API manquantes
  return content.replace(
    /vi\.mocked\(packagedOfferingsService\.getPackagedOffering\)\.mockResolvedValue\(\{\s*success:\s*true,\s*data:\s*mockPackagedOffering\s*\}\);/g,
    `vi.mocked(packagedOfferingsService.getPackagedOffering).mockResolvedValue({
      success: true,
      data: mockPackagedOffering,
      timestamp: new Date().toISOString()
    });`
  );
}

// Traiter chaque fichier
filesToFix.forEach(filePath => {
  if (fs.existsSync(filePath)) {
    console.log(`Correction de ${filePath}...`);
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Appliquer les corrections
    content = fixWorkingBackwardsPostIts(content);
    content = fixQuestionTypes(content);
    content = fixStoreSubscriptions(content);
    content = fixApiResponses(content);
    
    // Écrire le fichier corrigé
    fs.writeFileSync(filePath, content);
    console.log(`✅ ${filePath} corrigé`);
  } else {
    console.log(`❌ Fichier non trouvé: ${filePath}`);
  }
});

console.log('🎉 Correction terminée !');