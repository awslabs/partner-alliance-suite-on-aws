import { readFileSync, writeFileSync, readdirSync, existsSync } from 'fs';
import { join } from 'path';

// Trouver le fichier CSS principal (le plus gros fichier CSS)
const assetsDir = join(process.cwd(), 'build/_app/immutable/assets');

if (!existsSync(assetsDir)) {
  console.error('❌ Répertoire assets non trouvé:', assetsDir);
  process.exit(1);
}

const cssFiles = readdirSync(assetsDir)
  .filter(f => f.endsWith('.css') && f.startsWith('0.'))
  .map(f => ({
    name: f,
    size: readFileSync(join(assetsDir, f)).length
  }))
  .sort((a, b) => b.size - a.size);

if (cssFiles.length === 0) {
  console.error('❌ Aucun fichier CSS principal trouvé');
  process.exit(1);
}

const mainCssFile = cssFiles[0].name;
console.log(`✅ Fichier CSS principal détecté: ${mainCssFile} (${(cssFiles[0].size / 1024).toFixed(2)} KB)`);

// Lire le fichier index.html
const indexPath = join(process.cwd(), 'build/index.html');
let html = readFileSync(indexPath, 'utf-8');

// Créer le lien CSS
const cssLink = `<link rel="stylesheet" href="/_app/immutable/assets/${mainCssFile}" />`;

// Vérifier si le lien CSS existe déjà
if (html.includes('rel="stylesheet"') && html.includes('_app/immutable/assets/')) {
  console.log('✅ Lien CSS déjà présent dans build/index.html');
  process.exit(0);
}

// Ajouter le lien CSS après le commentaire ou après viewport
if (html.includes('<!-- CSS will be injected here')) {
  html = html.replace(
    /<!-- CSS will be injected here[^>]*>/,
    `<!-- CSS injected by post-build script -->\n\t\t${cssLink}`
  );
} else {
  html = html.replace(
    /(<meta name="viewport"[^>]+>)/,
    `$1\n\t\t<!-- CSS injected by post-build script -->\n\t\t${cssLink}`
  );
}

// Écrire le fichier modifié
writeFileSync(indexPath, html, 'utf-8');
console.log(`✅ Lien CSS injecté dans build/index.html`);
