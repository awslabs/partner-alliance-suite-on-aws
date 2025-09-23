# Guide Complet de Gestion des Traductions i18n

## Vue d'Ensemble

Ce guide fournit une documentation complète du système de gestion des traductions i18n, incluant les commandes CLI, les conventions de nommage, les exemples d'utilisation et la documentation des utilitaires pour les développeurs.

## Architecture du Système

### Structure Modulaire par Domaine

```
frontend/src/lib/i18n/
├── locales/
│   ├── fr/
│   │   ├── common.json           # Traductions communes (actions, states, messages)
│   │   ├── navigation.json       # Navigation et breadcrumbs
│   │   ├── customerReferences.json
│   │   ├── businessPlans.json
│   │   ├── packagedOfferings.json
│   │   ├── apnDesignations.json
│   │   └── workingBackwards.json
│   ├── en/
│   │   └── ... (même structure)
│   └── index.ts                  # Assembly automatique des modules
├── scripts/
│   ├── add-key.ts
│   ├── update-key.ts
│   ├── remove-key.ts
│   ├── find-missing.ts
│   ├── find-hardcoded.ts
│   ├── coverage-report.ts
│   ├── migrate-keys.ts
│   └── utils/
└── types/
    └── translation-types.ts
```

## Commandes CLI Disponibles

### 1. Ajouter une Traduction

**Commande :** `npm run i18n:add`

**Syntaxe :**
```bash
npm run i18n:add <clé> <traduction_française> <traduction_anglaise>
```

**Exemples :**
```bash
# Ajouter une nouvelle clé dans le domaine customerReferences
npm run i18n:add domains.customerReferences.card.newField "Nouveau champ" "New field"

# Ajouter une action commune
npm run i18n:add common.actions.validate "Valider" "Validate"

# Ajouter un message d'erreur
npm run i18n:add common.errors.networkError "Erreur de connexion réseau" "Network connection error"

# Ajouter une navigation
npm run i18n:add navigation.breadcrumbs.dashboard "Tableau de bord" "Dashboard"
```

**Options disponibles :**
- `--domain <domain>` : Spécifier un domaine spécifique
- `--dry-run` : Prévisualiser les changements sans les appliquer

### 2. Modifier une Traduction

**Commande :** `npm run i18n:update`

**Syntaxe :**
```bash
npm run i18n:update <clé> <nouvelle_traduction_française> <nouvelle_traduction_anglaise>
```

**Exemples :**
```bash
# Modifier une traduction existante
npm run i18n:update domains.customerReferences.card.title "Titre de la référence" "Reference title"

# Corriger une faute de frappe
npm run i18n:update common.actions.save "Enregistrer" "Save"

# Mettre à jour un message
npm run i18n:update common.messages.success "Opération réussie avec succès" "Operation completed successfully"
```

### 3. Supprimer une Traduction

**Commande :** `npm run i18n:remove`

**Syntaxe :**
```bash
npm run i18n:remove <clé>
```

**Exemples :**
```bash
# Supprimer une clé obsolète
npm run i18n:remove domains.customerReferences.card.oldField

# Supprimer une action non utilisée
npm run i18n:remove common.actions.deprecated
```

### 4. Lister les Traductions

**Commande :** `npm run i18n:list`

**Syntaxe :**
```bash
npm run i18n:list [domaine]
```

**Exemples :**
```bash
# Lister toutes les clés
npm run i18n:list

# Lister les clés d'un domaine spécifique
npm run i18n:list customerReferences

# Lister les traductions communes
npm run i18n:list common

# Lister la navigation
npm run i18n:list navigation
```

### 5. Rapport de Couverture

**Commande :** `npm run i18n:coverage`

**Syntaxe :**
```bash
npm run i18n:coverage [--lang=<langue>] [--domain=<domaine>]
```

**Exemples :**
```bash
# Rapport complet de couverture
npm run i18n:coverage

# Couverture pour une langue spécifique
npm run i18n:coverage --lang=fr
npm run i18n:coverage --lang=en

# Couverture pour un domaine spécifique
npm run i18n:coverage --domain=customerReferences

# Combinaison des filtres
npm run i18n:coverage --lang=fr --domain=businessPlans
```

### 6. Détecter les Clés Manquantes

**Commande :** `npm run i18n:find-missing`

