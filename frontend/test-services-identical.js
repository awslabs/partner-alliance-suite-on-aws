/**
 * Test pour vérifier que les deux services d'export sont maintenant identiques
 * À exécuter dans la console du navigateur
 */

async function testServicesIdentical() {
  console.log('🔍 Test d\\'identité des services d\\'export...');
  
  try {
    // Importer les deux services
    const { SwotExportService } = await import('./src/lib/services/swot-export.service.ts');
    const { WorkingBackwardsExportService } = await import('./src/lib/services/working-backwards-export.service.ts');
    
    console.log('📊 Services importés avec succès');
    
    // Comparer les méthodes downloadFile
    const swotDownloadFile = SwotExportService.downloadFile.toString();
    const wbDownloadFile = WorkingBackwardsExportService.downloadFile.toString();
    
    console.log('🔍 Comparaison des méthodes downloadFile:');
    console.log('Méthodes identiques:', swotDownloadFile === wbDownloadFile);
    
    if (swotDownloadFile !== wbDownloadFile) {
      console.log('❌ Différences dans downloadFile:');
      console.log('SWOT downloadFile:', swotDownloadFile);
      console.log('WB downloadFile:', wbDownloadFile);
    } else {
      console.log('✅ Les méthodes downloadFile sont identiques');
    }
    
    // Vérifier les méthodes generateFileName
    console.log('\\n🔍 Test des méthodes generateFileName:');
    
    const swotFileName = SwotExportService.generateFileName('Test Title', 'pptx', { customTitle: 'Custom' });
    const wbFileName = WorkingBackwardsExportService.generateFileName('Test Title', 'pptx', { customTitle: 'Custom' });
    
    console.log('SWOT fileName:', swotFileName);
    console.log('WB fileName:', wbFileName);
    
    // Les noms de fichiers seront différents (SWOT_Analysis vs Working_Backwards) mais la structure doit être similaire
    const swotPattern = /^SWOT_Analysis_Test_Title_Custom_\\d{4}-\\d{2}-\\d{2}\\.pptx$/;
    const wbPattern = /^Working_Backwards_Test_Title_Custom_\\d{4}-\\d{2}-\\d{2}\\.pptx$/;
    
    console.log('SWOT fileName format correct:', swotPattern.test(swotFileName));
    console.log('WB fileName format correct:', wbPattern.test(wbFileName));
    
    // Test des méthodes de validation
    console.log('\\n🔍 Test des méthodes de validation:');
    
    const swotValidation = SwotExportService.validateExportOptions({});
    const wbValidation = WorkingBackwardsExportService.validateExportOptions({});
    
    console.log('SWOT validation result:', swotValidation);
    console.log('WB validation result:', wbValidation);
    console.log('Validations identiques:', JSON.stringify(swotValidation) === JSON.stringify(wbValidation));
    
    // Test des méthodes d'estimation de taille
    console.log('\\n🔍 Test des méthodes d\\'estimation de taille:');
    
    const swotSize = SwotExportService.estimateFileSize();
    const wbSize = WorkingBackwardsExportService.estimateFileSize();
    
    console.log('SWOT estimated size:', swotSize);
    console.log('WB estimated size:', wbSize);
    
    console.log('\\n✅ Tests d\\'identité terminés');
    console.log('💡 Les services utilisent maintenant la même logique de base');
    console.log('🔧 Prochaine étape: Tester l\\'export SWOT depuis l\\'interface utilisateur');
    
  } catch (error) {
    console.error('❌ Erreur lors du test d\\'identité:', error);
    console.error('Stack trace:', error.stack);
  }
}

// Rendre disponible dans la console
if (typeof window !== 'undefined') {
  window.testServicesIdentical = testServicesIdentical;
  console.log('🔧 Fonction testServicesIdentical() disponible dans la console');
  console.log('💡 Exécutez testServicesIdentical() pour vérifier l\\'identité des services');
}

export { testServicesIdentical };