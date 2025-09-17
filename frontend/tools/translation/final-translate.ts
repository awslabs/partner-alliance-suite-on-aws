#!/usr/bin/env tsx

/**
 * Script de traduction finale pour les dernières clés [FR] difficiles
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

/**
 * Traductions spécifiques pour les cas complexes restants
 */
const SPECIFIC_TRANSLATIONS: Record<string, string> = {
  // Phrases complètes
  'Configurez votre entreprise pour créer un Business Plan': 'Configure your company to create a Business Plan',
  'Configurez votre entreprise pour créer une CVP': 'Configure your company to create a CVP',
  'Configurez votre entreprise pour créer une Solution Matrix': 'Configure your company to create a Solution Matrix',
  'Chargement de l\'analyse Working Backwards pour CVP': 'Loading Working Backwards analysis for CVP',
  'Erreur lors du chargement de l\'analyse Working Backwards': 'Error loading Working Backwards analysis',
  'Erreur lors de la création de l\'analyse Working Backwards': 'Error creating Working Backwards analysis',
  'Erreur lors de la mise à jour de l\'analyse Working Backwards': 'Error updating Working Backwards analysis',
  'Erreur lors de la suppression de l\'analyse Working Backwards': 'Error deleting Working Backwards analysis',
  
  // Messages d\'erreur spécifiques
  'Erreur lors de l\'export PPTX': 'Error during PPTX export',
  'Erreur lors de l\'import': 'Error during import',
  'Erreur lors de l\'initialisation': 'Error during initialization',
  'Erreur lors de l\'authentification': 'Error during authentication',
  'Erreur lors de l\'autorisation': 'Error during authorization',
  'Erreur lors de l\'enregistrement': 'Error during registration',
  'Erreur lors de l\'activation': 'Error during activation',
  'Erreur lors de l\'installation': 'Error during installation',
  'Erreur lors de l\'exécution': 'Error during execution',
  'Erreur lors de l\'ouverture': 'Error during opening',
  'Erreur lors de l\'écriture': 'Error during writing',
  'Erreur lors de l\'lecture': 'Error during reading',
  
  // Actions avec contexte
  'Modifier l\'analyse Working Backwards': 'Edit Working Backwards analysis',
  'Supprimer l\'analyse Working Backwards': 'Delete Working Backwards analysis',
  'Exporter l\'analyse en PPTX': 'Export analysis to PPTX',
  'Éditer l\'analyse Working Backwards': 'Edit Working Backwards analysis',
  'Créer une analyse Working Backwards': 'Create Working Backwards analysis',
  'Voir l\'analyse ci-dessus': 'View analysis above',
  'Créer d\'abord une analyse Working Backwards': 'Create a Working Backwards analysis first',
  
  // Interface utilisateur
  'Chargement du composant narrative...': 'Loading narrative component...',
  'Le composant narrative sera chargé automatiquement...': 'The narrative component will be loaded automatically...',
  'J\'ai besoin de plus de données pour générer une narrative de qualité !': 'I need more data to generate a quality narrative!',
  'Créez d\'abord une analyse Working Backwards pour accéder aux fonctionnalités de narrative.': 'Create a Working Backwards analysis first to access narrative features.',
  
  // Confirmations
  'Êtes-vous sûr de vouloir supprimer l\'analyse Working Backwards': 'Are you sure you want to delete the Working Backwards analysis',
  'Êtes-vous sûr de vouloir supprimer cette matrice ?': 'Are you sure you want to delete this matrix?',
  'Êtes-vous sûr de vouloir supprimer ce business plan ?': 'Are you sure you want to delete this business plan?',
  'Êtes-vous sûr de vouloir supprimer cette CVP ?': 'Are you sure you want to delete this CVP?',
  'Êtes-vous sûr de vouloir supprimer cette référence ?': 'Are you sure you want to delete this reference?',
  
  // Navigation et breadcrumbs
  'Retour à la liste': 'Back to list',
  'Retour au tableau de bord': 'Back to dashboard',
  'Retour aux matrices': 'Back to matrices',
  'Retour aux business plans': 'Back to business plans',
  'Retour aux CVP': 'Back to CVPs',
  'Retour aux références': 'Back to references',
  
  // États et statuts
  'En cours de chargement': 'Loading in progress',
  'Chargement en cours...': 'Loading in progress...',
  'Sauvegarde en cours': 'Saving in progress',
  'Suppression en cours': 'Deletion in progress',
  'Traitement en cours': 'Processing in progress',
  'Connexion en cours': 'Connection in progress',
  'Déconnexion en cours': 'Disconnection in progress',
  
  // Valeurs par défaut étendues
  'Non définie': 'Not defined',
  'Non spécifiée': 'Not specified',
  'Non renseignée': 'Not specified',
  'Non disponible': 'Not available',
  'Non applicable': 'Not applicable',
  'Non configuré': 'Not configured',
  'Non initialisé': 'Not initialized',
  'Non autorisé': 'Not authorized',
  'Non authentifié': 'Not authenticated',
  'Non validé': 'Not validated',
  'Non vérifié': 'Not verified',
  'Non confirmé': 'Not confirmed',
  
  // Termes techniques
  'Base de données': 'Database',
  'Serveur': 'Server',
  'Client': 'Client',
  'Réseau': 'Network',
  'Connexion': 'Connection',
  'Session': 'Session',
  'Token': 'Token',
  'Authentification': 'Authentication',
  'Autorisation': 'Authorization',
  'Sécurité': 'Security',
  'Chiffrement': 'Encryption',
  'Certificat': 'Certificate',
  'Clé': 'Key',
  'Mot de passe': 'Password',
  'Utilisateur': 'User',
  'Groupe': 'Group',
  'Rôle': 'Role',
  'Permission': 'Permission',
  'Accès': 'Access',
  'Droits': 'Rights',
  'Privilège': 'Privilege',
  
  // Formats et types
  'Format invalide': 'Invalid format',
  'Type invalide': 'Invalid type',
  'Taille invalide': 'Invalid size',
  'Longueur invalide': 'Invalid length',
  'Valeur invalide': 'Invalid value',
  'Données invalides': 'Invalid data',
  'Paramètre invalide': 'Invalid parameter',
  'Configuration invalide': 'Invalid configuration',
  'Structure invalide': 'Invalid structure',
  'Syntaxe invalide': 'Invalid syntax'
};

