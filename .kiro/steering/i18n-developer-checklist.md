# Checklist i18n pour Développeurs

## 🚀 Démarrage Rapide

### Avant de Commencer un Projet
- [ ] **Lire** le [Guide Complet i18n](./i18n-translation-management-guide.md)
- [ ] **Comprendre** l'interdiction absolue de modification directe des JSON
- [ ] **Tester** les commandes CLI de base
- [ ] **Identifier** le domaine de traduction approprié

### Commandes Essentielles à Retenir
```bash
# Les 4 commandes les plus utilisées
npm run i18n:add <clé> <français> <anglais>    # Ajouter
npm run i18n:update <clé> <français> <anglais> # Modifier  
npm run i18n:remove <clé>                      # Supprimer
npm run i18n:coverage                          # Vérifier
```

## 📝 Pendant le Développement

### ✅ À Faire Systématiquement
- [ ] **Utiliser uniquement** les scripts CLI pour toute modification de traduction
- [ ] **Respecter** les conventions de nommage : `domains.section.element`
- [ ] **Utiliser l'anglais** pour les noms de clés
- [ ] **Grouper logiquement** les traductions par contexte
- [ ] **Tester** l'affichage dans l'application après chaque ajout

### ❌ Interdictions Absolues
- [ ] **JAMAIS** éditer directement les fichiers `.json` dans `locales/`
- [ ] **JAMAIS** utiliser PowerShell/shell sur les fichiers de traduction
- [ ] **JAMAIS** copier/coller du JSON manuellement
- [ ] **JAMAIS** utiliser `strReplace` sur les fichiers de traduction
- [ ] **JAMAIS** créer de scripts temporaires pour "réparer" les fichiers

## 🎯 Workflows par Contexte

### Nouveau Composant
```bash
# 1. Ajouter les traductions de base
npm run i18n:add domains.monDomaine.title "Mon Titre" "My Title"
npm run i18n:add domains.monDomaine.description "Description" "Description"

# 2. Ajouter les actions
npm run i18n:add domains.monDomaine.actions.save "Enregistrer" "Save"
npm run i18n:add domains.monDomaine.actions.cancel "Annuler" "Cancel"

# 3. Vérifier la couverture
npm run i18n:coverage --domain=monDomaine
```

### Nouveau Formulaire
```bash
# Labels
npm run i18n:add domains.monDomaine.form.labels.name "Nom" "Name"
npm run i18n:add domains.monDomaine.form.labels.email "Email" "Email"

# Placeholders
npm run i18n:add domains.monDomaine.form.placeholders.name "Saisissez le nom..." "Enter name..."

# Validation
npm run i18n:add domains.monDomaine.form.validation.nameRequired "Le nom est requis" "Name is required"

# Messages
npm run i18n:add domains.monDomaine.messages.saveSuccess "Enregistré avec succès" "Saved successfully"
```

### Messages d'État
```bash
# Succès
npm run i18n:add domains.monDomaine.messages.createSuccess "Créé avec succès" "Created successfully"
npm run i18n:add domains.monDomaine.messages.updateSuccess "Mis à jour" "Updated"
npm run i18n:add domains.monDomaine.messages.deleteSuccess "Supprimé" "Deleted"

# Erreurs
npm run i18n:add domains.monDomaine.messages.createError "Erreur de création" "Creation error"
npm run i18n:add domains.monDomaine.messages.notFound "Élément introuvable" "Item not found"

# Confirmations
npm run i18n:add domains.monDomaine.messages.deleteConfirm "Confirmer la suppression ?" "Confirm deletion?"
```

## 🔍 Avant de Commiter

### Vérifications Obligatoires
- [ ] **Exécuter** `npm run i18n:find-missing` pour détecter les clés manquantes
- [ ] **Exécuter** `npm run i18n:find-hardcoded` pour détecter les textes en dur
- [ ] **Vérifier** `npm run i18n:coverage` pour la cohérence entre langues
- [ ] **Tester** l'affichage en français et anglais dans l'application
- [ ] **S'assurer** qu'aucun fichier JSON n'a été modifié directement

### Si des Problèmes sont Détectés
```bash
# Clés manquantes détectées
npm run i18n:find-missing
# → Suivre les instructions pour créer les clés manquantes

# Textes en dur détectés  
npm run i18n:find-hardcoded
# → Remplacer par des clés de traduction appropriées

# Incohérences de couverture
npm run i18n:coverage
# → Ajouter les traductions manquantes dans certaines langues
```

## 📋 Conventions de Nommage Rapides

### Structure Standard
```
domains.[domaine].[section].[élément]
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

### Exemples Concrets
```bash
# ✅ CORRECT
domains.customerReferences.card.title
domains.businessPlans.form.labels.name
domains.projects.messages.createSuccess
common.actions.save

# ❌ ÉVITER
customerReferences.title
form.name
success
save
```

## 🆘 Dépannage Express

### Erreur "Clé déjà existante"
```bash
❌ npm run i18n:add domains.test.title "Titre" "Title"
✅ npm run i18n:update domains.test.title "Nouveau Titre" "New Title"
```

### Erreur "Format de clé invalide"
```bash
❌ domains..invalid.key
❌ domains.invalid..key  
❌ domains.invalid.key.
✅ domains.valid.key.name
```

### Fichier JSON Corrompu
1. **STOP** - Ne pas essayer de réparer manuellement
2. **Identifier** le backup automatique le plus récent
3. **Restaurer** depuis le backup
4. **Refaire** l'opération avec les scripts CLI

### Caractères Français Corrompus
- **Cause** : Modification manuelle du fichier JSON
- **Solution** : Restaurer depuis backup et utiliser les scripts CLI
- **Prévention** : Toujours utiliser les scripts CLI

## 🎓 Formation Express (15 minutes)

### Étape 1 : Test des Commandes (5 min)
```bash
# Ajouter une clé de test
npm run i18n:add common.test.hello "Bonjour" "Hello"

# Modifier la clé
npm run i18n:update common.test.hello "Salut" "Hi"  

# Vérifier la couverture
npm run i18n:coverage

# Supprimer la clé de test
npm run i18n:remove common.test.hello
```

### Étape 2 : Comprendre la Structure (5 min)
```bash
# Lister les domaines existants
npm run i18n:list

# Voir un domaine spécifique
npm run i18n:list customerReferences

# Voir la couverture par domaine
npm run i18n:coverage --domain=customerReferences
```

### Étape 3 : Détection des Problèmes (5 min)
```bash
# Détecter les clés manquantes
npm run i18n:find-missing

# Détecter les textes en dur
npm run i18n:find-hardcoded

# Voir le rapport complet
npm run i18n:coverage
```

## 📞 Support et Ressources

### Documentation Complète
- **[Guide Complet](./i18n-translation-management-guide.md)** - Documentation détaillée avec exemples
- **[Règles de Base](./i18n-translation-rules.md)** - Interdictions et obligations
- **[Spécification Technique](./../specs/i18n-translation-management/)** - Architecture complète

### En Cas de Problème
1. **Consulter** la FAQ dans le guide complet
2. **Vérifier** les logs des scripts CLI
3. **Restaurer** depuis les backups automatiques si nécessaire
4. **Demander de l'aide** à l'équipe si le problème persiste

### Rappel Important
> **🚨 RÈGLE D'OR : JAMAIS de modification directe des fichiers JSON de traduction**
> 
> Utilisez TOUJOURS les scripts CLI. Cette règle n'a AUCUNE exception.

---

**Dernière mise à jour :** Version 1.0 - Système i18n modulaire par domaine