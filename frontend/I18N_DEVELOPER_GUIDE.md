# Guide Développeur - Système i18n

## 🎯 Guide de Référence Rapide

Ce guide fournit toutes les informations nécessaires pour travailler avec le système d'internationalisation de l'application.

## 📚 Table des Matières

1. [Utilisation de Base](#utilisation-de-base)
2. [Ajout de Traductions](#ajout-de-traductions)
3. [Composants i18n](#composants-i18n)
4. [Scripts de Maintenance](#scripts-de-maintenance)
5. [Bonnes Pratiques](#bonnes-pratiques)
6. [Dépannage](#dépannage)

## 🚀 Utilisation de Base

### Import Standard
```typescript
import { t } from '$lib/i18n';
```

### Utilisation dans les Composants Svelte
```svelte
<script>
  import { t } from '$lib/i18n';
</script>

<!-- Traduction simple -->
<h1>{$t('navigation.dashboard')}</h1>

<!-- Traduction avec fallback -->
<p>{$t('messages.welcome', 'Bienvenue')}</p>

<!-- Traduction avec paramètres -->
<p>{$t('messages.userCount', { values: { count: 42 } })}</p>
```

### Utilisation dans les Services TypeScript
```typescript
import { translate } from '$lib/i18n';

export class MyService {
  async processData() {
    const message = await translate('processing.complete');
    console.log(message);
  }
}
```

## ➕ Ajout de Traductions

### 1. Structure des Clés
Utilisez une structure hiérarchique claire :
```json
{
  "domains": {
    "businessPlan": {
      "title": "Business Plan",
      "actions": {
        "create": "Créer",
        "edit": "Modifier",
        "delete": "Supprimer"
      }
    }
  }
}
```

### 2. Ajout dans fr.json
```json
{
  "domains": {
    "newFeature": {
      "title": "Nouvelle Fonctionnalité",
      "description": "Description détaillée",
      "actions": {
        "enable": "Activer",
        "disable": "Désactiver"
      }
    }
  }
}
```

### 3. Ajout dans en.json
```json
{
  "domains": {
    "newFeature": {
      "title": "New Feature",
      "description": "Detailed description",
      "actions": {
        "enable": "Enable",
        "disable": "Disable"
      }
    }
  }
}
```

### 4. Validation
```bash
# Valider les traductions ajoutées
npm run i18n:validate
```

## 🧩 Composants i18n

### Sélecteur de Langue
```svelte
<script>
  import LanguageSelector from '$lib/components/i18n/LanguageSelector.svelte';
</script>

<!-- Sélecteur dropdown -->
<LanguageSelector variant="dropdown" showNames={true} />

<!-- Sélecteur boutons -->
<LanguageSelector variant="buttons" showNames={false} />

<!-- Sélecteur compact -->
<LanguageSelector variant="compact" />
```

### Initialisation i18n
```svelte
<!-- Dans +layout.svelte -->
<script>
  import I18nInitializer from '$lib/components/i18n/I18nInitializer.svelte';
</script>

<I18nInitializer>
  <slot />
</I18nInitializer>
```

### Protection des Composants
```svelte
<script>
  import I18nGuard from '$lib/components/i18n/I18nGuard.svelte';
</script>

<I18nGuard>
  <!-- Contenu qui nécessite i18n initialisé -->
  <MyComponent />
</I18nGuard>
```

## 🛠️ Scripts de Maintenance

### Scripts Disponibles
```bash
# Validation complète
npm run i18n:validate

# Audit du projet
npm run i18n:audit-migration

# Ajout d'une nouvelle langue
npm run i18n:add-locale -- es

# Extraction de nouvelles clés
npm run i18n:extract

# Compression des traductions
npm run i18n:compress

# Vérification TypeScript ciblée
npm run check:filter -- src/lib/i18n
```

### Workflow de Développement
```bash
# 1. Développer avec nouvelles traductions
# 2. Valider les traductions
npm run i18n:validate

# 3. Vérifier TypeScript
npm run check:filter -- src/lib/i18n

# 4. Tester le build
npm run build

# 5. Commit
git add . && git commit -m "feat: add new translations"
```

## ✅ Bonnes Pratiques

### Nommage des Clés
```typescript
// ✅ BON - Structure hiérarchique claire
$t('domains.businessPlan.actions.create')
$t('forms.validation.required')
$t('messages.success.saved')

// ❌ MAUVAIS - Clés plates et ambiguës
$t('create')
$t('error')
$t('message')
```

### Gestion des Pluriels
```json
{
  "messages": {
    "itemCount": {
      "zero": "Aucun élément",
      "one": "Un élément",
      "other": "{count} éléments"
    }
  }
}
```

### Traductions avec Contexte
```json
{
  "actions": {
    "save": {
      "document": "Sauvegarder le document",
      "profile": "Sauvegarder le profil",
      "settings": "Sauvegarder les paramètres"
    }
  }
}
```

### Fallbacks Intelligents
```typescript
// ✅ BON - Fallback contextuel
const title = $t('domains.newFeature.title', 'Nouvelle Fonctionnalité');

// ✅ BON - Vérification d'existence
if (hasTranslation('domains.newFeature.title')) {
  // Utiliser la traduction
}

// ❌ MAUVAIS - Pas de fallback
const title = $t('domains.newFeature.title');
```

## 🔧 API Avancée

### Changement de Langue Programmatique
```typescript
import { setLocale, getCurrentLocale } from '$lib/i18n';

// Changer la langue
await setLocale('en');

// Obtenir la langue actuelle
const currentLang = getCurrentLocale();

// Vérifier si une langue est disponible
import { isLocaleAvailable } from '$lib/i18n';
if (isLocaleAvailable('es')) {
  await setLocale('es');
}
```

### Traductions Asynchrones
```typescript
import { translate } from '$lib/i18n';

async function processMessage() {
  const message = await translate('processing.complete');
  return message;
}
```

### Cache et Performance
```typescript
import { 
  getCacheStats, 
  clearTranslationCache,
  preloadEssentialDomains 
} from '$lib/i18n';

// Statistiques du cache
console.log(getCacheStats());

// Nettoyer le cache
clearTranslationCache();

// Précharger des domaines
await preloadEssentialDomains('fr');
```

## 🐛 Dépannage

### Problèmes Courants

#### 1. Traduction Non Affichée
```typescript
// Vérifier que la clé existe
import { hasTranslation } from '$lib/i18n';
console.log(hasTranslation('ma.cle')); // true/false

// Vérifier le contenu
console.log($t('ma.cle')); // Affiche la traduction ou la clé
```

#### 2. Erreur de Compilation TypeScript
```bash
# Vérifier les types i18n
npm run check:filter -- src/lib/i18n

# Vérifier un fichier spécifique
npm run check:filter -- src/lib/components/MyComponent.svelte
```

#### 3. Performance Dégradée
```typescript
// Vérifier la taille du cache
import { getCacheStats } from '$lib/i18n';
const stats = getCacheStats();
console.log(`Cache size: ${stats.totalSize} keys`);

// Nettoyer si nécessaire
if (stats.totalSize > 1000) {
  clearTranslationCache();
}
```

#### 4. Langue Non Persistée
```typescript
// Vérifier le localStorage
console.log(localStorage.getItem('preferred-locale'));

// Forcer la sauvegarde
import { setLocale } from '$lib/i18n';
await setLocale('fr'); // Sauvegarde automatique
```

### Messages d'Erreur Courants

#### "Translation key not found"
```typescript
// Cause : Clé inexistante
$t('cle.inexistante')

// Solution : Vérifier l'orthographe ou ajouter la clé
$t('domains.businessPlan.title') // Correct
```

#### "i18n not initialized"
```typescript
// Cause : Utilisation avant initialisation
// Solution : Utiliser I18nGuard ou attendre l'initialisation
import { waitForI18nReady } from '$lib/i18n';
await waitForI18nReady();
```

## 📊 Monitoring et Métriques

### Métriques de Performance
```typescript
import { performanceMetrics } from '$lib/i18n';

// Obtenir les métriques
const metrics = performanceMetrics.get();
console.log({
  translationLoadTime: metrics.translationLoadTime,
  cacheHitRate: metrics.cacheHitRate,
  languageSwitchTime: metrics.languageSwitchTime
});
```

### Logs de Debug
```typescript
// Activer les logs détaillés (développement uniquement)
localStorage.setItem('i18n-debug', 'true');

// Les logs apparaîtront dans la console :
// ✅ Traduction chargée: domains.businessPlan.title
// ⚠️ Fallback utilisé pour: missing.key
// 🔄 Changement de langue: fr → en
```

## 🔄 Workflow de Contribution

### Ajout d'une Nouvelle Fonctionnalité

1. **Développement**
```typescript
// Utiliser des clés temporaires avec fallbacks
const title = $t('domains.newFeature.title', 'Titre Temporaire');
```

2. **Ajout des Traductions**
```bash
# Ajouter dans fr.json et en.json
# Valider
npm run i18n:validate
```

3. **Tests**
```bash
# Tester le build
npm run build

# Tester les types
npm run check:filter -- src/lib/components/NewFeature.svelte
```

4. **Documentation**
```markdown
# Documenter les nouvelles clés dans le commit
feat: add new feature with i18n support

- Added domains.newFeature.* translations
- Updated both fr.json and en.json
- Validated with npm run i18n:validate
```

## 📖 Ressources Supplémentaires

### Documentation Technique
- [svelte-i18n Documentation](https://github.com/kaisermann/svelte-i18n)
- [ICU Message Format](https://formatjs.io/docs/core-concepts/icu-syntax/)
- [Locale Codes (BCP 47)](https://tools.ietf.org/html/bcp47)

### Outils Utiles
- [i18n Ally (VS Code Extension)](https://marketplace.visualstudio.com/items?itemName=Lokalise.i18n-ally)
- [JSON Validator](https://jsonlint.com/)
- [Translation Management Tools](https://lokalise.com/)

---

**Dernière mise à jour :** 19 septembre 2025  
**Version :** 1.0.0  
**Maintenu par :** Équipe de développement