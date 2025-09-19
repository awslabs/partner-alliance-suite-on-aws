# Guide de Démarrage Rapide - Système i18n

Ce guide vous permet de commencer rapidement avec le système d'internationalisation de l'application Partner Alliance Suite on AWS.

## 🚀 Démarrage en 5 Minutes

### 1. Vérification de l'Installation

```bash
# Vérifier que le système i18n fonctionne
cd frontend
npm run i18n:validate
```

### 2. Utilisation de Base dans un Composant

```svelte
<script>
  import { _ } from 'svelte-i18n';
  // ou
  import { t } from '$lib/i18n';
</script>

<!-- Traduction simple -->
<h1>{$_('common.welcome')}</h1>

<!-- Traduction avec paramètres -->
<p>{$_('user.greeting', { values: { name: 'John' } })}</p>

<!-- Traduction avec fallback -->
<span>{$_('optional.text', { default: 'Texte par défaut' })}</span>
```

### 3. Ajouter une Nouvelle Traduction

```bash
# 1. Ajouter la clé dans fr.json
# "common": {
#   "newKey": "Nouveau texte"
# }

# 2. Ajouter la traduction anglaise dans en.json
# "common": {
#   "newKey": "New text"
# }

# 3. Valider les traductions
npm run i18n:validate
```

### 4. Changer de Langue dans l'Interface

```svelte
<script>
  import { locale } from 'svelte-i18n';
  
  function changeLanguage(lang) {
    $locale = lang;
  }
</script>

<button on:click={() => changeLanguage('fr')}>Français</button>
<button on:click={() => changeLanguage('en')}>English</button>
```

## 📚 Commandes Essentielles

### Validation et Tests
```bash
# Valider toutes les traductions
npm run i18n:validate

# Tester le système i18n
npm run test:i18n-migration

# Tests complets
npm run test:i18n:complete
```

### Audit et Extraction
```bash
# Auditer les textes hardcodés
npm run i18n:audit-migration

# Extraire les clés utilisées
npm run i18n:extract

# Workflow complet
npm run i18n:workflow
```

### Ajout de Langues
```bash
# Ajouter l'espagnol
npm run i18n:add-locale es "Español"

# Ajouter l'allemand en copiant depuis l'anglais
npm run i18n:add-locale de "Deutsch" --copy-from=en
```

## 🔧 Structure des Fichiers de Traduction

### fr.json (Langue de référence)
```json
{
  "_metadata": {
    "version": "1.0.0",
    "locale": "fr",
    "completeness": 100
  },
  "common": {
    "actions": {
      "save": "Sauvegarder",
      "cancel": "Annuler",
      "delete": "Supprimer"
    },
    "navigation": {
      "home": "Accueil",
      "back": "Retour"
    }
  },
  "business": {
    "cvp": {
      "title": "Plan de mise sur marché",
      "fields": {
        "name": "Nom du plan",
        "description": "Description"
      }
    }
  }
}
```

### en.json (Traduction anglaise)
```json
{
  "_metadata": {
    "version": "1.0.0",
    "locale": "en",
    "completeness": 95
  },
  "common": {
    "actions": {
      "save": "Save",
      "cancel": "Cancel",
      "delete": "Delete"
    },
    "navigation": {
      "home": "Home",
      "back": "Back"
    }
  },
  "business": {
    "cvp": {
      "title": "Go-to-Market Plan",
      "fields": {
        "name": "Plan name",
        "description": "Description"
      }
    }
  }
}
```

## 🎯 Bonnes Pratiques

### Nommage des Clés
```javascript
// ✅ Bon - Hiérarchique et descriptif
$_('business.cvp.fields.name')
$_('common.actions.save')
$_('navigation.breadcrumbs.home')

// ❌ Éviter - Trop générique
$_('name')
$_('button')
$_('text1')
```

### Gestion des Paramètres
```svelte
<!-- ✅ Bon - Paramètres nommés -->
{$_('user.welcome', { values: { name: user.name, count: items.length } })}

<!-- ❌ Éviter - Paramètres positionnels -->
{$_('user.welcome', { values: [user.name, items.length] })}
```

### Fallbacks et Valeurs par Défaut
```svelte
<!-- ✅ Bon - Fallback explicite -->
{$_('optional.feature', { default: 'Fonctionnalité non disponible' })}

<!-- ✅ Bon - Vérification d'existence -->
{#if $_('advanced.feature') !== 'advanced.feature'}
  <div>{$_('advanced.feature')}</div>
{/if}
```

## 🔍 Dépannage Rapide

### Traduction Non Affichée
```bash
# 1. Vérifier que la clé existe
npm run i18n:validate

# 2. Vérifier la syntaxe
npm run i18n:extract -- --validate-only

# 3. Recharger les traductions
# Redémarrer le serveur de développement
```

### Erreur de Clé Manquante
```bash
# 1. Identifier les clés manquantes
npm run i18n:validate -- --verbose

# 2. Ajouter les clés manquantes dans les fichiers JSON
# 3. Valider à nouveau
npm run i18n:validate
```

### Performance Lente
```bash
# 1. Analyser les performances
npm run i18n:performance

# 2. Optimiser automatiquement
npm run i18n:optimize

# 3. Vérifier les améliorations
npm run i18n:performance:monitor
```

## 📱 Exemples Pratiques

