#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Mode dry-run par défaut pour la sécurité
const DRY_RUN = process.argv.includes('--dry-run') || !process.argv.includes('--execute');

// Liste des fichiers avec des erreurs d'import $_
const filesToFix = [
    'frontend/src/lib/components/domains/business-plan/BusinessPlanHeader.svelte',
    'frontend/src/lib/components/domains/business-plan/SwotTabWrapper.svelte',
    'frontend/src/lib/components/domains/customer-references/CustomerReferenceCard.svelte',
    'frontend/src/lib/components/domains/customer-references/CustomerReferenceForm.svelte',
    'frontend/src/lib/components/domains/customer-references/CustomerReferencesList.svelte',
    'frontend/src/lib/components/domains/cvp/CVPList.svelte',
    'frontend/src/lib/components/domains/packaged-offerings/PackagedOfferingCard.svelte',
    'frontend/src/lib/components/domains/packaged-offerings/PackagedOfferingForm.svelte',
    'frontend/src/lib/components/domains/packaged-offerings/PackagedOfferingsList.svelte',
    'frontend/src/lib/components/domains/working-backwards/WorkingBackwardsPostIt.svelte',
    'frontend/src/lib/components/domains/working-backwards/WorkingBackwards.svelte',
    'frontend/src/lib/components/domains/working-backwards/WorkingBackwardsBoard.svelte',
    'frontend/src/lib/components/domains/working-backwards/WorkingBackwardsPreview.svelte',
    'frontend/src/lib/components/export/ExportManager.svelte',
    'frontend/src/lib/components/i18n/I18nInitializer.svelte',
    'frontend/src/lib/components/layout/AppHeader.svelte',
    'frontend/src/lib/components/layout/Header.svelte',
    'frontend/src/lib/components/matrix/MatrixExportButton.svelte',
    'frontend/src/lib/components/solution-matrix/MatrixGrid.svelte',
    'frontend/src/lib/components/ui/NavbarLanguageSelector.svelte',
    'frontend/src/lib/components/ui/PageHeader.example.svelte',
    'frontend/src/routes/+layout.svelte',
    'frontend/src/routes/auth/callback/+page.svelte',
    'frontend/src/routes/dashboard/apn-designations/[id]/+page.svelte',
    'frontend/src/routes/dashboard/matrix/+page.svelte',
    'frontend/src/routes/dashboard/matrix/[id]/+page.svelte',
    'frontend/src/routes/dashboard/matrix/[id]/roadmap/+page.svelte',
    'frontend/src/routes/dashboard/matrix/[id]/roadmap/create/+page.svelte',
    'frontend/src/routes/dashboard/matrix/[id]/roadmap/edit/+page.svelte',
    'frontend/src/routes/dashboard/matrix/create/+page.svelte',
    'frontend/src/routes/dashboard/narrative/edit/[id]/+page.svelte',
    'frontend/src/routes/dashboard/packaged-offerings/[id]/+page.svelte',
    'frontend/src/routes/examples/multi-language/+page.svelte'
];

function createBackup(filePath) {
    const backupPath = filePath + '.backup-' + Date.now();
    fs.copyFileSync(filePath, backupPath);
    return backupPath;
}

