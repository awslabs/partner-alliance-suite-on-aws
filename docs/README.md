# Documentation AWS Partner Alliance Suite

## 📚 Structure de la Documentation

Cette documentation est organisée en trois sections principales :

### 🔧 Backend (CDK)
Documentation relative à l'infrastructure AWS CDK et aux services backend.

**Localisation** : `docs/cdk/`

- **cdk-overview.md** - Vue d'ensemble de l'architecture CDK
- **cdk-testing-guide.md** - Guide complet des tests backend
- **cdk-coverage-workflow.md** - Workflow de couverture de code
- **cdk-test-coverage-improvements.md** - Améliorations de la couverture
- **cdk-cvp-cleanup-summary.md** - Résumé du nettoyage CVP
- **cdk-cvp-test-improvements.md** - Améliorations des tests CVP

### 🎨 Frontend
Documentation relative à l'application SvelteKit et aux composants UI.

**Localisation** : `docs/frontend/`

#### Type Checking
- **frontend-type-checking.md** - Guide rapide de vérification TypeScript
- **frontend-type-checking-detailed.md** - Guide détaillé du type checking

#### Internationalisation (i18n)
- **frontend-i18n-developer-guide.md** - Guide développeur i18n
- **frontend-i18n-translator-guide.md** - Guide traducteur
- **frontend-i18n-metadata-guide.md** - Guide des métadonnées
- **frontend-i18n-migration-guide.md** - Guide de migration
- **frontend-i18n-tools.md** - Outils i18n disponibles
- **frontend-i18n-summary.md** - Résumé du système i18n

#### Autres
- **frontend-session-sharing-fix.md** - Correction du partage de session
- **frontend-testing-verification.md** - Tests et vérification frontend

### 🏗️ Architecture
Documentation relative à l'architecture globale, aux APIs et aux fonctionnalités métier.

**Localisation** : `docs/architecture/`

#### Exports et Génération
- **matrix-export-user-guide.md** - Guide utilisateur export Matrix
- **matrix-pptx-implementation.md** - Implémentation export PPTX Matrix
- **roadmap-export-implementation.md** - Implémentation export Roadmap

#### Working Backwards
- **working-backwards-postit-sorting.md** - Tri des post-its Working Backwards
- **working-backwards-postit-sorting-examples.md** - Exemples de tri

#### Déploiement
- **versioned-assets-deployment.md** - Déploiement des assets versionnés

#### Sous-répertoires
- **api/** - Documentation des endpoints API
- **components/** - Documentation des composants métier
- **testing/** - Scénarios de tests end-to-end
- **user/** - Guides utilisateur et configuration

## 🚀 Démarrage Rapide

### Pour les Développeurs Backend
1. Lire `cdk/cdk-overview.md` pour comprendre l'architecture
2. Consulter `cdk/cdk-testing-guide.md` pour les tests
3. Suivre `cdk/cdk-coverage-workflow.md` pour la couverture

### Pour les Développeurs Frontend
1. Lire `frontend/frontend-type-checking.md` pour le TypeScript
2. Consulter `frontend/frontend-i18n-developer-guide.md` pour l'i18n
3. Suivre `frontend/frontend-testing-verification.md` pour les tests

### Pour les Architectes
1. Explorer `architecture/` pour les implémentations métier
2. Consulter `architecture/api/` pour les endpoints
3. Lire `architecture/components/` pour les composants

## 📝 Conventions

### Préfixes de Fichiers
- **cdk-*** : Documentation backend/infrastructure
- **frontend-*** : Documentation frontend/UI
- Pas de préfixe : Documentation architecture/métier

### Organisation
- Documentation technique par package (cdk/, frontend/)
- Documentation fonctionnelle dans architecture/
- Guides utilisateur dans architecture/user/

## 🔗 Ressources Externes

- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [SvelteKit Documentation](https://kit.svelte.dev/)
- [Vitest Documentation](https://vitest.dev/)
- [DaisyUI Components](https://daisyui.com/)

## 📞 Support

Pour toute question sur la documentation :
1. Consulter le README.md à la racine du projet
2. Vérifier les guides spécifiques dans chaque section
3. Contacter l'équipe de développement
