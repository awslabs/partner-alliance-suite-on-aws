#!/usr/bin/env tsx

/**
 * Script pour traduire automatiquement les clés marquées [FR] en anglais
 * Utilise un dictionnaire de traductions communes
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

/**
 * Dictionnaire de traductions français → anglais
 */
const TRANSLATION_DICTIONARY: Record<string, string> = {
  // Actions communes
  'Créer': 'Create',
  'Modifier': 'Edit',
  'Supprimer': 'Delete',
  'Sauvegarder': 'Save',
  'Annuler': 'Cancel',
  'Retour': 'Back',
  'Fermer': 'Close',
  'Confirmer': 'Confirm',
  'Valider': 'Validate',
  'Continuer': 'Continue',
  'Suivant': 'Next',
  'Précédent': 'Previous',
  'Terminer': 'Finish',
  'Ajouter': 'Add',
  'Enlever': 'Remove',
  'Copier': 'Copy',
  'Coller': 'Paste',
  'Couper': 'Cut',
  'Rechercher': 'Search',
  'Filtrer': 'Filter',
  'Trier': 'Sort',
  'Exporter': 'Export',
  'Importer': 'Import',
  'Télécharger': 'Download',
  'Téléverser': 'Upload',
  'Partager': 'Share',
  'Imprimer': 'Print',
  'Actualiser': 'Refresh',
  'Recharger': 'Reload',
  
  // États
  'Chargement': 'Loading',
  'Chargement...': 'Loading...',
  'Chargement en cours': 'Loading in progress',
  'Erreur': 'Error',
  'Succès': 'Success',
  'Avertissement': 'Warning',
  'Information': 'Information',
  'Attention': 'Attention',
  'Terminé': 'Completed',
  'En cours': 'In progress',
  'En attente': 'Pending',
  'Actif': 'Active',
  'Inactif': 'Inactive',
  'Disponible': 'Available',
  'Indisponible': 'Unavailable',
  'Connecté': 'Connected',
  'Déconnecté': 'Disconnected',
  'En ligne': 'Online',
  'Hors ligne': 'Offline',
  'Valide': 'Valid',
  'Invalide': 'Invalid',
  'Vide': 'Empty',
  'Plein': 'Full',
  'Ouvert': 'Open',
  'Fermé': 'Closed',
  'Public': 'Public',
  'Privé': 'Private',
  'Visible': 'Visible',
  'Masqué': 'Hidden',
  
  // Valeurs par défaut
  'Non défini': 'Not defined',
  'Non spécifié': 'Not specified',
  'Non renseigné': 'Not specified',
  'Non renseignée': 'Not specified',
  'Aucun': 'None',
  'Aucune': 'None',
  'Inconnu': 'Unknown',
  'Inconnue': 'Unknown',
  'Non trouvé': 'Not found',
  'Non trouvée': 'Not found',
  'Introuvable': 'Not found',
  
  // Navigation
  'Tableau de bord': 'Dashboard',
  'Accueil': 'Home',
  'Profil': 'Profile',
  'Paramètres': 'Settings',
  'Aide': 'Help',
  'À propos': 'About',
  'Contact': 'Contact',
  'Mentions légales': 'Legal notices',
  'Politique de confidentialité': 'Privacy policy',
  'Conditions d\'utilisation': 'Terms of use',
  'Déconnexion': 'Logout',
  'Connexion': 'Login',
  
  // Formulaires
  'Nom': 'Name',
  'Prénom': 'First name',
  'Titre': 'Title',
  'Description': 'Description',
  'Commentaire': 'Comment',
  'Message': 'Message',
  'Email': 'Email',
  'Téléphone': 'Phone',
  'Adresse': 'Address',
  'Ville': 'City',
  'Code postal': 'Postal code',
  'Pays': 'Country',
  'Région': 'Region',
  'Date': 'Date',
  'Heure': 'Time',
  'Durée': 'Duration',
  'Prix': 'Price',
  'Coût': 'Cost',
  'Montant': 'Amount',
  'Quantité': 'Quantity',
  'Nombre': 'Number',
  'Taille': 'Size',
  'Poids': 'Weight',
  'Couleur': 'Color',
  'Type': 'Type',
  'Catégorie': 'Category',
  'Statut': 'Status',
  'État': 'State',
  'Version': 'Version',
  'Niveau': 'Level',
  'Priorité': 'Priority',
  'Importance': 'Importance',
  'Urgence': 'Urgency',
  
  // Messages d'erreur
  'Erreur de connexion': 'Connection error',
  'Erreur réseau': 'Network error',
  'Erreur serveur': 'Server error',
  'Erreur inconnue': 'Unknown error',
  'Erreur de validation': 'Validation error',
  'Erreur de format': 'Format error',
  'Erreur de saisie': 'Input error',
  'Erreur de chargement': 'Loading error',
  'Erreur de sauvegarde': 'Save error',
  'Erreur de suppression': 'Delete error',
  'Erreur de création': 'Creation error',
  'Erreur de mise à jour': 'Update error',
  'Impossible de': 'Unable to',
  'Échec de': 'Failed to',
  'Problème avec': 'Problem with',
  
  // Domaines métier
  'Business Plan': 'Business Plan',
  'CVP': 'CVP',
  'SWOT': 'SWOT',
  'Matrice': 'Matrix',
  'Roadmap': 'Roadmap',
  'Narrative': 'Narrative',
  'Entreprise': 'Company',
  'Client': 'Customer',
  'Projet': 'Project',
  'Service': 'Service',
  'Produit': 'Product',
  'Offre': 'Offer',
  'Référence': 'Reference',
  'Désignation': 'Designation',
  'Certification': 'Certification',
  'Partenaire': 'Partner',
  'Fournisseur': 'Supplier',
  'Utilisateur': 'User',
  'Équipe': 'Team',
  'Groupe': 'Group',
  'Organisation': 'Organization',
  
  // Messages de confirmation
  'Êtes-vous sûr': 'Are you sure',
  'Voulez-vous': 'Do you want to',
  'Souhaitez-vous': 'Do you wish to',
  'Confirmez-vous': 'Do you confirm',
  'Cette action est irréversible': 'This action is irreversible',
  'Modifications non sauvegardées': 'Unsaved changes',
  'Quitter sans sauvegarder': 'Exit without saving',
  
  // Temps et dates
  'Aujourd\'hui': 'Today',
  'Hier': 'Yesterday',
  'Demain': 'Tomorrow',
  'Maintenant': 'Now',
  'Jamais': 'Never',
  'Toujours': 'Always',
  'Parfois': 'Sometimes',
  'Souvent': 'Often',
  'Rarement': 'Rarely',
  'Récemment': 'Recently',
  'Bientôt': 'Soon',
  'Plus tard': 'Later',
  
  // Quantités
  'Tout': 'All',
  'Tous': 'All',
  'Toutes': 'All',
  'Quelques': 'Some',
  'Plusieurs': 'Several',
  'Beaucoup': 'Many',
  'Peu': 'Few',
  'Moins': 'Less',
  'Plus': 'More',
  'Assez': 'Enough',
  'Trop': 'Too much',
  'Suffisant': 'Sufficient',
  'Insuffisant': 'Insufficient'
};

