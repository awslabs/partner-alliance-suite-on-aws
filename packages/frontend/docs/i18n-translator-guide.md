# Guide du Traducteur - Système i18n

## Introduction

Ce guide est destiné aux traducteurs travaillant sur l'application Partner Alliance Suite on AWS. Il fournit toutes les informations nécessaires pour comprendre le contexte des traductions, les conventions utilisées et les bonnes pratiques à suivre.

## Vue d'Ensemble de l'Application

### Domaine Métier

L'application Partner Alliance Suite on AWS est une plateforme de planification et d'analyse métier qui aide les consultants et analystes à :

- **Créer des Business Plans** structurés avec analyses SWOT
- **Développer des matrices de solutions** pour les projets clients
- **Analyser la proposition de valeur client** (CVP - Customer Value Proposition)
- **Gérer les références clients** et certifications partenaires
- **Générer des documents** et présentations professionnelles

### Public Cible

- **Consultants métier** et analystes stratégiques
- **Partenaires AWS** et leurs équipes commerciales
- **Entrepreneurs** et créateurs d'entreprise
- **Équipes de développement produit**

## Structure des Fichiers de Traduction

### Organisation par Domaines

Les traductions sont organisées par domaines métier pour faciliter la maintenance et la compréhension :

```
frontend/src/lib/i18n/locales/domains/
├── fr/                          # Traductions françaises (langue de référence)
│   ├── common.json              # Éléments communs à toute l'application
│   ├── navigation.json          # Navigation et menus
│   ├── business-plan.json       # Domaine Business Plan
│   ├── swot.json               # Analyses SWOT
│   ├── cvp.json                # Customer Value Proposition
│   ├── solution-matrix.json    # Matrices de solutions
│   ├── customer-references.json # Références clients
│   └── apn-designations.json   # Certifications partenaires AWS
└── en/                          # Traductions anglaises
    └── [mêmes fichiers]
```

### Format des Fichiers

Chaque fichier utilise le format JSON avec une structure hiérarchique :

```json
{
  "meta": {
    "version": "1.0.0",
    "lastUpdated": "2024-01-15T10:00:00Z",
    "completeness": 100,
    "translator": "Nom du traducteur",
    "reviewer": "Nom du réviseur"
  },
  "actions": {
    "create": "Créer",
    "edit": "Modifier",
    "delete": "Supprimer"
  },
  "forms": {
    "validation": {
      "required": "Ce champ est requis",
      "email": "Adresse e-mail invalide"
    }
  }
}
```

## Contextes et Métadonnées

### Types de Contextes

Chaque clé de traduction appartient à un contexte spécifique qui détermine son usage :

#### 1. Actions (`actions`)
**Contexte** : Boutons et liens cliquables
**Contraintes** : Texte court (1-2 mots), impératif
**Exemples** :
```json
{
  "actions": {
    "create": "Créer",           // Bouton de création
    "edit": "Modifier",          // Bouton d'édition
    "delete": "Supprimer",       // Bouton de suppression
    "save": "Sauvegarder",       // Bouton de sauvegarde
    "cancel": "Annuler",         // Bouton d'annulation
    "export": "Exporter",        // Action d'export
    "import": "Importer",        // Action d'import
    "download": "Télécharger"    // Action de téléchargement
  }
}
```

#### 2. États (`states`)
**Contexte** : Messages d'état de l'application
**Contraintes** : Informatif, rassurant ou explicatif
**Exemples** :
```json
{
  "states": {
    "loading": "Chargement...",           // Indicateur de chargement
    "saving": "Sauvegarde en cours...",   // Sauvegarde en cours
    "error": "Une erreur est survenue",   // Erreur générique
    "success": "Opération réussie",       // Succès générique
    "empty": "Aucun élément à afficher",  // Liste vide
    "notFound": "Élément non trouvé"      // Ressource introuvable
  }
}
```

#### 3. Formulaires (`forms`)
**Contexte** : Éléments de saisie et validation
**Contraintes** : Clair, instructif, bienveillant
**Exemples** :
```json
{
  "forms": {
    "labels": {
      "title": "Titre",
      "description": "Description",
      "email": "Adresse e-mail",
      "phone": "Téléphone"
    },
    "placeholders": {
      "search": "Rechercher...",
      "enterTitle": "Saisissez le titre",
      "selectOption": "Sélectionnez une option"
    },
    "validation": {
      "required": "Ce champ est requis",
      "minLength": "Minimum {{min}} caractères",
      "maxLength": "Maximum {{max}} caractères",
      "email": "Format d'e-mail invalide",
      "phone": "Numéro de téléphone invalide"
    }
  }
}
```

