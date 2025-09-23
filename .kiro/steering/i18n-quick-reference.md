# i18n Quick Reference Card

## 🚨 RÈGLE D'OR
**JAMAIS modifier directement les fichiers JSON de traduction !**
Utilisez TOUJOURS les scripts CLI.

## 🚀 Commandes Essentielles

### Opérations de Base
```bash
# Ajouter une traduction
npm run i18n:add domains.section.key "Français" "English"

# Modifier une traduction
npm run i18n:update domains.section.key "Nouveau français" "New English"

# Supprimer une traduction
npm run i18n:remove domains.section.key

# Lister les traductions
npm run i18n:list [domaine]
```

### Vérification et Maintenance
```bash
# Vérifier la couverture
npm run i18n:coverage

# Détecter les clés manquantes
npm run i18n:find-missing

# Détecter les textes en dur
npm run i18n:find-hardcoded

# Aide
npm run i18n:help
```

## 📝 Conventions de Nommage

### Structure Standard
```
domains.[domaine].[section].[élément]
```

### Exemples Corrects
```bash
domains.customerReferences.card.title
domains.businessPlans.form.labels.name
common.actions.save
navigation.breadcrumbs.home
```

### Sections Communes
- `title` - Titre principal
- `description` - Description
- `card.*` - Éléments de carte
- `list.*` - Éléments de liste
- `form.labels.*` - Labels de formulaire
- `form.placeholders.*` - Placeholders
- `form.validation.*` - Messages de validation
- `messages.*` - Messages d'état
- `actions.*` - Actions disponibles

## 🎯 Workflows Rapides

### Nouveau Composant
```bash
# 1. Ajouter les traductions de base
npm run i18n:add domains.monDomaine.title "Mon Titre" "My Title"
npm run i18n:add domains.monDomaine.description "Description" "Description"

# 2. Vérifier
npm run i18n:coverage --domain=monDomaine
```

### Nouveau Formulaire
```bash
# Labels
npm run i18n:add domains.monDomaine.form.labels.name "Nom" "Name"

# Placeholders
npm run i18n:add domains.monDomaine.form.placeholders.name "Saisissez..." "Enter..."

# Validation
npm run i18n:add domains.monDomaine.form.validation.nameRequired "Requis" "Required"
```

### Messages d'État
```bash
# Succès
npm run i18n:add domains.monDomaine.messages.saveSuccess "Enregistré" "Saved"

# Erreurs
npm run i18n:add domains.monDomaine.messages.saveError "Erreur" "Error"

# Confirmations
npm run i18n:add domains.monDomaine.messages.deleteConfirm "Confirmer ?" "Confirm?"
```

## 🔍 Avant de Commiter

### Checklist Obligatoire
- [ ] `npm run i18n:find-missing` - Pas de clés manquantes
- [ ] `npm run i18n:find-hardcoded` - Pas de textes en dur
- [ ] `npm run i18n:coverage` - Cohérence entre langues
- [ ] Tester l'affichage en FR et EN

## 🆘 Dépannage Express

### Erreurs Communes
```bash
# Clé déjà existante
❌ npm run i18n:add domains.test.title "Titre" "Title"
✅ npm run i18n:update domains.test.title "Titre" "Title"

# Format invalide
❌ domains..invalid.key
✅ domains.valid.key.name
```

### Fichier Corrompu
1. **STOP** - Ne pas réparer manuellement
2. Restaurer depuis backup automatique
3. Refaire avec scripts CLI

## 📚 Documentation Complète

- **[Guide Complet](./i18n-translation-management-guide.md)** - Tout savoir
- **[Checklist Développeur](./i18n-developer-checklist.md)** - Aide-mémoire
- **[Règles de Base](./i18n-translation-rules.md)** - Interdictions
- **[Scripts README](../frontend/src/lib/i18n/scripts/README.md)** - Technique

---
**💡 Astuce :** Gardez cette carte à portée de main pendant le développement !