**Syntaxe :**
```bash
npm run i18n:find-missing
```

**Fonctionnalités :**
- Scanne tous les fichiers source (.svelte, .ts, .js)
- Détecte les patterns `$_("key")` et `t("key")` avec clés inexistantes
- Affiche l'emplacement exact (fichier:ligne) des clés manquantes
- Propose la création automatique des clés manquantes

**Exemple de sortie :**
```
🔍 Recherche des clés manquantes...

❌ Clés manquantes trouvées :
  - domains.newFeature.title
    📍 src/routes/new-feature/+page.svelte:15
    📍 src/lib/components/NewFeatureCard.svelte:8

  - common.actions.export
    📍 src/lib/components/ExportButton.svelte:12

💡 Voulez-vous créer ces clés automatiquement ? (y/N)
```

### 7. Détecter les Textes en Dur

**Commande :** `npm run i18n:find-hardcoded`

**Syntaxe :**
```bash
npm run i18n:find-hardcoded
```

**Fonctionnalités :**
- Détecte les chaînes de caractères utilisateur dans le code
- Filtre les textes techniques (console.log, erreurs, etc.)
- Propose la création de clés de traduction
- Peut remplacer automatiquement le texte en dur

**Exemple de sortie :**
```
🔍 Recherche des textes en dur...

⚠️  Textes en dur détectés :
  - "Créer un nouveau projet"
    📍 src/routes/projects/+page.svelte:25
    💡 Clé suggérée: domains.projects.actions.createNew

  - "Aucun résultat trouvé"
    📍 src/lib/components/SearchResults.svelte:18
    💡 Clé suggérée: common.messages.noResults

🔧 Voulez-vous créer les clés et remplacer le texte ? (y/N)
```

### 8. Migration des Clés

**Commande :** `npm run i18n:migrate`

**Syntaxe :**
```bash
npm run i18n:migrate [--keys-to-english] [--domain=<domaine>]
```

**Options :**
- `--keys-to-english` : Convertir les clés françaises en anglais
- `--domain=<domaine>` : Migrer un domaine spécifique

**Exemples :**
```bash
# Migration complète vers l'architecture modulaire
npm run i18n:migrate

# Convertir les clés françaises en anglais
npm run i18n:migrate --keys-to-english

# Migrer un domaine spécifique
npm run i18n:migrate --domain=customerReferences
```

## Conventions de Nommage des Clés

### Structure Hiérarchique

Les clés suivent une structure hiérarchique claire :

```
[domaine].[section].[sous-section].[élément]
```

### Domaines Disponibles

#### 1. `common` - Éléments Communs
```
common.actions.*          # Actions génériques (save, cancel, delete, etc.)
common.states.*           # États (loading, error, success, etc.)
common.messages.*         # Messages génériques
common.labels.*           # Labels de formulaires communs
common.validation.*       # Messages de validation
```

**Exemples :**
```json
{
  "common": {
    "actions": {
      "save": "Enregistrer",
      "cancel": "Annuler",
      "delete": "Supprimer",
      "edit": "Modifier",
      "create": "Créer",
      "export": "Exporter",
      "import": "Importer"
    },
    "states": {
      "loading": "Chargement...",
      "saving": "Enregistrement...",
      "deleting": "Suppression...",
      "error": "Erreur",
      "success": "Succès"
    },
    "messages": {
      "noResults": "Aucun résultat trouvé",
      "confirmDelete": "Êtes-vous sûr de vouloir supprimer cet élément ?",
      "unsavedChanges": "Vous avez des modifications non enregistrées"
    }
  }
}
```

#### 2. `navigation` - Navigation et Breadcrumbs
```
navigation.menu.*         # Menu principal
navigation.breadcrumbs.*  # Fil d'Ariane
navigation.tabs.*         # Onglets
```

**Exemples :**
```json
{
  "navigation": {
    "menu": {
      "dashboard": "Tableau de bord",
      "customerReferences": "Références clients",
      "businessPlans": "Plans d'affaires"
    },
    "breadcrumbs": {
      "home": "Accueil",
      "back": "Retour"
    }
  }
}
```

#### 3. `domains.*` - Domaines Métier

Chaque domaine métier a sa propre structure :