#### 4. Navigation (`navigation`)
**Contexte** : Menus, liens et breadcrumbs
**Contraintes** : Concis, orienté action
**Exemples** :
```json
{
  "navigation": {
    "main": {
      "dashboard": "Tableau de bord",
      "portfolio": "Portfolio",
      "planning": "Planification"
    },
    "breadcrumbs": {
      "home": "Accueil",
      "back": "Retour",
      "details": "Détails"
    }
  }
}
```

### Métadonnées des Clés

Chaque clé peut inclure des métadonnées pour guider la traduction :

```json
{
  "// Commentaire pour le traducteur": "Ce bouton apparaît dans la barre d'actions principale",
  "// Contrainte de longueur": "Maximum 15 caractères pour l'affichage mobile",
  "// Contexte d'usage": "Utilisé dans les formulaires de création d'entité",
  "// Paramètres": "{{name}} sera remplacé par le nom de l'utilisateur",
  
  "actions": {
    "createBusinessPlan": "Nouveau Plan"  // Max 15 car., bouton principal
  }
}
```

## Domaines Métier Spécifiques

### 1. Business Plan (`business-plan.json`)

**Contexte métier** : Création et gestion de plans d'affaires structurés

#### Terminologie Clé
- **Business Plan** → "Plan d'affaires" ou "Business Plan" (selon contexte)
- **Overview** → "Vue d'ensemble"
- **Executive Summary** → "Résumé exécutif"
- **Market Analysis** → "Analyse de marché"
- **Financial Projections** → "Projections financières"

#### Exemples de Traductions
```json
{
  "title": "Plans d'Affaires",
  "create": "Nouveau Business Plan",
  "sections": {
    "overview": "Vue d'ensemble",
    "swot": "Analyse SWOT",
    "matrix": "Matrice de solutions",
    "roadmap": "Feuille de route"
  },
  "fields": {
    "title": "Titre du plan",
    "description": "Description exécutive",
    "market": "Marché cible",
    "competition": "Analyse concurrentielle"
  }
}
```

### 2. Analyse SWOT (`swot.json`)

**Contexte métier** : Analyse des Forces, Faiblesses, Opportunités et Menaces

#### Terminologie Standardisée
- **Strengths** → "Forces" (toujours au pluriel)
- **Weaknesses** → "Faiblesses" (toujours au pluriel)
- **Opportunities** → "Opportunités" (toujours au pluriel)
- **Threats** → "Menaces" (toujours au pluriel)

#### Exemples de Traductions
```json
{
  "title": "Analyse SWOT",
  "categories": {
    "strengths": "Forces",
    "weaknesses": "Faiblesses",
    "opportunities": "Opportunités",
    "threats": "Menaces"
  },
  "actions": {
    "addStrength": "Ajouter une force",
    "addWeakness": "Ajouter une faiblesse",
    "addOpportunity": "Ajouter une opportunité",
    "addThreat": "Ajouter une menace"
  },
  "placeholders": {
    "strengthDescription": "Décrivez cette force...",
    "actionPlan": "Plan d'action pour cette opportunité..."
  }
}
```

### 3. Customer Value Proposition (`cvp.json`)

**Contexte métier** : Proposition de valeur client et analyse de marché

#### Terminologie Spécialisée
- **Value Proposition** → "Proposition de valeur"
- **Customer Segment** → "Segment client"
- **Pain Points** → "Points de douleur" ou "Problématiques"
- **Gain Creators** → "Créateurs de valeur"
- **Pain Relievers** → "Soulageurs de douleur"

#### Exemples de Traductions
```json
{
  "title": "Proposition de Valeur Client",
  "sections": {
    "customerProfile": "Profil Client",
    "valueMap": "Carte de Valeur",
    "fitAnalysis": "Analyse d'Adéquation"
  },
  "elements": {
    "jobs": "Tâches client",
    "pains": "Points de douleur",
    "gains": "Bénéfices attendus",
    "products": "Produits & Services",
    "painRelievers": "Soulageurs de douleur",
    "gainCreators": "Créateurs de valeur"
  }
}
```

### 4. Solution Matrix (`solution-matrix.json`)

**Contexte métier** : Matrices de solutions techniques et architecturales

#### Terminologie Technique
- **Solution Architecture** → "Architecture de solution"
- **Components** → "Composants"
- **Dependencies** → "Dépendances"
- **Integration Points** → "Points d'intégration"