### Composant avec Changement de Langue
```svelte
<script>
  import { _, locale } from 'svelte-i18n';
  
  let currentLocale = $locale;
  
  const languages = [
    { code: 'fr', name: 'Français' },
    { code: 'en', name: 'English' }
  ];
  
  function changeLanguage(lang) {
    $locale = lang;
    currentLocale = lang;
  }
</script>

<div class="language-selector">
  <h3>{$_('settings.language.title')}</h3>
  
  {#each languages as lang}
    <button 
      class="btn {currentLocale === lang.code ? 'btn-primary' : 'btn-outline'}"
      on:click={() => changeLanguage(lang.code)}
    >
      {lang.name}
    </button>
  {/each}
</div>

<style>
  .language-selector {
    display: flex;
    gap: 1rem;
    align-items: center;
  }
</style>
```

### Formulaire Multilingue
```svelte
<script>
  import { _ } from 'svelte-i18n';
  
  let formData = {
    name: '',
    email: '',
    message: ''
  };
  
  let errors = {};
  
  function validateForm() {
    errors = {};
    
    if (!formData.name) {
      errors.name = $_('form.validation.required', { 
        values: { field: $_('form.fields.name') } 
      });
    }
    
    if (!formData.email) {
      errors.email = $_('form.validation.required', { 
        values: { field: $_('form.fields.email') } 
      });
    }
    
    return Object.keys(errors).length === 0;
  }
  
  function handleSubmit() {
    if (validateForm()) {
      // Traitement du formulaire
      console.log($_('form.messages.success'));
    }
  }
</script>

<form on:submit|preventDefault={handleSubmit}>
  <div class="form-group">
    <label for="name">{$_('form.fields.name')}</label>
    <input 
      id="name"
      type="text" 
      bind:value={formData.name}
      placeholder={$_('form.placeholders.name')}
      class:error={errors.name}
    />
    {#if errors.name}
      <span class="error-message">{errors.name}</span>
    {/if}
  </div>
  
  <div class="form-group">
    <label for="email">{$_('form.fields.email')}</label>
    <input 
      id="email"
      type="email" 
      bind:value={formData.email}
      placeholder={$_('form.placeholders.email')}
      class:error={errors.email}
    />
    {#if errors.email}
      <span class="error-message">{errors.email}</span>
    {/if}
  </div>
  
  <div class="form-group">
    <label for="message">{$_('form.fields.message')}</label>
    <textarea 
      id="message"
      bind:value={formData.message}
      placeholder={$_('form.placeholders.message')}
    ></textarea>
  </div>
  
  <div class="form-actions">
    <button type="button" class="btn btn-outline">
      {$_('common.actions.cancel')}
    </button>
    <button type="submit" class="btn btn-primary">
      {$_('common.actions.submit')}
    </button>
  </div>
</form>
```

### Service avec Traductions
```typescript
// src/lib/services/notification.service.ts
import { get } from 'svelte/store';
import { _ } from 'svelte-i18n';

export class NotificationService {
  static success(key: string, params?: any) {
    const message = get(_)(key, params);
    // Afficher notification de succès
    console.log('✅', message);
  }
  
  static error(key: string, params?: any) {
    const message = get(_)(key, params);
    // Afficher notification d'erreur
    console.error('❌', message);
  }
  
  static info(key: string, params?: any) {
    const message = get(_)(key, params);
    // Afficher notification d'info
    console.info('ℹ️', message);
  }
}

// Usage dans un composant
import { NotificationService } from '$lib/services/notification.service';

function saveData() {
  try {
    // Sauvegarder les données
    NotificationService.success('data.save.success');
  } catch (error) {
    NotificationService.error('data.save.error', { 
      values: { error: error.message } 
    });
  }
}
```

## 🚀 Prochaines Étapes

### Pour Commencer
1. ✅ Lire ce guide de démarrage rapide
2. ✅ Tester les commandes de base
3. ✅ Créer votre premier composant multilingue
4. ✅ Ajouter vos premières traductions

### Pour Approfondir
1. 📚 Lire le [Guide Complet](./README.md)
2. 🔧 Consulter la [Référence des Scripts](./NPM_SCRIPTS_REFERENCE.md)
3. 🛠️ Explorer les [Outils de Développement](./tools/README.md)
4. 🧪 Comprendre les [Tests et Validation](./tests/README.md)

### Pour Contribuer
1. 🔍 Utiliser les outils d'audit pour détecter les améliorations
2. 🌐 Ajouter de nouvelles langues selon les besoins
3. ⚡ Optimiser les performances avec les outils intégrés
4. 📝 Documenter vos bonnes pratiques

## 💡 Conseils Pro

### Développement Efficace
- Utilisez `npm run i18n:validate` avant chaque commit
- Configurez votre IDE pour l'auto-complétion des clés i18n
- Utilisez les outils d'extraction pour identifier les textes hardcodés
- Testez toujours dans les deux langues

### Performance
- Préchargez les traductions critiques
- Utilisez le lazy loading pour les traductions optionnelles
- Surveillez la taille des bundles avec `npm run i18n:compress`
- Optimisez régulièrement avec `npm run i18n:optimize`

### Maintenance
- Auditez régulièrement avec `npm run i18n:audit-migration`
- Surveillez les performances avec `npm run i18n:performance:monitor`
- Validez la cohérence avec `npm run i18n:validate`
- Documentez vos conventions d'équipe

---

**Besoin d'aide ?**
- 📚 Consultez la [documentation complète](./README.md)
- 🔧 Utilisez les outils de diagnostic intégrés
- 🐛 Reportez les bugs via les issues GitHub
- 💬 Demandez de l'aide à l'équipe de développement

**Version :** 1.0.0  
**Dernière mise à jour :** 2024-12-19  
**Auteur :** Équipe de développement Partner Alliance Suite on AWS