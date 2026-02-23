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

#### 1.2 Rapport de Tests Backend Complet
```bash
cd cdk
npm run test
```

**Le rapport généré fournit :**
- 📊 **Statistiques globales** : Nombre total de tests, succès, échecs
- 🎯 **Couverture détaillée** : Par fichier, fonction et ligne
- 🔍 **Analyse des échecs** : Tests en échec avec détails des erreurs
- 📈 **Métriques de qualité** : Pourcentages de couverture par domaine
- 🚨 **Points d'attention** : Fichiers sous-couverts ou problématiques

**Critères de Réussite (basés sur le rapport) :**
- ✅ **Tests** : 0 test en échec (Success Rate = 100%)
- ✅ **Couverture globale** : ≥ 90% (affiché dans le rapport)
- ✅ **Services critiques** : 100% de couverture (détaillé par domaine)
- ✅ **Aucun fichier** dans la section "Fichiers sous-couverts"

**Services Critiques (100% requis) :**
- Services de génération de narratives (`domains/narratives/`)
- Services d'export PPTX (`domains/*/services/*pptx*`)
- Services de stockage DynamoDB (`shared/infrastructure/`)
- Services d'authentification (`shared/auth/`)

**Actions en cas d'échec (guidées par le rapport) :**

1. **Tests en échec** :
   - Consulter la section "Tests en échec" du rapport
   - Identifier les erreurs spécifiques listées
   - Corriger les tests ou le code selon les détails fournis
   - Relancer `npm run test` pour vérifier les corrections

2. **Couverture insuffisante** :
   - Consulter la section "Couverture par fichier" 
   - Identifier les fichiers avec couverture < 90%
   - Prioriser les services critiques listés dans "Fichiers sous-couverts"
   - Ajouter des tests pour les fonctions non couvertes
   - Utiliser `npm run test:basic` pour tests rapides pendant le développement

3. **Analyse des métriques** :
   - Vérifier que tous les domaines atteignent les seuils requis
   - S'assurer qu'aucun service critique n'apparaît sous-couvert
   - Valider que le taux de succès global est de 100%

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

### Template de Rapport (Basé sur le Rapport de Tests Automatique)
```markdown
# Rapport de Release - [Date] - [Version]

## ✅ Backend (CDK)
- [ ] Build: ✅ 0 erreur de compilation
- [ ] Tests: ✅ [X/X] tests passés (Success Rate: 100%)
- [ ] Couverture globale: ✅ [X]% (≥ 90% requis)
- [ ] Services critiques: ✅ 100% de couverture
- [ ] Fichiers sous-couverts: ✅ Aucun fichier critique

### 📋 Détails du Rapport de Tests
**Statistiques extraites du rapport automatique :**
- Total des tests : [X]
- Tests réussis : [X] 
- Tests échoués : [0]
- Couverture des statements : [X]%
- Couverture des branches : [X]%
- Couverture des fonctions : [X]%
- Couverture des lignes : [X]%

**Domaines validés :**
- [ ] Narratives : [X]% de couverture
- [ ] Business Plans : [X]% de couverture  
- [ ] SWOT Analysis : [X]% de couverture
- [ ] Solution Matrix : [X]% de couverture
- [ ] Infrastructure partagée : [X]% de couverture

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
- [Fichiers nécessitant attention selon le rapport]
```

### Utilisation du Rapport Automatique

**Extraction des Métriques :**
1. Lancer `npm run test` dans le répertoire `cdk/`
2. Copier les statistiques du rapport généré
3. Vérifier que tous les critères sont respectés
4. Documenter les éventuels points d'attention

**Validation des Seuils :**
- **Couverture globale** : Doit être ≥ 90%
- **Services critiques** : Doivent tous être à 100%
- **Tests en échec** : Doit être 0
- **Fichiers sous-couverts** : Aucun fichier critique autorisé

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
- `npm run test` - Rapport complet de tests avec couverture (CDK)
- `npm run test:watch` - Tests Vitest en mode watch pour développement (CDK)
- `npm run console:check` - Vérification des console.log
- `npm run check:filter -- [path]` - Vérification TypeScript ciblée
- `npm run i18n:coverage` - Couverture des traductions

---

**Note**: Cette procédure doit être exécutée intégralement avant chaque release. Aucune exception n'est autorisée pour garantir la qualité en production.

**Dernière mise à jour**: 2025-10-03
**Version du document**: 2.0 - Intégration du rapport de tests automatique