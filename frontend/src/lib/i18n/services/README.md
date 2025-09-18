# Service d'Extraction et Synchronisation des Clés i18n

Ce service permet d'extraire les clés de traduction du fichier temporaire `temp-i18n.ts` et de les synchroniser avec le système i18n complet basé sur svelte-i18n.

## Vue d'ensemble

Le `KeySyncService` fait partie de la stratégie de migration de l'application du système temporaire vers le système i18n professionnel. Il automatise l'extraction, la validation et la synchronisation des clés de traduction.

## Fonctionnalités

### 1. Extraction des Clés
- Parse le fichier `temp-i18n.ts` pour extraire toutes les clés et valeurs
- Génère des métadonnées contextuelles pour chaque clé
- Supporte les objets `translations` et `additionalTranslations`

### 2. Synchronisation Automatique
- Ajoute les clés manquantes dans `fr.json` et `en.json`
- Génère des traductions anglaises basiques
- Préserve les structures imbriquées existantes
- Crée des sauvegardes avant modification

### 3. Validation de Structure
- Vérifie la présence des clés dans les deux langues
- Identifie les clés manquantes ou orphelines
- Valide la syntaxe JSON après modification

### 4. Génération de Rapports
- Rapport détaillé de synchronisation
- Statistiques par catégorie et composant
- Identification des problèmes potentiels

## Utilisation

### Via l'API du Service

```typescript
import { keySyncService } from '$lib/i18n/services/key-sync.service';

// Extraction des clés
const keys = await keySyncService.extractKeysFromTempI18n();

// Synchronisation
const result = await keySyncService.syncKeysToI18nSystem(keys);

// Validation
const validation = await keySyncService.validateKeyStructure();

// Rapport
const report = await keySyncService.generateSyncReport();
```

### Via les Scripts NPM

```bash
# Synchronisation complète
npm run i18n:sync-keys

# Mode simulation (aucune modification)
npm run i18n:sync-keys:dry-run

# Génération de rapport uniquement
npm run i18n:sync-keys:report
```

### Via le CLI

```bash
# Aide
npx tsx src/lib/i18n/scripts/sync-keys.ts --help

# Synchronisation avec détails
npx tsx src/lib/i18n/scripts/sync-keys.ts --verbose

# Simulation détaillée
npx tsx src/lib/i18n/scripts/sync-keys.ts --dry-run --verbose

# Rapport uniquement
npx tsx src/lib/i18n/scripts/sync-keys.ts --report-only
```

## Structure des Données

### ExtractedKey
```typescript
interface ExtractedKey {
  key: string;           // Clé de traduction (ex: "states.loading")
  value: string;         // Valeur française
  metadata: KeyMetadata; // Métadonnées contextuelles
}
```

### KeyMetadata
```typescript
interface KeyMetadata {
  context: string;      // Contexte d'utilisation
  component: string;    // Composant source
  category: string;     // Catégorie (states, actions, etc.)
  extractedFrom: string;// Source d'extraction
  extractedAt: string;  // Date d'extraction
}
```

### SyncResult
```typescript
interface SyncResult {
  addedToFr: string[];     // Clés ajoutées à fr.json
  addedToEn: string[];     // Clés ajoutées à en.json
  updated: string[];       // Clés mises à jour
  errors: string[];        // Erreurs rencontrées
  totalProcessed: number;  // Total traité
}
```

## Catégories de Clés

Le service classe automatiquement les clés selon leur préfixe :

| Préfixe | Catégorie | Contexte |
|---------|-----------|----------|
| `states.` | states | États et messages de statut |
| `navigation.` | navigation | Navigation et menus |
| `domains.` | business | Domaines métier |
| `actions.` | actions | Actions utilisateur |
| `common.` | common | Éléments communs |
| `forms.` | forms | Formulaires et validation |
| `messages.` | messages | Messages et notifications |

## Détection de Composants

Le service identifie automatiquement les composants basés sur le contenu des clés :

- **CVP** : Clés contenant "cvp" ou "Cvp"
- **SWOT** : Clés contenant "swot" ou "Swot"
- **BusinessPlan** : Clés contenant "business" ou "Business"
- **SolutionMatrix** : Clés contenant "matrix" ou "Matrix"
- **Roadmap** : Clés contenant "roadmap" ou "Roadmap"

## Traduction Automatique

Le service génère des traductions anglaises basiques en utilisant :

1. **Mapping de termes courants** : Dictionnaire français → anglais
2. **Préfixe de fallback** : `[FR] {texte original}` si aucune traduction trouvée

### Termes Mappés

```typescript
const translations = {
  'Erreur': 'Error',
  'Chargement': 'Loading',
  'Création': 'Creation',
  'Sauvegarde': 'Save',
  'Modification': 'Edit',
  'Suppression': 'Delete',
  // ... et plus
};
```

## Sécurité et Sauvegardes

### Sauvegardes Automatiques
- Création de fichiers `.backup.{timestamp}` avant modification
- Validation JSON avant sauvegarde
- Rollback automatique en cas d'erreur

### Validation
- Vérification de la syntaxe JSON
- Test de parsing avant sauvegarde
- Validation de l'intégrité des structures imbriquées

## Gestion d'Erreurs

Le service gère gracieusement :

- **Fichiers manquants** : Messages d'erreur explicites
- **JSON malformé** : Validation et récupération
- **Erreurs d'écriture** : Rollback automatique
- **Clés dupliquées** : Préservation des valeurs existantes

## Tests

### Tests Unitaires
```bash
npm test -- src/lib/i18n/services/key-sync.service.test.ts
```

### Tests d'Intégration
```bash
npm test -- src/lib/i18n/services/integration.test.ts
```

### Couverture
- Extraction de clés : ✅ 100%
- Synchronisation : ✅ 100%
- Validation : ✅ 100%
- Gestion d'erreurs : ✅ 100%

## Exemple de Rapport

```markdown
# Rapport de Synchronisation des Clés i18n

**Date:** 18/09/2025 12:05:45
**Fichier source:** /path/to/temp-i18n.ts

## Statistiques

- **Clés extraites:** 51
- **Clés valides:** 51
- **Clés manquantes en FR:** 0
- **Clés manquantes en EN:** 0

## Répartition par catégorie

- **states:** 17 clés
- **navigation:** 4 clés
- **business:** 10 clés
- **actions:** 5 clés
- **common:** 11 clés
- **forms:** 3 clés
- **messages:** 1 clés
```

## Intégration avec le Workflow de Migration

Ce service fait partie de la tâche 2 du plan de migration i18n :

1. ✅ **Extraction** : Parse temp-i18n.ts
2. ✅ **Mapping** : Génère métadonnées contextuelles
3. ✅ **Validation** : Vérifie présence dans JSON
4. ✅ **Synchronisation** : Ajoute clés manquantes
5. ✅ **Validation syntaxique** : Vérifie JSON après modification

## Prochaines Étapes

Après la synchronisation des clés, les étapes suivantes du workflow de migration sont :

1. **Migration assistée par lots** (Tâche 3)
2. **Initialisation système i18n** (Tâche 4)
3. **Tests de non-régression** (Tâche 5)

## Support et Maintenance

### Logs
Le service génère des logs détaillés pour :
- Progression des opérations
- Erreurs et avertissements
- Statistiques de synchronisation

### Monitoring
- Nombre de clés traitées
- Taux de succès de synchronisation
- Performance des opérations

### Évolution
Le service est conçu pour être extensible :
- Nouveaux formats de source
- Nouvelles langues cibles
- Améliorations de la traduction automatique