```
domains.customerReferences.*
domains.businessPlans.*
domains.packagedOfferings.*
domains.apnDesignations.*
domains.workingBackwards.*
```

**Structure type d'un domaine :**
```json
{
  "domains": {
    "customerReferences": {
      "title": "Références Clients",
      "description": "Gérez vos références clients",
      "card": {
        "title": "Titre",
        "client": "Client",
        "project": "Projet",
        "description": "Description"
      },
      "list": {
        "title": "Liste des références",
        "empty": "Aucune référence trouvée",
        "loading": "Chargement des références..."
      },
      "form": {
        "labels": {
          "title": "Titre de la référence",
          "clientName": "Nom du client"
        },
        "placeholders": {
          "title": "Saisissez le titre...",
          "description": "Décrivez la référence..."
        }
      },
      "messages": {
        "createSuccess": "Référence créée avec succès",
        "updateSuccess": "Référence mise à jour",
        "deleteSuccess": "Référence supprimée"
      }
    }
  }
}
```

### Règles de Nommage

#### ✅ Bonnes Pratiques

1. **Utiliser l'anglais pour les clés**
   ```bash
   # ✅ CORRECT
   domains.customerReferences.card.title
   
   # ❌ ÉVITER
   domains.referencesClients.carte.titre
   ```

2. **Utiliser camelCase**
   ```bash
   # ✅ CORRECT
   domains.customerReferences.form.labels.clientName
   
   # ❌ ÉVITER
   domains.customer_references.form.labels.client_name
   ```

3. **Être descriptif et précis**
   ```bash
   # ✅ CORRECT
   domains.businessPlans.swot.strengths.addItem
   
   # ❌ ÉVITER
   domains.businessPlans.add
   ```

4. **Grouper logiquement**
   ```bash
   # ✅ CORRECT - Groupé par contexte
   domains.customerReferences.form.labels.*
   domains.customerReferences.form.placeholders.*
   domains.customerReferences.form.validation.*
   ```

#### ❌ Pratiques à Éviter

1. **Clés trop génériques**
   ```bash
   # ❌ ÉVITER
   title
   button
   message
   ```

2. **Clés trop spécifiques**
   ```bash
   # ❌ ÉVITER
   domains.customerReferences.card.titleInBlueColorWithBoldFont
   ```

3. **Abréviations obscures**
   ```bash
   # ❌ ÉVITER
   domains.custRef.btn.del
   ```

## Exemples d'Utilisation par Contexte

### 1. Création d'un Nouveau Composant

```bash
# 1. Ajouter les traductions nécessaires
npm run i18n:add domains.newFeature.title "Nouvelle Fonctionnalité" "New Feature"
npm run i18n:add domains.newFeature.description "Description de la nouvelle fonctionnalité" "New feature description"
npm run i18n:add domains.newFeature.actions.configure "Configurer" "Configure"

# 2. Vérifier la couverture
npm run i18n:coverage --domain=newFeature

# 3. Utiliser dans le composant Svelte
```

```svelte
<script>
  import { _ } from 'svelte-i18n';
</script>

<div class="card">
  <h2>{$_('domains.newFeature.title')}</h2>
  <p>{$_('domains.newFeature.description')}</p>
  <button>{$_('domains.newFeature.actions.configure')}</button>
</div>
```

### 2. Ajout d'un Formulaire

```bash
# Ajouter les labels
npm run i18n:add domains.projects.form.labels.name "Nom du projet" "Project name"
npm run i18n:add domains.projects.form.labels.description "Description" "Description"
npm run i18n:add domains.projects.form.labels.startDate "Date de début" "Start date"

# Ajouter les placeholders
npm run i18n:add domains.projects.form.placeholders.name "Saisissez le nom du projet..." "Enter project name..."
npm run i18n:add domains.projects.form.placeholders.description "Décrivez votre projet..." "Describe your project..."

# Ajouter la validation
npm run i18n:add domains.projects.form.validation.nameRequired "Le nom du projet est requis" "Project name is required"
npm run i18n:add domains.projects.form.validation.nameMinLength "Le nom doit contenir au moins 3 caractères" "Name must be at least 3 characters"
```

### 3. Gestion des Messages d'État

