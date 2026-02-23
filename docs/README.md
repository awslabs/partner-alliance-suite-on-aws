# Documentation AWS Partner Alliance Suite

## 📚 Structure de la Documentation

Cette documentation est organisée en trois sections principales, nettoyée et consolidée pour une navigation optimale.

### 🔧 Backend (CDK)
Documentation relative à l'infrastructure AWS CDK et aux services backend.

**Localisation** : `docs/cdk/` (2 fichiers)

- **cdk-overview.md** - Vue d'ensemble de l'architecture CDK et configuration `.env`
- **cdk-testing-guide.md** - Guide complet des tests backend avec Vitest

**Guides Kiro** (dans `.kiro/steering/`) :
- **cdk-coverage-priorities.md** - Priorités de coverage générées automatiquement
- **cdk-coverage-improvement-workflow.md** - Workflow d'amélioration pour Kiro
- **cdk-documentation-philosophy.md** - Philosophie de documentation
- **cdk-test-debugging-workflow.md** - Workflow de débogage des tests

### 🎨 Frontend
Documentation relative à l'application SvelteKit et aux composants UI.

**Localisation** : `docs/frontend/` (7 fichiers)

#### Type Checking (2 fichiers)
- **frontend-type-checking.md** - Guide rapide de vérification TypeScript
- **frontend-type-checking-detailed.md** - Guide détaillé avec exemples et stratégies

#### Internationalisation (i18n) (5 fichiers)
- **frontend-i18n-summary.md** - Vue d'ensemble du système i18n (point d'entrée)
- **frontend-i18n-developer-guide.md** - Guide complet pour les développeurs
- **frontend-i18n-translator-guide.md** - Guide pour les traducteurs (non-développeurs)
- **frontend-i18n-metadata-guide.md** - Guide des métadonnées et contraintes
- **frontend-i18n-tools.md** - Scripts CLI pour gérer les traductions

### 🏗️ Architecture
Documentation relative à l'architecture globale, aux APIs et aux fonctionnalités métier.

**Localisation** : `docs/architecture/` (15 fichiers)

#### Exports et Génération (3 fichiers)
- **matrix-export-user-guide.md** - Guide utilisateur export Matrix
- **matrix-pptx-implementation.md** - Implémentation technique export PPTX Matrix
- **roadmap-export-implementation.md** - Implémentation technique export Roadmap

#### Working Backwards (2 fichiers)
- **working-backwards-postit-sorting.md** - Guide du tri des post-its
- **working-backwards-postit-sorting-examples.md** - Exemples pratiques de tri

#### Déploiement (1 fichier)
- **versioned-assets-deployment.md** - Déploiement des assets versionnés

#### Sous-répertoires (8 fichiers)
- **api/** - Documentation des endpoints API (1 fichier)
- **components/** - Documentation des composants métier (1 fichier)
- **testing/** - Scénarios de tests end-to-end (1 fichier)
- **user/** - Guides utilisateur et configuration entreprise (5 fichiers)

## 🚀 Démarrage Rapide

### Pour les Développeurs Backend
1. **Setup** : Lire `cdk/cdk-overview.md` pour la configuration `.env` et l'architecture
2. **Tests** : Consulter `cdk/cdk-testing-guide.md` pour le workflow de tests et coverage
3. **Kiro** : Voir `.kiro/steering/cdk-*` pour les workflows automatisés

### Pour les Développeurs Frontend
1. **TypeScript** : Lire `frontend/frontend-type-checking.md` pour la vérification rapide
2. **i18n** : Consulter `frontend/frontend-i18n-summary.md` puis `frontend-i18n-developer-guide.md`
3. **Détails** : Voir `frontend/frontend-type-checking-detailed.md` pour les stratégies avancées

### Pour les Traducteurs
1. **Guide principal** : `frontend/frontend-i18n-translator-guide.md`
2. **Outils** : `frontend/frontend-i18n-tools.md` pour les scripts CLI
3. **Métadonnées** : `frontend/frontend-i18n-metadata-guide.md` pour les contraintes

### Pour les Architectes
1. **Exports** : Explorer `architecture/matrix-*.md` et `architecture/roadmap-*.md`
2. **API** : Consulter `architecture/api/` pour les endpoints
3. **Composants** : Lire `architecture/components/` pour l'intégration
4. **Utilisateurs** : Voir `architecture/user/` pour les guides entreprise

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
