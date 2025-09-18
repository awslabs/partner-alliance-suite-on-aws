#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

function fixFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    let fixed = content;
    let modified = false;
    
    // Pattern 1: import type { \n  import { $t, t } from '$lib/utils/temp-i18n'; \n  SomeType,
    const pattern1 = /import\s+type\s*\{\s*\n\s*import\s*\{\s*\$t,\s*t\s*\}\s*from\s*['"]\$lib\/utils\/temp-i18n['"];\s*\n\s*([^}]+)\s*\}\s*from\s*['"]([^'"]+)['"];/g;
    if (pattern1.test(content)) {
        fixed = content.replace(pattern1, "import { $$t, t } from '$$lib/utils/temp-i18n';\nimport type {\n  $1\n} from '$2';");
        modified = true;
    }
    
    // Pattern 2: import { \n  import { $t, t } from '$lib/utils/temp-i18n'; \n  SomeImport,
    const pattern2 = /import\s*\{\s*\n\s*import\s*\{\s*\$t,\s*t\s*\}\s*from\s*['"]\$lib\/utils\/temp-i18n['"];\s*\n\s*([^}]+)\s*\}\s*from\s*['"]([^'"]+)['"];/g;
    if (pattern2.test(content)) {
        fixed = content.replace(pattern2, "import { $$t, t } from '$$lib/utils/temp-i18n';\nimport {\n  $1\n} from '$2';");
        modified = true;
    }
    
    // Fix attribute syntax errors
    const attributeFixes = [
        [/(\w+)=\$t\('([^']+)'\)/g, "$1={$$t('$2')}"],
        [/(\w+)=t\('([^']+)'\)/g, "$1={t('$2')}"],
        [/data-tip=\$t\('([^']+)'\)/g, "data-tip={$$t('$1')}"],
        [/aria-label\$t\('([^']+)'\)/g, "aria-label={$$t('$1')}"],
        [/\$t\('([^']+)'\)\s*\+\s*export'/g, "$$t('$1') + ' export'"],
        [/t\('([^']+)'\)\s*\+\s*([a-zA-Z]+)\.\.\./g, "t('$1') + ' $2...'"]
    ];
    
    for (const [pattern, replacement] of attributeFixes) {
        if (pattern.test(fixed)) {
            fixed = fixed.replace(pattern, replacement);
            modified = true;
        }
    }
    
    // Add missing imports if needed
    if ((fixed.includes('$t(') || fixed.includes('t(')) && 
        !fixed.includes("from '$lib/utils/temp-i18n'")) {
        
        const lines = fixed.split('\n');
        let insertIndex = 0;
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith('import ') && !line.includes('temp-i18n')) {
                insertIndex = i + 1;
            } else if (line === '<script>' || line.startsWith('<script ')) {
                insertIndex = i + 1;
            }
        }
        
        lines.splice(insertIndex, 0, "  import { $t, t } from '$lib/utils/temp-i18n';");
        fixed = lines.join('\n');
        modified = true;
    }
    
    if (modified) {
        fs.writeFileSync(filePath, fixed);
        console.log(`Fixed: ${filePath}`);
        return true;
    }
    
    return false;
}

async function main() {
    console.log('🔧 Fixing remaining import issues...');
    
    const files = await glob('src/**/*.{ts,svelte}', { cwd: process.cwd() });
    let fixedCount = 0;
    
    files.forEach(file => {
        const fullPath = path.join(process.cwd(), file);
        if (fixFile(fullPath)) {
            fixedCount++;
        }
    });
    
    console.log(`✅ Fixed ${fixedCount} files`);
}

main().catch(console.error);