# Outils i18n - Suite complète pour la gestion des traductions

Cette suite d'outils permet de gérer efficacement l'internationalisation (i18n) de l'application Partner Alliance Suite on AWS. Elle automatise l'audit, la validation, la génération et l'extraction des traductions.

## 🚀 Installation et Configuration

### Prérequis

- Node.js 18+
- TypeScript
- svelte-i18n configuré dans le projet

### Structure des fichiers

```
frontend/src/lib/i18n/
├── tools/
│   ├── audit.ts           # Audit des textes codés en dur
│   ├── validate.ts        # Validation des traductions
│   ├── translation-manager.ts  # Génération de clés manquantes
│   ├── extract.ts         # Extraction des clés utilisées
│   ├── cli/               # Scripts en ligne de commande
│   │   ├── index.ts       # CLI principal
│   │   ├── audit.ts       # CLI audit
│   │   ├── validate.ts    # CLI validation
│   │   ├── generate.ts    # CLI génération
│   │   └── extract.ts     # CLI extraction
│   └── index.ts           # Exports centralisés
├── locales/
│   ├── fr.json            # Traductions françaises (référence)
│   └── en.json            # Traductions anglaises
├── types/
│   └── translations.ts    # Types TypeScript
├── config.ts              # Configuration i18n
└── index.ts               # Export principal
```

## 🛠️ Outils Disponibles

### 1. 🔍 Audit des Textes Codés en Dur

Identifie tous les textes français codés en dur dans le code source.

**Fonctionnalités :**
- Scan des fichiers Svelte, TypeScript et JavaScript
- Détection intelligente des textes français
- Suggestions de clés de traduction
- Classification par domaine métier
- Export en JSON, CSV et HTML

**Usage :**
```bash
# Via npm script
npm run i18n:audit

# Avec options
npm run i18n:audit -- --root frontend/src --output audit-report --format html --verbose

# Direct
npx ts-node src/lib/i18n/tools/cli/audit.ts --help
```

### 2. ✅ Validation des Traductions

Valide la cohérence et la complétude des fichiers de traduction.

**Fonctionnalités :**
- Validation de la structure des fichiers JSON
- Vérification de la cohérence entre langues
- Détection des clés manquantes ou orphelines
- Validation des paramètres d'interpolation
- Calcul du pourcentage de complétude

**Usage :**
```bash
# Via npm script
npm run i18n:validate

# Avec options
npm run i18n:validate -- --output validation-report --format html --verbose

# Validation d'une langue spécifique
npm run i18n:validate -- --locale en --verbose
```

### 3. 🔧 Génération de Clés Manquantes

Génère automatiquement les clés de traduction à partir des textes détectés.

**Fonctionnalités :**
- Génération automatique basée sur l'audit
- Création de templates avec contexte
- Suggestions de traduction français → anglais
- Mise à jour des métadonnées des fichiers
- Mode dry-run pour simulation

**Usage :**
```bash
# Via npm script (simulation)
npm run i18n:generate -- --dry-run

# Génération avec sauvegarde automatique
npm run i18n:generate -- --auto-save --verbose

# Avec options avancées
npm run i18n:generate -- --locales-target fr,en --output generation-report --format html
```

### 4. 🔍 Extraction des Clés Utilisées

Extrait toutes les clés de traduction utilisées dans le code.

**Fonctionnalités :**
- Détection des appels `$_()`, `$t()`, `t()`, etc.
- Identification des clés manquantes
- Détection des clés orphelines
- Analyse des paramètres d'interpolation
- Calcul de la couverture des traductions

**Usage :**
```bash
# Via npm script
npm run i18n:extract

# Avec détection des clés orphelines
npm run i18n:extract -- --include-existing --verbose

# Export détaillé
npm run i18n:extract -- --output extraction-report --format html
```

## 🚀 Workflow Complet

### Script de Workflow Automatisé

```bash
# Exécute tous les outils dans l'ordre recommandé
npm run i18n:workflow
```

### Workflow Manuel Recommandé

1. **Audit** - Identifier les textes codés en dur
   ```bash
   npm run i18n:audit -- --output audit-report --format html
   ```

