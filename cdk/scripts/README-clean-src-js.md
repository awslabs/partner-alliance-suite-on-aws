# Script de Nettoyage des Fichiers JavaScript Parasites

## Vue d'ensemble

Le script `clean-src-js.js` supprime automatiquement tous les fichiers JavaScript compilés qui peuvent apparaître accidentellement dans le répertoire `src/`.

## Problème Résolu

### Symptômes
- Fichiers `.js`, `.d.ts`, `.js.map` présents dans `src/`
- Erreurs de compilation ou de déploiement
- Confusion entre code source et code compilé

### Cause
- Compilation TypeScript accidentelle dans le mauvais répertoire
- Configuration TypeScript temporairement incorrecte
- Utilisation d'outils de développement qui compilent automatiquement

## Utilisation

### Commande Simple
```bash
npm run clean-src-js
```

### Exemples de Sortie

#### Répertoire Propre
```
🧹 Nettoyage des fichiers JavaScript dans src/...
✅ Aucun fichier à nettoyer - src/ est déjà propre !

📊 État final du répertoire src/:
   .ts: 48 fichiers

🎉 Parfait ! src/ ne contient que des fichiers TypeScript
```

#### Nettoyage Nécessaire
```
🧹 Nettoyage des fichiers JavaScript dans src/...
📁 Suppression de 15 fichiers src/**/*.js:
   ✅ src/domains/narratives/handler.js
   ✅ src/domains/cvp/services/cvp.service.js
   [...]

📁 Suppression de 12 fichiers src/**/*.d.ts:
   ✅ src/shared/types/index.d.ts
   [...]

📁 Suppression de 8 fichiers src/**/*.js.map:
   ✅ src/domains/narratives/handler.js.map
   [...]

✅ Nettoyage terminé - 35 fichiers supprimés

📊 État final du répertoire src/:
   .ts: 48 fichiers

🎉 Parfait ! src/ ne contient que des fichiers TypeScript
```

## Fonctionnalités

### ✅ Détection Automatique
- Scanne récursivement tout le répertoire `src/`
- Identifie tous les types de fichiers compilés
- Compte et liste les fichiers trouvés

### ✅ Suppression Sécurisée
- Supprime uniquement les fichiers de compilation connus
- Préserve tous les fichiers source TypeScript
- Gestion d'erreurs robuste

### ✅ Rapport Détaillé
- Liste tous les fichiers supprimés
- Affiche l'état final du répertoire
- Confirme la propreté du répertoire

### ✅ Prévention
- Éduque sur les bonnes pratiques
- Rappelle les règles de compilation
- Évite les futurs problèmes

## Architecture de Prévention

### Configuration TypeScript
```json
// tsconfig.json - Exclut src/ de la compilation principale
{
  "exclude": ["src/**/*"]
}
```

### Configuration Git
```gitignore
# .gitignore - Empêche le commit de JS dans src/
src/**/*.js
src/**/*.js.map
src/**/*.d.ts
```

### Workflow de Build
```bash
# ✅ CORRECT - Compilation Lambda séparée
npm run build:lambda  # Compile vers dist/src/

# ❌ INCORRECT - Éviter la compilation directe
tsc src/**/*.ts       # Génère des JS dans src/
```

## Intégration CI/CD

### Vérification Automatique
```bash
# Dans les scripts de CI/CD
npm run clean-src-js
if [ $? -ne 0 ]; then
  echo "❌ Fichiers JavaScript détectés dans src/"
  exit 1
fi
```

### Hook Pre-commit
```bash
# .git/hooks/pre-commit
#!/bin/bash
cd cdk
npm run clean-src-js
```

## Maintenance

### Mise à jour du Script
Le script est conçu pour être facilement extensible :

```javascript
// Ajouter de nouveaux types de fichiers à nettoyer
const patterns = [
  'src/**/*.js',
  'src/**/*.d.ts', 
  'src/**/*.js.map',
  'src/**/*.tsbuildinfo'  // Nouveau type
];
```

### Monitoring
- Surveiller la fréquence d'utilisation du script
- Identifier les causes récurrentes de pollution
- Améliorer la prévention selon les patterns observés

## Dépannage

### Script ne Trouve Pas de Fichiers
```bash
# Vérifier manuellement
ls -la src/**/*.js 2>/dev/null || echo "Aucun fichier JS trouvé"
```

### Erreurs de Permission
```bash
# Vérifier les permissions
chmod +x scripts/clean-src-js.js
```

### Fichiers Récalcitrants
```bash
# Forcer la suppression (avec précaution)
find src -name "*.js" -type f -delete
find src -name "*.d.ts" -type f -delete
find src -name "*.js.map" -type f -delete
```

Ce script garantit un environnement de développement propre et évite les conflits entre code source et code compilé.