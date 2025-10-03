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

## 📊 Système de Rapport de Tests

### Commandes Rapides
```bash
# Résumé rapide (score + erreurs)
npm run test:coverage

# Rapport HTML complet
npm run test:report

# Cycle complet (recommandé)
npm run test:full
```

### Affichage Terminal Simplifié
```
═══════════════════════════════════════════════════════════════
                    📊 RÉSUMÉ BACKEND
═══════════════════════════════════════════════════════════════
📊 Score Global Coverage: 49.4% 🔴
🐛 Erreurs Identifiées:   1 ❌
═══════════════════════════════════════════════════════════════
```

### Rapports HTML Persistés
- **Coverage détaillé** par fichier avec métriques
- **Erreurs de compilation** TypeScript avec localisation
- **Tests échoués** avec messages d'erreur complets
- **Sauvegarde** dans `reports/latest-test-report.html`

📚 **Documentation complète** : `docs/test-reporting-system.md`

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