function fixFile(filePath) {
    try {
        if (!fs.existsSync(filePath)) {
            console.log(`❌ File not found: ${filePath}`);
            return;
        }

        const originalContent = fs.readFileSync(filePath, 'utf8');
        let content = originalContent;
        let changes = [];

        // Vérifier si le fichier utilise $_ mais n'importe pas _
        const uses$_ = content.includes('$_("');
        const hasUnderscoreImport = content.includes('import { _, ') || content.includes('import { _ }');

        if (!uses$_) {
            console.log(`⏭️  Skipped: ${filePath} - No $_ usage found`);
            return;
        }

        if (hasUnderscoreImport) {
            console.log(`⏭️  Skipped: ${filePath} - Already has _ import`);
            return;
        }

        // Chercher l'import existant de i18n avec différentes variantes
        const i18nImportPatterns = [
            { pattern: /import\s*{\s*t\s*}\s*from\s*["']?\$lib\/i18n["']?/g, replacement: 'import { _, t } from "$lib/i18n"' },
            { pattern: /import\s*{\s*t,\s*([^}]+)\s*}\s*from\s*["']?\$lib\/i18n["']?/g, replacement: 'import { _, t, $1 } from "$lib/i18n"' },
            { pattern: /import\s*{\s*([^}]+),\s*t\s*}\s*from\s*["']?\$lib\/i18n["']?/g, replacement: 'import { _, $1, t } from "$lib/i18n"' }
        ];

        let foundExistingImport = false;

        for (const { pattern, replacement } of i18nImportPatterns) {
            if (pattern.test(content)) {
                content = content.replace(pattern, replacement);
                changes.push(`Modified existing i18n import to include _`);
                foundExistingImport = true;
                break;
            }
        }

        // Si aucun import i18n existant, ajouter un nouvel import
        if (!foundExistingImport) {
            const scriptMatch = content.match(/<script[^>]*>/);
            if (scriptMatch) {
                // Trouver la fin des imports existants
                const scriptStart = scriptMatch.index + scriptMatch[0].length;
                const scriptContent = content.substring(scriptStart);
                const importLines = scriptContent.split('\n').filter(line => line.trim().startsWith('import'));

                if (importLines.length > 0) {
                    // Ajouter après le dernier import
                    const lastImportIndex = content.lastIndexOf(importLines[importLines.length - 1]);
                    const insertPos = content.indexOf('\n', lastImportIndex) + 1;
                    content = content.slice(0, insertPos) + '  import { _ } from "$lib/i18n";\n' + content.slice(insertPos);
                } else {
                    // Ajouter au début du script
                    const insertPos = content.indexOf('\n', scriptStart) + 1;
                    content = content.slice(0, insertPos) + '  import { _ } from "$lib/i18n";\n' + content.slice(insertPos);
                }
                changes.push(`Added new i18n import`);
            } else {
                console.log(`⚠️  Warning: ${filePath} - No <script> tag found`);
                return;
            }
        }

        // Vérifier que les changements sont valides
        if (content === originalContent) {
            console.log(`⏭️  Skipped: ${filePath} - No changes made`);
            return;
        }

        // Validation basique
        if (!content.includes('import') || !content.includes('$_')) {
            console.log(`⚠️  Warning: ${filePath} - Changes seem invalid, skipping`);
            return;
        }

        if (DRY_RUN) {
            console.log(`🔍 DRY RUN: ${filePath}`);
            console.log(`   Changes: ${changes.join(', ')}`);
            console.log(`   Would modify: ${content.split('\n').find(line => line.includes('import') && line.includes('_'))}`);
        } else {
            // Créer une sauvegarde
            const backupPath = createBackup(filePath);

            // Appliquer les changements
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`✅ Fixed: ${filePath}`);
            console.log(`   Changes: ${changes.join(', ')}`);
            console.log(`   Backup: ${backupPath}`);
        }

    } catch (error) {
        console.error(`❌ Error fixing ${filePath}:`, error.message);
    }
}

console.log('🔧 i18n Import Fixer');
console.log(`Mode: ${DRY_RUN ? 'DRY RUN (preview only)' : 'EXECUTE (will modify files)'}`);
console.log(`Files to check: ${filesToFix.length}`);

if (DRY_RUN) {
    console.log('\n⚠️  Running in DRY RUN mode. No files will be modified.');
    console.log('   Use --execute to actually apply changes.');
    console.log('   Use --dry-run to explicitly run in preview mode.\n');
}

filesToFix.forEach(fixFile);

console.log('\n✨ Done!');
if (!DRY_RUN) {
    console.log('💡 Backup files created with .backup-[timestamp] extension');
    console.log('💡 You can restore with: mv file.backup-[timestamp] file');
}