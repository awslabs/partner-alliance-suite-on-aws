// Script de debug pour analyser les connexions côté frontend
// À exécuter dans la console du navigateur sur la page Working Backwards

console.log('=== DEBUG CONNEXIONS FRONTEND ===\n');

// Fonction pour extraire les données du store Svelte (si accessible)
function debugWorkingBackwardsData() {
  // Essayer d'accéder aux données depuis le DOM ou les variables globales
  const postItElements = document.querySelectorAll('[data-postit-id]');
  const connectionElements = document.querySelectorAll('[data-connection]');
  
  console.log(`Éléments post-it trouvés: ${postItElements.length}`);
  console.log(`Éléments connexion trouvés: ${connectionElements.length}\n`);
  
  // Analyser les post-its
  const postIts = [];
  postItElements.forEach(element => {
    const id = element.getAttribute('data-postit-id');
    const question = element.getAttribute('data-question');
    const content = element.textContent.trim();
    
    postIts.push({ id, question, content, element });
  });
  
  // Grouper par question
  const byQuestion = {};
  postIts.forEach(postIt => {
    if (!byQuestion[postIt.question]) {
      byQuestion[postIt.question] = [];
    }
    byQuestion[postIt.question].push(postIt);
  });
  
  // Afficher les post-its par colonne
  ['customer', 'problem', 'big_idea'].forEach(question => {
    if (byQuestion[question]) {
      console.log(`--- ${question.toUpperCase()} (${byQuestion[question].length} post-its) ---`);
      byQuestion[question].forEach((postIt, index) => {
        console.log(`${index + 1}. "${postIt.content}"`);
        console.log(`   ID: ${postIt.id}`);
      });
      console.log('');
    }
  });
  
  // Analyser les connexions visuelles
  console.log('=== CONNEXIONS VISUELLES ===\n');
  connectionElements.forEach(element => {
    const sourceId = element.getAttribute('data-source-id');
    const targetId = element.getAttribute('data-target-id');
    
    const sourcePostIt = postIts.find(p => p.id === sourceId);
    const targetPostIt = postIts.find(p => p.id === targetId);
    
    if (sourcePostIt && targetPostIt) {
      console.log(`"${sourcePostIt.content}"`);
      console.log(`  → "${targetPostIt.content}"`);
      console.log(`  Source ID: ${sourceId}`);
      console.log(`  Target ID: ${targetId}`);
      console.log('');
    }
  });
}

// Fonction alternative pour accéder aux données via les appels réseau
function debugNetworkData() {
  console.log('=== ANALYSE DES APPELS RÉSEAU ===\n');
  console.log('Ouvrez l\'onglet Network des DevTools et rechargez la page.');
  console.log('Cherchez les appels vers /working-backwards/ et examinez les réponses.');
  console.log('Comparez les données reçues avec ce qui est affiché visuellement.');
}

// Exécuter le debug
try {
  debugWorkingBackwardsData();
} catch (error) {
  console.error('Erreur lors du debug DOM:', error);
  debugNetworkData();
}

// Instructions pour l'utilisateur
console.log('\n=== INSTRUCTIONS ===');
console.log('1. Copiez ce script dans la console du navigateur sur la page Working Backwards');
console.log('2. Comparez les résultats avec les logs du backend');
console.log('3. Vérifiez si les IDs et connexions correspondent');
console.log('4. Si les données diffèrent, le problème est dans la synchronisation des données');