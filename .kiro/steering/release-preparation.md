# Procédure de Préparation de Release

## Vue d'Ensemble

Cette procédure garantit que le code est prêt pour une release en production en vérifiant tous les aspects critiques : compilation, tests, couverture de code et qualité TypeScript.

## Pré-requis

- Node.js et npm installés
- Dépendances installées dans `frontend/` et `cdk/`
- AWS CLI configuré (pour les tests d'intégration)
- Environnement de développement fonctionnel

## 🎯 Objectifs de Qualité

### Backend (CDK)
- ✅ **Build**: 0 erreur de compilation TypeScript
- ✅ **Tests**: 0 test en échec
- ✅ **Couverture**: 100% de couverture de code sur tous les modules critiques

### Frontend
- ✅ **TypeScript**: 0 erreur de vérification Svelte/TypeScript
- ✅ **Build**: Compilation réussie sans erreurs
- ✅ **Tests**: Tous les tests passent

## 📋 Procédure Étape par Étape

### Phase 1: Vérification Backend (CDK)

#### 1.1 Build Backend
```bash
cd cdk
npm run build
```

**Critères de Réussite:**
- ✅ Aucune erreur de compilation TypeScript
- ✅ Tous les fichiers `.ts` compilés vers `dist/`
- ✅ Aucun warning critique

**Actions en cas d'échec:**
- Corriger les erreurs TypeScript une par une
- Vérifier les imports et exports
- Relancer `npm run build` jusqu'à succès complet

#### 1.2 Tests Backend
```bash
cd cdk
npm run test
```

**Critères de Réussite:**
- ✅ Tous les tests passent (0 failed)
- ✅ Aucun test skippé sans justification
- ✅ Aucune erreur d'exécution

**Actions en cas d'échec:**
- Identifier les tests en échec
- Corriger le code ou les tests selon le cas
- Relancer `npm run test` jusqu'à 100% de réussite

#### 1.3 Couverture de Code Backend
```bash
cd cdk
npm run test:coverage
```

**Critères de Réussite:**
- ✅ Couverture globale ≥ 90%
- ✅ Couverture des services critiques = 100%
- ✅ Aucune fonction critique non testée

**Services Critiques (100% requis):**
- Services de génération de narratives
- Services d'export PPTX
- Services de stockage DynamoDB
- Services d'authentification

**Actions en cas d'échec:**
- Ajouter des tests pour les fonctions non couvertes
- Prioriser les services critiques
- Relancer jusqu'à atteindre les objectifs

### Phase 2: Vérification Frontend

#### 2.1 Vérification TypeScript Frontend
```bash
cd frontend
npm run check
```

**Critères de Réussite:**
- ✅ 0 erreur TypeScript/Svelte
- ✅ Tous les types correctement définis
- ✅ Aucun `@ts-ignore` non justifié

**Actions en cas d'échec:**
- Utiliser `npm run check:filter -- [path]` pour cibler les erreurs
- Corriger les erreurs par batch de 5-10
- Vérifier les imports et exports de types
- Relancer `npm run check` jusqu'à 0 erreur

#### 2.2 Build Frontend
```bash
cd frontend
npm run build
```

**Critères de Réussite:**
- ✅ Build réussi sans erreurs
- ✅ Fichiers générés dans `build/`
- ✅ Aucun warning critique de Vite/SvelteKit

**Actions en cas d'échec:**
- Vérifier les erreurs de build Vite
- Corriger les problèmes d'imports/exports
- Vérifier la configuration SvelteKit
- Relancer jusqu'à build réussi

#### 2.3 Tests Frontend
```bash
cd frontend
npm run test
```

**Critères de Réussite:**
- ✅ Tous les tests Vitest passent
- ✅ Aucune erreur d'exécution
- ✅ Tests des composants critiques validés

**Actions en cas d'échec:**
- Identifier les tests en échec
- Corriger les mocks et les assertions
- Vérifier les imports de composants
- Relancer jusqu'à 100% de réussite

## 🔍 Vérifications Supplémentaires

### Qualité du Code
```bash
# Vérifier les console.log oubliés
npm run console:check

# Nettoyer si nécessaire
npm run console:clean
```

### Traductions
```bash
cd frontend
# Vérifier la couverture des traductions
npm run i18n:coverage

# Détecter les clés manquantes
npm run i18n:find-missing

# Détecter les textes en dur
npm run i18n:find-hardcoded
```

### Sécurité et Dépendances
```bash
# Audit de sécurité
npm audit

# Vérifier les dépendances obsolètes
npm outdated
```

## 📊 Rapport de Release

### Template de Rapport
```markdown
# Rapport de Release - [Date] - [Version]

## ✅ Backend (CDK)
- [ ] Build: ✅ 0 erreur
- [ ] Tests: ✅ X/X tests passés
- [ ] Couverture: ✅ X% globale

## ✅ Frontend
- [ ] TypeScript: ✅ 0 erreur
- [ ] Build: ✅ Réussi
- [ ] Tests: ✅ X/X tests passés

## ✅ Qualité
- [ ] Console logs: ✅ Nettoyés
- [ ] Traductions: ✅ Complètes
- [ ] Sécurité: ✅ Aucune vulnérabilité critique

## 📝 Notes
- [Ajouts/modifications importantes]
- [Points d'attention pour le déploiement]
- [Tests manuels recommandés]
```

## 🚨 Procédure d'Urgence

### En cas d'échec critique
1. **Stopper la release** immédiatement
2. **Documenter** le problème rencontré
3. **Créer une issue** avec les détails
4. **Planifier** la correction
5. **Relancer** la procédure complète après correction

### Rollback si nécessaire
1. **Identifier** la dernière version stable
2. **Revenir** au commit stable
3. **Relancer** la procédure de vérification
4. **Documenter** les raisons du rollback

## 🔄 Amélioration Continue

### Après chaque release
- **Analyser** les points de friction rencontrés
- **Améliorer** la procédure si nécessaire
- **Mettre à jour** ce document
- **Former** l'équipe sur les changements

### Métriques à suivre
- **Temps** de préparation de release
- **Nombre d'itérations** nécessaires
- **Types d'erreurs** les plus fréquents
- **Taux de réussite** au premier passage

## 📚 Ressources

### Documentation Technique
- [Tech Stack Guide](./tech.md)
- [Frontend Debugging Guide](./frontend-debugging.md)
- [PPTX Export Standards](./pptx-export-standards.md)

### Scripts Utiles
- `npm run console:check` - Vérification des console.log
- `npm run check:filter -- [path]` - Vérification TypeScript ciblée
- `npm run i18n:coverage` - Couverture des traductions

---

**Note**: Cette procédure doit être exécutée intégralement avant chaque release. Aucune exception n'est autorisée pour garantir la qualité en production.

**Dernière mise à jour**: 2025-10-02
**Version du document**: 1.0