```bash
# Messages de succès
npm run i18n:add domains.projects.messages.createSuccess "Projet créé avec succès" "Project created successfully"
npm run i18n:add domains.projects.messages.updateSuccess "Projet mis à jour" "Project updated"
npm run i18n:add domains.projects.messages.deleteSuccess "Projet supprimé" "Project deleted"

# Messages d'erreur
npm run i18n:add domains.projects.messages.createError "Erreur lors de la création du projet" "Error creating project"
npm run i18n:add domains.projects.messages.notFound "Projet introuvable" "Project not found"

# Messages de confirmation
npm run i18n:add domains.projects.messages.deleteConfirm "Êtes-vous sûr de vouloir supprimer ce projet ?" "Are you sure you want to delete this project?"
```

### 4. Navigation et Breadcrumbs

```bash
# Menu principal
npm run i18n:add navigation.menu.projects "Projets" "Projects"
npm run i18n:add navigation.menu.settings "Paramètres" "Settings"

# Breadcrumbs
npm run i18n:add navigation.breadcrumbs.projects "Projets" "Projects"
npm run i18n:add navigation.breadcrumbs.projectDetails "Détails du projet" "Project details"
npm run i18n:add navigation.breadcrumbs.editProject "Modifier le projet" "Edit project"
```

## Documentation des Utilitaires pour Développeurs

### Classes et Interfaces TypeScript

#### TranslationFileManager

**Localisation :** `frontend/src/lib/i18n/scripts/utils/file-manager.ts`

```typescript
export class TranslationFileManager {
  private readonly localesPath = 'frontend/src/lib/i18n/locales';
  
  // Charger les traductions d'un domaine
  async loadDomainTranslations(domain: string, language: string): Promise<TranslationFile>
  
  // Sauvegarder les traductions d'un domaine
  async saveDomainTranslations(domain: string, language: string, translations: TranslationFile): Promise<void>
  
  // Obtenir tous les domaines disponibles
  async getAllDomains(): Promise<string[]>
  
  // Obtenir toutes les langues disponibles
  async getAllLanguages(): Promise<string[]>
  
  // Créer une sauvegarde
  async backupFiles(timestamp: string): Promise<void>
  
  // Valider la syntaxe JSON
  async validateJsonSyntax(filePath: string): Promise<boolean>
}
```

**Exemple d'utilisation :**
```typescript
import { TranslationFileManager } from './utils/file-manager';

const fileManager = new TranslationFileManager();

// Charger les traductions françaises du domaine customerReferences
const translations = await fileManager.loadDomainTranslations('customerReferences', 'fr');

// Modifier les traductions
translations.card.newField = "Nouveau champ";

// Sauvegarder
await fileManager.saveDomainTranslations('customerReferences', 'fr', translations);
```

#### TranslationKeyParser

**Localisation :** `frontend/src/lib/i18n/scripts/utils/key-parser.ts`

```typescript
export class TranslationKeyParser {
  // Analyser un chemin de clé
  parseKeyPath(keyPath: string): TranslationKey
  
  // Construire un chemin de clé
  buildKeyPath(domain: string, sections: string[]): string
  
  // Extraire le domaine d'une clé
  extractDomainFromKey(keyPath: string): string
  
  // Valider le format d'une clé
  validateKeyFormat(keyPath: string): boolean
  
  // Convertir une clé française en anglais
  convertFrenchKeyToEnglish(frenchKey: string): string
  
  // Trouver une clé dans un objet
  findKeyInObject(obj: TranslationFile, sections: string[]): any
  
  // Définir une clé dans un objet
  setKeyInObject(obj: TranslationFile, sections: string[], value: string): void
  
  // Supprimer une clé d'un objet
  removeKeyFromObject(obj: TranslationFile, sections: string[]): boolean
}
```

**Exemple d'utilisation :**
```typescript
import { TranslationKeyParser } from './utils/key-parser';

const parser = new TranslationKeyParser();

// Analyser une clé
const parsedKey = parser.parseKeyPath('domains.customerReferences.card.title');
console.log(parsedKey);
// {
//   path: 'domains.customerReferences.card.title',
//   domain: 'customerReferences',
//   section: ['card', 'title'],
//   fullPath: ['domains', 'customerReferences', 'card', 'title']
// }

// Valider une clé
const isValid = parser.validateKeyFormat('domains.customerReferences.card.title'); // true
```

#### TranslationValidator

