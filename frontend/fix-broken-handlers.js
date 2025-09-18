#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

function fixBrokenHandlers(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    let fixed = content;
    let modified = false;
    
    // Fix the main broken pattern: on:click={() = aria-label="Action" on:click={() => someFunction}}
    const brokenPatterns = [
        // Pattern 1: on:click={() = aria-label="Action" on:click={() => someFunction}}
        [/on:click=\{\(\)\s*=\s*aria-label="Action"\s*on:click=\{\(\)\s*=>\s*([^}]+)\}\}/g, 'on:click={() => $1} aria-label="Action"'],
        
        // Pattern 2: aria-label="Action" on:click={() => someFunction}
        [/aria-label="Action"\s*on:click=\{\(\)\s*=>\s*([^}]+)\}\}/g, 'on:click={() => $1} aria-label="Action"'],
        
        // Pattern 3: on:click={someFunction} aria-label="Action" on:click={() => someOtherFunction}
        [/on:click=\{([^}]+)\}\s*aria-label="Action"\s*on:click=\{\(\)\s*=>\s*([^}]+)\}\}/g, 'on:click={() => $2} aria-label="Action"'],
        
        // Pattern 4: Fix incomplete event handlers
        [/on:click=\{\(\)\s*=\s*aria-label="Action"\s*on:click=\{\(\)\s*=>\s*/g, 'on:click={() => '],
        
        // Pattern 5: Fix broken string concatenations in event handlers
        [/on:click=\{\(\)\s*=>\s*([^}]+)\}\s*aria-label="Action"\s*on:click=\{\(\)\s*=>\s*\{([^}]+)\}\}/g, 'on:click={() => $1} aria-label="Action"'],
    ];
    
    for (const [pattern, replacement] of brokenPatterns) {
        if (pattern.test(fixed)) {
            fixed = fixed.replace(pattern, replacement);
            modified = true;
        }
    }
    
    // Fix specific broken syntax patterns
    const syntaxFixes = [
        // Fix broken function calls with extra braces
        [/\{\(\)\s*=>\s*([^}]+)\}\}/g, '() => $1}'],
        
        // Fix broken aria-label with function calls
        [/aria-label="Action"\s*on:click=\{\(\)\s*=>\s*([^<]+)</g, 'on:click={() => $1} aria-label="Action"\n        <'],
        
        // Fix incomplete button closures
        [/aria-label="Action"\s*on:click=\{\(\)\s*=>\s*([^}]+)\s*$/gm, 'on:click={() => $1} aria-label="Action"'],
    ];
    
    for (const [pattern, replacement] of syntaxFixes) {
        if (pattern.test(fixed)) {
            fixed = fixed.replace(pattern, replacement);
            modified = true;
        }
    }
    
    if (modified) {
        fs.writeFileSync(filePath, fixed);
        console.log(`Fixed broken handlers in: ${filePath}`);
        return true;
    }
    
    return false;
}

async function main() {
    console.log('🔧 Fixing all broken event handlers...');
    
    // Find all Svelte files
    const files = await glob('src/**/*.svelte', { cwd: process.cwd() });
    
    let fixedCount = 0;
    
    files.forEach(file => {
        const fullPath = path.join(process.cwd(), file);
        if (fixBrokenHandlers(fullPath)) {
            fixedCount++;
        }
    });
    
    console.log(`✅ Fixed broken handlers in ${fixedCount} files`);
}

main().catch(console.error);