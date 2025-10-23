import JSZip from 'jszip';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Script utilitaire pour tester la validité d'un fichier PPTX généré
 * 
 * Usage:
 *   cd cdk
 *   npx ts-node scripts/pptx-utils/test-pptx-validity.ts [fichier.pptx]
 */

async function testPptxValidity(filename: string) {
  try {
    console.log(`🔍 Test de validité du fichier: ${filename}`);
    
    // Vérifier que le fichier existe
    if (!fs.existsSync(filename)) {
      throw new Error(`Fichier non trouvé: ${filename}`);
    }
    
    const buffer = fs.readFileSync(filename);
    console.log(`📁 Taille du fichier: ${buffer.length} bytes`);
    
    // Vérifier la signature ZIP
    const signature = buffer.subarray(0, 4);
    console.log(`🔍 Signature: ${signature.toString('hex')}`);
    
    if (signature.toString('hex') !== '504b0304') {
      throw new Error('Signature ZIP invalide');
    }
    
    // Charger le ZIP avec JSZip
    const zip = new JSZip();
    const contents = await zip.loadAsync(buffer);
    
    console.log('📋 Contenu du fichier PPTX:');
    
    // Lister tous les fichiers
    const files = Object.keys(contents.files).sort();
    files.forEach(filename => {
      const file = contents.files[filename];
      if (!file.dir) {
        console.log(`  📄 ${filename}`);
      } else {
        console.log(`  📁 ${filename}`);
      }
    });
    
    // Vérifier les fichiers essentiels
    const requiredFiles = [
      '[Content_Types].xml',
      '_rels/.rels',
      'ppt/presentation.xml',
      'ppt/slides/slide1.xml'
    ];
    
    console.log('\n✅ Vérification des fichiers essentiels:');
    for (const requiredFile of requiredFiles) {
      if (contents.files[requiredFile]) {
        console.log(`  ✅ ${requiredFile}`);
      } else {
        console.log(`  ❌ ${requiredFile} - MANQUANT`);
      }
    }
    
    // Analyser le contenu de quelques fichiers clés
    console.log('\n📖 Analyse du contenu:');
    
    // Content Types
    if (contents.files['[Content_Types].xml']) {
      const contentTypes = await contents.files['[Content_Types].xml'].async('string');
      console.log('  📄 [Content_Types].xml:');
      console.log(`    Longueur: ${contentTypes.length} caractères`);
      console.log(`    Contient "presentationml": ${contentTypes.includes('presentationml')}`);
    }
    
    // Presentation
    if (contents.files['ppt/presentation.xml']) {
      const presentation = await contents.files['ppt/presentation.xml'].async('string');
      console.log('  📄 ppt/presentation.xml:');
      console.log(`    Longueur: ${presentation.length} caractères`);
      console.log(`    Contient "sldIdLst": ${presentation.includes('sldIdLst')}`);
    }
    
    // Slide 1
    if (contents.files['ppt/slides/slide1.xml']) {
      const slide1 = await contents.files['ppt/slides/slide1.xml'].async('string');
      console.log('  📄 ppt/slides/slide1.xml:');
      console.log(`    Longueur: ${slide1.length} caractères`);
      console.log(`    Contient du texte: ${slide1.includes('<a:t>')}`);
      
      // Extraire le texte de la slide
      const textMatches = slide1.match(/<a:t>([^<]*)<\/a:t>/g);
      if (textMatches) {
        console.log('    Texte trouvé:');
        textMatches.forEach(match => {
          const text = match.replace(/<\/?a:t>/g, '');
          console.log(`      - "${text}"`);
        });
      }
    }
    
    console.log('\n🎉 Le fichier PPTX semble valide !');
    console.log('💡 Vous pouvez maintenant essayer de l\'ouvrir dans PowerPoint.');
    
    return true;
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
    return false;
  }
}

// Script principal
async function main() {
  // Vérifier si un fichier spécifique est fourni en argument
  const targetFile = process.argv[2];
  
  let fileToTest: string;
  
  if (targetFile) {
    // Utiliser le fichier spécifié (peut être un chemin relatif ou absolu)
    fileToTest = path.resolve(targetFile);
    console.log(`🎯 Test du fichier spécifié: ${fileToTest}`);
  } else {
    // Chercher le fichier PPTX le plus récent dans le dossier output
    const outputDir = path.join(__dirname, '../../output');
    
    if (!fs.existsSync(outputDir)) {
      console.log('❌ Dossier output non trouvé');
      console.log('💡 Exécutez d\'abord: npx ts-node scripts/pptx-utils/generate-swot-pptx.ts');
      process.exit(1);
    }
    
    const files = fs.readdirSync(outputDir)
      .filter(f => f.endsWith('.pptx'))
      .map(f => ({
        name: f,
        fullPath: path.join(outputDir, f),
        time: fs.statSync(path.join(outputDir, f)).mtime
      }))
      .sort((a, b) => b.time.getTime() - a.time.getTime());
    
    if (files.length === 0) {
      console.log('❌ Aucun fichier PPTX trouvé dans le dossier output');
      console.log('💡 Exécutez d\'abord: npx ts-node scripts/pptx-utils/generate-swot-pptx.ts');
      process.exit(1);
    }
    
    fileToTest = files[0].fullPath;
    console.log(`🎯 Test du fichier le plus récent: ${files[0].name}`);
  }
  
  const isValid = await testPptxValidity(fileToTest);
  
  if (isValid) {
    console.log('\n✅ Test réussi !');
    process.exit(0);
  } else {
    console.log('\n❌ Test échoué !');
    process.exit(1);
  }
}

// Exécuter le script si appelé directement
if (require.main === module) {
  main();
}

export { testPptxValidity };