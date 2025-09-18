#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

function fixEventHandlers(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    let fixed = content;
    let modified = false;
    
    // Fix broken event handlers with the pattern: on:click={() = aria-label="Action" on:click={() => someFunction}}
    const eventHandlerPattern = /on:click=\(\(\)\s*=\s*aria-label="Action"\s*on:click=\(\(\)\s*=>\s*([^}]+)\}\}/g;
    if (eventHandlerPattern.test(fixed)) {
        fixed = fixed.replace(eventHandlerPattern, 'on:click={() => $1}\n        aria-label="Action"');
        modified = true;
    }
    
    // Fix similar patterns with different function calls
    const patterns = [
        [/on:click=\(\(\)\s*=\s*aria-label="Action"\s*on:click=\(\(\)\s*=>\s*handleComponentClick\('([^']+)'\)\}\}/g, "on:click={() => handleComponentClick('$1')}\n        aria-label=\"Voir $1\""],
        [/on:click=\(\(\)\s*=\s*aria-label="Action"\s*on:click=\(\(\)\s*=>\s*dispatch\('([^']+)'\)\}\}/g, "on:click={() => dispatch('$1')}\n        aria-label=\"$1\""],
    ];
    
    for (const [pattern, replacement] of patterns) {
        if (pattern.test(fixed)) {
            fixed = fixed.replace(pattern, replacement);
            modified = true;
        }
    }
    
    if (modified) {
        fs.writeFileSync(filePath, fixed);
        console.log(`Fixed event handlers in: ${filePath}`);
        return true;
    }
    
    return false;
}

async function main() {
    console.log('🔧 Fixing broken event handlers...');
    
    // Find all Svelte files
    const files = await glob('src/**/*.svelte', { cwd: process.cwd() });
    
    let fixedCount = 0;
    
    files.forEach(file => {
        const fullPath = path.join(process.cwd(), file);
        if (fixEventHandlers(fullPath)) {
            fixedCount++;
        }
    });
    
    console.log(`✅ Fixed event handlers in ${fixedCount} files`);
}

main().catch(console.error);