2. **Génération** - Créer les clés manquantes (simulation d'abord)
   ```bash
   npm run i18n:generate -- --dry-run --verbose
   npm run i18n:generate -- --auto-save  # Si satisfait du résultat
   ```

3. **Validation** - Vérifier la cohérence
   ```bash
   npm run i18n:validate -- --output validation-report --format html
   ```

4. **Extraction** - Analyser l'utilisation
   ```bash
   npm run i18n:extract -- --include-existing --output extraction-report --format html
   ```

## 📊 Formats de Rapport

### JSON
Format structuré pour l'intégration avec d'autres outils.

### CSV
Format tabulaire pour l'analyse dans Excel ou Google Sheets.

### HTML
Rapport interactif avec visualisations et statistiques.

## 🔧 Configuration Avancée

### Options Communes

| Option | Description | Défaut |
|--------|-------------|--------|
| `--output` | Fichier de sortie | Aucun |
| `--format` | Format du rapport (json/csv/html) | json |
| `--verbose` | Affichage détaillé | false |
| `--help` | Aide de la commande | - |

### Options Spécifiques

#### Audit
- `--root` : Répertoire racine à scanner
- `--extensions` : Extensions de fichiers à inclure

#### Validation
- `--locales` : Répertoire des fichiers de traduction
- `--locale` : Valider une langue spécifique

#### Génération
- `--audit` : Répertoire pour l'audit
- `--auto-save` : Sauvegarder automatiquement
- `--dry-run` : Mode simulation
- `--no-backup` : Ne pas créer de sauvegarde
- `--locales-target` : Langues cibles

#### Extraction
- `--include-existing` : Inclure les clés orphelines
- `--exclude-dirs` : Répertoires à exclure

## 📝 Exemples d'Usage

### Audit Complet avec Rapport HTML
```bash
npm run i18n:audit -- \
  --root frontend/src \
  --output reports/audit-$(date +%Y%m%d) \
  --format html \
  --verbose
```

### Génération Sécurisée
```bash
# 1. Simulation d'abord
npm run i18n:generate -- --dry-run --verbose

# 2. Si satisfait, génération réelle
npm run i18n:generate -- --auto-save --create-backup
```

### Validation Continue (CI/CD)
```bash
# Validation qui échoue si erreurs
npm run i18n:validate
echo $? # 0 = succès, 1 = erreurs détectées
```

### Analyse de Couverture
```bash
npm run i18n:extract -- \
  --include-existing \
  --output reports/coverage-$(date +%Y%m%d) \
  --format html
```

## 🏗️ Architecture des Outils

### Classes Principales

#### `TranslationAuditor`
- Scan des fichiers source
- Détection de textes français
- Génération de suggestions de clés

#### `TranslationValidator`
- Validation de structure JSON
- Vérification de cohérence
- Calcul de complétude

#### `TranslationManager`
- Génération de clés manquantes
- Mise à jour des fichiers
- Gestion des templates

#### `TranslationExtractor`
- Extraction des appels de traduction
- Analyse de couverture
- Détection des clés orphelines

### Types TypeScript

Tous les outils utilisent des types TypeScript stricts pour garantir la cohérence :

```typescript
interface HardcodedText {
  file: string;
  line: number;
  text: string;
  context: 'template' | 'script' | 'attribute';
  suggestedKey?: string;
  domain?: string;
}

interface ValidationError {
  type: 'missing_key' | 'missing_translation' | 'orphaned_key';
  key: string;
  locale?: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
}
```

## 🔍 Dépannage

### Erreurs Communes

#### "Fichier de traduction non trouvé"
- Vérifiez le chemin `--locales`
- Assurez-vous que les fichiers `fr.json` et `en.json` existent

#### "Aucun texte détecté lors de l'audit"
- Vérifiez le chemin `--root`
- Les patterns de détection sont optimisés pour le français

#### "Erreur de parsing JSON"
- Validez la syntaxe JSON des fichiers de traduction
- Utilisez un linter JSON

### Performance

#### Optimisation des Scans
- Utilisez `--exclude-dirs` pour ignorer les répertoires inutiles
- Limitez les extensions avec `--extensions`

#### Gros Projets
- Utilisez le mode `--dry-run` pour tester avant génération
- Traitez les domaines séparément si nécessaire

## 🚀 Intégration CI/CD

### GitHub Actions

```yaml
name: i18n Validation
on: [push, pull_request]

jobs:
  i18n:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
        working-directory: frontend
      
      - name: Validate translations
        run: npm run i18n:validate
        working-directory: frontend
      
      - name: Check for hardcoded text
        run: npm run i18n:audit
        working-directory: frontend
```

### Pre-commit Hooks

```bash
# .husky/pre-commit
#!/bin/sh
cd frontend
npm run i18n:validate || exit 1
```

## 📚 Ressources Additionnelles

### Documentation svelte-i18n
- [Guide officiel](https://github.com/kaisermann/svelte-i18n)
- [API Reference](https://github.com/kaisermann/svelte-i18n/blob/main/docs/Getting%20Started.md)

### Bonnes Pratiques i18n
- Utilisez des clés descriptives (`common.actions.save` vs `save`)
- Groupez par domaine métier
- Documentez le contexte d'utilisation
- Testez dans toutes les langues supportées

### Conventions de Nommage

```
domaine.type.description
├── common.actions.save
├── navigation.breadcrumbs.home
├── businessPlan.fields.title
└── swot.categories.strengths
```

## 🤝 Contribution

### Ajouter un Nouveau Pattern de Détection

1. Modifiez `FRENCH_TEXT_PATTERNS` dans `audit.ts`
2. Ajoutez des tests unitaires
3. Mettez à jour la documentation

### Ajouter un Nouveau Format d'Export

1. Implémentez la méthode `exportAs[Format]`
2. Ajoutez l'option dans les CLI
3. Documentez le nouveau format

### Améliorer les Suggestions de Traduction

1. Étendez `generateTranslationSuggestions` dans `translation-manager.ts`
2. Ajoutez des dictionnaires spécialisés par domaine
3. Testez avec des cas réels

---

**Version :** 1.0.0  
**Dernière mise à jour :** $(date +%Y-%m-%d)  
**Auteur :** Équipe de développement Partner Alliance Suite