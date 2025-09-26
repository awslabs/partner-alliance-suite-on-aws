# Scripts i18n Simplifiés

## Vue d'Ensemble

Ces scripts permettent de gérer les traductions dans les fichiers TypeScript `fr.ts` et `en.ts`.

## Scripts Disponibles

### add-key.ts
Ajoute une nouvelle clé de traduction dans les deux langues.

**Usage :**
```bash
npm run i18n:add domains.section.key "Français" "English"
```

**Exemple :**
```bash
npm run i18n:add domains.test.title "Titre de test" "Test title"
```

### update-key.ts
Modifie une clé de traduction existante dans les deux langues.

**Usage :**
```bash
npm run i18n:update domains.section.key "Nouveau français" "New English"
```

**Exemple :**
```bash
npm run i18n:update domains.test.title "Nouveau titre" "New title"
```

### remove-key.ts
Supprime une clé de traduction des deux langues.

**Usage :**
```bash
npm run i18n:remove domains.section.key
```

**Exemple :**
```bash
npm run i18n:remove domains.test.title
```

### coverage.ts
Affiche un rapport de couverture des traductions entre les deux langues.

**Usage :**
```bash
npm run i18n:coverage
```

## Règles Importantes

### ❌ INTERDIT
- Modification directe des fichiers `fr.ts` et `en.ts`
- Utilisation d'éditeurs de texte pour modifier les traductions
- Copier/coller de traductions manuellement

### ✅ OBLIGATOIRE
- Utiliser uniquement ces scripts CLI
- Respecter le format des clés : `domains.section.element`
- Tester après chaque modification

## Conventions de Nommage

### Format des Clés
```
domains.[domaine].[section].[élément]
```

### Exemples Valides
- `domains.customerReferences.card.title`
- `domains.businessPlans.form.labels.name`
- `common.actions.save`
- `navigation.breadcrumbs.home`

### Exemples Invalides
- `title` (trop générique)
- `domains..test` (double point)
- `domains.test.` (point final)
- `123.test` (commence par un chiffre)

## Workflow Recommandé

1. **Avant d'ajouter une clé :**
   ```bash
   npm run i18n:coverage  # Vérifier l'état actuel
   ```

2. **Ajouter une nouvelle clé :**
   ```bash
   npm run i18n:add domains.monDomaine.title "Mon Titre" "My Title"
   ```

3. **Vérifier après ajout :**
   ```bash
   npm run i18n:coverage  # Confirmer que la clé est bien ajoutée
   ```

4. **Tester dans l'application :**
   - Vérifier l'affichage en français
   - Vérifier l'affichage en anglais

## Dépannage

### Erreur "Clé déjà existante"
Utilisez `npm run i18n:update` au lieu de `npm run i18n:add`.

### Erreur "Format de clé invalide"
Vérifiez que votre clé respecte le format `domains.section.element`.

### Erreur "Fichier non trouvé"
Assurez-vous que les fichiers `fr.ts` et `en.ts` existent dans le dossier parent.

### Clé non trouvée lors de la suppression
La clé n'existe peut-être pas ou a déjà été supprimée. Utilisez `npm run i18n:coverage` pour vérifier.

## Architecture Technique

Ces scripts manipulent directement les fichiers TypeScript en utilisant des expressions régulières pour :
- Détecter les clés existantes
- Insérer de nouvelles clés
- Modifier les valeurs existantes
- Supprimer les clés obsolètes

Cette approche simple garantit :
- **Performance** : Pas de parsing JSON complexe
- **Fiabilité** : Manipulation directe des fichiers
- **Simplicité** : Code facile à comprendre et maintenir