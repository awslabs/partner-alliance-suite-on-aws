/**
 * Script de debug pour comparer les réponses API entre SWOT et Working Backwards
 */

// Simuler les appels API pour comparer les réponses
async function debugApiResponses() {
  console.log('🔍 Debug des réponses API...');
  
  // Configuration de base
  const baseURL = 'http://localhost:3000'; // Remplacer par l'URL de votre API
  
  // Données de test pour SWOT
  const swotRequest = {
    businessPlanData: {
      id: 'bp-test',
      title: 'Test Business Plan',
      date: '2024-01-01',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'test-user'
    },
    swotItemsData: [
      {
        id: 'swot-1',
        businessPlanId: 'bp-test',
        category: 'strengths',
        title: 'Force Test',
        description: 'Description test',
        actionPlan: 'Plan test',
        position: { x: 0, y: 0 },
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      }
    ],
    options: {
      customTitle: 'Test SWOT Export'
    }
  };
  
  // Données de test pour Working Backwards
  const wbRequest = {
    analysisData: {
      id: 'wb-test',
      cvpId: 'cvp-test',
      title: 'Test Working Backwards',
      currentStep: 'customer',
      status: 'draft',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      createdBy: 'test-user'
    },
    postItsData: [
      {
        id: 'postit-1',
        workingBackwardsAnalysisId: 'wb-test',
        content: 'Test post-it',
        position: { x: 100, y: 100 },
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        createdBy: 'test-user'
      }
    ],
    options: {
      customTitle: 'Test Working Backwards Export'
    }
  };
  
  try {
    console.log('📡 Test SWOT API...');
    
    // Test SWOT avec fetch brut
    const swotResponse = await fetch(`${baseURL}/business-plans/bp-test/swot-export/pptx`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(swotRequest)
    });
    
    console.log('📊 SWOT Response Status:', swotResponse.status);
    console.log('📊 SWOT Response Headers:', Object.fromEntries(swotResponse.headers.entries()));
    
    const swotBlob = await swotResponse.blob();
    console.log('📊 SWOT Blob:', {
      size: swotBlob.size,
      type: swotBlob.type
    });
    
    // Vérifier les premiers bytes du blob SWOT
    const swotArrayBuffer = await swotBlob.arrayBuffer();
    const swotBytes = new Uint8Array(swotArrayBuffer);
    const swotSignature = Array.from(swotBytes.slice(0, 4)).map(b => b.toString(16).padStart(2, '0')).join('');
    console.log('📊 SWOT Signature:', swotSignature);
    
    console.log('\\n📡 Test Working Backwards API...');
    
    // Test Working Backwards avec fetch brut
    const wbResponse = await fetch(`${baseURL}/cvp/cvp-test/working-backwards-export/pptx`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(wbRequest)
    });
    
    console.log('📊 WB Response Status:', wbResponse.status);
    console.log('📊 WB Response Headers:', Object.fromEntries(wbResponse.headers.entries()));
    
    const wbBlob = await wbResponse.blob();
    console.log('📊 WB Blob:', {
      size: wbBlob.size,
      type: wbBlob.type
    });
    
    // Vérifier les premiers bytes du blob Working Backwards
    const wbArrayBuffer = await wbBlob.arrayBuffer();
    const wbBytes = new Uint8Array(wbArrayBuffer);
    const wbSignature = Array.from(wbBytes.slice(0, 4)).map(b => b.toString(16).padStart(2, '0')).join('');
    console.log('📊 WB Signature:', wbSignature);
    
    console.log('\\n🔍 Comparaison:');
    console.log('Status codes identiques:', swotResponse.status === wbResponse.status);
    console.log('Signatures identiques:', swotSignature === wbSignature);
    console.log('Types MIME identiques:', swotBlob.type === wbBlob.type);
    
    // Sauvegarder les fichiers pour test
    if (typeof window !== 'undefined') {
      // Dans le navigateur
      const swotUrl = URL.createObjectURL(swotBlob);
      const wbUrl = URL.createObjectURL(wbBlob);
      
      const swotLink = document.createElement('a');
      swotLink.href = swotUrl;
      swotLink.download = 'debug-swot.pptx';
      document.body.appendChild(swotLink);
      swotLink.click();
      document.body.removeChild(swotLink);
      URL.revokeObjectURL(swotUrl);
      
      const wbLink = document.createElement('a');
      wbLink.href = wbUrl;
      wbLink.download = 'debug-wb.pptx';
      document.body.appendChild(wbLink);
      wbLink.click();
      document.body.removeChild(wbLink);
      URL.revokeObjectURL(wbUrl);
      
      console.log('💾 Fichiers téléchargés: debug-swot.pptx et debug-wb.pptx');
    }
    
  } catch (error) {
    console.error('❌ Erreur lors du debug:', error);
  }
}

// Exporter pour utilisation
if (typeof window !== 'undefined') {
  window.debugApiResponses = debugApiResponses;
  console.log('🔧 Fonction debugApiResponses() disponible dans la console');
}

export { debugApiResponses };