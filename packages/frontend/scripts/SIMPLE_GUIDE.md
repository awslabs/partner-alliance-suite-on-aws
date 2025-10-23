# 🎯 Guide Simplifié - Système SVG

## 🚀 Utilisation Rapide

### Pour un nouveau projet
```bash
npm run svg setup
```

### Pour optimiser un projet existant
```bash
npm run svg optimize --dry-run  # Simulation
npm run svg optimize            # Optimisation réelle
```

### Pour la maintenance régulière
```bash
npm run svg maintain
```

## 🛠️ Outils Spécialisés

### Renommer une icône mal nommée
```bash
# Voir les suggestions
npm run svg:rename-suggest

# Renommer une icône
npm run svg:rename "svg-82ddfdc7" "connection-line" --dry-run
npm run svg:rename "svg-82ddfdc7" "connection-line"
```

### Analyser le système
```bash
npm run svg analyze
```

## 📋 Workflows Détaillés

### 🚀 SETUP (Configuration initiale)
**Quand l'utiliser :** Nouveau projet avec des SVG inline partout
**Ce que ça fait :**
1. Détecte tous les SVG inline
2. Les ajoute au composant Icon
3. Remplace tous les SVG inline par `<Icon name="..." />`
4. Génère la documentation
5. Vérifie que tout fonctionne

### ⚡ OPTIMIZE (Optimisation complète)
**Quand l'utiliser :** Projet existant à optimiser
**Ce que ça fait :**
1. Analyse l'utilisation actuelle
2. Consolide les icônes similaires (ex: `check-circle` + `check-circle-1`)
3. Supprime les icônes inutilisées
4. Vérifie le système optimisé
5. Génère le rapport final

### 🔧 MAINTAIN (Maintenance)
**Quand l'utiliser :** Maintenance régulière (mensuelle)
**Ce que ça fait :**
1. Détecte de nouveaux SVG inline
2. Ajoute les nouvelles icônes si nécessaire
3. Vérifie l'utilisation
4. Met à jour la documentation

### 📊 ANALYZE (Analyse)
**Quand l'utiliser :** Avant une release, audit du système
**Ce que ça fait :**
1. Vérifie l'état du système
2. Analyse l'utilisation des icônes
3. Détecte les SVG inline restants
4. Génère des rapports

### 🧹 CLEAN (Nettoyage)
**Quand l'utiliser :** Nettoyage rapide des icônes inutilisées
**Ce que ça fait :**
1. Analyse l'utilisation
2. Supprime les icônes inutilisées
3. Vérifie le système

## 🎯 Cas d'Usage Courants

### Je démarre un nouveau projet
```bash
npm run svg:master setup
```

### J'ai un projet avec plein d'icônes en désordre
```bash
npm run svg:master optimize --dry-run  # Voir ce qui va changer
npm run svg:master optimize            # Optimiser
```

### Je veux renommer des icônes mal nommées
```bash
npm run svg:rename-suggest                              # Voir les suggestions
npm run svg:rename "svg-82ddfdc7" "connection-line"    # Renommer
```

### Je veux juste nettoyer les icônes inutilisées
```bash
npm run svg:master clean --dry-run  # Simulation
npm run svg:master clean            # Nettoyage
```

### Je veux analyser mon système avant une release
```bash
npm run svg:master analyze
```

## 📊 Comprendre les Résultats

### Analyse d'utilisation
```
📈 Statistiques :
   • 91 icônes au total
   • 53 icônes utilisées (58%)      ← Bon si >80%
   • 38 icônes inutilisées (42%)    ← À nettoyer si >20%
```

### Consolidation d'icônes
```
🎯 Consolidation détectée :
   Icône principale : exclamation-triangle
   Icônes à remplacer : warning-triangle-5, exclamation-triangle-fill
   ↳ Ces icônes ont le même rendu visuel
```

## 🔧 Dépannage

### "L'icône n'existe pas"
```bash
npm run svg:docs  # Voir toutes les icônes disponibles
```

### "Erreur de compilation après optimisation"
```bash
npm run svg:verify  # Vérifier l'état du système
```

### "Je veux annuler un renommage"
```bash
npm run svg:rename "nouveau-nom" "ancien-nom"
```

## 💡 Bonnes Pratiques

### Nommage des icônes
- ✅ `edit`, `delete`, `warning`
- ❌ `pencil-edit`, `trash-delete`, `svg-82ddfdc7`

### Maintenance régulière
- Exécuter `npm run svg:master maintain` chaque mois
- Vérifier `npm run svg:master analyze` avant chaque release

### Avant de commiter
```bash
npm run svg:master analyze  # Vérifier l'état
npm run svg:verify          # Valider le système
```

## 🎉 Résultat Final

Après optimisation complète :
- ✅ 100% des icônes utilisées
- ✅ Aucune duplication
- ✅ Noms cohérents et clairs
- ✅ Documentation à jour
- ✅ Bundle optimisé