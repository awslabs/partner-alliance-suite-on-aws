# Scripts de Maintenance SVG

Ce dossier contient des scripts pour centraliser et maintenir les icônes SVG dans le projet Svelte.

## 📋 Scripts Disponibles

### 1. `find-inline-svgs.js` - Détection des SVG inline
```bash
npm run svg:find
```

**Fonction :** Scanne tous les fichiers `.svelte` pour identifier les SVG inline qui pourraient être centralisés.

**Sortie :**
- Liste tous les SVG inline trouvés
- Indique le fichier et le numéro de ligne
- Suggère des noms d'icônes
- Affiche le contexte du code
- Extrait les données de path et attributs

### 2. `add-all-svgs.js` - Ajout automatique de TOUTES les icônes
```bash
npm run svg:add-all
```

**Fonction :** Ajoute automatiquement TOUTES les icônes SVG inline trouvées au composant Icon.

**Actions :**
- Scanne tous les fichiers Svelte
- Extrait tous les SVG inline
- Génère des noms d'icônes uniques
- Ajoute toutes les icônes au composant Icon.svelte
- Met à jour la documentation

### 3. `replace-inline-svgs.js` - Remplacement automatique
```bash
npm run svg:replace
```

**Fonction :** Remplace automatiquement tous les SVG inline par des composants Icon.

**Actions :**
- Identifie tous les SVG inline
- Les remplace par `<Icon name="..." />`
- Ajoute automatiquement les imports nécessaires
- Préserve les classes CSS et tailles

### 4. `generate-icons-docs.js` - Documentation HTML
```bash
npm run svg:docs
```

**Fonction :** Génère une documentation HTML interactive de toutes les icônes disponibles.

**Sortie :**
- Fichier `docs/icons-reference.html`
- Interface de recherche
- Aperçu visuel de chaque icône
- Code d'utilisation copiable
- Responsive design

### 5. `svg-maintenance.js` - Maintenance complète (Avancé)
```bash
npm run svg:maintenance
```

**Fonction :** Script complet pour automatiser la centralisation des SVG.

**Actions :**
- Détecte les SVG inline
- Met à jour le composant `Icon.svelte`
- Remplace automatiquement les SVG par des composants `Icon`
- Génère la documentation

### 6. `fix-icon-imports.js` - Correction des imports
```bash
npm run svg:fix-imports
```

**Fonction :** Corrige automatiquement tous les imports Icon incorrects (sans extension .svelte).

### 7. `verify-svg-system.js` - Vérification du système
```bash
npm run svg:verify
```

**Fonction :** Vérifie l'état complet du système SVG et génère un rapport.

**Vérifications :**
- Nombre d'icônes dans le composant
- SVG inline restants
- Utilisation correcte des composants Icon
- État de la documentation

### 8. Script complet - Tout en une fois
```bash
npm run svg:complete
```

**Fonction :** Exécute automatiquement l'ajout de toutes les icônes ET leur remplacement.

## 🚀 Workflow Recommandé

### Option A : Automatique (Recommandé)

#### Étape unique : Tout automatiser
```bash
npm run svg:complete
```
Cette commande va :
1. Ajouter automatiquement TOUTES les icônes SVG inline au composant Icon
2. Remplacer automatiquement tous les SVG inline par des composants Icon
3. Ajouter les imports nécessaires
4. Générer la documentation

### Option B : Étape par étape

#### Étape 1 : Identifier les SVG inline
```bash
npm run svg:find
```
Examinez la sortie pour voir quels SVG peuvent être centralisés.

#### Étape 2 : Ajouter toutes les icônes automatiquement
```bash
npm run svg:add-all
```
Ajoute automatiquement toutes les icônes trouvées au composant Icon.

#### Étape 3 : Remplacer tous les SVG inline
```bash
npm run svg:replace
```
Remplace automatiquement tous les SVG inline par des composants Icon.

#### Étape 4 : Générer la documentation
```bash
npm run svg:docs
```
Génère la documentation HTML interactive.

### Option C : Manuel (Pour un contrôle total)

Pour chaque SVG identifié :

1. **Ajoutez l'icône au composant Icon :**
   ```typescript
   // Dans src/lib/components/ui/Icon.svelte
   const iconPaths: Record<string, string> = {
     // ... icônes existantes
     "nouveau-nom": "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
   };
   ```

2. **Remplacez le SVG inline :**
   ```svelte
   <!-- Avant -->
   <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
     <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
   </svg>

   <!-- Après -->
   <Icon name="nouveau-nom" size="lg" className="h-6 w-6" />
   ```

3. **Ajoutez l'import si nécessaire :**
   ```svelte
   <script>
     import Icon from '$lib/components/ui/Icon.svelte';
   </script>
   ```

## 📁 Structure des Fichiers

```
frontend/
├── scripts/
│   ├── find-inline-svgs.js      # Détection des SVG inline
│   ├── generate-icons-docs.js   # Génération de la documentation
│   ├── svg-maintenance.js       # Maintenance automatique (avancé)
│   └── README.md               # Ce fichier
├── src/lib/components/ui/
│   └── Icon.svelte             # Composant centralisé des icônes
└── docs/
    └── icons-reference.html    # Documentation générée
```

## 🎨 Utilisation du Composant Icon

### Syntaxe de base
```svelte
<Icon name="nom-icone" />
```

### Avec tailles
```svelte
<Icon name="home" size="xs" />   <!-- 12px -->
<Icon name="home" size="sm" />   <!-- 16px -->
<Icon name="home" size="md" />   <!-- 20px (défaut) -->
<Icon name="home" size="lg" />   <!-- 24px -->
<Icon name="home" size="xl" />   <!-- 32px -->
<Icon name="home" size="2xl" />  <!-- 48px -->
```

### Avec classes CSS personnalisées
```svelte
<Icon name="home" className="text-blue-500 hover:text-blue-700" />
```

### Exemple complet
```svelte
<script>
  import Icon from '$lib/components/ui/Icon.svelte';
</script>

<button class="btn">
  <Icon name="plus" size="sm" />
  Ajouter
</button>
```

## 🔧 Personnalisation

### Ajouter une nouvelle icône
1. Trouvez le path data de votre SVG
2. Ajoutez-le au dictionnaire `iconPaths` dans `Icon.svelte`
3. Utilisez `npm run svg:docs` pour mettre à jour la documentation

### Modifier le style par défaut
Éditez les styles dans le composant `Icon.svelte` :
- `sizeClasses` : Tailles disponibles
- Styles SVG : `stroke`, `fill`, `stroke-width`, etc.

## 🐛 Dépannage

### "Module not found"
Assurez-vous d'être dans le dossier `frontend/` :
```bash
cd frontend
npm run svg:find
```

### "Permission denied"
Rendez les scripts exécutables :
```bash
chmod +x scripts/*.js
```

### SVG non détecté
Le script cherche les patterns `<svg>...</svg>`. Vérifiez que vos SVG sont bien formés.

## 📝 Notes

- Les scripts ignorent automatiquement le fichier `Icon.svelte` lui-même
- La documentation est générée en français
- Les noms d'icônes sont automatiquement suggérés basés sur le contenu et le contexte
- Le script de maintenance automatique est expérimental - testez d'abord sur une branche

## 🤝 Contribution

Pour ajouter de nouvelles fonctionnalités aux scripts :
1. Modifiez les fichiers JavaScript
2. Testez avec `npm run svg:find` ou `npm run svg:docs`
3. Mettez à jour cette documentation si nécessaire