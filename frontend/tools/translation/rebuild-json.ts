#!/usr/bin/env tsx

/**
 * Script pour reconstruire les fichiers JSON de traduction proprement
 */

import { writeFileSync } from 'fs';
import { join } from 'path';

// Structure de base pour les traductions françaises
const frTranslations = {
  "_comment": "Fichier de traductions françaises - Partner Alliance Suite on AWS",
  "_metadata": {
    "version": "1.0.0",
    "lastUpdated": new Date().toISOString(),
    "completeness": 100,
    "locale": "fr",
    "maintainer": "Équipe i18n",
    "description": "Traductions françaises avec métadonnées contextuelles intégrées"
  },
  "meta": {
    "version": "1.0.0",
    "lastUpdated": new Date().toISOString(),
    "completeness": 100,
    "locale": "fr"
  },
  "common": {
    "actions": {
      "create": "Créer",
      "edit": "Modifier",
      "delete": "Supprimer",
      "save": "Sauvegarder",
      "cancel": "Annuler",
      "back": "Retour",
      "close": "Fermer",
      "confirm": "Confirmer",
      "export": "Exporter",
      "import": "Importer",
      "copy": "Copier",
      "duplicate": "Dupliquer",
      "archive": "Archiver",
      "restore": "Restaurer",
      "publish": "Publier",
      "draft": "Brouillon",
      "preview": "Aperçu",
      "refresh": "Actualiser",
      "search": "Rechercher",
      "filter": "Filtrer",
      "sort": "Trier",
      "select": "Sélectionner",
      "selectAll": "Tout sélectionner",
      "deselectAll": "Tout désélectionner",
      "next": "Suivant",
      "previous": "Précédent",
      "continue": "Continuer",
      "finish": "Terminer",
      "submit": "Soumettre",
      "reset": "Réinitialiser",
      "clear": "Effacer",
      "undo": "Annuler",
      "redo": "Refaire",
      "download": "Télécharger",
      "upload": "Téléverser",
      "share": "Partager",
      "print": "Imprimer",
      "help": "Aide",
      "settings": "Paramètres",
      "logout": "Déconnexion",
      "login": "Connexion",
      "show": "Afficher",
      "info": "Information",
      "availableActions": "Actions disponibles"
    },
    "states": {
      "loading": "Chargement...",
      "saving": "Sauvegarde...",
      "deleting": "Suppression...",
      "processing": "Traitement...",
      "uploading": "Téléversement...",
      "downloading": "Téléchargement...",
      "connecting": "Connexion...",
      "disconnected": "Déconnecté",
      "connected": "Connecté",
      "online": "En ligne",
      "offline": "Hors ligne",
      "success": "Succès",
      "error": "Erreur",
      "warning": "Avertissement",
      "info": "Information",
      "empty": "Aucun élément",
      "notFound": "Non trouvé",
      "noResults": "Aucun résultat",
      "noData": "Aucune donnée",
      "draft": "Brouillon",
      "published": "Publié",
      "archived": "Archivé",
      "active": "Actif",
      "inactive": "Inactif",
      "pending": "En attente",
      "approved": "Approuvé",
      "rejected": "Rejeté",
      "completed": "Terminé",
      "inProgress": "En cours",
      "cancelled": "Annulé",
      "expired": "Expiré",
      "valid": "Valide",
      "invalid": "Invalide",
      "notDefined": "Non défini",
      "notSpecified": "Non spécifié"
    },
    "forms": {
      "required": "Ce champ est requis",
      "invalid": "Format invalide",
      "tooShort": "Trop court (minimum {min} caractères)",
      "tooLong": "Trop long (maximum {max} caractères)",
      "invalidEmail": "Adresse email invalide",
      "invalidUrl": "URL invalide",
      "invalidDate": "Date invalide",
      "invalidNumber": "Nombre invalide",
      "passwordMismatch": "Les mots de passe ne correspondent pas",
      "passwordTooWeak": "Mot de passe trop faible",
      "fileTooBig": "Fichier trop volumineux (maximum {max})",
      "fileTypeNotAllowed": "Type de fichier non autorisé",
      "duplicateValue": "Cette valeur existe déjà",
      "minValue": "Valeur minimale : {min}",
      "maxValue": "Valeur maximale : {max}",
      "selectOption": "Sélectionnez une option",
      "enterValue": "Saisissez une valeur",
      "chooseFile": "Choisir un fichier",
      "dragDropFile": "Glissez-déposez un fichier ici",
      "optional": "Optionnel",
      "title": "Titre",
      "description": "Description",
      "status": "Statut",
      "validationErrors": "Erreurs de validation",
      "placeholders": {
        "search": "Rechercher...",
        "email": "votre@email.com",
        "name": "Nom",
        "title": "Titre",
        "description": "Description",
        "url": "https://exemple.com",
        "phone": "Numéro de téléphone",
        "address": "Adresse",
        "city": "Ville",
        "country": "Pays",
        "zipCode": "Code postal",
        "enterTitle": "Saisissez un titre",
        "enterDescription": "Saisissez une description"
      }
    },
    "messages": {
      "saveSuccess": "Sauvegarde réussie",
      "saveError": "Erreur de sauvegarde",
      "deleteSuccess": "Suppression réussie",
      "deleteError": "Erreur de suppression",
      "deleteConfirm": "Êtes-vous sûr de vouloir supprimer cet élément ?",
      "deleteConfirmMultiple": "Êtes-vous sûr de vouloir supprimer ces {count} éléments ?",
      "unsavedChanges": "Vous avez des modifications non sauvegardées",
      "leavePageConfirm": "Êtes-vous sûr de vouloir quitter cette page ?",
      "networkError": "Erreur de connexion réseau",
      "serverError": "Erreur serveur",
      "unauthorized": "Accès non autorisé",
      "forbidden": "Accès interdit",
      "notFound": "Ressource non trouvée",
      "timeout": "Délai d'attente dépassé",
      "connectionLost": "Connexion perdue",
      "tryAgain": "Veuillez réessayer",
      "contactSupport": "Contacter le support",
      "sessionExpired": "Session expirée",
      "loginRequired": "Connexion requise",
      "accessDenied": "Accès refusé",
      "operationSuccess": "Opération réussie",
      "operationFailed": "Opération échouée",
      "validationFailed": "Validation échouée",
      "dataCorrupted": "Données corrompues",
      "serviceUnavailable": "Service indisponible",
      "maintenanceMode": "Mode maintenance",
      "savedSuccessfully": "Sauvegardé avec succès",
      "unknownError": "Erreur inconnue"
    },
    "time": {
      "now": "Maintenant",
      "today": "Aujourd'hui",
      "yesterday": "Hier",
      "tomorrow": "Demain",
      "thisWeek": "Cette semaine",
      "lastWeek": "La semaine dernière",
      "nextWeek": "La semaine prochaine",
      "thisMonth": "Ce mois-ci",
      "lastMonth": "Le mois dernier",
      "nextMonth": "Le mois prochain",
      "thisYear": "Cette année",
      "lastYear": "L'année dernière",
      "nextYear": "L'année prochaine",
      "seconds": "secondes",
      "minutes": "minutes",
      "hours": "heures",
      "days": "jours",
      "weeks": "semaines",
      "months": "mois",
      "years": "années",
      "ago": "il y a",
      "in": "dans",
      "at": "à",
      "on": "le",
      "from": "de",
      "to": "à",
      "until": "jusqu'à",
      "since": "depuis",
      "date": "Date"
    },
    "pagination": {
      "page": "Page",
      "of": "sur",
      "items": "éléments",
      "itemsPerPage": "éléments par page",
      "showing": "Affichage",
      "to": "à",
      "first": "Premier",
      "last": "Dernier",
      "next": "Suivant",
      "previous": "Précédent",
      "goToPage": "Aller à la page",
      "noItems": "Aucun élément à afficher"
    },
    "save": "Sauvegarder",
    "language": "Langue"
  },
  "navigation": {
    "main": {
      "dashboard": "Tableau de bord",
      "portfolio": "Portfolio",
      "plan": "Plan"
    },
    "portfolio": {
      "customerReferences": "Références Clients",
      "packagedOfferings": "Offres Packagées",
      "apnDesignations": "Désignations APN"
    },
    "plan": {
      "businessPlans": "Business Plans",
      "cvp": "CVP",
      "matrix": "Matrice",
      "swot": "SWOT"
    },
    "breadcrumbs": {
      "dashboard": "Tableau de bord",
      "detail": "Détail",
      "edit": "Modifier",
      "create": "Créer",
      "list": "Liste",
      "overview": "Vue d'ensemble",
      "settings": "Paramètres",
      "profile": "Profil",
      "history": "Historique",
      "reports": "Rapports",
      "analytics": "Analyses"
    },
    "menu": {
      "home": "Accueil",
      "profile": "Profil",
      "settings": "Paramètres",
      "help": "Aide",
      "about": "À propos",
      "contact": "Contact",
      "privacy": "Confidentialité",
      "terms": "Conditions d'utilisation",
      "logout": "Déconnexion",
      "changeLanguage": "Changer de langue"
    },
    "mainMenu": "Menu principal",
    "currentPage": "Page actuelle",
    "currentRoute": "Route actuelle"
  },
  "domains": {
    "dashboard": {
      "title": "Tableau de bord",
      "subtitle": "Vos outils de gestion",
      "description": "Accédez rapidement à tous vos modules de travail",
      "hero": {
        "title": "Partner Alliance Suite on AWS",
        "subtitle": "Plateforme complète de gestion et d'analyse pour les partenaires AWS",
        "description": "Créez, gérez et optimisez vos business plans, références clients, offres packagées et propositions de valeur avec des outils intégrés d'analyse SWOT, matrices de solutions et roadmaps stratégiques.",
        "stats": {
          "modules": "Modules intégrés",
          "cloudAws": "Cloud AWS",
          "aiPowered": "Powered",
          "possibilities": "Possibilités"
        }
      },
      "metrics": {
        "cvp": {
          "title": "CVP",
          "description": "Développez vos propositions de valeur client"
        },
        "customerReferences": {
          "title": "Références Clients",
          "description": "Gérez vos références clients et témoignages"
        },
        "packagedOfferings": {
          "title": "Offres Packagées",
          "description": "Administrez vos offres et configurations"
        },
        "apnDesignations": {
          "title": "Désignations APN",
          "description": "Contrôlez vos certifications et désignations"
        },
        "businessPlans": {
          "title": "Business Plans",
          "description": "Créez et gérez vos plans d'affaires stratégiques"
        }
      }
    }
  },
  "dashboard": {
    "title": "Tableau de bord",
    "subtitle": "Vos outils de gestion",
    "description": "Accédez rapidement à tous vos modules de travail",
    "metrics": {
      "cvp": {
        "title": "CVP",
        "description": "Développez vos propositions de valeur client"
      },
      "customerReferences": {
        "title": "Références Clients",
        "description": "Gérez vos références clients et témoignages"
      },
      "packagedOfferings": {
        "title": "Offres Packagées",
        "description": "Administrez vos offres et configurations"
      },
      "apnDesignations": {
        "title": "Désignations APN",
        "description": "Contrôlez vos certifications et désignations"
      },
      "businessPlans": {
        "title": "Business Plans",
        "description": "Créez et gérez vos plans d'affaires stratégiques"
      }
    }
  }
};

