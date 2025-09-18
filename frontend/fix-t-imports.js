#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

// Fonction pour créer le fichier temp-i18n s'il n'existe pas
function createTempI18n() {
    const tempI18nPath = path.join(process.cwd(), 'src/lib/utils/temp-i18n.ts');

    if (!fs.existsSync(tempI18nPath)) {
        const tempI18nContent = `// Temporary i18n function for TypeScript compatibility
export function $t(key: string): string {
  // Return the key as fallback for now
  return key;
}

export const t = $t;
`;

        // Ensure directory exists
        const dir = path.dirname(tempI18nPath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        fs.writeFileSync(tempI18nPath, tempI18nContent);
        console.log('✅ Created temp-i18n.ts');
    }
}

// Fonction pour corriger les erreurs de syntaxe communes
function fixSyntaxErrors(content) {
    let fixed = content;

    // Fix: title=$t('...') -> title={$t('...')}
    fixed = fixed.replace(/title=\$t\('([^']+)'\)/g, "title={$t('$1')}");

    // Fix: placeholder=$t('...') -> placeholder={$t('...')}
    fixed = fixed.replace(/placeholder=\$t\('([^']+)'\)/g, "placeholder={$t('$1')}");

    // Fix: data-tip=$t('...') -> data-tip={$t('...')}
    fixed = fixed.replace(/data-tip=\$t\('([^']+)'\)/g, "data-tip={$t('$1')}");

    // Fix: aria-label$t('...') -> aria-label={$t('...')}
    fixed = fixed.replace(/aria-label\$t\('([^']+)'\)/g, "aria-label={$t('$1')}");

    // Fix: content=t('...') -> content={t('...')}
    fixed = fixed.replace(/content=t\('([^']+)'\)/g, "content={t('$1')}");

    // Fix: alt=t('...') -> alt={t('...')}
    fixed = fixed.replace(/alt=t\('([^']+)'\)/g, "alt={t('$1')}");

    // Fix: href=t('...') -> href={t('...')}
    fixed = fixed.replace(/href=t\('([^']+)'\)/g, "href={t('$1')}");

    // Fix: subtitle=$t('...') -> subtitle={$t('...')}
    fixed = fixed.replace(/subtitle=\$t\('([^']+)'\)/g, "subtitle={$t('$1')}");

    // Fix broken string concatenations like: t('...') + authentification...
    fixed = fixed.replace(/t\('([^']+)'\)\s*\+\s*([a-zA-Z]+)\.\.\./g, "t('$1') + ' $2...'");

    // Fix broken string concatenations like: $t('...') + export'
    fixed = fixed.replace(/\$t\('([^']+)'\)\s*\+\s*export'/g, "$t('$1') + ' export'");

    return fixed;
}

// Fonction pour ajouter l'import temporaire si nécessaire
function addTempImport(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    let modified = false;

    // Vérifier si le fichier utilise $t( ou t( et n'a pas déjà l'import
    if ((content.includes('$t(') || content.includes('t(')) && !content.includes('temp-i18n')) {
        console.log(`Ajout de l'import temporaire dans: ${filePath}`);

        let newContent = content;

        // Fix syntax errors first
        newContent = fixSyntaxErrors(newContent);

        // Trouver la position après les imports existants
        const lines = newContent.split('\n');
        let insertIndex = 0;

        // Trouver la dernière ligne d'import ou le début du script
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].trim().startsWith('import ') && !lines[i].includes('temp-i18n')) {
                insertIndex = i + 1;
            } else if (lines[i].trim() === '<script>' || lines[i].trim().startsWith('<script ')) {
                insertIndex = i + 1;
            }
        }

        // Insérer l'import temporaire
        const importLine = "  import { $t, t } from '$lib/utils/temp-i18n';";
        lines.splice(insertIndex, 0, importLine);

        newContent = lines.join('\n');

        fs.writeFileSync(filePath, newContent);
        modified = true;
    }

    return modified;
}

// Fonction pour corriger les exports manquants dans les composants
function fixMissingExports(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');

    // Si c'est un composant Svelte sans export par défaut
    if (filePath.endsWith('.svelte') && !content.includes('export default')) {
        // Pas besoin d'ajouter export default pour les composants Svelte
        // SvelteKit gère cela automatiquement
        return false;
    }

    return false;
}

// Fonction pour corriger les types manquants
function fixMissingTypes(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;

    // Fix: Parameter 'event' implicitly has an 'any' type
    if (content.includes('(event) =>') && !content.includes('(event: any) =>')) {
        content = content.replace(/\(event\)\s*=>/g, '(event: any) =>');
        modified = true;
    }

    // Fix: Parameter 'narrative' implicitly has an 'any' type
    if (content.includes('(narrative) =>') && !content.includes('(narrative: any) =>')) {
        content = content.replace(/\(narrative\)\s*=>/g, '(narrative: any) =>');
        modified = true;
    }

    if (modified) {
        fs.writeFileSync(filePath, content);
        console.log(`Fixed missing types in: ${filePath}`);
    }

    return modified;
}

async function main() {
    // Create temp i18n file first
    createTempI18n();

    // Find all files in src directory
    const files = await glob('src/**/*.{svelte,ts}', { cwd: process.cwd() });

    let fixedCount = 0;
    let typeFixedCount = 0;

    files.forEach(file => {
        const fullPath = path.join(process.cwd(), file);

        if (addTempImport(fullPath)) {
            fixedCount++;
        }

        if (fixMissingTypes(fullPath)) {
            typeFixedCount++;
        }

        fixMissingExports(fullPath);
    });

    console.log(`✅ ${fixedCount} fichiers corrigés avec l'import temporaire`);
    console.log(`✅ ${typeFixedCount} fichiers corrigés pour les types manquants`);
}

main().catch(console.error);