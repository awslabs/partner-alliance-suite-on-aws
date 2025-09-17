# Guide de Migration des Traductions

## 🎯 Objectif

Ce guide vous aide à migrer progressivement le texte en dur vers le système de traduction i18n de l'application.

## 📊 État Actuel

### ✅ Corrections Automatiques Effectuées

- **960 traductions françaises** nettoyées (suppression des `[À TRADUIRE]`)
- **902 traductions anglaises** nettoyées
- **13 remplacements** de texte en dur dans les fichiers prioritaires
- **Nouvelles clés** ajoutées pour les cas courants

### 🔍 Texte en Dur Restant

**758 occurrences** détectées dans le code source, principalement dans :
- Composants de domaines (CVP, Business Plan, SWOT, etc.)
- Services et stores (messages d'erreur)
- Pages spécifiques
- Tests

## 🚀 Comment Migrer le Texte en Dur

### 1. Identifier le Texte à Migrer

Recherchez dans votre code :
```bash
# Rechercher du texte français en dur
grep -r "\"[^\"]*[ÀÁÂÄÇÈÉÊËÌÍÎÏÑÒÓÔÖÙÚÛÜÝàáâäçèéêëìíîïñòóôöùúûüÿ]" src/
```

### 2. Remplacer par des Clés de Traduction

#### ❌ Avant (texte en dur)
```svelte
<button>Créer</button>
<p>Chargement en cours...</p>
<div class="error">Erreur de connexion</div>
```

#### ✅ Après (avec traductions)
```svelte
<script>
  import { _ } from '$lib/i18n';
</script>

<button>{$_('common.actions.create')}</button>
<p>{$_('common.states.loading')}</p>
<div class="error">{$_('common.messages.networkError')}</div>
```

### 3. Ajouter les Nouvelles Clés

Si la clé n'existe pas, ajoutez-la aux fichiers de traduction :

#### `src/lib/i18n/locales/fr.json`
```json
{
  "domains": {
    "myDomain": {
      "messages": {
        "myNewKey": "Mon nouveau message en français"
      }
    }
  }
}
```

#### `src/lib/i18n/locales/en.json`
```json
{
  "domains": {
    "myDomain": {
      "messages": {
        "myNewKey": "My new message in English"
      }
    }
  }
}
```

## 📋 Clés de Traduction Disponibles

### Actions Communes
- `common.actions.create` → "Créer" / "Create"
- `common.actions.edit` → "Modifier" / "Edit"
- `common.actions.delete` → "Supprimer" / "Delete"
- `common.actions.save` → "Sauvegarder" / "Save"
- `common.actions.cancel` → "Annuler" / "Cancel"
- `common.actions.back` → "Retour" / "Back"
- `common.actions.close` → "Fermer" / "Close"
- `common.actions.confirm` → "Confirmer" / "Confirm"

### États
- `common.states.loading` → "Chargement..." / "Loading..."
- `common.states.error` → "Erreur" / "Error"
- `common.states.success` → "Succès" / "Success"
- `common.states.notDefined` → "Non défini" / "Not defined"
- `common.states.notSpecified` → "Non spécifié" / "Not specified"

### Messages
- `common.messages.networkError` → "Erreur de connexion réseau" / "Network connection error"
- `common.messages.serverError` → "Erreur serveur" / "Server error"
- `common.messages.unknownError` → "Erreur inconnue" / "Unknown error"
- `common.messages.saveSuccess` → "Sauvegarde réussie" / "Save successful"
- `common.messages.deleteConfirm` → "Êtes-vous sûr de vouloir supprimer cet élément ?" / "Are you sure you want to delete this item?"

### Navigation
- `navigation.main.dashboard` → "Tableau de bord" / "Dashboard"
- `navigation.menu.home` → "Accueil" / "Home"
- `navigation.breadcrumbs.detail` → "Détail" / "Detail"
- `navigation.breadcrumbs.edit` → "Modifier" / "Edit"
- `navigation.breadcrumbs.create` → "Créer" / "Create"

## 🎯 Priorités de Migration

### 🔥 Priorité Haute (À faire en premier)
1. **Composants UI réutilisables** (`src/lib/components/ui/`)
2. **Messages d'erreur** dans les services
3. **Actions utilisateur** (boutons, liens)
4. **Navigation** (menus, breadcrumbs)

### 🔶 Priorité Moyenne
1. **Composants de domaines** (CVP, Business Plan, etc.)
2. **Formulaires** (labels, placeholders, validation)
3. **Pages principales** (dashboard, listes, détails)

### 🔵 Priorité Basse
1. **Messages de debug** et logs
2. **Tests** (optionnel)
3. **Commentaires** dans le code

## 🛠️ Scripts Utiles

### Rechercher du Texte en Dur
```bash
# Dans le répertoire frontend
npx tsx fix-translations.ts  # Script complet de nettoyage
```

### Valider les Traductions
```bash
npm run i18n:validate  # Si disponible
```

### Tester les Traductions
```bash
npm run dev  # Redémarrer le serveur après modifications
```

## 📝 Bonnes Pratiques

### ✅ À Faire
- **Utilisez des clés descriptives** : `domains.cvp.messages.createSuccess` plutôt que `msg1`
- **Groupez par contexte** : `common.actions.*`, `domains.cvp.*`, etc.
- **Testez immédiatement** après chaque modification
- **Documentez les nouvelles clés** avec des commentaires
- **Utilisez des paramètres** pour les valeurs dynamiques : `{$_('message.withParam', { name: 'John' })}`

### ❌ À Éviter
- **Clés trop génériques** : `text`, `label`, `message`
- **Texte en dur dans les templates** : `<h1>Mon Titre</h1>`
- **Traductions incomplètes** : ajouter seulement en français
- **Modifications en masse** sans tests
- **Clés dupliquées** avec des valeurs différentes

## 🔧 Dépannage

### Problème : Clé Non Trouvée
```
[MISSING: my.key]
```
**Solution** : Ajoutez la clé aux fichiers `fr.json` et `en.json`

### Problème : Import Manquant
```
Error: _ is not defined
```
**Solution** : Ajoutez `import { _ } from '$lib/i18n';` dans votre composant

### Problème : Traduction Non Mise à Jour
**Solution** : Redémarrez le serveur de développement

## 📈 Suivi des Progrès

### Métriques Actuelles
- ✅ **Fichiers de traduction** : Nettoyés et optimisés
- 🔄 **Texte en dur** : 758 occurrences restantes
- 🎯 **Fichiers prioritaires** : 8/10 traités

### Objectifs
- [ ] **Composants UI** : 100% traduits
- [ ] **Messages d'erreur** : 100% traduits
- [ ] **Navigation** : 100% traduite
- [ ] **Formulaires** : 80% traduits
- [ ] **Pages principales** : 80% traduites

## 🤝 Contribution

### Pour Ajouter une Nouvelle Traduction
1. Identifiez le texte en dur
2. Choisissez une clé appropriée
3. Ajoutez la clé aux fichiers `fr.json` et `en.json`
4. Remplacez le texte par `{$_('your.key')}`
5. Testez le changement
6. Commitez avec un message descriptif

### Exemple de Commit
```
feat(i18n): migrate CVP form labels to translation system

- Replace hardcoded French text in CVP form
- Add domains.cvp.form.* translation keys
- Update both fr.json and en.json files
```

## 📚 Ressources

- [Documentation i18n Svelte](https://github.com/kaisermann/svelte-i18n)
- [Guide des bonnes pratiques i18n](https://phrase.com/blog/posts/i18n-best-practices/)
- [Structure des fichiers de traduction](./src/lib/i18n/README.md)

---

**Dernière mise à jour** : 2025-09-17
**Status** : 🔄 Migration en cours
**Prochaine étape** : Migration des composants de domaines