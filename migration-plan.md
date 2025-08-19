# Plan de Migration vers Bootstrap Icons

## 🎯 Objectif
Remplacer le système SVG actuel par Bootstrap Icons pour standardiser les icônes et simplifier la maintenance.

## 📊 État Actuel
- **91 icônes** centralisées dans `Icon.svelte`
- **53 fichiers** utilisent le composant Icon
- **12+ scripts** de maintenance SVG
- **Heroicons installé** mais non utilisé
- **Système mature** avec documentation automatique

## 🚀 Plan de Migration

### Phase 1 : Préparation (1-2h)
1. **Installation Bootstrap Icons**
   ```bash
   cd frontend
   npm install bootstrap-icons
   npm uninstall heroicons  # Nettoyer les dépendances inutilisées
   ```

2. **Mise à jour des steering documents**
   - Documenter le changement vers Bootstrap Icons
   - Mettre à jour les guidelines d'utilisation des icônes

### Phase 2 : Nouveau Composant Icon (2-3h)
1. **Créer le nouveau composant** utilisant Bootstrap Icons
2. **Maintenir l'API existante** (`name`, `size`, `className`)
3. **Mapping des icônes** existantes vers Bootstrap Icons

### Phase 3 : Migration des Icônes (3-4h)
1. **Analyser les 91 icônes** actuelles
2. **Mapper vers Bootstrap Icons** équivalents
3. **Identifier les icônes manquantes** et alternatives
4. **Tester la compatibilité visuelle**

### Phase 4 : Adaptation de l'Outillage (2-3h)
1. **Modifier les scripts de maintenance**
2. **Adapter la génération de documentation**
3. **Mettre à jour les scripts de détection**

### Phase 5 : Tests et Validation (1-2h)
1. **Tests visuels** sur tous les composants
2. **Validation des performances**
3. **Documentation finale**

## 📋 Mapping des Icônes Principales

### Navigation & Actions
- `plus` → `plus-lg`
- `refresh` → `arrow-clockwise`
- `x` → `x-lg`
- `chevron-right` → `chevron-right`
- `menu` → `list`
- `home` → `house`
- `back` → `arrow-left`

### Users & People
- `users` → `people`
- `user` → `person`

### Business & Commerce
- `cube` → `box`
- `badge-check` → `patch-check`
- `company` → `building`

### Actions
- `eye` → `eye`
- `pencil` → `pencil`
- `trash` → `trash`
- `share` → `share`
- `sign-in` → `box-arrow-in-right`
- `security` → `shield-lock`

### Status & Alerts
- `check-circle` → `check-circle`
- `x-circle` → `x-circle`

### Documents & Files
- `document` → `file-text`
- `folder` → `folder`
- `download` → `download`
- `upload` → `upload`
- `save` → `floppy`

## 🔧 Nouveau Composant Icon (Proposition)

```svelte
<script lang="ts">
  export let name: string;
  export let size: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" = "md";
  export let className: string = "";

  const sizeClasses = {
    xs: "w-3 h-3",
    sm: "w-4 h-4", 
    md: "w-5 h-5",
    lg: "w-6 h-6",
    xl: "w-8 h-8",
    "2xl": "w-12 h-12",
  };

  // Mapping des icônes existantes vers Bootstrap Icons
  const iconMapping: Record<string, string> = {
    // Navigation & Actions
    plus: "plus-lg",
    refresh: "arrow-clockwise",
    x: "x-lg",
    "chevron-right": "chevron-right",
    menu: "list",
    home: "house",
    back: "arrow-left",
    
    // Users & People
    users: "people",
    user: "person",
    
    // Business & Commerce
    cube: "box",
    "badge-check": "patch-check",
    company: "building",
    
    // Actions
    eye: "eye",
    pencil: "pencil",
    trash: "trash",
    share: "share",
    "sign-in": "box-arrow-in-right",
    security: "shield-lock",
    
    // Status & Alerts
    "check-circle": "check-circle",
    "x-circle": "x-circle",
    
    // Documents & Files
    document: "file-text",
    folder: "folder",
    download: "download",
    upload: "upload",
    save: "floppy",
    
    // Time & Calendar
    calendar: "calendar",
    clock: "clock",
    
    // Charts & Analytics
    "chart-bar": "bar-chart",
    star: "star",
    
    // Communication
    mail: "envelope",
    phone: "telephone",
    
    // Settings & Tools
    cog: "gear",
    bell: "bell",
    
    // Search & Filter
    search: "search",
    filter: "funnel",
    
    // Vote & Feedback
    "thumb-up": "hand-thumbs-up",
    "thumb-down": "hand-thumbs-down",
    
    // Connections
    "squares-2x2": "grid",
    "archive-box-arrow-down": "archive",
    "chevron-left": "chevron-left",
    "x-mark": "x",
    "light-bulb": "lightbulb",
    "arrow-left": "arrow-left",
    "information-circle": "info-circle",
    "paper-airplane": "send",
    "plus-circle": "plus-circle",
    "minus-circle": "dash-circle",
    "arrow-trending-up": "graph-up-arrow",
    
    // Text Formatting
    "code-inline": "code",
    "list-bullet": "list-ul",
    "list-numbered": "list-ol",
    "code-block": "code-square",
    "horizontal-rule": "hr",
    
    // Status indicators
    "check-fill": "check-circle-fill",
    
    // Matrix grid specific
    "add-row": "plus-square",
    "add-column": "plus-square",
    
    // Autres icônes communes
    "folder-open": "folder-open",
    "download-document": "file-arrow-down",
    "not-found": "question-circle",
    "dropdown-arrow": "chevron-down",
    "new-item": "plus",
    "document-missing": "file-x",
    "warning-triangle-1": "exclamation-triangle",
    "arrow-down-tray": "download",
    "document-text": "file-text",
    "file-pptx": "file-ppt",
  };

  $: bootstrapIconName = iconMapping[name] || name;
  $: classes = `${sizeClasses[size]} ${className}`.trim();
</script>

<i class="bi bi-{bootstrapIconName} {classes}"></i>
```