/**
 * Patterns avancés pour les derniers cas difficiles
 */
const ADVANCED_PATTERNS = [
  // Gestion des apostrophes et contractions
  { pattern: /l'([aeiouAEIOU])/g, replacement: 'the $1' },
  { pattern: /d'([aeiouAEIOU])/g, replacement: 'of $1' },
  { pattern: /n'([aeiouAEIOU])/g, replacement: 'not $1' },
  { pattern: /s'([aeiouAEIOU])/g, replacement: 'is $1' },
  { pattern: /c'est/gi, replacement: 'it is' },
  { pattern: /qu'il/gi, replacement: 'that he' },
  { pattern: /qu'elle/gi, replacement: 'that she' },
  { pattern: /qu'on/gi, replacement: 'that we' },
  
  // Expressions temporelles
  { pattern: /il y a (.+)/gi, replacement: '$1 ago' },
  { pattern: /dans (.+)/gi, replacement: 'in $1' },
  { pattern: /depuis (.+)/gi, replacement: 'since $1' },
  { pattern: /jusqu'à (.+)/gi, replacement: 'until $1' },
  { pattern: /pendant (.+)/gi, replacement: 'during $1' },
  { pattern: /avant (.+)/gi, replacement: 'before $1' },
  { pattern: /après (.+)/gi, replacement: 'after $1' },
  
  // Expressions de quantité
  { pattern: /beaucoup de (.+)/gi, replacement: 'many $1' },
  { pattern: /peu de (.+)/gi, replacement: 'few $1' },
  { pattern: /assez de (.+)/gi, replacement: 'enough $1' },
  { pattern: /trop de (.+)/gi, replacement: 'too many $1' },
  { pattern: /plus de (.+)/gi, replacement: 'more than $1' },
  { pattern: /moins de (.+)/gi, replacement: 'less than $1' },
  
  // Expressions de lieu
  { pattern: /à côté de (.+)/gi, replacement: 'next to $1' },
  { pattern: /au-dessus de (.+)/gi, replacement: 'above $1' },
  { pattern: /au-dessous de (.+)/gi, replacement: 'below $1' },
  { pattern: /en face de (.+)/gi, replacement: 'in front of $1' },
  { pattern: /derrière (.+)/gi, replacement: 'behind $1' },
  { pattern: /devant (.+)/gi, replacement: 'in front of $1' },
  
  // Nettoyage final
  { pattern: /\s+/g, replacement: ' ' },
  { pattern: /^\s+|\s+$/g, replacement: '' }
];

/**
 * Fonction de traduction finale ultra-complète
 */
function finalTranslate(frenchText: string): string {
  let text = frenchText.replace(/^\[FR\]\s*/, '').trim();
  
  // 1. Traductions spécifiques exactes
  if (SPECIFIC_TRANSLATIONS[text]) {
    return SPECIFIC_TRANSLATIONS[text];
  }
  
  // 2. Recherche partielle dans les traductions spécifiques
  for (const [french, english] of Object.entries(SPECIFIC_TRANSLATIONS)) {
    if (text.includes(french)) {
      text = text.replace(french, english);
    }
  }
  
  // 3. Appliquer les patterns avancés
  for (const pattern of ADVANCED_PATTERNS) {
    text = text.replace(pattern.pattern, pattern.replacement);
  }
  
  // 4. Capitaliser correctement
  if (text.length > 0) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }
  
  return text;
}

/**
 * Utilitaires
 */
function getAllKeys(obj: any, prefix: string = ''): Set<string> {
  const keys = new Set<string>();
  
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('_') || key === 'meta') continue;
    
    const fullKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const nestedKeys = getAllKeys(value, fullKey);
      nestedKeys.forEach(k => keys.add(k));
    } else if (typeof value === 'string') {
      keys.add(fullKey);
    }
  }
  
  return keys;
}

function getNestedValue(obj: any, path: string): any {
  const keys = path.split('.');
  let current = obj;
  
  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = current[key];
    } else {
      return undefined;
    }
  }
  
  return current;
}

function setNestedValue(obj: any, path: string, value: any): void {
  const keys = path.split('.');
  let current = obj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!current[key] || typeof current[key] !== 'object') {
      current[key] = {};
    }
    current = current[key];
  }
  
  current[keys[keys.length - 1]] = value;
}

/**
 * Fonction principale
 */
async function finalTranslateRemaining(): Promise<void> {
  console.log('🎯 TRADUCTION FINALE DES DERNIÈRES CLÉS');
  console.log('=' .repeat(50));
  
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    const enKeys = getAllKeys(enTranslations);
    
    let translated = 0;
    let remaining = 0;
    
    console.log('🔄 Traduction finale en cours...');
    
    const examples: Array<{ key: string; before: string; after: string }> = [];
    const remainingKeys: Array<{ key: string; value: string }> = [];
    
    for (const key of enKeys) {
      const value = getNestedValue(enTranslations, key);
      
      if (typeof value === 'string' && value.startsWith('[FR]')) {
        const originalValue = value;
        const translatedValue = finalTranslate(value);
        
        if (translatedValue !== originalValue && !translatedValue.startsWith('[FR]')) {
          setNestedValue(enTranslations, key, translatedValue);
          translated++;
          
          if (examples.length < 15) {
            examples.push({
              key,
              before: originalValue,
              after: translatedValue
            });
          }
        } else {
          remaining++;
          if (remainingKeys.length < 20) {
            remainingKeys.push({ key, value: originalValue });
          }
        }
      }
    }
    
    // Mettre à jour les métadonnées
    if (enTranslations._metadata) {
      enTranslations._metadata.lastUpdated = new Date().toISOString();
    }
    
    // Sauvegarder
    writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    
    console.log('\n📊 RÉSULTATS FINAUX:');
    console.log(`   ✅ Traduites dans cette passe: ${translated}`);
    console.log(`   ⚠️ Restent à traduire manuellement: ${remaining}`);
    console.log(`   📁 Fichier mis à jour: en.json`);
    
    if (examples.length > 0) {
      console.log('\n🔍 EXEMPLES DE TRADUCTIONS FINALES:');
      examples.forEach((example, index) => {
        console.log(`   ${index + 1}. ${example.key}:`);
        console.log(`      Avant: ${example.before}`);
        console.log(`      Après: ${example.after}`);
      });
    }
    
    if (remainingKeys.length > 0) {
      console.log('\n⚠️ CLÉS NÉCESSITANT TRADUCTION MANUELLE:');
      remainingKeys.forEach((item, index) => {
        console.log(`   ${index + 1}. ${item.key}: ${item.value}`);
      });
      
      if (remaining > remainingKeys.length) {
        console.log(`   ... et ${remaining - remainingKeys.length} autres`);
      }
    }
    
    console.log('\n💡 PROCHAINES ÉTAPES:');
    console.log('1. Exécutez: npx tsx translation.ts status');
    console.log('2. Révisez les traductions restantes manuellement si nécessaire');
    console.log('3. Testez l\'application avec les nouvelles traductions');
    
    console.log('\n🎉 TRADUCTION FINALE TERMINÉE');
    
  } catch (error) {
    console.error('❌ Erreur lors de la traduction finale:', error);
  }
}

// Exécuter le script
finalTranslateRemaining().catch(console.error);