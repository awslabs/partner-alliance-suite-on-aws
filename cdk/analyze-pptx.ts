import JSZip from 'jszip';
import * as fs from 'fs';

async function analyzePptx() {
  console.log('🔍 Analyse du fichier PPTX généré');
  
  try {
    const buffer = fs.readFileSync('test-minimal.pptx');
    const zip = new JSZip();
    const contents = await zip.loadAsync(buffer);
    
    console.log('📁 Fichiers dans le PPTX:');
    contents.forEach((relativePath, file) => {
      console.log(`  - ${relativePath} (${file.dir ? 'dossier' : 'fichier'})`);
    });
    
    // Vérifier les fichiers critiques
    const criticalFiles = [
      '[Content_Types].xml',
      '_rels/.rels',
      'ppt/presentation.xml',
      'ppt/slides/slide1.xml'
    ];
    
    console.log('\n🔍 Vérification des fichiers critiques:');
    for (const file of criticalFiles) {
      const exists = contents.files[file] !== undefined;
      console.log(`  ${exists ? '✅' : '❌'} ${file}`);
      
      if (exists && file.endsWith('.xml')) {
        try {
          const content = await contents.files[file].async('string');
          console.log(`    Taille: ${content.length} caractères`);
          
          // Vérifier si c'est du XML valide
          if (content.startsWith('<?xml')) {
            console.log('    ✅ Format XML valide');
          } else {
            console.log('    ❌ Format XML invalide');
          }
        } catch (error) {
          console.log(`    ❌ Erreur lecture: ${error}`);
        }
      }
    }
    
  } catch (error: any) {
    console.error('❌ Erreur analyse:', error.message);
  }
}

analyzePptx();