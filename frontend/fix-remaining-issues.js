#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

function fixRemainingIssues(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    let fixed = content;
    let modified = false;
    
    // Remove invalid default exports from Svelte components
    if (filePath.endsWith('.svelte') && fixed.includes('export default {};')) {
        fixed = fixed.replace(/\/\/ Default export for component\s*\nexport default \{\};\s*/g, '');
        modified = true;
    }
    
    // Fix broken event handlers
    fixed = fixed.replace(/on:click=\(\(\)\s*=\s*aria-label="Action">\s*([^}]+)\)/g, 'on:click={() => $1} aria-label="Action"');
    if (fixed !== content) modified = true;
    
    // Fix unterminated strings
    fixed = fixed.replace(/'\s*exporter\s+ou\s+le\s+partager\.\s*''\s*;/g, "' exporter ou le partager.';");
    if (fixed !== content) modified = true;
    
    // Fix broken string concatenations
    fixed = fixed.replace(/t\('([^']+)'\)\s*\+\s*'\s*exporter\s+ou\s+le\s+partager\.'\s*'\)/g, "t('$1') + ' exporter ou le partager.'");
    if (fixed !== content) modified = true;
    
    // Remove auto-generated variable declarations that are causing issues
    if (fixed.includes('// Auto-generated variable declarations')) {
        const lines = fixed.split('\n');
        const filteredLines = [];
        let skipSection = false;
        
        for (const line of lines) {
            if (line.includes('// Auto-generated variable declarations')) {
                skipSection = true;
                continue;
            }
            if (skipSection && (line.trim() === '' || line.includes('</script>'))) {
                skipSection = false;
            }
            if (!skipSection) {
                filteredLines.push(line);
            }
        }
        
        fixed = filteredLines.join('\n');
        modified = true;
    }
    
    // Fix specific syntax issues
    const syntaxFixes = [
        // Fix broken aria-label attributes
        [/aria-label="Action">\s*([^}]+)\)/g, 'aria-label="Action" on:click={() => $1}'],
        
        // Fix broken string literals
        [/'([^']*)\s+([a-zA-Z]+)\s+([a-zA-Z]+)\s+([a-zA-Z]+)\.\s*''/g, "'$1 $2 $3 $4.'"],
        
        // Fix missing quotes in event handlers
        [/on:click=\{\(\)\s*=>\s*([^}]+)\}\s*aria-label=/g, 'on:click={() => $1} aria-label='],
        
        // Fix CSS class issues
        [/class="([^"]*)\s+([a-zA-Z-]+)\s+([a-zA-Z-]+)\s+([a-zA-Z-]+)\s+([a-zA-Z-]+)\s+([a-zA-Z-]+)"/g, 'class="$1 $2-$3 $4-$5-$6"'],
    ];
    
    for (const [pattern, replacement] of syntaxFixes) {
        if (pattern.test(fixed)) {
            fixed = fixed.replace(pattern, replacement);
            modified = true;
        }
    }
    
    if (modified) {
        fs.writeFileSync(filePath, fixed);
        console.log(`Fixed remaining issues in: ${filePath}`);
        return true;
    }
    
    return false;
}

// Function to add minimal necessary variable declarations only where needed
function addMinimalVariables(filePath) {
    if (!filePath.endsWith('.svelte')) return false;
    
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Only add variables that are actually used and missing
    const criticalVars = ['loading', 'error'];
    const neededVars = [];
    
    for (const varName of criticalVars) {
        const regex = new RegExp(`\\{#if\\s+${varName}\\}|\\{\\s*${varName}\\s*\\}`);
        if (regex.test(content) && !content.includes(`let ${varName}`) && !content.includes(`const ${varName}`)) {
            neededVars.push(varName);
        }
    }
    
    if (neededVars.length > 0) {
        const scriptMatch = content.match(/(<script[^>]*>)([\s\S]*?)(<\/script>)/);
        if (scriptMatch) {
            const [fullMatch, openTag, scriptContent, closeTag] = scriptMatch;
            
            let varDeclarations = '\n  // Essential variables\n';
            for (const varName of neededVars) {
                if (varName === 'loading') {
                    varDeclarations += `  let ${varName} = false;\n`;
                } else if (varName === 'error') {
                    varDeclarations += `  let ${varName}: string | null = null;\n`;
                }
            }
            
            const newScriptContent = scriptContent + varDeclarations;
            const fixed = content.replace(fullMatch, openTag + newScriptContent + closeTag);
            
            fs.writeFileSync(filePath, fixed);
            console.log(`Added minimal variables to: ${filePath}`);
            return true;
        }
    }
    
    return false;
}

async function main() {
    console.log('🔧 Fixing remaining TypeScript issues...');
    
    // Find all TypeScript and Svelte files
    const files = await glob('src/**/*.{ts,svelte}', { cwd: process.cwd() });
    
    let fixedCount = 0;
    let varFixedCount = 0;
    
    // First pass: fix syntax issues
    files.forEach(file => {
        const fullPath = path.join(process.cwd(), file);
        if (fixRemainingIssues(fullPath)) {
            fixedCount++;
        }
    });
    
    // Second pass: add only essential variables
    files.forEach(file => {
        const fullPath = path.join(process.cwd(), file);
        if (addMinimalVariables(fullPath)) {
            varFixedCount++;
        }
    });
    
    console.log(`✅ Fixed syntax issues in ${fixedCount} files`);
    console.log(`✅ Added essential variables to ${varFixedCount} files`);
    console.log('🎉 Remaining issues fixed!');
}

main().catch(console.error);