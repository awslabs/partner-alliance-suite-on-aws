// Script de test rapide pour vérifier l'API SWOT depuis le frontend
// À exécuter dans la console du navigateur sur la page du dashboard

async function testSwotAPI() {
  console.log('🧪 Test de l\'API SWOT depuis le frontend...');
  
  try {
    // Récupérer la liste des business plans d'abord
    const bpResponse = await fetch('/api/business-plans');
    if (!bpResponse.ok) {
      throw new Error(`Erreur business plans: ${bpResponse.status}`);
    }
    
    const businessPlans = await bpResponse.json();
    console.log(`📋 ${businessPlans.length} business plans trouvés`);
    
    if (businessPlans.length === 0) {
      console.log('❌ Aucun business plan trouvé');
      return;
    }
    
    // Tester l'API SWOT avec le premier business plan
    const testBP = businessPlans[0];
    console.log(`🎯 Test avec BP: ${testBP.name} (${testBP.id})`);
    
    const swotResponse = await fetch(`/api/swot/business-plan/${testBP.id}`);
    console.log(`📡 Réponse SWOT: ${swotResponse.status}`);
    
    if (swotResponse.ok) {
      const swotData = await swotResponse.json();
      console.log('✅ Données SWOT reçues:', swotData);
      console.log(`📊 Éléments SWOT: ${swotData.items?.length || 0}`);
      console.log('📈 Par catégorie:', {
        strengths: swotData.itemsByCategory?.strengths?.length || 0,
        weaknesses: swotData.itemsByCategory?.weaknesses?.length || 0,
        opportunities: swotData.itemsByCategory?.opportunities?.length || 0,
        threats: swotData.itemsByCategory?.threats?.length || 0
      });
    } else {
      const errorText = await swotResponse.text();
      console.log(`❌ Erreur SWOT: ${swotResponse.status} - ${errorText}`);
    }
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  }
}

// Exécuter le test
testSwotAPI();