# Règles de Gestion des Traductions i18n

## ❌ INTERDIT ABSOLU - Modification Directe des Fichiers JSON de Traduction

### Règle Fondamentale
**JAMAIS modifier directement les fichiers JSON de traduction** (`frontend/src/lib/i18n/locales/*.json`)

### Historique des Problèmes
- **Corruption systématique** : Chaque modification manuelle a causé des erreurs JSON
- **Perte de données** : Fichiers de 1800+ lignes réduits à 100 lignes par erreur
- **Encodage UTF-8 corrompu** : Caractères français transformés en caractères corrompus
- **Sections dupliquées** : Structure JSON cassée par manipulation manuelle

### ❌ Actions Interdites
- Éditer directement `fr.json`, `en.json` ou tout autre fichier de locale
- Utiliser PowerShell ou shell pour manipuler ces fichiers
- Copier/coller du contenu JSON manuellement
- Utiliser `strReplace` sur les fichiers de traduction
- Créer des scripts temporaires pour "réparer" les fichiers

## ✅ OBLIGATOIRE - Utilisation des Scripts Dédiés

### Scripts à Utiliser
```bash
# Ajouter une traduction
npm run i18n:add domains.customerReferences.card.newField "Nouveau champ" "New field"

# Modifier une traduction
npm run i18n:update domains.customerReferences.card.title "Nouveau titre" "New title"

# Supprimer une traduction
npm run i18n:remove domains.customerReferences.card.oldField

# Voir la couverture
npm run i18n:coverage

# Lister les clés
npm run i18n:list customerReferences
```

### Avantages Garantis
- ✅ **Encodage UTF-8 préservé** automatiquement
- ✅ **Structure JSON valide** garantie
- ✅ **Cohérence entre langues** maintenue
- ✅ **Sauvegarde automatique** avant modification
- ✅ **Validation immédiate** après chaque opération

## 🚨 En Cas d'Urgence

### Si un fichier JSON est cassé
1. **STOP** - Ne pas essayer de réparer manuellement
2. **Utiliser les backups** automatiques créés par les scripts
3. **Restaurer** depuis le backup le plus récent
4. **Identifier** la cause du problème
5. **Utiliser les scripts** pour refaire l'opération correctement

### Si les scripts n'existent pas encore
1. **Créer d'abord les scripts** selon la spec i18n-translation-management
2. **Tester** les scripts sur des copies des fichiers
3. **Valider** que les scripts fonctionnent correctement
4. **Puis** utiliser les scripts pour les modifications

## 📋 Workflow de Développement

### Pour Ajouter une Nouvelle Traduction
1. Identifier le domaine concerné (customerReferences, businessPlans, etc.)
2. Utiliser `npm run i18n:add` avec le chemin complet
3. Vérifier avec `npm run i18n:coverage` que toutes les langues sont cohérentes
4. Tester l'affichage dans l'application

### Pour Modifier une Traduction Existante
1. Utiliser `npm run i18n:update` avec la nouvelle valeur
2. Vérifier que le changement est appliqué dans toutes les langues
3. Tester l'affichage dans l'application

### Pour Supprimer une Traduction Obsolète
1. Vérifier que la clé n'est plus utilisée dans le code
2. Utiliser `npm run i18n:remove` pour supprimer de toutes les langues
3. Vérifier avec `npm run i18n:coverage` que la suppression est complète

## 🎯 Objectif
**Zéro erreur de manipulation des traductions** grâce à l'utilisation exclusive des scripts dédiés.

Cette approche garantit :
- Pas de corruption de fichiers
- Pas de perte de données
- Pas de problèmes d'encodage
- Cohérence parfaite entre les langues
- Maintenance simplifiée

## 📚 Documentation Complète

Pour une documentation détaillée incluant tous les exemples d'utilisation, les conventions de nommage et les utilitaires pour développeurs, consultez :

**[Guide Complet de Gestion des Traductions i18n](./i18n-translation-management-guide.md)**

Ce guide comprend :
- ✅ **Commandes CLI détaillées** avec exemples concrets
- ✅ **Conventions de nommage** et bonnes pratiques
- ✅ **Documentation des utilitaires** TypeScript
- ✅ **Workflows recommandés** pour différents contextes
- ✅ **Checklist pour nouveaux développeurs**
- ✅ **FAQ et dépannage** des problèmes courants

## 🚀 Commandes CLI Essentielles

### Commandes de Base
```bash
# Ajouter une traduction
npm run i18n:add domains.customerReferences.card.newField "Nouveau champ" "New field"

# Modifier une traduction
npm run i18n:update domains.customerReferences.card.title "Nouveau titre" "New title"

# Supprimer une traduction
npm run i18n:remove domains.customerReferences.card.oldField

# Voir la couverture
npm run i18n:coverage [--lang=fr] [--domain=customerReferences]

# Lister les clés
npm run i18n:list [domaine]
```

### Commandes Avancées
```bash
# Détecter les clés manquantes dans le code
npm run i18n:find-missing

# Détecter les textes en dur à traduire
npm run i18n:find-hardcoded

# Migrer vers l'architecture modulaire
npm run i18n:migrate

# Convertir les clés françaises en anglais
npm run i18n:migrate --keys-to-english
```

## 🔗 Ressources Liées

- **[Spécification technique complète](./../specs/i18n-translation-management/)** - Architecture et implémentation
- **[Guide complet d'utilisation](./i18n-translation-management-guide.md)** - Documentation détaillée
- **[Structure du projet](./structure.md)** - Organisation générale des fichiers