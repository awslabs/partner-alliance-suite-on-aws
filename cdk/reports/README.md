# Rapports de Tests Backend

Ce répertoire contient les rapports HTML générés automatiquement pour les tests backend.

## Fichiers Générés

- `latest-test-report.html` - Dernier rapport généré (toujours à jour)
- `test-report-YYYY-MM-DDTHH-MM-SS.html` - Rapports horodatés

## Génération des Rapports

```bash
# Générer un rapport complet HTML
npm run test:report

# Afficher uniquement le résumé dans le terminal
npm run test:coverage
```

## Contenu des Rapports

### Rapport HTML Complet
- **Coverage détaillé** par fichier avec métriques (statements, functions, branches, lines)
- **Erreurs de compilation TypeScript** avec localisation précise
- **Tests échoués** avec messages d'erreur complets
- **Score global** et visualisations graphiques

### Résumé Terminal
- **Score global de coverage** (pourcentage)
- **Nombre total d'erreurs** identifiées
- **Conseils** selon l'état du projet

## Utilisation

1. **Développement quotidien** : `npm run test:coverage` pour un aperçu rapide
2. **Analyse approfondie** : `npm run test:report` pour générer le rapport HTML complet
3. **CI/CD** : Utiliser `npm run test:report` pour archiver les rapports

## Seuils de Qualité

- **Coverage excellent** : ≥ 90% ✅
- **Coverage bon** : ≥ 80% 🟢  
- **Coverage acceptable** : ≥ 70% 🟡
- **Coverage insuffisant** : < 70% 🔴

## Intégration Continue

Les rapports HTML peuvent être archivés dans votre système CI/CD pour suivre l'évolution de la qualité du code dans le temps.