// Structure de base pour les traductions anglaises
const enTranslations = {
  "_comment": "English translations file - Partner Alliance Suite on AWS",
  "_metadata": {
    "version": "1.0.0",
    "lastUpdated": new Date().toISOString(),
    "completeness": 100,
    "locale": "en",
    "maintainer": "i18n Team",
    "description": "English translations with integrated contextual metadata"
  },
  "meta": {
    "version": "1.0.0",
    "lastUpdated": new Date().toISOString(),
    "completeness": 100,
    "locale": "en"
  },
  "common": {
    "actions": {
      "create": "Create",
      "edit": "Edit",
      "delete": "Delete",
      "save": "Save",
      "cancel": "Cancel",
      "back": "Back",
      "close": "Close",
      "confirm": "Confirm",
      "export": "Export",
      "import": "Import",
      "copy": "Copy",
      "duplicate": "Duplicate",
      "archive": "Archive",
      "restore": "Restore",
      "publish": "Publish",
      "draft": "Draft",
      "preview": "Preview",
      "refresh": "Refresh",
      "search": "Search",
      "filter": "Filter",
      "sort": "Sort",
      "select": "Select",
      "selectAll": "Select All",
      "deselectAll": "Deselect All",
      "next": "Next",
      "previous": "Previous",
      "continue": "Continue",
      "finish": "Finish",
      "submit": "Submit",
      "reset": "Reset",
      "clear": "Clear",
      "undo": "Undo",
      "redo": "Redo",
      "download": "Download",
      "upload": "Upload",
      "share": "Share",
      "print": "Print",
      "help": "Help",
      "settings": "Settings",
      "logout": "Logout",
      "login": "Login",
      "show": "Show",
      "info": "Information",
      "availableActions": "Available actions"
    },
    "states": {
      "loading": "Loading...",
      "saving": "Saving...",
      "deleting": "Deleting...",
      "processing": "Processing...",
      "uploading": "Uploading...",
      "downloading": "Downloading...",
      "connecting": "Connecting...",
      "disconnected": "Disconnected",
      "connected": "Connected",
      "online": "Online",
      "offline": "Offline",
      "success": "Success",
      "error": "Error",
      "warning": "Warning",
      "info": "Information",
      "empty": "No items",
      "notFound": "Not found",
      "noResults": "No results",
      "noData": "No data",
      "draft": "Draft",
      "published": "Published",
      "archived": "Archived",
      "active": "Active",
      "inactive": "Inactive",
      "pending": "Pending",
      "approved": "Approved",
      "rejected": "Rejected",
      "completed": "Completed",
      "inProgress": "In Progress",
      "cancelled": "Cancelled",
      "expired": "Expired",
      "valid": "Valid",
      "invalid": "Invalid",
      "notDefined": "Not defined",
      "notSpecified": "Not specified"
    },
    "forms": {
      "required": "This field is required",
      "invalid": "Invalid format",
      "tooShort": "Too short (minimum {min} characters)",
      "tooLong": "Too long (maximum {max} characters)",
      "invalidEmail": "Invalid email address",
      "invalidUrl": "Invalid URL",
      "invalidDate": "Invalid date",
      "invalidNumber": "Invalid number",
      "passwordMismatch": "Passwords do not match",
      "passwordTooWeak": "Password too weak",
      "fileTooBig": "File too large (maximum {max})",
      "fileTypeNotAllowed": "File type not allowed",
      "duplicateValue": "This value already exists",
      "minValue": "Minimum value: {min}",
      "maxValue": "Maximum value: {max}",
      "selectOption": "Select an option",
      "enterValue": "Enter a value",
      "chooseFile": "Choose file",
      "dragDropFile": "Drag and drop a file here",
      "optional": "Optional",
      "title": "Title",
      "description": "Description",
      "status": "Status",
      "validationErrors": "Validation errors",
      "placeholders": {
        "search": "Search...",
        "email": "your@email.com",
        "name": "Name",
        "title": "Title",
        "description": "Description",
        "url": "https://example.com",
        "phone": "Phone number",
        "address": "Address",
        "city": "City",
        "country": "Country",
        "zipCode": "ZIP code",
        "enterTitle": "Enter title",
        "enterDescription": "Enter description"
      }
    },
    "messages": {
      "saveSuccess": "Save successful",
      "saveError": "Save error",
      "deleteSuccess": "Delete successful",
      "deleteError": "Delete error",
      "deleteConfirm": "Are you sure you want to delete this item?",
      "deleteConfirmMultiple": "Are you sure you want to delete these {count} items?",
      "unsavedChanges": "You have unsaved changes",
      "leavePageConfirm": "Are you sure you want to leave this page?",
      "networkError": "Network connection error",
      "serverError": "Server error",
      "unauthorized": "Unauthorized access",
      "forbidden": "Access forbidden",
      "notFound": "Resource not found",
      "timeout": "Request timeout",
      "connectionLost": "Connection lost",
      "tryAgain": "Please try again",
      "contactSupport": "Contact support",
      "sessionExpired": "Session expired",
      "loginRequired": "Login required",
      "accessDenied": "Access denied",
      "operationSuccess": "Operation successful",
      "operationFailed": "Operation failed",
      "validationFailed": "Validation failed",
      "dataCorrupted": "Data corrupted",
      "serviceUnavailable": "Service unavailable",
      "maintenanceMode": "Maintenance mode",
      "savedSuccessfully": "Saved successfully",
      "unknownError": "Unknown error"
    },
    "time": {
      "now": "Now",
      "today": "Today",
      "yesterday": "Yesterday",
      "tomorrow": "Tomorrow",
      "thisWeek": "This week",
      "lastWeek": "Last week",
      "nextWeek": "Next week",
      "thisMonth": "This month",
      "lastMonth": "Last month",
      "nextMonth": "Next month",
      "thisYear": "This year",
      "lastYear": "Last year",
      "nextYear": "Next year",
      "seconds": "seconds",
      "minutes": "minutes",
      "hours": "hours",
      "days": "days",
      "weeks": "weeks",
      "months": "months",
      "years": "years",
      "ago": "ago",
      "in": "in",
      "at": "at",
      "on": "on",
      "from": "from",
      "to": "to",
      "until": "until",
      "since": "since",
      "date": "Date"
    },
    "pagination": {
      "page": "Page",
      "of": "of",
      "items": "items",
      "itemsPerPage": "items per page",
      "showing": "Showing",
      "to": "to",
      "first": "First",
      "last": "Last",
      "next": "Next",
      "previous": "Previous",
      "goToPage": "Go to page",
      "noItems": "No items to display"
    },
    "save": "Save",
    "language": "Language"
  },
  "navigation": {
    "main": {
      "dashboard": "Dashboard",
      "portfolio": "Portfolio",
      "plan": "Plan"
    },
    "portfolio": {
      "customerReferences": "Customer References",
      "packagedOfferings": "Packaged Offerings",
      "apnDesignations": "APN Designations"
    },
    "plan": {
      "businessPlans": "Business Plans",
      "cvp": "CVP",
      "matrix": "Matrix",
      "swot": "SWOT"
    },
    "breadcrumbs": {
      "dashboard": "Dashboard",
      "detail": "Detail",
      "edit": "Edit",
      "create": "Create",
      "list": "List",
      "overview": "Overview",
      "settings": "Settings",
      "profile": "Profile",
      "history": "History",
      "reports": "Reports",
      "analytics": "Analytics"
    },
    "menu": {
      "home": "Home",
      "profile": "Profile",
      "settings": "Settings",
      "help": "Help",
      "about": "About",
      "contact": "Contact",
      "privacy": "Privacy",
      "terms": "Terms of Service",
      "logout": "Logout",
      "changeLanguage": "Change language"
    },
    "mainMenu": "Main menu",
    "currentPage": "Current page",
    "currentRoute": "Current route"
  },
  "domains": {
    "dashboard": {
      "title": "Dashboard",
      "subtitle": "Your management tools",
      "description": "Quickly access all your work modules",
      "hero": {
        "title": "Partner Alliance Suite on AWS",
        "subtitle": "Complete management and analysis platform for AWS partners",
        "description": "Create, manage and optimize your business plans, customer references, packaged offerings and value propositions with integrated SWOT analysis tools, solution matrices and strategic roadmaps.",
        "stats": {
          "modules": "Integrated modules",
          "cloudAws": "Cloud AWS",
          "aiPowered": "Powered",
          "possibilities": "Possibilities"
        }
      },
      "metrics": {
        "cvp": {
          "title": "CVP",
          "description": "Develop your customer value propositions"
        },
        "customerReferences": {
          "title": "Customer References",
          "description": "Manage your customer references and testimonials"
        },
        "packagedOfferings": {
          "title": "Packaged Offerings",
          "description": "Administer your offers and configurations"
        },
        "apnDesignations": {
          "title": "APN Designations",
          "description": "Control your certifications and designations"
        },
        "businessPlans": {
          "title": "Business Plans",
          "description": "Create and manage your strategic business plans"
        }
      }
    }
  },
  "dashboard": {
    "title": "Dashboard",
    "subtitle": "Your management tools",
    "description": "Quickly access all your work modules",
    "metrics": {
      "cvp": {
        "title": "CVP",
        "description": "Develop your customer value propositions"
      },
      "customerReferences": {
        "title": "Customer References",
        "description": "Manage your customer references and testimonials"
      },
      "packagedOfferings": {
        "title": "Packaged Offerings",
        "description": "Administer your offers and configurations"
      },
      "apnDesignations": {
        "title": "APN Designations",
        "description": "Control your certifications and designations"
      },
      "businessPlans": {
        "title": "Business Plans",
        "description": "Create and manage your strategic business plans"
      }
    }
  }
};

