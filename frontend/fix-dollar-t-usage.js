#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

function fixDollarTUsage(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    let fixed = content;
    let modified = false;
    
    // Remove the $ prefix import issue
    if (fixed.includes('import { $t, t }')) {
        // Replace $t with t in the import and throughout the file
        fixed = fixed.replace(/import\s*\{\s*\$t,\s*t\s*\}/g, 'import { t }');
        
        // Replace all $t( with t( in the file content
        fixed = fixed.replace(/\$t\(/g, 't(');
        
        modified = true;
    }
    
    // Fix broken string concatenations and syntax errors
    const fixes = [
        // Fix broken string concatenations
        [/t\('([^']+)'\)\s*\+\s*([a-zA-Z]+)\s+([a-zA-Z]+)\s+([a-zA-Z]+)\s*\./g, "t('$1') + ' $2 $3 $4.'"],
        [/t\('([^']+)'\)\s*\+\s*([a-zA-Z]+)\s+([a-zA-Z]+)\s*\./g, "t('$1') + ' $2 $3.'"],
        [/t\('([^']+)'\)\s*\+\s*([a-zA-Z]+)\s*\./g, "t('$1') + ' $2.'"],
        
        // Fix broken HTML attributes
        [/class="([^"]*)\$t\('([^']+)'\)([^"]*)"/g, 'class="$1{t(\'$2\')}$3"'],
        [/class="([^"]*)\{t\('([^']+)'\)\}([^"]*)"/g, 'class="$1" data-label={t(\'$2\')}'],
        
        // Fix broken span tags
        [/<span class="label-text\$t\('([^']+)'\)([^>]*)">/g, '<span class="label-text" data-label={t(\'$1\')}>'],
        [/<span class="([^"]*)\$t\('([^']+)'\)([^"]*)">/g, '<span class="$1" data-label={t(\'$2\')}>'],
        
        // Fix catch blocks without parameters
        [/\}\s*catch\s*\{/g, '} catch (error) {'],
        
        // Fix try-catch syntax
        [/return 'Error message';\s*\}\s*catch\s*\{/g, 'return \'Error message\';\n  } catch (error) {'],
        
        // Fix missing closing quotes in strings
        [/t\('([^']+)'\)\s*\+\s*export'/g, "t('$1') + ' export'"],
    ];
    
    for (const [pattern, replacement] of fixes) {
        if (pattern.test(fixed)) {
            fixed = fixed.replace(pattern, replacement);
            modified = true;
        }
    }
    
    if (modified) {
        fs.writeFileSync(filePath, fixed);
        console.log(`Fixed $t usage in: ${filePath}`);
        return true;
    }
    
    return false;
}

async function main() {
    console.log('🔧 Fixing $t usage issues...');
    
    const files = await glob('src/**/*.{ts,svelte}', { cwd: process.cwd() });
    let fixedCount = 0;
    
    files.forEach(file => {
        const fullPath = path.join(process.cwd(), file);
        if (fixDollarTUsage(fullPath)) {
            fixedCount++;
        }
    });
    
    console.log(`✅ Fixed $t usage in ${fixedCount} files`);
}

main().catch(console.error);