#### Exemples de Traductions
```json
{
  "title": "Matrice de Solutions",
  "elements": {
    "component": "Composant",
    "service": "Service",
    "integration": "Intégration",
    "dependency": "Dépendance"
  },
  "properties": {
    "complexity": "Complexité",
    "priority": "Priorité",
    "effort": "Effort estimé",
    "risk": "Niveau de risque"
  }
}
```

### 5. Customer References (`customer-references.json`)

**Contexte métier** : Gestion des références clients et témoignages

#### Exemples de Traductions
```json
{
  "title": "Références Clients",
  "fields": {
    "clientName": "Nom du client",
    "industry": "Secteur d'activité",
    "projectType": "Type de projet",
    "testimonial": "Témoignage",
    "contactPerson": "Personne de contact",
    "results": "Résultats obtenus"
  },
  "categories": {
    "enterprise": "Grande entreprise",
    "startup": "Start-up",
    "government": "Secteur public",
    "nonprofit": "Association"
  }
}
```

### 6. APN Designations (`apn-designations.json`)

**Contexte métier** : Certifications et désignations partenaires AWS

#### Terminologie AWS
- **APN** → "AWS Partner Network" (ne pas traduire)
- **Designation** → "Désignation" ou "Certification"
- **Competency** → "Compétence"
- **Service Delivery** → "Prestation de services"

#### Exemples de Traductions
```json
{
  "title": "Désignations APN",
  "types": {
    "competency": "Compétence AWS",
    "serviceDelivery": "Prestation de services",
    "softwarePartner": "Partenaire logiciel"
  },
  "status": {
    "active": "Active",
    "pending": "En cours",
    "expired": "Expirée",
    "inProgress": "En progression"
  }
}
```

## Gestion des Paramètres et Interpolations

### Syntaxe des Paramètres

Les traductions peuvent inclure des paramètres dynamiques utilisant la syntaxe `{{paramètre}}` :

```json
{
  "messages": {
    "welcome": "Bienvenue, {{name}} !",
    "itemsCount": "{{count}} élément(s) trouvé(s)",
    "lastUpdate": "Dernière mise à jour : {{date}} par {{user}}"
  }
}
```

### Gestion des Pluriels

#### Règles de Pluralisation Française
```json
{
  "itemCount": {
    "zero": "Aucun élément",
    "one": "{{count}} élément",
    "other": "{{count}} éléments"
  }
}
```

#### Règles de Pluralisation Anglaise
```json
{
  "itemCount": {
    "zero": "No items",
    "one": "{{count}} item",
    "other": "{{count}} items"
  }
}
```

### Contextes Complexes

#### Dates et Heures
```json
{
  "dates": {
    "created": "Créé le {{date}}",
    "modified": "Modifié le {{date}} à {{time}}",
    "deadline": "Échéance : {{date}}"
  }
}
```

#### Statuts et États
```json
{
  "status": {
    "processing": "Traitement en cours ({{progress}}%)",
    "completed": "Terminé avec {{successCount}} succès et {{errorCount}} erreurs",
    "pending": "En attente depuis {{duration}}"
  }
}
```

## Contraintes d'Affichage

### Limitations de Longueur

Certains éléments ont des contraintes d'affichage strictes :

#### Boutons Mobiles
- **Maximum** : 12 caractères
- **Recommandé** : 8 caractères
- **Exemples** : "Créer", "Modifier", "Supprimer"

#### Titres de Colonnes
- **Maximum** : 20 caractères
- **Recommandé** : 15 caractères
- **Exemples** : "Date création", "Statut", "Actions"

#### Tooltips
- **Maximum** : 50 caractères
- **Recommandé** : 30 caractères
- **Exemples** : "Exporter en format PPTX", "Modifier cet élément"

#### Notifications Toast
- **Maximum** : 80 caractères
- **Recommandé** : 60 caractères
- **Exemples** : "Élément créé avec succès", "Erreur lors de la sauvegarde"

### Adaptation Responsive

Les traductions doivent fonctionner sur différentes tailles d'écran :

```json
{
  "actions": {
    "create": "Créer",                    // Version complète
    "createShort": "Nouveau",             // Version courte pour mobile
    "createBusinessPlan": "Nouveau Plan", // Version spécifique
    "createBusinessPlanFull": "Créer un nouveau Business Plan" // Version longue
  }
}
```

## Conventions Culturelles

### Adaptation Française

#### Politesse et Formalité
- **Utiliser "vous"** dans les messages utilisateur
- **Éviter l'anglicisme** quand un équivalent français existe
- **Adapter les expressions** : "Best practices" → "Bonnes pratiques"

