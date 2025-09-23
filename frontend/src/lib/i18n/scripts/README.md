# Scripts de Gestion des Traductions i18n

## Vue d'Ensemble

Ce répertoire contient tous les scripts TypeScript pour la gestion sécurisée des traductions i18n. Ces scripts garantissent l'intégrité des fichiers JSON, l'encodage UTF-8 correct et la cohérence entre les langues.

## Architecture des Scripts

### Scripts Principaux

#### 1. `add-key.ts` - Ajouter une Traduction
**Usage :** `npm run i18n:add <clé> <français> <anglais>`

**Fonctionnalités :**
- Validation du format de clé
- Création automatique des domaines manquants
- Sauvegarde automatique avant modification
- Ajout simultané dans toutes les langues
- Validation JSON après modification

**Exemple :**
```bash
npm run i18n:add domains.customerReferences.card.title "Titre de la référence" "Reference title"
```

#### 2. `update-key.ts` - Modifier une Traduction
**Usage :** `npm run i18n:update <clé> <français> <anglais>`

**Fonctionnalités :**
- Vérification de l'existence de la clé
- Mise à jour simultanée dans toutes les langues
- Préservation de la structure JSON
- Validation après modification

**Exemple :**
```bash
npm run i18n:update domains.customerReferences.card.title "Nouveau titre" "New title"
```

#### 3. `remove-key.ts` - Supprimer une Traduction
**Usage :** `npm run i18n:remove <clé>`

**Fonctionnalités :**
- Suppression simultanée dans toutes les langues
- Nettoyage des objets vides après suppression
- Sauvegarde avant suppression
- Validation de la structure résultante

**Exemple :**
```bash
npm run i18n:remove domains.customerReferences.card.oldField
```

#### 4. `list-keys.ts` - Lister les Traductions
**Usage :** `npm run i18n:list [domaine]`

**Fonctionnalités :**
- Affichage hiérarchique des clés
- Filtrage par domaine
- Comptage des traductions par section
- Format lisible avec indentation

**Exemples :**
```bash
npm run i18n:list                    # Toutes les clés
npm run i18n:list customerReferences # Domaine spécifique
```

### Scripts d'Analyse

#### 5. `coverage-report.ts` - Rapport de Couverture
**Usage :** `npm run i18n:coverage [--lang=<langue>] [--domain=<domaine>]`

**Fonctionnalités :**
- Tableau de couverture domaines × langues
- Pourcentages de completion
- Identification des clés manquantes
- Filtrage par langue ou domaine

**Exemples :**
```bash
npm run i18n:coverage                           # Rapport complet
npm run i18n:coverage --lang=fr                 # Français seulement
npm run i18n:coverage --domain=customerReferences # Domaine spécifique
```

#### 6. `find-missing.ts` - Détecter les Clés Manquantes
**Usage :** `npm run i18n:find-missing`

**Fonctionnalités :**
- Scan des fichiers source (.svelte, .ts, .js)
- Détection des patterns `$_("key")` et `t("key")`
- Localisation précise (fichier:ligne)
- Proposition de création automatique

**Patterns détectés :**
```javascript
$_('domains.example.key')           // Svelte i18n
t('common.actions.save')            // Alternative syntax
$_(`domains.${dynamic}.key`)        // Dynamic keys (reported as potential issues)
```

#### 7. `find-hardcoded.ts` - Détecter les Textes en Dur
**Usage :** `npm run i18n:find-hardcoded`

**Fonctionnalités :**
- Détection des chaînes de caractères utilisateur
- Filtrage des textes techniques (console.log, etc.)
- Suggestion de noms de clés appropriés
- Remplacement automatique optionnel

**Exclusions automatiques :**
- Messages de console (`console.log`, `console.error`)
- Noms de fichiers et chemins
- URLs et identifiants techniques
- Expressions régulières

### Scripts de Migration

#### 8. `migrate-existing.ts` - Migration vers Architecture Modulaire
**Usage :** `npm run i18n:migrate`

**Fonctionnalités :**
- Analyse des fichiers monolithiques existants
- Extraction automatique des domaines
- Création des fichiers modulaires
- Validation de l'intégrité des données
- Archivage des anciens fichiers

#### 9. `migrate-keys.ts` - Conversion des Clés Françaises
**Usage :** `npm run i18n:migrate --keys-to-english`

**Fonctionnalités :**
- Détection des clés avec termes français
- Conversion automatique vers l'anglais
- Mise à jour des références dans le code
- Validation de la cohérence

**Exemples de conversion :**
```
referencesClients → customerReferences
planAffaires → businessPlan
matriceSolutions → solutionMatrix
```

## Utilitaires (Répertoire `utils/`)

