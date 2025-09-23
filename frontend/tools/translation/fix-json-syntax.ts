#!/usr/bin/env tsx

/**
 * Script pour corriger la syntaxe JSON des fichiers de traduction
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

async function fixJsonSyntax(): Promise<void> {
  
  const enPath = join('src/lib/i18n/locales', 'en.json');
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  
  for (const [lang, path] of [['EN', enPath], ['FR', frPath]]) {
    
    try {
      const content = readFileSync(path, 'utf-8');
      
      // Essayer de parser le JSON
      try {
        const parsed = JSON.parse(content);
      } catch (error: any) {
        
        // Essayer de corriger les erreurs communes
        let fixedContent = content;
        
        // Supprimer les virgules en trop avant les accolades fermantes
        fixedContent = fixedContent.replace(/,(\s*[}\]])/g, '$1');
        
        // Supprimer les virgules en trop à la fin
        fixedContent = fixedContent.replace(/,\s*$/, '');
        
        // S'assurer que le fichier se termine correctement
        if (!fixedContent.trim().endsWith('}')) {
          fixedContent = fixedContent.trim() + '\n}';
        }
        
        // Essayer de parser le contenu corrigé
        try {
          const parsed = JSON.parse(fixedContent);
          
          // Réécrire le fichier avec une indentation propre
          const cleanContent = JSON.stringify(parsed, null, 2);
          writeFileSync(path, cleanContent, 'utf-8');
          
        } catch (secondError: any) {
          
          // Essayer une correction plus agressive
          try {
            // Supprimer tout ce qui suit la dernière accolade fermante valide
            const lines = fixedContent.split('\n');
            let lastValidLine = -1;
            let braceCount = 0;
            
            for (let i = 0; i < lines.length; i++) {
              const line = lines[i];
              for (const char of line) {
                if (char === '{') braceCount++;
                if (char === '}') braceCount--;
                if (braceCount === 0 && line.includes('}')) {
                  lastValidLine = i;
                  break;
                }
              }
              if (lastValidLine !== -1) break;
            }
            
            if (lastValidLine !== -1) {
              const cleanLines = lines.slice(0, lastValidLine + 1);
              const cleanContent = cleanLines.join('\n');
              
              const parsed = JSON.parse(cleanContent);
              const finalContent = JSON.stringify(parsed, null, 2);
              writeFileSync(path, finalContent, 'utf-8');
              
            } else {
            }
          } catch (finalError: any) {
          }
        }
      }
    } catch (error: any) {
    }
  }
  
}

fixJsonSyntax().catch(console.error);