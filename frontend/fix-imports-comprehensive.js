#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

// Function to fix broken import statements
function fixBrokenImports(content) {
    let fixed = content;
    
    // Fix broken import statements where temp-i18n import was inserted in the middle
    // Pattern: import type { \n  import { $t, t } from '$lib/utils/temp-i18n'; \n  SomeType,
    fixed = fixed.replace(
        /import\s+type\s*\{\s*\n\s*import\s*\{\s*\$t,\s*t\s*\}\s*from\s*['"]\$lib\/utils\/temp-i18n['"];\s*\n\s*([^}]+)\s*\}\s*from\s*['"]([^'"]+)['"];/g,
        "import { $$t, t } from '$$lib/utils/temp-i18n';\nimport type {\n  $1\n} from '$2';"
    );
    
    // Fix broken import statements in regular imports
    // Pattern: import { \n  import { $t, t } from '$lib/utils/temp-i18n'; \n  SomeImport,
    fixed = fixed.replace(
        /import\s*\{\s*\n\s*import\s*\{\s*\$t,\s*t\s*\}\s*from\s*['"]\$lib\/utils\/temp-i18n['"];\s*\n\s*([^}]+)\s*\}\s*from\s*['"]([^'"]+)['"];/g,
        "import { $$t, t } from '$$lib/utils/temp-i18n';\nimport {\n  $1\n} from '$2';"
    );
    
    return fixed;
}

// Function to fix syntax errors in Svelte attributes
function fixSvelteAttributeSyntax(content) {
    let fixed = content;
    
    // Fix: title=$t('...') -> title={$t('...')}
    fixed = fixed.replace(/(\w+)=\$t\('([^']+)'\)/g, "$1={$$t('$2')}");
    
    // Fix: title=t('...') -> title={t('...')}
    fixed = fixed.replace(/(\w+)=t\('([^']+)'\)/g, "$1={t('$2')}");
    
    // Fix: data-tip=$t('...') -> data-tip={$t('...')}
    fixed = fixed.replace(/data-tip=\$t\('([^']+)'\)/g, "data-tip={$$t('$1')}");
    
    // Fix: aria-label$t('...') -> aria-label={$t('...')} (missing =)
    fixed = fixed.replace(/aria-label\$t\('([^']+)'\)/g, "aria-label={$$t('$1')}");
    
    // Fix broken string concatenations
    fixed = fixed.replace(/\$t\('([^']+)'\)\s*\+\s*export'/g, "$$t('$1') + ' export'");
    fixed = fixed.replace(/t\('([^']+)'\)\s*\+\s*([a-zA-Z]+)\.\.\./g, "t('$1') + ' $2...'");
    
    return fixed;
}

// Function to add proper imports to files that need them
function addProperImports(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    
    // Check if file uses $t or t but doesn't have proper import
    if ((content.includes('$t(') || content.includes('t(')) && 
        !content.includes("from '$lib/utils/temp-i18n'")) {
        
        console.log(`Adding proper import to: ${filePath}`);
        
        let newContent = content;
        
        // Fix syntax errors first
        newContent = fixSvelteAttributeSyntax(newContent);
        newContent = fixBrokenImports(newContent);
        
        // Find where to insert the import
        const lines = newContent.split('\n');
        let insertIndex = 0;
        
        // Find the best place to insert the import
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith('import ') && !line.includes('temp-i18n')) {
                insertIndex = i + 1;
            } else if (line === '<script>' || line.startsWith('<script ')) {
                insertIndex = i + 1;
            }
        }
        
        // Insert the import
        const importLine = "  import { $t, t } from '$lib/utils/temp-i18n';";
        lines.splice(insertIndex, 0, importLine);
        
        newContent = lines.join('\n');
        fs.writeFileSync(filePath, newContent);
        modified = true;
    }
    
    return modified;
}

// Function to fix files that already have broken imports
function fixExistingBrokenImports(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Check if file has broken import patterns
    if (content.includes('import type {\n  import { $t, t }') || 
        content.includes('import {\n  import { $t, t }')) {
        
        console.log(`Fixing broken imports in: ${filePath}`);
        
        let fixed = fixBrokenImports(content);
        fixed = fixSvelteAttributeSyntax(fixed);
        
        fs.writeFileSync(filePath, fixed);
        return true;
    }
    
    return false;
}

async function main() {
    console.log('🔧 Starting comprehensive TypeScript fixes...');
    
    // Find all TypeScript and Svelte files
    const files = await glob('src/**/*.{ts,svelte}', { cwd: process.cwd() });
    
    let fixedImports = 0;
    let addedImports = 0;
    
    // First pass: fix existing broken imports
    files.forEach(file => {
        const fullPath = path.join(process.cwd(), file);
        if (fixExistingBrokenImports(fullPath)) {
            fixedImports++;
        }
    });
    
    // Second pass: add missing imports
    files.forEach(file => {
        const fullPath = path.join(process.cwd(), file);
        if (addProperImports(fullPath)) {
            addedImports++;
        }
    });
    
    console.log(`✅ Fixed broken imports in ${fixedImports} files`);
    console.log(`✅ Added missing imports to ${addedImports} files`);
    console.log('🎉 Comprehensive fixes completed!');
}

main().catch(console.error);