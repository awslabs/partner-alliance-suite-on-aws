---
inclusion: fileMatch
fileMatchPattern: 'frontend/**/*'
---

# Icon System Guidelines

## Bootstrap Icons Integration

L'application utilise Bootstrap Icons pour une iconographie cohérente à travers tous les composants.

## Architecture du Système d'Icônes

### Composant Icon Centralisé
- **Localisation** : `frontend/src/lib/components/ui/Icon.svelte`
- **API Unifiée** : `<Icon name="icon-name" size="md" className="..." />`
- **Mapping Automatique** : Conversion des noms vers Bootstrap Icons
- **Tailles Standardisées** : xs, sm, md, lg, xl, 2xl

### Utilisation Standard
```svelte
<script>
  import Icon from '$lib/components/ui/Icon.svelte';
</script>

<!-- Utilisation basique -->
<Icon name="house" />

<!-- Avec taille et classes -->
<Icon name="pencil" size="sm" className="text-blue-500" />

<!-- Dans un bouton -->
<button class="btn btn-primary">
  <Icon name="plus" size="sm" />
  Ajouter
</button>
```

## Tailles Disponibles

| Taille | Pixels | Classes Tailwind | Usage |
|--------|--------|------------------|-------|
| `xs`   | 12px   | `w-3 h-3`       | Icônes très petites, badges |
| `sm`   | 16px   | `w-4 h-4`       | Boutons, liens, texte inline |
| `md`   | 20px   | `w-5 h-5`       | **Défaut**, usage général |
| `lg`   | 24px   | `w-6 h-6`       | Titres, actions principales |
| `xl`   | 32px   | `w-8 h-8`       | Headers, navigation |
| `2xl`  | 48px   | `w-12 h-12`     | Illustrations, états vides |

## Conventions de Nommage

### Noms d'Icônes Bootstrap
Utiliser directement les noms Bootstrap Icons. Le composant gère le mapping interne.

```svelte
<!-- ✅ CORRECT - Noms Bootstrap Icons -->
<Icon name="house" />
<Icon name="pencil" />
<Icon name="trash" />
<Icon name="check-circle" />

<!-- ❌ ÉVITER - Noms custom non mappés -->
<Icon name="home-icon" />
<Icon name="edit-button" />
```

### Mapping des Icônes Legacy
Le système maintient un mapping pour les icônes existantes :

```typescript
const iconMapping = {
  // Legacy → Bootstrap Icons
  "home": "house",
  "pencil": "pencil", 
  "trash": "trash",
  "user": "person",
  "users": "people",
  // ...
};
```

## Ajout de Nouvelles Icônes

### 1. Vérifier la Disponibilité
Consulter [Bootstrap Icons](https://icons.getbootstrap.com/) pour vérifier si l'icône existe.

### 2. Utilisation Directe
```svelte
<!-- Si l'icône existe dans Bootstrap Icons -->
<Icon name="bootstrap-icon-name" />
```

### 3. Mapping Custom (si nécessaire)
```typescript
// Dans Icon.svelte, ajouter au mapping
const iconMapping = {
  // ...
  "custom-name": "bootstrap-icon-name",
};
```

### 4. Mise à jour de la Documentation
```bash
cd frontend
npm run svg:docs  # Génère la documentation HTML
```

## Scripts de Maintenance

### Commandes Disponibles
```bash
cd frontend

# Vérifier le système d'icônes
npm run svg:verify

# Détecter les SVG inline non centralisés
npm run svg:find

# Générer la documentation interactive
npm run svg:docs

# Vérifier l'utilisation des icônes
npm run svg:check-usage

# Nettoyer les icônes inutilisées
npm run svg:clean-unused
```

### Workflow de Maintenance
1. **Détection** : `npm run svg:find` pour identifier les SVG inline
2. **Centralisation** : Ajouter au composant Icon si nécessaire
3. **Remplacement** : Remplacer les SVG par `<Icon name="..." />`
4. **Documentation** : `npm run svg:docs` pour mettre à jour
5. **Vérification** : `npm run svg:verify` pour valider

## Bonnes Pratiques

### ✅ À Faire
- **Utiliser le composant Icon** pour toutes les icônes
- **Importer une seule fois** par fichier : `import Icon from '$lib/components/ui/Icon.svelte'`
- **Utiliser les tailles standardisées** (xs, sm, md, lg, xl, 2xl)
- **Préserver les classes CSS** existantes avec `className`
- **Tester visuellement** après changement d'icône

### ❌ À Éviter
- **SVG inline** dans les composants (utiliser Icon à la place)
- **Tailles custom** en dur (utiliser les tailles standardisées)
- **Imports multiples** du composant Icon dans le même fichier
- **Noms d'icônes inventés** (vérifier Bootstrap Icons d'abord)
- **Modification directe** du composant Icon sans documentation

## Migration depuis l'Ancien Système

### Remplacement des SVG Inline
```svelte
<!-- ❌ AVANT - SVG inline -->
<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
        d="M12 4v16m8-8H4" />
</svg>

<!-- ✅ APRÈS - Composant Icon -->
<Icon name="plus" size="md" />
```

### Préservation des Classes CSS
```svelte
<!-- Classes CSS préservées -->
<Icon name="pencil" className="text-blue-500 hover:text-blue-700" />
```

## Dépannage

### Icône Non Affichée
1. **Vérifier le nom** : Consulter Bootstrap Icons
2. **Vérifier le mapping** : Regarder dans Icon.svelte
3. **Vérifier l'import** : `import Icon from '$lib/components/ui/Icon.svelte'`

### Performance
- **Bootstrap Icons** utilise des classes CSS optimisées
- **Pas de JavaScript** requis pour le rendu
- **Cache navigateur** efficace pour les icônes

### Styles Custom
```svelte
<!-- Styles avec classes Tailwind -->
<Icon name="heart" className="text-red-500 hover:text-red-700" />

<!-- Styles avec CSS custom -->
<Icon name="star" className="custom-star-style" />
```

## Documentation Interactive

La documentation HTML interactive est générée automatiquement :
- **Localisation** : `frontend/docs/icons-reference.html`
- **Contenu** : Toutes les icônes disponibles avec aperçu visuel
- **Recherche** : Interface de recherche intégrée
- **Code** : Exemples d'utilisation copiables

### Génération
```bash
cd frontend
npm run svg:docs
```

## Évolution Future

### Ajouts Prévus
- **Icônes custom** pour les besoins spécifiques métier
- **Variantes de taille** supplémentaires si nécessaire
- **Thèmes d'icônes** (outline, filled, etc.)

### Maintenance Continue
- **Audit régulier** des icônes inutilisées
- **Mise à jour** Bootstrap Icons selon les releases
- **Optimisation** du mapping et des performances

Cette architecture garantit une iconographie cohérente, maintenable et performante à travers toute l'application.