**Localisation :** `frontend/src/lib/i18n/scripts/utils/validation.ts`

```typescript
export class TranslationValidator {
  // Valider la syntaxe JSON
  validateJsonSyntax(content: string): ValidationResult
  
  // Valider le format d'une clé
  validateKeyFormat(keyPath: string): ValidationResult
  
  // Valider la structure des traductions
  validateTranslationStructure(translations: TranslationFile): ValidationResult
  
  // Valider la cohérence entre langues
  validateLanguageConsistency(allLanguages: LanguageTranslations): ValidationResult
  
  // Détecter les problèmes d'encodage
  detectEncodingIssues(content: string): ValidationResult
}

interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}
```

#### BackupManager

**Localisation :** `frontend/src/lib/i18n/scripts/utils/backup-manager.ts`

```typescript
export class BackupManager {
  // Créer une sauvegarde
  async createBackup(operation: string): Promise<string>
  
  // Restaurer depuis une sauvegarde
  async restoreFromBackup(backupId: string): Promise<void>
  
  // Lister les sauvegardes
  async listBackups(): Promise<BackupInfo[]>
  
  // Nettoyer les anciennes sauvegardes
  async cleanOldBackups(maxAge: number): Promise<void>
}

interface BackupInfo {
  id: string;
  timestamp: Date;
  operation: string;
  files: string[];
}
```

### Système d'Assemblage

#### TranslationAssembler

**Localisation :** `frontend/src/lib/i18n/locales/index.ts`

```typescript
export class TranslationAssembler {
  private cache: Map<string, LanguageTranslations> = new Map();
  
  // Assembler une langue
  async assembleLanguage(language: string): Promise<DomainTranslations>
  
  // Assembler toutes les langues
  async assembleAllLanguages(): Promise<LanguageTranslations>
  
  // Invalider le cache
  invalidateCache(): void
}
```

**Utilisation dans l'application :**
```typescript
// L'assemblage est automatique au démarrage
import { translations } from '$lib/i18n/locales';

// Les traductions sont disponibles via l'API svelte-i18n habituelle
import { _ } from 'svelte-i18n';
```

## Workflows Recommandés

### Workflow 1 : Développement d'une Nouvelle Fonctionnalité

1. **Planification des traductions**
   ```bash
   # Identifier les traductions nécessaires
   # - Titre de la fonctionnalité
   # - Labels de formulaire
   # - Messages d'état
   # - Actions disponibles
   ```

2. **Ajout des traductions de base**
   ```bash
   npm run i18n:add domains.newFeature.title "Nouvelle Fonctionnalité" "New Feature"
   npm run i18n:add domains.newFeature.description "Description" "Description"
   ```

3. **Développement du composant**
   ```svelte
   <script>
     import { _ } from 'svelte-i18n';
   </script>
   
   <h1>{$_('domains.newFeature.title')}</h1>
   ```

4. **Ajout des traductions au fur et à mesure**
   ```bash
   npm run i18n:add domains.newFeature.actions.save "Enregistrer" "Save"
   npm run i18n:add domains.newFeature.messages.success "Succès" "Success"
   ```

5. **Vérification finale**
   ```bash
   npm run i18n:coverage --domain=newFeature
   npm run i18n:find-missing
   ```

### Workflow 2 : Maintenance et Nettoyage

1. **Audit des traductions**
   ```bash
   # Vérifier la couverture globale
   npm run i18n:coverage
   
   # Détecter les clés manquantes
   npm run i18n:find-missing
   
   # Détecter les textes en dur
   npm run i18n:find-hardcoded
   ```

2. **Nettoyage des clés obsolètes**
   ```bash
   # Identifier les clés non utilisées (manuel)
   # Supprimer les clés obsolètes
   npm run i18n:remove domains.oldFeature.obsoleteKey
   ```

3. **Amélioration de la cohérence**
   ```bash
   # Convertir les clés françaises en anglais
   npm run i18n:migrate --keys-to-english
   
   # Vérifier la cohérence
   npm run i18n:coverage
   ```

### Workflow 3 : Onboarding d'un Nouveau Développeur

1. **Formation aux règles de base**
   - Lire ce guide complet
   - Comprendre l'interdiction de modification directe des JSON
   - Apprendre les commandes CLI de base