### 1. `file-manager.ts` - Gestionnaire de Fichiers

**Classe :** `TranslationFileManager`

**Méthodes principales :**
```typescript
// Charger les traductions d'un domaine
async loadDomainTranslations(domain: string, language: string): Promise<TranslationFile>

// Sauvegarder les traductions d'un domaine
async saveDomainTranslations(domain: string, language: string, translations: TranslationFile): Promise<void>

// Obtenir tous les domaines disponibles
async getAllDomains(): Promise<string[]>

// Obtenir toutes les langues disponibles
async getAllLanguages(): Promise<string[]>

// Créer une sauvegarde horodatée
async backupFiles(timestamp: string): Promise<void>

// Valider la syntaxe JSON d'un fichier
async validateJsonSyntax(filePath: string): Promise<boolean>
```

**Fonctionnalités :**
- Gestion sécurisée des E/S de fichiers
- Préservation de l'encodage UTF-8
- Formatage JSON cohérent
- Gestion des erreurs de lecture/écriture

### 2. `key-parser.ts` - Analyseur de Clés

**Classe :** `TranslationKeyParser`

**Méthodes principales :**
```typescript
// Analyser un chemin de clé complet
parseKeyPath(keyPath: string): TranslationKey

// Construire un chemin de clé
buildKeyPath(domain: string, sections: string[]): string

// Extraire le domaine d'une clé
extractDomainFromKey(keyPath: string): string

// Valider le format d'une clé
validateKeyFormat(keyPath: string): boolean

// Convertir une clé française en anglais
convertFrenchKeyToEnglish(frenchKey: string): string

// Naviguer dans l'objet de traductions
findKeyInObject(obj: TranslationFile, sections: string[]): any
setKeyInObject(obj: TranslationFile, sections: string[], value: string): void
removeKeyFromObject(obj: TranslationFile, sections: string[]): boolean
```

**Interface `TranslationKey` :**
```typescript
interface TranslationKey {
  path: string;           // "domains.customerReferences.card.title"
  domain: string;         // "customerReferences"
  section: string[];      // ["card", "title"]
  fullPath: string[];     // ["domains", "customerReferences", "card", "title"]
}
```

### 3. `validation.ts` - Validateur de Traductions

**Classe :** `TranslationValidator`

**Méthodes principales :**
```typescript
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
```

**Interface `ValidationResult` :**
```typescript
interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

interface ValidationError {
  code: string;
  message: string;
  line?: number;
  column?: number;
}
```

### 4. `backup-manager.ts` - Gestionnaire de Sauvegardes

**Classe :** `BackupManager`

**Méthodes principales :**
```typescript
// Créer une sauvegarde avant opération
async createBackup(operation: string): Promise<string>

// Restaurer depuis une sauvegarde
async restoreFromBackup(backupId: string): Promise<void>

// Lister les sauvegardes disponibles
async listBackups(): Promise<BackupInfo[]>

// Nettoyer les anciennes sauvegardes
async cleanOldBackups(maxAge: number): Promise<void>
```

**Interface `BackupInfo` :**
```typescript
interface BackupInfo {
  id: string;           // Identifiant unique de la sauvegarde
  timestamp: Date;      // Date de création
  operation: string;    // Opération qui a déclenché la sauvegarde
  files: string[];      // Liste des fichiers sauvegardés
}
```

**Fonctionnalités :**
- Sauvegarde automatique avant chaque modification
- Compression des sauvegardes pour économiser l'espace
- Nettoyage automatique des anciennes sauvegardes
- Restauration complète en cas de problème

## Types TypeScript (Répertoire `types/`)

### `translation-types.ts` - Définitions de Types

**Types principaux :**
```typescript
// Structure d'un fichier de traduction
export interface TranslationFile {
  [key: string]: string | TranslationFile;
}

// Traductions par domaine
export interface DomainTranslations {
  [domain: string]: TranslationFile;
}

// Traductions par langue
export interface LanguageTranslations {
  [language: string]: DomainTranslations;
}

// Clé manquante détectée dans le code
export interface MissingTranslation {
  key: string;          // Clé manquante
  file: string;         // Fichier où elle est utilisée
  line: number;         // Numéro de ligne
  context: string;      // Contexte d'utilisation
}

// Texte en dur détecté
export interface HardcodedText {
  text: string;         // Texte en dur
  file: string;         // Fichier source
  line: number;         // Numéro de ligne
  context: string;      // Contexte d'utilisation
  isUserFacing: boolean; // Texte visible par l'utilisateur
}

// Rapport de couverture
export interface CoverageReport {
  domains: {
    [domain: string]: {
      [language: string]: {
        totalKeys: number;
        missingKeys: string[];
        completionPercentage: number;
      };
    };
  };
  summary: {
    totalDomains: number;
    totalLanguages: number;
    overallCompletion: number;
  };
}
```

