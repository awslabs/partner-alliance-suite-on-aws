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

# Déploiement
npm run deploy

# Nettoyage
npm run clean:commit
```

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
