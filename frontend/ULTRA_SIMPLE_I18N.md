# Système i18n Ultra-Simple

## Principe

Un système i18n ultra-simple qui respecte vos exigences :

1. ✅ **Toutes les locales éclatées en domaines** - accessibles uniquement via scripts
2. ✅ **Chargement unique au démarrage** - pas d'assembly, pas de cache, pas de lazy loading
3. ✅ **Suppression des anciens systèmes** - nettoyage complet
4. ✅ **Conservation de $_** - fonction existante dans les templates
5. ✅ **Pas de remplacement bourrin** - scripts intelligents pour détecter et ajouter
6. ✅ **Workflow de test complet** - find-hardcoded → add-missing → coverage

## Architecture

```
frontend/src/lib/i18n/
├── ultra-simple.ts          # Système principal avec toutes les traductions
├── index.ts                 # Point d'entrée avec initialisation automatique
└── scripts/
    ├── find-hardcoded.js    # Détecte les textes en dur
    ├── add-missing.js       # Ajoute les clés manquantes
    ├── coverage.js          # Vérifie la couverture
    ├── add-key.js           # Ajoute une clé manuellement
    └── migrate-to-ultra-simple.js  # Migration depuis l'ancien système
```

## Utilisation

### 1. Initialisation (une seule fois)

Dans `src/app.html` ou `+layout.svelte` :

```typescript
import '$lib/i18n'; // Initialisation automatique
```

### 2. Dans les composants Svelte

```svelte
<script>
  import { _ } from '$lib/i18n';
</script>

<h1>{$_('domains.dashboard.title')}</h1>
<p>{$_('common.messages.loading')}</p>
```

### 3. Workflow de développement

```bash
# 1. Détecter les textes en dur
npm run i18n:find-hardcoded

# 2. Ajouter automatiquement les clés manquantes
npm run i18n:add-missing

# 3. Vérifier la couverture
npm run i18n:coverage

# 4. Ajouter une clé manuellement si besoin
npm run i18n:add "domains.monDomaine.title" "Mon Titre" "My Title"
```

## Scripts Disponibles

### `npm run i18n:find-hardcoded`
- Scanne tous les fichiers `.svelte`, `.ts`, `.js`
- Détecte les textes utilisateur en français
- Ignore les logs, erreurs techniques, etc.
- Génère des clés selon les règles JSON
- Propose des traductions anglaises automatiques

### `npm run i18n:add-missing`
- Utilise les résultats de `find-hardcoded`
- Ajoute automatiquement les clés dans `ultra-simple.ts`
- Demande confirmation avant modification
- Crée des sauvegardes automatiques

### `npm run i18n:coverage`
- Vérifie la cohérence entre français et anglais
- Affiche les statistiques par domaine
- Identifie les clés manquantes dans chaque langue

### `npm run i18n:add <clé> <français> <anglais>`
- Ajoute une clé manuellement
- Valide le format de la clé
- Maintient l'ordre alphabétique
- Crée une sauvegarde avant modification

## Format des Clés

### Structure Standard
```
domains.[domaine].[section].[élément]
common.[section].[élément]
```

### Exemples
```
domains.dashboard.title
domains.cvp.messages.saveSuccess
domains.businessPlan.form.labels.name
common.actions.save
common.messages.loadError
navigation.breadcrumbs.dashboard
```

### Domaines Supportés
- `dashboard` - Tableau de bord
- `cvp` - Customer Value Propositions
- `businessPlan` - Plans d'affaires
- `packagedOfferings` - Offres packagées
- `swot` - Analyses SWOT
- `auth` - Authentification
- `common` - Éléments communs
- `navigation` - Navigation et breadcrumbs

## Migration depuis l'Ancien Système

```bash
# Exécuter la migration complète
node src/lib/i18n/scripts/migrate-to-ultra-simple.js
```

Cette migration :
1. ✅ Supprime tous les anciens fichiers modulaires
2. ✅ Nettoie les imports obsolètes
3. ✅ Remplace `t()` par `$_()` automatiquement
4. ✅ Met à jour `package.json` avec les nouveaux scripts
5. ✅ Préserve les appels `$_()` existants

## Avantages

### ✅ Simplicité
- Un seul fichier de traductions par langue
- Pas de système complexe d'assembly
- Chargement unique au démarrage

### ✅ Performance
- Pas de lazy loading = pas de latence
- Pas de cache = pas de problèmes de synchronisation
- Toutes les traductions disponibles immédiatement

### ✅ Maintenabilité
- Scripts intelligents pour détecter les problèmes
- Workflow clair : detect → add → verify
- Sauvegardes automatiques avant modification

### ✅ Compatibilité
- Garde la fonction `$_()` existante
- Pas de changement dans les templates
- Migration transparente

## Workflow de Test Complet

### Scénario : Nouveau texte en dur détecté

1. **Développeur ajoute du texte en dur**
   ```svelte
   <h1>Nouveau Module</h1>
   ```

2. **Script find-hardcoded le détecte**
   ```bash
   npm run i18n:find-hardcoded
   # ⚠️ Texte en dur détecté : "Nouveau Module"
   # 💡 Clé suggérée: domains.dashboard.general.nouveaumodule
   ```

3. **Script add-missing l'ajoute**
   ```bash
   npm run i18n:add-missing
   # 🆕 1 nouvelle clé à ajouter
   # 🔧 Voulez-vous ajouter ces clés ? (y/N) y
   # ✅ Clés ajoutées avec succès !
   ```

4. **Script coverage vérifie**
   ```bash
   npm run i18n:coverage
   # ✅ Couverture parfaite ! Toutes les clés sont présentes
   ```

5. **Développeur remplace le texte**
   ```svelte
   <h1>{$_('domains.dashboard.general.nouveaumodule')}</h1>
   ```

## Dépannage

### Erreur "Clé déjà existante"
```bash
# Utiliser update au lieu d'add
npm run i18n:add "domains.test.title" "Nouveau" "New"
# ❌ La clé 'domains.test.title' existe déjà !
```

### Fichier corrompu
- Les scripts créent des sauvegardes automatiques
- Restauration automatique en cas d'erreur
- Pas de modification manuelle des fichiers JSON

### Texte non détecté par find-hardcoded
- Vérifier que le texte contient des caractères français
- Ajouter manuellement avec `npm run i18n:add`
- Le script ignore les textes techniques volontairement

## Règles Importantes

### ❌ Interdictions
- **JAMAIS** modifier `ultra-simple.ts` manuellement
- **JAMAIS** utiliser les fonctions `t()` ou `_()` obsolètes
- **JAMAIS** créer de scripts de remplacement bourrin

### ✅ Obligations
- **TOUJOURS** utiliser les scripts pour modifier les traductions
- **TOUJOURS** vérifier avec `coverage` après modification
- **TOUJOURS** utiliser `$_()` dans les templates

Ce système garantit une gestion simple, fiable et maintenable des traductions.