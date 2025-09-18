#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

function fixMissingParens(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    let fixed = content;
    let modified = false;
    
    // Fix missing closing parentheses in event handlers
    const patterns = [
        // Pattern: on:click={() => someFunction(param} aria-label="Action"
        [/on:click=\{\(\)\s*=>\s*([^(]+)\(([^)]*)\}\s*aria-label="Action"/g, 'on:click={() => $1($2)} aria-label="Action"'],
        
        // Pattern: on:click={() => someFunction} aria-label="Action" (missing closing paren)
        [/on:click=\{\(\)\s*=>\s*([^}]+)\}\s*aria-label="Action"/g, (match, func) => {
            // Count opening and closing parens
            const openParens = (func.match(/\(/g) || []).length;
            const closeParens = (func.match(/\)/g) || []).length;
            
            if (openParens > closeParens) {
                const missingParens = ')'.repeat(openParens - closeParens);
                return `on:click={() => ${func}${missingParens}} aria-label="Action"`;
            }
            return match;
        }],
        
        // Pattern: on:click={() => goto('/path'} aria-label="Action"
        [/on:click=\{\(\)\s*=>\s*goto\('([^']+)'\}\s*aria-label="Action"/g, "on:click={() => goto('$1')} aria-label=\"Action\""],
        
        // Pattern: on:click={() => (variable = value} aria-label="Action"
        [/on:click=\{\(\)\s*=>\s*\(([^)]+)\}\s*aria-label="Action"/g, 'on:click={() => ($1)} aria-label="Action"'],
        
        // Pattern: on:click={() => functionCall(param} aria-label="Action"
        [/on:click=\{\(\)\s*=>\s*([a-zA-Z_$][a-zA-Z0-9_$.]*)\(([^)]*)\}\s*aria-label="Action"/g, 'on:click={() => $1($2)} aria-label="Action"'],
        
        // Pattern: on:click={() => {someExpression} aria-label="Action" (missing closing paren)
        [/on:click=\{\(\)\s*=>\s*\{([^}]+)\}\s*aria-label="Action"/g, 'on:click={() => {$1}} aria-label="Action"'],
    ];
    
    for (const [pattern, replacement] of patterns) {
        if (typeof replacement === 'function') {
            fixed = fixed.replace(pattern, replacement);
        } else if (pattern.test(fixed)) {
            fixed = fixed.replace(pattern, replacement);
        }
        if (fixed !== content) modified = true;
    }
    
    // Fix specific broken patterns
    const specificFixes = [
        // Fix authActions.signOut(} -> authActions.signOut()}
        [/authActions\.signOut\(\}\s*aria-label="Action"/g, 'authActions.signOut()} aria-label="Action"'],
        
        // Fix handleEdit(matrix.id} -> handleEdit(matrix.id)}
        [/handleEdit\(([^)]+)\}\s*aria-label="Action"/g, 'handleEdit($1)} aria-label="Action"'],
        
        // Fix removeVertical(index} -> removeVertical(index)}
        [/remove(Vertical|Horizontal)\(([^)]+)\}\s*aria-label="Action"/g, 'remove$1($2)} aria-label="Action"'],
        
        // Fix loadCVP(cvpId} -> loadCVP(cvpId)}
        [/loadCVP\(([^)]+)\}\s*aria-label="Action"/g, 'loadCVP($1)} aria-label="Action"'],
        
        // Fix loadMatrix(matrixId} -> loadMatrix(matrixId)}
        [/loadMatrix\(([^)]+)\}\s*aria-label="Action"/g, 'loadMatrix($1)} aria-label="Action"'],
    ];
    
    for (const [pattern, replacement] of specificFixes) {
        if (pattern.test(fixed)) {
            fixed = fixed.replace(pattern, replacement);
            modified = true;
        }
    }
    
    if (modified) {
        fs.writeFileSync(filePath, fixed);
        console.log(`Fixed missing parentheses in: ${filePath}`);
        return true;
    }
    
    return false;
}

async function main() {
    console.log('🔧 Fixing missing parentheses in event handlers...');
    
    // Find all Svelte files
    const files = await glob('src/**/*.svelte', { cwd: process.cwd() });
    
    let fixedCount = 0;
    
    files.forEach(file => {
        const fullPath = path.join(process.cwd(), file);
        if (fixMissingParens(fullPath)) {
            fixedCount++;
        }
    });
    
    console.log(`✅ Fixed missing parentheses in ${fixedCount} files`);
}

main().catch(console.error);