# Architecture de Build CDK

## Vue d'ensemble

Le projet utilise une architecture de build centralisée qui compile à la fois les stacks CDK et les fonctions Lambda dans un répertoire de sortie unifié.

## Structure de Build

```
cdk/
├── src/                           # Code source TypeScript
│   ├── domains/                   # Fonctions Lambda par domaine
│   └── shared/                    # Code partagé
├── lib/                           # Stacks CDK
├── dist/                          # 🎯 Sortie de compilation centralisée
│   ├── lib/                       # Stacks CDK compilées
│   ├── src/                       # Fonctions Lambda compilées et bundlées
│   └── [autres dossiers CDK]/     # Autres fichiers CDK compilés
└── scripts/                       # Scripts de build et utilitaires
```

## Processus de Build

### 1. Build Lambda (esbuild)
```bash
npm run build:lambda
```

**Fonctionnalités :**
- ✅ **Bundling** : Toutes les dépendances incluses (sauf AWS SDK v3)
- ✅ **Minification** : Désactivée pour faciliter le debug
- ✅ **Tree-shaking** : Suppression du code inutilisé
- ✅ **Source maps** : Désactivées pour réduire la taille
- ✅ **Target Node.js 18** : Compatible avec l'environnement Lambda

**Sortie :** `dist/src/domains/*/handler.js`

### 2. Build CDK (TypeScript)
```bash
npm run build:cdk
```

**Fonctionnalités :**
- ✅ **Compilation TypeScript** : Code CDK vers JavaScript
- ✅ **Génération de types** : Fichiers `.d.ts` pour l'IntelliSense
- ✅ **Vérification de types** : Validation stricte TypeScript

**Sortie :** `dist/lib/`, `dist/bin/`, etc.

### 3. Build Complet
```bash
npm run build
```

Exécute séquentiellement :
1. `build:lambda` - Compile les fonctions Lambda
2. `build:cdk` - Compile les stacks CDK

## Configuration TypeScript

### Configuration Principale (`tsconfig.json`)
```json
{
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./",
    "target": "ES2020",
    "module": "commonjs"
  },
  "exclude": [
    "src/**/*"  // Exclut les Lambda (compilées séparément)
  ]
}
```

### Configuration Lambda (`tsconfig.lambda.json`)
```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "outDir": "./dist/src",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
```

## Gestion des Dépendances

### Dépendances Unifiées
Toutes les dépendances (CDK + Lambda) sont dans le `package.json` racine :

```json
{
  "dependencies": {
    // CDK
    "aws-cdk-lib": "^2.211.0",
    "constructs": "^10.0.0",
    
    // Lambda Runtime
    "@aws-sdk/client-dynamodb": "^3.363.0",
    "jszip": "^3.10.1",
    "pptxgenjs": "^4.0.1",
    "uuid": "^9.0.1"
  }
}
```

### Bundling Lambda
- **Incluses** : Toutes les dépendances npm (jszip, pptxgenjs, uuid, etc.)
- **Exclues** : AWS SDK v3 (disponible dans l'environnement Lambda)
- **Résultat** : Fichiers autonomes prêts pour le déploiement

## Avantages de cette Architecture

### ✅ Centralisation
- **Un seul `node_modules`** : Pas de duplication des dépendances
- **Configuration unifiée** : Gestion simplifiée des versions
- **Build cohérent** : Même environnement pour CDK et Lambda

### ✅ Performance
- **esbuild** : Compilation Lambda ultra-rapide (~80ms)
- **Tree-shaking** : Suppression du code inutilisé
- **Bundling optimisé** : Fichiers Lambda autonomes

### ✅ Maintenance
- **Dépendances centralisées** : Mise à jour simplifiée
- **Configuration TypeScript cohérente** : Même règles partout
- **Scripts de build standardisés** : Workflow prévisible

## Commandes de Développement

### Build et Watch
```bash
# Build complet
npm run build

# Build avec surveillance (CDK seulement)
npm run watch

# Build Lambda uniquement
npm run build:lambda

# Build CDK uniquement
npm run build:cdk
```

### Nettoyage
```bash
# Nettoyer les fichiers JS parasites dans src/
npm run clean-src-js

# Nettoyage complet (dist + cdk.out)
npm run clean
```

**Script de Nettoyage `clean-src-js`** :
- ✅ **Détection automatique** : Trouve tous les fichiers `.js`, `.d.ts`, `.js.map` dans `src/`
- ✅ **Suppression sécurisée** : Supprime uniquement les fichiers de compilation
- ✅ **Rapport détaillé** : Affiche les fichiers supprimés et l'état final
- ✅ **Prévention** : Évite les conflits de compilation

### Déploiement
```bash
# Déploiement normal
npm run deploy

# Déploiement avec hotswap (plus rapide)
npm run deploy:hot
```

### Tests
```bash
# Tests unitaires
npm run test

# Tests avec couverture
npm run test:coverage
```

## Dépannage

### Erreur "Module not found"
1. Vérifier que la dépendance est dans `package.json`
2. Exécuter `npm install`
3. Rebuilder : `npm run build`

### Erreur de compilation Lambda
1. Vérifier la syntaxe TypeScript dans `src/`
2. Exécuter `npm run build:lambda` pour voir les erreurs détaillées
3. Vérifier que les imports sont corrects

### Erreur de compilation CDK
1. Vérifier la syntaxe TypeScript dans `lib/`
2. Exécuter `npm run build:cdk` pour voir les erreurs détaillées
3. Vérifier les types CDK

### Fichiers JavaScript Parasites dans src/
**Problème** : Des fichiers `.js`, `.d.ts` ou `.js.map` apparaissent dans `src/`

**Cause** : Compilation TypeScript accidentelle dans le mauvais répertoire

**Solution** :
```bash
# Nettoyer automatiquement tous les fichiers JS parasites
npm run clean-src-js

# Vérifier l'état du répertoire
npm run clean-src-js  # Affiche un rapport détaillé si aucun fichier à nettoyer
```

**Prévention** :
- Le `tsconfig.json` exclut `src/**/*` de la compilation principale
- Le `.gitignore` empêche le commit de fichiers JS dans `src/`
- Utiliser uniquement `npm run build:lambda` pour compiler les Lambdas

## Fichiers Générés

### À Ignorer (Git)
- `dist/` - Fichiers compilés
- `cdk.out/` - Sortie CDK
- `node_modules/` - Dépendances

### À Conserver
- `src/` - Code source Lambda
- `lib/` - Code source CDK
- `scripts/` - Scripts de build
- Configuration TypeScript et package.json

## Migration depuis l'Ancienne Architecture

### ❌ Ancienne Structure (Problématique)
```
cdk/
├── src/
│   ├── node_modules/     # ❌ Duplication
│   ├── package.json      # ❌ Dépendances séparées
│   └── tsconfig.json     # ❌ Configuration séparée
└── [fichiers CDK]
```

### ✅ Nouvelle Structure (Optimisée)
```
cdk/
├── src/                  # ✅ Code source uniquement
├── dist/                 # ✅ Compilation centralisée
├── package.json          # ✅ Dépendances unifiées
└── tsconfig*.json        # ✅ Configuration cohérente
```

Cette architecture garantit une compilation efficace, une maintenance simplifiée et une structure de projet claire et cohérente.