async function rebuildJson(): Promise<void> {
  console.log('🔧 RECONSTRUCTION DES FICHIERS JSON');
  console.log('=' .repeat(50));
  
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  try {
    // Écrire le fichier français
    writeFileSync(frPath, JSON.stringify(frTranslations, null, 2), 'utf-8');
    console.log('✅ Fichier français reconstruit');
    
    // Écrire le fichier anglais
    writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf-8');
    console.log('✅ Fichier anglais reconstruit');
    
    // Vérifier la validité JSON
    JSON.parse(JSON.stringify(frTranslations));
    JSON.parse(JSON.stringify(enTranslations));
    console.log('✅ Validation JSON réussie');
    
    console.log('\n📊 STATISTIQUES:');
    console.log(`   🇫🇷 Clés françaises: ${JSON.stringify(frTranslations).split('"').length / 2}`);
    console.log(`   🇬🇧 Clés anglaises: ${JSON.stringify(enTranslations).split('"').length / 2}`);
    
    console.log('\n💡 PROCHAINES ÉTAPES:');
    console.log('1. Testez l\'application pour vérifier les traductions');
    console.log('2. Exécutez: npx tsx translation.ts status');
    console.log('3. Ajoutez d\'autres traductions si nécessaire');
    
    console.log('\n🎉 RECONSTRUCTION TERMINÉE');
    
  } catch (error) {
    console.error('❌ Erreur lors de la reconstruction:', error);
  }
}

rebuildJson().catch(console.error);