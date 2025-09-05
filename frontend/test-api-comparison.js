/**
 * Test de comparaison directe des deux APIs
 * À exécuter dans la console du navigateur
 */

async function compareApiCalls() {
  console.log('🔍 Comparaison directe des appels API...');
  
  try {
    // Importer le service API
    const { apiService } = await import('./src/lib/services/api.service.ts');
    
    // Données de test pour SWOT
    const swotRequest = {
      businessPlanData: {
        id: 'test-bp-comparison',
        title: 'Test Business Plan Comparison',
        date: '2024-01-01',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      swotItemsData: [
        {
          id: 'swot-comparison-1',
          businessPlanId: 'test-bp-comparison',
          category: 'strengths',
          title: 'Force Test Comparison',
          description: 'Description de test pour comparaison',
          actionPlan: 'Plan d\\'action test pour comparaison',
          position: { x: 0, y: 0 },
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'test-user'
        }
      ],
      options: {
        customTitle: 'Test SWOT Comparison',
        includeActionPlans: true
      }
    };
    
    // Données de test pour Working Backwards
    const wbRequest = {
      analysisData: {
        id: 'test-wb-comparison',
        cvpId: 'test-cvp-comparison',
        title: 'Test Working Backwards Comparison',
        description: 'Description test pour comparaison',
        currentStep: 'customer',
        status: 'draft',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      },
      postItsData: [
        {
          id: 'postit-comparison-1',
          workingBackwardsAnalysisId: 'test-wb-comparison',
          content: 'Test post-it pour comparaison',
          position: { x: 100, y: 100 },
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          createdBy: 'test-user'
        }
      ],
      options: {
        customTitle: 'Test Working Backwards Comparison',
        includeConnections: true,
        includeVotes: true
      }
    };
    
    console.log('📊 Test 1: Appel API SWOT...');
    console.log('📡 URL:', `/business-plans/test-bp-comparison/swot-export/pptx`);
    console.log('📋 Requête:', swotRequest);
    
    const swotBlob = await apiService.postDownloadFile(
      `/business-plans/test-bp-comparison/swot-export/pptx`,
      swotRequest
    );
    
    console.log('📊 SWOT - Blob reçu:', {
      size: swotBlob.size,
      type: swotBlob.type,
      constructor: swotBlob.constructor.name
    });
    
    // Vérifier la signature SWOT
    const swotBuffer = await swotBlob.arrayBuffer();
    const swotBytes = new Uint8Array(swotBuffer);
    const swotSignature = Array.from(swotBytes.slice(0, 4))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    console.log('📊 SWOT - Signature:', swotSignature);
    console.log('📊 SWOT - Premiers 20 bytes:', Array.from(swotBytes.slice(0, 20)));
    
    console.log('\\n📊 Test 2: Appel API Working Backwards...');
    console.log('📡 URL:', `/cvp/test-cvp-comparison/working-backwards-export/pptx`);
    console.log('📋 Requête:', wbRequest);
    
    const wbBlob = await apiService.postDownloadFile(
      `/cvp/test-cvp-comparison/working-backwards-export/pptx`,
      wbRequest
    );
    
    console.log('📊 WB - Blob reçu:', {
      size: wbBlob.size,
      type: wbBlob.type,
      constructor: wbBlob.constructor.name
    });
    
    // Vérifier la signature Working Backwards
    const wbBuffer = await wbBlob.arrayBuffer();
    const wbBytes = new Uint8Array(wbBuffer);
    const wbSignature = Array.from(wbBytes.slice(0, 4))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    console.log('📊 WB - Signature:', wbSignature);
    console.log('📊 WB - Premiers 20 bytes:', Array.from(wbBytes.slice(0, 20)));
    
    console.log('\\n🔍 Comparaison des résultats:');
    console.log('Types MIME identiques:', swotBlob.type === wbBlob.type);
    console.log('Signatures ZIP identiques:', swotSignature === wbSignature);
    console.log('Constructeurs identiques:', swotBlob.constructor.name === wbBlob.constructor.name);
    
    // Vérifier si les signatures sont valides
    const validZipSignature = '504b0304';
    console.log('SWOT - Signature ZIP valide:', swotSignature === validZipSignature);
    console.log('WB - Signature ZIP valide:', wbSignature === validZipSignature);
    
    if (swotSignature !== validZipSignature) {
      console.error('❌ PROBLÈME: SWOT ne génère pas une signature ZIP valide !');
      console.log('Signature attendue:', validZipSignature);
      console.log('Signature reçue:', swotSignature);
    }
    
    if (wbSignature !== validZipSignature) {
      console.error('❌ PROBLÈME: Working Backwards ne génère pas une signature ZIP valide !');
      console.log('Signature attendue:', validZipSignature);
      console.log('Signature reçue:', wbSignature);
    }
    
    // Télécharger les deux fichiers pour comparaison manuelle
    const swotUrl = URL.createObjectURL(swotBlob);
    const wbUrl = URL.createObjectURL(wbBlob);
    
    const swotLink = document.createElement('a');
    swotLink.href = swotUrl;
    swotLink.download = 'comparison-swot.pptx';
    document.body.appendChild(swotLink);
    swotLink.click();
    document.body.removeChild(swotLink);
    URL.revokeObjectURL(swotUrl);
    
    const wbLink = document.createElement('a');
    wbLink.href = wbUrl;
    wbLink.download = 'comparison-wb.pptx';
    document.body.appendChild(wbLink);
    wbLink.click();
    document.body.removeChild(wbLink);
    URL.revokeObjectURL(wbUrl);
    
    console.log('💾 Fichiers téléchargés: comparison-swot.pptx et comparison-wb.pptx');
    console.log('💡 Testez les deux fichiers dans PowerPoint pour voir lequel fonctionne');
    
  } catch (error) {
    console.error('❌ Erreur lors de la comparaison:', error);
    console.error('Stack trace:', error.stack);
    
    if (error.response) {
      console.error('Réponse d\\'erreur:', {
        status: error.response.status,
        statusText: error.response.statusText,
        headers: error.response.headers,
        data: error.response.data
      });
    }
  }
}

// Rendre disponible dans la console
if (typeof window !== 'undefined') {
  window.compareApiCalls = compareApiCalls;
  console.log('🔧 Fonction compareApiCalls() disponible dans la console');
  console.log('💡 Exécutez compareApiCalls() pour comparer les deux APIs');
}

export { compareApiCalls };