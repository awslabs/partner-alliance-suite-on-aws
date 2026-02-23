# Scripts Unifiés - Partner Alliance Suite on AWS

Ce répertoire contient les scripts unifiés pour gérer l'ensemble du projet.

## Scripts disponibles

### Gestion des console.log

Script unifié pour détecter et supprimer les `console.log` dans tout le projet.

#### Vérification

```bash
# Vérifier tout le projet
npm run console:check

# Vérifier seulement le frontend
npm run console:check:frontend

# Vérifier seulement le backend
npm run console:check:backend
```

#### Nettoyage

```bash
# Nettoyer tout le projet
npm run console:clean

# Nettoyer seulement le frontend
npm run console:clean:frontend

# Nettoyer seulement le backend
npm run console:clean:backend
```

#### Usage direct

```bash
# Vérification
node scripts/console-logs.js check [frontend|cdk|all]

# Nettoyage
node scripts/console-logs.js clean [frontend|cdk|all]
```

## Caractéristiques

- ✅ **Précis** : Ne supprime que les `console.log`, pas les `console.error`, `console.warn`, etc.
- ✅ **Sélectif** : Peut cibler le frontend, le backend ou tout le projet
- ✅ **Sûr** : Préserve la structure du code et les autres types de logs
- ✅ **Intelligent** : Évite les `console.log` dans les objets ou structures complexes
- ✅ **Informatif** : Affiche exactement ce qui est trouvé/supprimé
- ✅ **Exit codes** : Code de sortie 0 si aucun log trouvé, 1 si des logs sont présents
- ✅ **Exclusions** : Préserve les `console.log` dans les répertoires `scripts/`

## Intégration CI/CD

Pour vérifier qu'aucun `console.log` n'est présent dans le code :

```bash
# Dans votre pipeline CI/CD
npm run console:check
# Exit code 1 si des console.log sont trouvés, 0 sinon
```

## Configuration

Le script traite automatiquement :
- **Frontend** : `frontend/` (fichiers `.svelte`, `.ts`, `.js`)
- **Backend** : `cdk/` (fichiers `.ts`, `.js`)

Répertoires exclus :
- `node_modules`
- `dist`, `build`
- `.svelte-kit`
- `cdk.out`
- `test`, `tests`, `__tests__`
- `scripts` (préservation des console.log utiles)

## Exemples d'utilisation

### Workflow de développement

```bash
# Avant de committer
npm run console:check

# Si des console.log sont trouvés, les supprimer
npm run console:clean

# Vérifier que tout est propre
npm run console:check
```

### Nettoyage ciblé

```bash
# Nettoyer seulement le frontend pendant le développement
npm run console:clean:frontend

# Nettoyer seulement le backend
npm run console:clean:backend
```

## Logique de détection intelligente

Le script utilise une logique avancée pour éviter de supprimer les `console.log` problématiques :

1. **Détection de base** : Ligne commençant par `console.log`
2. **Exclusion d'objets** : Évite les lignes avec `:` avant `console.log`
3. **Validation de fin** : Vérifie que la ligne se termine par `;` ou `)`
4. **Préservation des scripts** : Exclut tous les répertoires `scripts/`

Cette approche garantit que seuls les `console.log` autonomes et sûrs sont supprimés.