2. **Exercice pratique**
   ```bash
   # Ajouter une traduction simple
   npm run i18n:add common.test.hello "Bonjour" "Hello"
   
   # Modifier la traduction
   npm run i18n:update common.test.hello "Salut" "Hi"
   
   # Supprimer la traduction
   npm run i18n:remove common.test.hello
   ```

3. **Projet d'exemple**
   - Créer un petit composant avec traductions
   - Utiliser toutes les commandes CLI
   - Vérifier la couverture et détecter les problèmes

## Dépannage et FAQ

### Problèmes Courants

#### 1. Erreur "Clé déjà existante"
```bash
❌ Erreur: La clé 'domains.test.title' existe déjà
```
**Solution :** Utiliser `npm run i18n:update` au lieu de `npm run i18n:add`

#### 2. Erreur de format de clé
```bash
❌ Erreur: Format de clé invalide 'invalid..key'
```
**Solution :** Vérifier que la clé respecte le format `domain.section.element`

#### 3. Fichier JSON corrompu
```bash
❌ Erreur: Syntaxe JSON invalide dans fr.json
```
**Solution :** 
1. Ne pas éditer manuellement
2. Restaurer depuis le backup automatique
3. Utiliser les scripts CLI

#### 4. Encodage UTF-8 corrompu
```bash
❌ Caractères français affichés incorrectement
```
**Solution :** Toujours utiliser les scripts CLI qui préservent l'encodage

### FAQ

**Q: Puis-je éditer directement les fichiers JSON ?**
R: Non, jamais. Utilisez exclusivement les scripts CLI.

**Q: Comment ajouter une nouvelle langue ?**
R: Créez le répertoire `locales/[langue]/` et les scripts s'adapteront automatiquement.

**Q: Que faire si un script CLI ne fonctionne pas ?**
R: Vérifiez que vous êtes dans le bon répertoire et que les dépendances sont installées.

**Q: Comment organiser les traductions d'un nouveau domaine ?**
R: Suivez la structure type : title, description, card, list, form, messages.

**Q: Puis-je utiliser des variables dans les traductions ?**
R: Oui, svelte-i18n supporte les variables : `$_('message', { values: { name: 'John' } })`

## Checklist pour Nouveaux Développeurs

### ✅ Avant de Commencer
- [ ] Lire ce guide complet
- [ ] Comprendre l'architecture modulaire par domaine
- [ ] Installer les dépendances nécessaires (`npm install`)
- [ ] Tester les commandes CLI de base

### ✅ Pendant le Développement
- [ ] Utiliser uniquement les scripts CLI pour les traductions
- [ ] Respecter les conventions de nommage des clés
- [ ] Grouper logiquement les traductions par contexte
- [ ] Vérifier la couverture avec `npm run i18n:coverage`

### ✅ Avant de Commiter
- [ ] Exécuter `npm run i18n:find-missing` pour détecter les clés manquantes
- [ ] Exécuter `npm run i18n:find-hardcoded` pour détecter les textes en dur
- [ ] Vérifier que toutes les langues sont cohérentes
- [ ] Tester l'affichage dans l'application

### ✅ Bonnes Pratiques
- [ ] Ne jamais éditer directement les fichiers JSON
- [ ] Utiliser des clés descriptives et en anglais
- [ ] Grouper les traductions par contexte d'utilisation
- [ ] Documenter les nouvelles conventions si nécessaire

## Ressources Supplémentaires

### Documentation Technique
- **Spécification complète :** `.kiro/specs/i18n-translation-management/`
- **Règles de base :** `.kiro/steering/i18n-translation-rules.md`
- **Code source des scripts :** `frontend/src/lib/i18n/scripts/`

### Outils de Développement
- **Tests unitaires :** `frontend/src/lib/i18n/scripts/__tests__/`
- **Fixtures de test :** `frontend/src/lib/i18n/scripts/__tests__/fixtures/`
- **Types TypeScript :** `frontend/src/lib/i18n/types/translation-types.ts`

### Support et Maintenance
- **Logs des opérations :** Les scripts génèrent des logs détaillés
- **Sauvegardes automatiques :** Créées avant chaque modification
- **Validation continue :** Intégrée dans tous les scripts

Ce guide garantit une utilisation efficace et sûre du système de gestion des traductions i18n.