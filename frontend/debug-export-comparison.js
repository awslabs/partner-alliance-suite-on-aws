/**
 * Script de comparaison directe entre les exports SWOT et Working Backwards
 * À exécuter dans la console du navigateur sur la page du business plan
 */

async function compareExports() {
  console.log('🔍 Comparaison des exports SWOT vs Working Backwards...');
  
  // Importer les services (à adapter selon votre structure)
  const { SwotExportService } = await import('./src/lib/services/swot-export.service.ts');
  const { WorkingBackwardsExportService } = await import('./src/lib/services/working-backwards-export.service.ts');
  const { apiService } = await import('./src/lib/services/api.service.ts');
  
  // Données de test minimales
  const testBusinessPlan = {
    id: 'test-bp-id',
    title: 'Test Business Plan',
    date: '2024-01-01',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user'
  };
  
  const testSwotItems = [
    {
      id: 'swot-test-1',
      businessPlanId: 'test-bp-id',
      category: 'strengths',
      title: 'Force Test',
      description: 'Description de test',
      actionPlan: 'Plan d\\'action test',
      position: { x: 0, y: 0 },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'test-user'
    }
  ];
  
  try {
    console.log('📊 Test 1: Appel direct API SWOT...');
    
    // Test direct de l'API SWOT
    const swotRequest = {
      businessPlanData: testBusinessPlan,
      swotItemsData: testSwotItems,
      options: {
        customTitle: 'Test SWOT Direct',
        includeActionPlans: true
      }
    };
    
    console.log('📡 Requête SWOT:', swotRequest);
    
    const swotBlob = await apiService.postDownloadFile(
      `/business-plans/${testBusinessPlan.id}/swot-export/pptx`,
      swotRequest
    );
    
    console.log('📊 SWOT Blob reçu:', {
      size: swotBlob.size,
      type: swotBlob.type,
      constructor: swotBlob.constructor.name
    });
    
    // Vérifier la signature du blob SWOT
    const swotArrayBuffer = await swotBlob.arrayBuffer();
    const swotBytes = new Uint8Array(swotArrayBuffer);
    const swotSignature = Array.from(swotBytes.slice(0, 4))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    console.log('📊 SWOT Signature:', swotSignature);
    console.log('📊 SWOT First 20 bytes:', Array.from(swotBytes.slice(0, 20)));
    
    // Télécharger le fichier SWOT pour test
    const swotUrl = URL.createObjectURL(swotBlob);
    const swotLink = document.createElement('a');
    swotLink.href = swotUrl;
    swotLink.download = 'debug-swot-direct.pptx';
    document.body.appendChild(swotLink);
    swotLink.click();
    document.body.removeChild(swotLink);
    URL.revokeObjectURL(swotUrl);
    
    console.log('💾 Fichier SWOT téléchargé: debug-swot-direct.pptx');
    
    // Maintenant tester avec le service complet
    console.log('\\n📊 Test 2: Service SWOT complet...');
    
    // Intercepter la méthode downloadFile pour capturer le blob
    let capturedSwotBlob = null;
    const originalDownloadFile = SwotExportService.downloadFile;
    SwotExportService.downloadFile = function(blob, fileName) {
      capturedSwotBlob = blob;
      console.log('📊 Blob capturé par le service SWOT:', {
        size: blob.size,
        type: blob.type,
        constructor: blob.constructor.name
      });
      // Appeler la méthode originale
      return originalDownloadFile.call(this, blob, fileName);
    };
    
    try {
      await SwotExportService.exportToPptx(
        testBusinessPlan.id,
        testBusinessPlan,
        testSwotItems,
        { customTitle: 'Test SWOT Service' }
      );
      
      if (capturedSwotBlob) {
        const serviceArrayBuffer = await capturedSwotBlob.arrayBuffer();
        const serviceBytes = new Uint8Array(serviceArrayBuffer);
        const serviceSignature = Array.from(serviceBytes.slice(0, 4))
          .map(b => b.toString(16).padStart(2, '0'))
          .join('');
        
        console.log('📊 Service SWOT Signature:', serviceSignature);
        console.log('📊 Service SWOT First 20 bytes:', Array.from(serviceBytes.slice(0, 20)));
        
        // Comparer les blobs
        console.log('\\n🔍 Comparaison SWOT:');
        console.log('Tailles identiques:', swotBlob.size === capturedSwotBlob.size);
        console.log('Types identiques:', swotBlob.type === capturedSwotBlob.type);
        console.log('Signatures identiques:', swotSignature === serviceSignature);
        
        if (swotSignature !== serviceSignature) {
          console.error('❌ PROBLÈME: Les signatures diffèrent entre l\\'API directe et le service !');
          console.log('API directe:', swotSignature);
          console.log('Service:', serviceSignature);
        }
      }
    } finally {
      // Restaurer la méthode originale
      SwotExportService.downloadFile = originalDownloadFile;
    }
    
    console.log('\\n✅ Tests terminés. Vérifiez les fichiers téléchargés dans PowerPoint.');
    
  } catch (error) {
    console.error('❌ Erreur lors de la comparaison:', error);
    console.error('Stack trace:', error.stack);
  }
}

// Rendre disponible dans la console
if (typeof window !== 'undefined') {
  window.compareExports = compareExports;
  console.log('🔧 Fonction compareExports() disponible dans la console');
  console.log('💡 Exécutez compareExports() pour lancer le test');
}

export { compareExports };