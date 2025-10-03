# Backend CDK

## Structure du Projet

- `src/` - Code source des fonctions Lambda
- `lib/` - Stacks CDK (infrastructure)
- `test/` - Tests unitaires et d'intégration
- `scripts/` - Scripts utilitaires

## Commandes Principales

```bash
# Build et tests
npm run build
npm test

# Tests en mode développement
npm run test:watch

# Rapport HTML complet (génère + ouvre automatiquement)
npm run test:report

# Déploiement
npm run deploy

# Nettoyage
npm run clean:commit
```

## 🧪 Tests

### Workflow Simplifié
```bash
# Développement actif
npm run test:watch    # Mode watch rapide (sans coverage)

# Vérification avant commit
npm test              # Tests + coverage + erreurs visibles

# Analyse détaillée
npm run test:report   # Génère rapport HTML + ouvre automatiquement
```

### Rapports HTML
- **Coverage détaillé** par fichier avec métriques
- **Erreurs TypeScript** avec suggestions de correction
- **Tests échoués** avec stack traces complets
- **Ouverture automatique** dans le navigateur

## Scripts de Nettoyage

```bash
# Nettoyage complet avant commit
npm run clean:commit

# Nettoyage des fichiers de test
npm run test:clean

# Nettoyage de la documentation obsolète
npm run clean:docs
```

## Documentation

Pour la documentation technique complète, consultez les steering rules dans le répertoire racine :

- `tech.md` - Stack technique et architecture
- `structure.md` - Structure du projet  
- `release-preparation.md` - Procédures de release
- `pptx-export-standards.md` - Standards d'export