## 🛠️ Scripts à Adapter

### 1. `find-inline-svgs.js`
- Détecter les utilisations directes de Bootstrap Icons
- Identifier les icônes non centralisées

### 2. `generate-icons-docs.js`
- Générer la documentation avec les icônes Bootstrap
- Afficher les icônes visuellement dans la doc

### 3. `verify-svg-system.js`
- Vérifier la cohérence du mapping
- Détecter les icônes manquantes

## 📚 Mise à jour des Steering Documents

### tech.md
```markdown
## Frontend Dependencies
- **Icons**: Bootstrap Icons 1.x for consistent iconography
- **AWS SDK**: Cognito Identity, credential providers
- **HTTP Client**: Axios
- **Authentication**: OIDC Client TS
- **Document Processing**: Marked (Markdown), DOMPurify, DOCX
- **Date Handling**: date-fns
- **Validation**: Zod schemas
```

### Nouveau fichier : icons.md
```markdown
# Icon System Guidelines

## Bootstrap Icons Integration

The application uses Bootstrap Icons for consistent iconography across all components.

### Usage
```svelte
<Icon name="house" size="md" />
<Icon name="pencil" size="sm" className="text-blue-500" />
```

### Available Sizes
- `xs`: 12px (w-3 h-3)
- `sm`: 16px (w-4 h-4)
- `md`: 20px (w-5 h-5) - default
- `lg`: 24px (w-6 h-6)
- `xl`: 32px (w-8 h-8)
- `2xl`: 48px (w-12 h-12)

### Icon Naming Convention
Use Bootstrap Icons names directly. The component handles the mapping internally.

### Adding New Icons
1. Check if the icon exists in Bootstrap Icons
2. Add mapping in Icon.svelte if needed
3. Update documentation with `npm run svg:docs`
```

## ⚠️ Risques et Mitigation

### Risques Identifiés
1. **Incompatibilité visuelle** - Certaines icônes peuvent avoir un style différent
2. **Icônes manquantes** - Certaines icônes custom peuvent ne pas avoir d'équivalent
3. **Performance** - Changement de méthode de rendu des icônes
4. **Régression** - Risque de casser l'affichage existant

### Stratégies de Mitigation
1. **Tests visuels complets** avant déploiement
2. **Fallback system** pour les icônes manquantes
3. **Migration progressive** par composant
4. **Documentation détaillée** du mapping

## 📈 Bénéfices Attendus

### Maintenance
- **Standardisation** avec une bibliothèque reconnue
- **Moins de code custom** à maintenir
- **Mises à jour automatiques** des icônes

### Performance
- **Optimisation CSS** native de Bootstrap Icons
- **Chargement optimisé** des icônes
- **Réduction de la taille** du bundle

### Développement
- **Écosystème riche** avec 1800+ icônes
- **Documentation officielle** complète
- **Cohérence visuelle** garantie

## 🎯 Prochaines Étapes

1. **Validation du plan** avec l'équipe
2. **Création d'une branche** dédiée à la migration
3. **Implémentation phase par phase**
4. **Tests et validation** à chaque étape
5. **Déploiement progressif**

## 📋 Checklist de Migration

- [ ] Installation Bootstrap Icons
- [ ] Création du nouveau composant Icon
- [ ] Mapping des 91 icônes existantes
- [ ] Tests visuels sur les composants principaux
- [ ] Adaptation des scripts de maintenance
- [ ] Mise à jour de la documentation
- [ ] Tests de performance
- [ ] Validation finale et déploiement

## 🕒 Estimation Totale : 9-14 heures

Cette migration permettra de moderniser le système d'icônes tout en conservant la robustesse de l'architecture existante.