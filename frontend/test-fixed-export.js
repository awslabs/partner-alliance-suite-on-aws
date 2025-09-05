/**
 * Test de l'export SWOT après correction du service API
 */

async function testFixedExport() {
  console.log('🔧 Test de l\\'export SWOT après correction...');
  
  try {
    // Importer le service corrigé
    const { SwotExportService } = await import('./src/lib/services/swot-export.service.ts');
    
    // Données de test
    const testBusinessPlan = {
      id: 'test-bp-fixed',
      title: 'Test Business Plan Fixed',
      date: '2024-01-01',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'test-user'
    };
    
    const testSwotItems = [
      {
        id: 'swot-fixed-1',
        businessPlanId: 'test-bp-fixed',
        category: 'strengths',
        title: 'Force Test Fixed',
        description: 'Description de test après correction',
        actionPlan: 'Plan d\\'action test après correction',
        position: { x: 0, y: 0 },
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      }
    ];
    
    console.log('📊 Test avec le service corrigé...');
    
    // Intercepter pour capturer le blob
    let capturedBlob = null;
    const originalDownloadFile = SwotExportService.downloadFile;
    SwotExportService.downloadFile = function(blob, fileName) {
      capturedBlob = blob;
      console.log('📊 Blob capturé après correction:', {
        size: blob.size,
        type: blob.type,
        constructor: blob.constructor.name
      });
      
      // Vérifier la signature
      blob.arrayBuffer().then(buffer => {
        const bytes = new Uint8Array(buffer);
        const signature = Array.from(bytes.slice(0, 4))
          .map(b => b.toString(16).padStart(2, '0'))
          .join('');
        console.log('📊 Signature après correction:', signature);
        
        if (signature === '504b0304') {
          console.log('✅ Signature ZIP correcte !');
        } else {
          console.error('❌ Signature ZIP incorrecte:', signature);
        }
      });
      
      // Appeler la méthode originale
      return originalDownloadFile.call(this, blob, fileName);
    };
    
    try {
      await SwotExportService.exportToPptx(
        testBusinessPlan.id,
        testBusinessPlan,
        testSwotItems,
        { customTitle: 'Test SWOT Fixed' }
      );
      
      console.log('✅ Export terminé avec succès !');
      console.log('💡 Vérifiez que le fichier téléchargé s\\'ouvre correctement dans PowerPoint');
      
    } finally {
      // Restaurer la méthode originale
      SwotExportService.downloadFile = originalDownloadFile;
    }
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
    console.error('Stack trace:', error.stack);
  }
}

if (typeof window !== 'undefined') {
  window.testFixedExport = testFixedExport;
  console.log('🔧 Fonction testFixedExport() disponible dans la console');
  console.log('💡 Exécutez testFixedExport() pour tester la correction');
}

export { testFixedExport };