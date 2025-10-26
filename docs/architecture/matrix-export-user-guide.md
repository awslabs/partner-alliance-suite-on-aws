# Guide d'Utilisation - Export PPTX des Matrices

## 🎯 Accès à la Fonctionnalité

### Étape 1 : Navigation
1. Accédez à un Business Plan existant
2. Cliquez sur l'onglet **"Matrix"**
3. Assurez-vous qu'une matrice existe (sinon créez-en une)

### Étape 2 : Export
1. Localisez le bouton d'export (icône de téléchargement bleue) dans la barre d'actions
2. Cliquez sur le bouton pour lancer l'export
3. Le fichier PPTX se télécharge automatiquement

## 📊 Contenu Exporté

### Matrice de Solutions
- **Grille complète** : Verticals (colonnes) × Horizontals (lignes)
- **Contenu des cellules** : Textes personnalisés, notes, références liées
- **Couleurs** : Cellules vides vs remplies avec couleurs distinctes
- **Métadonnées** : Nom, description, statut de la matrice

### Roadmap (si disponible)
- **Timeline** : Trimestres générés automatiquement
- **Workstreams** : Chantiers avec couleurs personnalisées
- **Activités** : Barres d'activités avec durées et statuts
- **Milestones** : Points de contrôle avec statuts

## 📁 Fichier Généré

### Format du Nom
```
[NomMatrice]_[Type]_[Date].pptx
```

**Exemples :**
- `Matrice_Solutions_AWS_complet_2024-09-05.pptx` (matrice + roadmap)
- `Matrice_Solutions_AWS_matrice_2024-09-05.pptx` (matrice seule)

### Structure du Fichier
- **Slide 1** : Matrice de solutions (toujours incluse)
- **Slide 2** : Roadmap (si disponible)
- **Format** : Compatible PowerPoint 2016+

## ⚙️ Options d'Export (Automatiques)

### Configuration par Défaut
- ✅ **Matrice incluse** : Toujours exportée
- ✅ **Roadmap incluse** : Si disponible dans la matrice
- ✅ **Titre personnalisé** : "Matrice de Solutions - [Nom]"

### Détection Automatique
- **Roadmap disponible** → Export complet (matrice + roadmap)
- **Pas de roadmap** → Export matrice seule
- **Titre** → Basé sur le nom de la matrice

## 🔧 Dépannage

### Problèmes Courants

#### Le bouton n'apparaît pas
- ✅ Vérifiez que vous êtes dans l'onglet "Matrix"
- ✅ Assurez-vous qu'une matrice existe
- ✅ Rechargez la page si nécessaire

#### Erreur lors de l'export
- ✅ Vérifiez votre connexion internet
- ✅ Assurez-vous que la matrice contient des données
- ✅ Réessayez après quelques secondes

#### Fichier corrompu
- ✅ Vérifiez que le téléchargement est complet
- ✅ Essayez d'ouvrir avec PowerPoint 2016 ou plus récent
- ✅ Contactez le support si le problème persiste

### Messages d'Erreur

| Erreur | Cause | Solution |
|--------|-------|----------|
| "Matrix data is required" | Matrice vide | Ajoutez du contenu à la matrice |
| "Export failed" | Erreur serveur | Réessayez dans quelques minutes |
| "Network error" | Connexion | Vérifiez votre connexion internet |

## 📈 Utilisation Avancée

### Optimisation du Contenu
1. **Cellules** : Ajoutez du contenu significatif dans les cellules
2. **Références** : Liez des références clients et offres
3. **Roadmap** : Créez une roadmap détaillée pour un export complet
4. **Noms** : Utilisez des noms descriptifs pour la matrice

### Bonnes Pratiques
- **Contenu** : Évitez les cellules vides pour un meilleur rendu
- **Noms** : Utilisez des noms courts et descriptifs
- **Roadmap** : Planifiez la roadmap avant l'export
- **Révision** : Vérifiez le contenu avant l'export

## 🎨 Personnalisation Future

### Fonctionnalités Prévues
- **Options d'export** : Modal avec choix détaillés
- **Templates** : Templates PowerPoint personnalisés
- **Formats** : Support PDF et autres formats
- **Prévisualisation** : Aperçu avant téléchargement

### Demandes de Fonctionnalités
Pour demander de nouvelles fonctionnalités :
1. Contactez l'équipe de développement
2. Décrivez votre cas d'usage
3. Proposez des améliorations spécifiques

---

## 📞 Support

En cas de problème ou de question :
- **Documentation** : Consultez ce guide
- **Logs** : Vérifiez la console du navigateur (F12)
- **Support** : Contactez l'équipe technique

**Version** : 1.0 - Septembre 2024