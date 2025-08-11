# Documentation Frontend - AWS Churros Machine

## Vue d'ensemble

Cette documentation couvre les composants, services et fonctionnalités du frontend de l'application AWS Churros Machine.

## Structure de la documentation

### 📁 Components

- **[Business Plan](./components/business-plan.md)** - Gestion des business plans et analyse SWOT
- **[Narrative](./components/narrative.md)** - Composants de gestion de contenu narratif
- **[Roadmap](./components/roadmap.md)** - Composants de feuilles de route et planification

## Architecture Frontend

### Technologies utilisées

- **Framework** : SvelteKit
- **Language** : TypeScript
- **Styling** : CSS + Tailwind CSS
- **Tests** : Vitest + Testing Library
- **Build** : Vite

### Structure du projet

```
frontend/src/
├── lib/
│   ├── components/     # Composants réutilisables
│   ├── services/       # Services et logique métier
│   ├── stores/         # Gestion d'état Svelte
│   ├── types/          # Définitions TypeScript
│   └── utils/          # Utilitaires et helpers
├── routes/             # Pages et routing SvelteKit
└── test/               # Configuration de tests
```

## Guides de développement

### Conventions de code

- **Composants** : PascalCase (ex: `BusinessPlanHeader.svelte`)
- **Services** : kebab-case avec suffix `.service.ts`
- **Types** : PascalCase avec suffix `.types.ts`
- **Tests** : même nom que le fichier testé avec suffix `.test.ts`

### Standards de qualité

- ✅ **Tests unitaires** : Couverture complète
- ✅ **Type checking** : 0 erreur TypeScript
- ✅ **Linting** : Configuration ESLint stricte
- ✅ **Formatting** : Prettier pour la cohérence

### Workflow de développement

1. **Développement** : `npm run dev`
2. **Tests** : `npm run test`
3. **Type checking** : `npm run check`
4. **Build** : `npm run build`
5. **Preview** : `npm run preview`

## Composants principaux

### Business Plan & SWOT
- Gestion complète des business plans
- Analyse SWOT interactive
- Export PowerPoint
- Indicateurs de completion

### Navigation
- Routing contextuel
- Breadcrumbs dynamiques
- Navigation par onglets
- Gestion des retours

### UI Components
- Système de design cohérent
- Composants accessibles
- Responsive design
- Dark/Light mode

## Services

### API Services
- Client HTTP centralisé
- Gestion d'erreurs unifiée
- Types de réponse standardisés
- Retry automatique

### Business Logic
- Services métier découplés
- Validation côté client
- Cache intelligent
- Optimisations de performance

## Tests

### Stratégie de test
- **Tests unitaires** : Services et utilitaires
- **Tests d'intégration** : Flux utilisateur complets
- **Tests de composants** : Logique UI critique

### Couverture actuelle
- Tests complets sur la logique métier
- Fichiers de test co-localisés avec le code
- Couverture des cas d'erreur

## Déploiement

### Environnements
- **Development** : Local avec hot reload
- **Staging** : Environnement de test
- **Production** : Déploiement AWS

### Configuration
- Variables d'environnement
- Configuration AWS
- Paramètres de build

## Maintenance

### Monitoring
- Logs d'erreurs centralisés
- Métriques de performance
- Alertes automatiques

### Mises à jour
- Dépendances régulièrement mises à jour
- Tests de régression automatiques
- Documentation maintenue à jour

## Support

Pour toute question ou problème :

1. **Documentation** : Consultez cette documentation
2. **Tests** : Vérifiez les tests unitaires pour des exemples
3. **Code** : Le code est auto-documenté avec des commentaires
4. **Issues** : Créez une issue pour les bugs ou améliorations

---

*Cette documentation est maintenue à jour avec chaque release.*