## Configuration et Intégration

### Configuration npm (package.json)

Les scripts sont configurés dans le `package.json` du frontend :

```json
{
  "scripts": {
    "i18n:add": "tsx src/lib/i18n/scripts/add-key.ts",
    "i18n:update": "tsx src/lib/i18n/scripts/update-key.ts",
    "i18n:remove": "tsx src/lib/i18n/scripts/remove-key.ts",
    "i18n:list": "tsx src/lib/i18n/scripts/list-keys.ts",
    "i18n:coverage": "tsx src/lib/i18n/scripts/coverage-report.ts",
    "i18n:find-missing": "tsx src/lib/i18n/scripts/find-missing.ts",
    "i18n:find-hardcoded": "tsx src/lib/i18n/scripts/find-hardcoded.ts",
    "i18n:migrate": "tsx src/lib/i18n/scripts/migrate-existing.ts",
    "i18n:help": "echo 'Available i18n commands: add, update, remove, list, coverage, find-missing, find-hardcoded, migrate'"
  }
}
```

### Intégration avec svelte-i18n

Les traductions sont automatiquement assemblées au démarrage via `locales/index.ts` :

```typescript
import { TranslationAssembler } from './translation-assembler';

// Assembly automatique des modules
const assembler = new TranslationAssembler();
export const translations = await assembler.assembleAllLanguages();

// Export pour compatibilité avec svelte-i18n
export default translations;
```

### Utilisation dans les Composants Svelte

```svelte
<script>
  import { _ } from 'svelte-i18n';
</script>

<!-- Utilisation standard -->
<h1>{$_('domains.customerReferences.title')}</h1>
<p>{$_('domains.customerReferences.description')}</p>

<!-- Avec variables -->
<p>{$_('domains.customerReferences.messages.welcome', { values: { name: userName } })}</p>

<!-- Actions communes -->
<button>{$_('common.actions.save')}</button>
<button>{$_('common.actions.cancel')}</button>
```

## Tests et Validation

### Structure des Tests

```
scripts/__tests__/
├── add-key.test.ts              # Tests du script d'ajout
├── update-key.test.ts           # Tests du script de modification
├── remove-key.test.ts           # Tests du script de suppression
├── find-missing.test.ts         # Tests de détection des clés manquantes
├── find-hardcoded.test.ts       # Tests de détection des textes en dur
├── coverage-report.test.ts      # Tests du rapport de couverture
├── utils/
│   ├── file-manager.test.ts     # Tests du gestionnaire de fichiers
│   ├── key-parser.test.ts       # Tests de l'analyseur de clés
│   ├── validation.test.ts       # Tests du validateur
│   └── backup-manager.test.ts   # Tests du gestionnaire de sauvegardes
└── fixtures/
    ├── sample-translations/     # Fichiers de test
    └── test-source-files/       # Code source de test
```

### Exécution des Tests

```bash
# Tests unitaires complets
npm test src/lib/i18n/scripts

# Tests d'un script spécifique
npm test src/lib/i18n/scripts/__tests__/add-key.test.ts

# Tests des utilitaires
npm test src/lib/i18n/scripts/__tests__/utils/

# Tests avec couverture
npm run test:coverage src/lib/i18n/scripts
```

### Fixtures de Test

Les tests utilisent des fixtures réalistes :

```
fixtures/sample-translations/
├── fr/
│   ├── common.json
│   ├── customerReferences.json
│   └── businessPlans.json
├── en/
│   └── ... (même structure)
└── test-source-files/
    ├── Component.svelte         # Composant avec traductions
    ├── service.ts              # Service avec textes en dur
    └── missing-keys.svelte     # Composant avec clés manquantes
```

## Sécurité et Bonnes Pratiques

### Validation des Entrées

Tous les scripts valident rigoureusement les entrées :

```typescript
// Validation du format de clé
if (!keyParser.validateKeyFormat(keyPath)) {
  throw new Error(`Format de clé invalide: ${keyPath}`);
}

// Validation des valeurs de traduction
if (!frenchText || !englishText) {
  throw new Error('Les traductions française et anglaise sont requises');
}

// Validation de l'existence des fichiers
if (!await fileManager.fileExists(filePath)) {
  throw new Error(`Fichier de traduction introuvable: ${filePath}`);
}
```

### Gestion des Erreurs

Chaque script implémente une gestion d'erreurs robuste :

