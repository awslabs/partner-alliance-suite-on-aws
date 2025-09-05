/**
 * Test pour vérifier si la recréation de blob altère les données
 */

async function testBlobRecreation() {
  console.log('🔍 Test de recréation de blob...');
  
  // Simuler une réponse API avec un blob PPTX valide
  // (vous devrez remplacer ceci par un vrai appel API)
  
  try {
    // Étape 1: Obtenir un blob original via fetch (sans Axios)
    const response = await fetch('/api/test-endpoint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test: true })
    });
    
    const originalBlob = await response.blob();
    console.log('📊 Blob original:', {
      size: originalBlob.size,
      type: originalBlob.type
    });
    
    // Vérifier la signature originale
    const originalBuffer = await originalBlob.arrayBuffer();
    const originalBytes = new Uint8Array(originalBuffer);
    const originalSignature = Array.from(originalBytes.slice(0, 4))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    console.log('📊 Signature originale:', originalSignature);
    
    // Étape 2: Simuler la logique de postDownloadFile
    const contentType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    
    let processedBlob;
    if (originalBlob.type !== contentType) {
      console.log('⚠️ Types différents, recréation du blob...');
      console.log('Type original:', originalBlob.type);
      console.log('Type attendu:', contentType);
      
      // C'est ici que le problème peut survenir
      processedBlob = new Blob([originalBlob], { type: contentType });
    } else {
      console.log('✅ Types identiques, pas de recréation');
      processedBlob = originalBlob;
    }
    
    console.log('📊 Blob traité:', {
      size: processedBlob.size,
      type: processedBlob.type
    });
    
    // Vérifier la signature après traitement
    const processedBuffer = await processedBlob.arrayBuffer();
    const processedBytes = new Uint8Array(processedBuffer);
    const processedSignature = Array.from(processedBytes.slice(0, 4))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    console.log('📊 Signature traitée:', processedSignature);
    
    // Comparaison
    console.log('\\n🔍 Résultats:');
    console.log('Tailles identiques:', originalBlob.size === processedBlob.size);
    console.log('Signatures identiques:', originalSignature === processedSignature);
    
    if (originalSignature !== processedSignature) {
      console.error('❌ PROBLÈME: La recréation du blob a altéré les données !');
      console.log('Différence dans les premiers bytes:');
      for (let i = 0; i < Math.min(20, originalBytes.length); i++) {
        if (originalBytes[i] !== processedBytes[i]) {
          console.log(`Byte ${i}: ${originalBytes[i]} -> ${processedBytes[i]}`);
        }
      }
    } else {
      console.log('✅ La recréation du blob n\\'a pas altéré les données');
    }
    
    // Télécharger les deux pour comparaison
    const originalUrl = URL.createObjectURL(originalBlob);
    const processedUrl = URL.createObjectURL(processedBlob);
    
    const originalLink = document.createElement('a');
    originalLink.href = originalUrl;
    originalLink.download = 'test-original.pptx';
    originalLink.click();
    
    const processedLink = document.createElement('a');
    processedLink.href = processedUrl;
    processedLink.download = 'test-processed.pptx';
    processedLink.click();
    
    URL.revokeObjectURL(originalUrl);
    URL.revokeObjectURL(processedUrl);
    
    console.log('💾 Fichiers téléchargés pour comparaison');
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  }
}

// Test simplifié avec des données de test
function testBlobRecreationSimple() {
  console.log('🔍 Test simplifié de recréation de blob...');
  
  // Créer un blob de test avec des données binaires
  const testData = new Uint8Array([0x50, 0x4B, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]); // Signature ZIP + quelques bytes
  const originalBlob = new Blob([testData], { type: 'application/octet-stream' });
  
  console.log('📊 Blob original:', {
    size: originalBlob.size,
    type: originalBlob.type
  });
  
  // Simuler la recréation avec un type différent
  const newType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  const recreatedBlob = new Blob([originalBlob], { type: newType });
  
  console.log('📊 Blob recréé:', {
    size: recreatedBlob.size,
    type: recreatedBlob.type
  });
  
  // Vérifier les données
  originalBlob.arrayBuffer().then(originalBuffer => {
    const originalBytes = new Uint8Array(originalBuffer);
    console.log('📊 Données originales:', Array.from(originalBytes));
    
    recreatedBlob.arrayBuffer().then(recreatedBuffer => {
      const recreatedBytes = new Uint8Array(recreatedBuffer);
      console.log('📊 Données recréées:', Array.from(recreatedBytes));
      
      const identical = originalBytes.every((byte, index) => byte === recreatedBytes[index]);
      console.log('✅ Données identiques:', identical);
    });
  });
}

if (typeof window !== 'undefined') {
  window.testBlobRecreation = testBlobRecreation;
  window.testBlobRecreationSimple = testBlobRecreationSimple;
  console.log('🔧 Fonctions disponibles: testBlobRecreation(), testBlobRecreationSimple()');
}

export { testBlobRecreation, testBlobRecreationSimple };