/**
 * Test d'interception des blobs côté frontend pour identifier où la corruption se produit
 * À exécuter dans la console du navigateur
 */

async function interceptFrontendBlobs() {
  console.log('🔍 Interception des blobs côté frontend...');
  
  try {
    // Importer les services
    const { SwotExportService } = await import('./src/lib/services/swot-export.service.ts');
    const { WorkingBackwardsExportService } = await import('./src/lib/services/working-backwards-export.service.ts');
    const { apiService } = await import('./src/lib/services/api.service.ts');
    
    // Intercepter la méthode postDownloadFile pour capturer les blobs
    const originalPostDownloadFile = apiService.postDownloadFile.bind(apiService);
    let capturedBlobs = [];
    
    apiService.postDownloadFile = async function(url, data) {
      console.log('📡 Interception postDownloadFile:', url);
      
      const blob = await originalPostDownloadFile(url, data);
      
      console.log('📊 Blob intercepté:', {
        size: blob.size,
        type: blob.type,
        constructor: blob.constructor.name,
        url: url
      });
      
      // Vérifier la signature du blob intercepté
      const arrayBuffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const signature = Array.from(bytes.slice(0, 4))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      
      console.log('📊 Signature du blob intercepté:', signature);
      console.log('📊 Premiers 20 bytes:', Array.from(bytes.slice(0, 20)));
      
      // Stocker pour comparaison
      capturedBlobs.push({
        url,
        blob,
        signature,
        bytes: Array.from(bytes.slice(0, 20))
      });
      
      // Créer un nouveau blob identique pour éviter la consommation
      return new Blob([arrayBuffer], { type: blob.type });
    };
    
    // Intercepter les méthodes downloadFile pour capturer les blobs finaux
    const originalSwotDownloadFile = SwotExportService.downloadFile;
    const originalWbDownloadFile = WorkingBackwardsExportService.downloadFile;
    
    SwotExportService.downloadFile = function(blob, fileName) {
      console.log('💾 SWOT downloadFile intercepté:', {
        size: blob.size,
        type: blob.type,
        fileName
      });
      
      // Vérifier la signature du blob final SWOT
      blob.arrayBuffer().then(arrayBuffer => {
        const bytes = new Uint8Array(arrayBuffer);
        const signature = Array.from(bytes.slice(0, 4))
          .map(b => b.toString(16).padStart(2, '0'))
          .join('');
        
        console.log('💾 SWOT - Signature finale:', signature);
        console.log('💾 SWOT - Premiers 20 bytes finaux:', Array.from(bytes.slice(0, 20)));
        
        if (signature !== '504b0304') {
          console.error('❌ CORRUPTION DÉTECTÉE dans SWOT downloadFile !');
        }
      });
      
      return originalSwotDownloadFile.call(this, blob, fileName);
    };
    
    WorkingBackwardsExportService.downloadFile = function(blob, fileName) {
      console.log('💾 WB downloadFile intercepté:', {
        size: blob.size,
        type: blob.type,
        fileName
      });
      
      // Vérifier la signature du blob final WB
      blob.arrayBuffer().then(arrayBuffer => {
        const bytes = new Uint8Array(arrayBuffer);
        const signature = Array.from(bytes.slice(0, 4))
          .map(b => b.toString(16).padStart(2, '0'))
          .join('');
        
        console.log('💾 WB - Signature finale:', signature);
        console.log('💾 WB - Premiers 20 bytes finaux:', Array.from(bytes.slice(0, 20)));
        
        if (signature !== '504b0304') {
          console.error('❌ CORRUPTION DÉTECTÉE dans WB downloadFile !');
        }
      });
      
      return originalWbDownloadFile.call(this, blob, fileName);
    };
    
    console.log('✅ Interceptions configurées');
    console.log('💡 Maintenant, testez les exports depuis l\\'interface utilisateur');
    console.log('📋 Les logs d\\'interception apparaîtront ici');
    
    // Fonction pour restaurer les méthodes originales
    window.restoreOriginalMethods = function() {
      apiService.postDownloadFile = originalPostDownloadFile;
      SwotExportService.downloadFile = originalSwotDownloadFile;
      WorkingBackwardsExportService.downloadFile = originalWbDownloadFile;
      console.log('✅ Méthodes originales restaurées');
    };
    
    // Fonction pour afficher un résumé
    window.showInterceptionSummary = function() {
      console.log('\\n📋 Résumé des interceptions:');
      capturedBlobs.forEach((capture, index) => {
        console.log(`${index + 1}. ${capture.url}`);
        console.log(`   Signature: ${capture.signature}`);
        console.log(`   Valide: ${capture.signature === '504b0304'}`);
      });
    };
    
    console.log('\\n🔧 Fonctions disponibles:');
    console.log('- restoreOriginalMethods() : Restaurer les méthodes originales');
    console.log('- showInterceptionSummary() : Afficher le résumé des captures');
    
  } catch (error) {
    console.error('❌ Erreur lors de la configuration des interceptions:', error);
  }
}

// Rendre disponible dans la console
if (typeof window !== 'undefined') {
  window.interceptFrontendBlobs = interceptFrontendBlobs;
  console.log('🔧 Fonction interceptFrontendBlobs() disponible dans la console');
  console.log('💡 Exécutez interceptFrontendBlobs() puis testez les exports depuis l\\'UI');
}

export { interceptFrontendBlobs };