#### Exemples d'Adaptations
```json
{
  "messages": {
    "welcome": "Bienvenue dans votre espace de travail",  // Pas "Welcome"
    "error": "Une erreur est survenue",                   // Pas "Error occurred"
    "success": "Opération réussie avec succès",          // Pas "Success"
    "confirm": "Êtes-vous sûr de vouloir continuer ?"    // Politesse
  }
}
```

### Adaptation Anglaise

#### Ton et Style
- **Utiliser un ton professionnel** mais accessible
- **Préférer l'actif** au passif
- **Être concis** et direct

#### Exemples d'Adaptations
```json
{
  "messages": {
    "welcome": "Welcome to your workspace",
    "error": "An error occurred",
    "success": "Operation completed successfully",
    "confirm": "Are you sure you want to continue?"
  }
}
```

## Processus de Traduction

### Workflow Standard

#### 1. Réception des Clés
- **Notification** : Nouvelles clés à traduire
- **Contexte** : Documentation du domaine métier
- **Contraintes** : Limitations d'affichage spécifiées

#### 2. Recherche et Compréhension
- **Analyser le contexte** métier de la fonctionnalité
- **Identifier les contraintes** d'affichage
- **Rechercher la terminologie** existante dans l'application

#### 3. Traduction
- **Respecter les conventions** établies
- **Adapter au contexte** culturel
- **Vérifier la cohérence** avec les traductions existantes

#### 4. Révision
- **Relecture** par un second traducteur
- **Validation** du respect des contraintes
- **Test** dans l'interface utilisateur

### Outils de Validation

#### Vérification Automatique
```bash
# Validation de la cohérence
npm run i18n:validate

# Vérification des contraintes de longueur
npm run i18n:check-length

# Détection des clés manquantes
npm run i18n:missing-keys
```

#### Vérification Manuelle
- **Interface de prévisualisation** : Voir les traductions en contexte
- **Tests d'affichage** : Vérifier sur différentes tailles d'écran
- **Validation métier** : Confirmer la justesse terminologique

## Bonnes Pratiques

### ✅ À Faire

#### Cohérence Terminologique
- **Utiliser le même terme** pour un concept donné dans toute l'application
- **Maintenir un glossaire** des termes métier
- **Respecter les conventions** établies par domaine

#### Adaptation Culturelle
- **Adapter les expressions** idiomatiques
- **Respecter les conventions** typographiques (espaces, ponctuation)
- **Considérer le contexte** d'usage (formel/informel)

#### Qualité Linguistique
- **Relire systématiquement** avant soumission
- **Vérifier l'orthographe** et la grammaire
- **Tester la fluidité** de lecture

### ❌ À Éviter

#### Erreurs Communes
- **Traduction littérale** sans adaptation culturelle
- **Incohérence terminologique** entre sections
- **Non-respect des contraintes** d'affichage
- **Oubli des paramètres** dans les interpolations

#### Pièges Techniques
- **Modification de la structure JSON** (syntaxe)
- **Suppression de paramètres** `{{variable}}`
- **Changement des clés** (identifiants)
- **Oubli des règles de pluralisation**

## Ressources et Support

### Glossaires Métier

#### Terminologie Business
- **Business Plan** : Plan d'affaires / Business Plan
- **SWOT Analysis** : Analyse SWOT
- **Value Proposition** : Proposition de valeur
- **Customer Segment** : Segment client
- **Market Analysis** : Analyse de marché

#### Terminologie Technique
- **Dashboard** : Tableau de bord
- **Workflow** : Flux de travail
- **Template** : Modèle
- **Export** : Exporter / Export
- **Import** : Importer / Import

### Contacts et Support

#### Équipe Technique
- **Questions sur le contexte** : Développeurs produit
- **Problèmes techniques** : Équipe i18n
- **Validation métier** : Product Owner

#### Ressources Externes
- **Terminologie AWS** : Documentation officielle AWS
- **Conventions françaises** : Académie française, OQLF
- **Standards internationaux** : ISO, Unicode CLDR

### Outils Recommandés

#### Éditeurs JSON
- **VS Code** avec extension JSON
- **JSONLint** pour validation syntaxique
- **Prettier** pour formatage automatique

#### Vérification Linguistique
- **Antidote** ou **Grammarly** pour la correction
- **Reverso** ou **Linguee** pour la terminologie
- **CNRTL** pour les définitions françaises

---

**Dernière mise à jour** : 2024-01-15
**Version** : 1.0.0
**Contact** : équipe-i18n@partner-alliance-suite.com