```typescript
try {
  // Opération principale
  await performOperation();
  console.log('✅ Opération réussie');
} catch (error) {
  console.error('❌ Erreur:', error.message);
  
  // Tentative de restauration automatique
  if (backupId) {
    try {
      await backupManager.restoreFromBackup(backupId);
      console.log('🔄 Restauration depuis la sauvegarde réussie');
    } catch (restoreError) {
      console.error('💥 Échec de la restauration:', restoreError.message);
    }
  }
  
  process.exit(1);
}
```

### Préservation de l'Encodage

Tous les scripts préservent l'encodage UTF-8 :

```typescript
// Lecture avec encodage explicite
const content = await fs.readFile(filePath, 'utf8');

// Écriture avec préservation de l'encodage
await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');

// Validation de l'encodage
if (validator.detectEncodingIssues(content).errors.length > 0) {
  throw new Error('Problème d\'encodage détecté');
}
```

## Maintenance et Évolution

### Ajout de Nouveaux Scripts

Pour ajouter un nouveau script :

1. **Créer le script** dans le répertoire `scripts/`
2. **Utiliser les utilitaires existants** (`file-manager`, `key-parser`, etc.)
3. **Ajouter la commande npm** dans `package.json`
4. **Créer les tests** correspondants
5. **Documenter** l'utilisation dans ce README

### Évolution des Utilitaires

Les utilitaires sont conçus pour être extensibles :

```typescript
// Exemple d'extension du TranslationKeyParser
export class ExtendedKeyParser extends TranslationKeyParser {
  // Nouvelle fonctionnalité
  validateBusinessRules(keyPath: string): ValidationResult {
    // Implémentation des règles métier spécifiques
  }
}
```

### Monitoring et Logs

Les scripts génèrent des logs détaillés :

```typescript
// Logs structurés pour le monitoring
console.log(JSON.stringify({
  timestamp: new Date().toISOString(),
  operation: 'add-key',
  key: keyPath,
  domain: parsedKey.domain,
  success: true,
  duration: Date.now() - startTime
}));
```

## Dépannage

### Problèmes Courants

#### 1. Erreur "Fichier JSON corrompu"
```bash
❌ Erreur: Syntaxe JSON invalide dans customerReferences.json
```
**Solution :**
1. Identifier la sauvegarde la plus récente
2. Restaurer avec `backupManager.restoreFromBackup()`
3. Refaire l'opération avec les scripts CLI

#### 2. Erreur "Clé déjà existante"
```bash
❌ Erreur: La clé 'domains.test.title' existe déjà
```
**Solution :** Utiliser `npm run i18n:update` au lieu de `npm run i18n:add`

#### 3. Problème d'encodage UTF-8
```bash
❌ Caractères français affichés comme ������
```
**Solution :**
1. Ne jamais éditer manuellement les fichiers JSON
2. Toujours utiliser les scripts CLI qui préservent l'encodage
3. Restaurer depuis une sauvegarde si nécessaire

### Logs de Débogage

Pour activer les logs détaillés :

```bash
# Variable d'environnement pour les logs verbeux
DEBUG=i18n:* npm run i18n:add domains.test.key "Test" "Test"

# Logs dans un fichier
npm run i18n:coverage 2>&1 | tee i18n-coverage.log
```

### Validation Manuelle

En cas de doute, valider manuellement :

```bash
# Vérifier la syntaxe JSON
node -e "JSON.parse(require('fs').readFileSync('locales/fr/common.json', 'utf8'))"

# Vérifier l'encodage
file locales/fr/common.json  # Doit afficher "UTF-8 Unicode text"

# Comparer les structures entre langues
diff <(jq -r 'keys' locales/fr/common.json) <(jq -r 'keys' locales/en/common.json)
```

## Ressources et Documentation

### Documentation Complète
- **[Guide d'Utilisation Complet](./../../../.kiro/steering/i18n-translation-management-guide.md)**
- **[Checklist Développeur](./../../../.kiro/steering/i18n-developer-checklist.md)**
- **[Règles de Base](./../../../.kiro/steering/i18n-translation-rules.md)**

### Spécifications Techniques
- **[Architecture Complète](./../../../.kiro/specs/i18n-translation-management/)**
- **[Requirements](./../../../.kiro/specs/i18n-translation-management/requirements.md)**
- **[Design](./../../../.kiro/specs/i18n-translation-management/design.md)**

### Support
- **Issues GitHub** : Pour signaler des bugs ou demander des fonctionnalités
- **Documentation interne** : Mise à jour continue de ce README
- **Formation équipe** : Sessions de formation sur les bonnes pratiques

---

**Dernière mise à jour :** Version 1.0 - Système i18n modulaire par domaine
**Auteur :** Équipe de développement Partner Alliance Suite
**Licence :** Interne - Confidentiel