/**
 * Traduit automatiquement un texte français en anglais
 */
function translateText(frenchText: string): string {
  // Nettoyer le texte (enlever [FR] si présent)
  let cleanText = frenchText.replace(/^\[FR\]\s*/, '');
  
  // Recherche directe dans le dictionnaire
  if (TRANSLATION_DICTIONARY[cleanText]) {
    return TRANSLATION_DICTIONARY[cleanText];
  }
  
  // Recherche partielle pour les phrases composées
  let translatedText = cleanText;
  
  // Remplacer les mots connus
  for (const [french, english] of Object.entries(TRANSLATION_DICTIONARY)) {
    const regex = new RegExp(`\\b${french.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    translatedText = translatedText.replace(regex, english);
  }
  
  // Patterns spéciaux pour les messages d'erreur
  translatedText = translatedText
    .replace(/Erreur lors de la (.+)/gi, 'Error during $1')
    .replace(/Erreur lors du (.+)/gi, 'Error during $1')
    .replace(/Erreur lors des (.+)/gi, 'Error during $1')
    .replace(/Impossible de (.+)/gi, 'Unable to $1')
    .replace(/Échec de (.+)/gi, 'Failed to $1')
    .replace(/Problème avec (.+)/gi, 'Problem with $1');
  
  // Si aucune traduction trouvée, garder le marqueur [FR]
  if (translatedText === cleanText) {
    return `[FR] ${cleanText}`;
  }
  
  return translatedText;
}

/**
 * Utilitaires pour les traductions imbriquées
 */
function getAllKeys(obj: any, prefix: string = ''): Set<string> {
  const keys = new Set<string>();
  
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('_') || key === 'meta') {
      continue;
    }
    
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
async function autoTranslateFrench(): Promise<void> {
  console.log('🤖 TRADUCTION AUTOMATIQUE DES CLÉS [FR]');
  console.log('=' .repeat(50));
  
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
    const enKeys = getAllKeys(enTranslations);
    
    let translated = 0;
    let skipped = 0;
    let manual = 0;
    
    console.log('🔄 Traduction en cours...');
    
    for (const key of enKeys) {
      const value = getNestedValue(enTranslations, key);
      
      if (typeof value === 'string' && value.startsWith('[FR]')) {
        const translatedValue = translateText(value);
        
        if (translatedValue !== value) {
          if (translatedValue.startsWith('[FR]')) {
            // Traduction partielle ou manuelle requise
            setNestedValue(enTranslations, key, translatedValue);
            manual++;
          } else {
            // Traduction automatique réussie
            setNestedValue(enTranslations, key, translatedValue);
            translated++;
          }
        } else {
          skipped++;
        }
      }
    }
    
    // Mettre à jour les métadonnées
    if (enTranslations._metadata) {
      enTranslations._metadata.lastUpdated = new Date().toISOString();
    }
    
    // Sauvegarder
    writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    
    console.log('\n📊 RÉSULTATS:');
    console.log(`   ✅ Traduites automatiquement: ${translated}`);
    console.log(`   🔧 Nécessitent révision manuelle: ${manual}`);
    console.log(`   ⚪ Ignorées: ${skipped}`);
    console.log(`   📁 Fichier mis à jour: en.json`);
    
    if (manual > 0) {
      console.log('\n⚠️ ATTENTION:');
      console.log(`${manual} traductions nécessitent une révision manuelle.`);
      console.log('Recherchez "[FR]" dans le fichier en.json pour les identifier.');
    }
    
    if (translated > 0) {
      console.log('\n💡 PROCHAINES ÉTAPES:');
      console.log('1. Vérifiez les traductions automatiques');
      console.log('2. Révisez les traductions marquées [FR]');
      console.log('3. Testez l\'application avec les nouvelles traductions');
      console.log('4. Exécutez: npx tsx translation.ts status');
    }
    
    console.log('\n🎉 TRADUCTION AUTOMATIQUE TERMINÉE');
    
  } catch (error) {
    console.error('❌ Erreur lors de la traduction:', error);
  }
}

// Exécuter le script
autoTranslateFrench().catch(console.error);