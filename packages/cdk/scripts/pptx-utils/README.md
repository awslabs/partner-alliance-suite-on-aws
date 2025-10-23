# Utilitaires PPTX

Ce dossier contient les utilitaires de développement pour la génération et validation de fichiers PowerPoint (PPTX).

## Scripts disponibles

### 🚀 `generate-swot-pptx.ts`

Générateur de référence pour créer des fichiers PPTX SWOT avec 4 quadrants.

**Usage :**
```bash
cd cdk
npx ts-node scripts/pptx-utils/generate-swot-pptx.ts
```

**Fonctionnalités :**
- Génère un PPTX avec structure XML complète et validée
- 4 quadrants SWOT colorés (Forces, Faiblesses, Opportunités, Risques)
- Données d'exemple intégrées
- Sauvegarde automatique dans `cdk/output/`
- Validation de la signature ZIP

**Sortie :**
- Fichier : `cdk/output/swot-test-[timestamp].pptx`
- Compatible PowerPoint
- Structure XML basée sur le service fonctionnel

### 🔍 `test-pptx-validity.ts`

Validateur de fichiers PPTX générés pour vérifier leur intégrité.

**Usage :**
```bash
cd cdk
# Test du fichier le plus récent
npx ts-node scripts/pptx-utils/test-pptx-validity.ts

# Test d'un fichier spécifique
npx ts-node scripts/pptx-utils/test-pptx-validity.ts output/mon-fichier.pptx
```

**Vérifications :**
- ✅ Signature ZIP valide (504b0304)
- ✅ Structure de fichiers PPTX complète
- ✅ Fichiers XML essentiels présents
- ✅ Contenu des slides analysé
- ✅ Extraction du texte des slides

**Sortie :**
- Rapport détaillé de validation
- Liste des fichiers contenus
- Analyse du contenu XML
- Statut de validation (succès/échec)

## Workflow de développement

### 1. Génération de test
```bash
cd cdk
npx ts-node scripts/pptx-utils/generate-swot-pptx.ts
```

### 2. Validation
```bash
npx ts-node scripts/pptx-utils/test-pptx-validity.ts
```

### 3. Test manuel
Ouvrir le fichier généré dans PowerPoint pour validation finale.

## Architecture technique

### Structure XML de référence

Les utilitaires utilisent la même structure XML que le service Working Backwards fonctionnel :

- `[Content_Types].xml` - Types MIME
- `_rels/.rels` - Relations racine
- `ppt/presentation.xml` - Présentation principale
- `ppt/slides/slide1.xml` - Contenu de la slide
- `ppt/slideLayouts/` - Layouts de slides
- `ppt/slideMasters/` - Masters de slides
- `ppt/theme/theme1.xml` - Thème Office

### Couleurs SWOT standardisées

```typescript
const SWOT_COLORS = {
  strengths: { bg: 'E8F5E8', border: '4CAF50', text: '2E7D32' },    // Vert
  weaknesses: { bg: 'FFEBEE', border: 'F44336', text: 'C62828' },   // Rouge
  opportunities: { bg: 'E3F2FD', border: '2196F3', text: '1565C0' }, // Bleu
  threats: { bg: 'FFF3E0', border: 'FF9800', text: 'E65100' }       // Orange
};
```

### Dimensions PowerPoint (16:9)

```typescript
const LAYOUT_CONFIG = {
  slideWidth: 9144000,   // 10 pouces en EMU
  slideHeight: 6858000,  // 7.5 pouces en EMU
  titleHeight: 457200,   // 0.5 pouce
  marginTop: 571500,     // 0.625 pouce
  marginSide: 228600,    // 0.25 pouce
  marginBottom: 228600,  // 0.25 pouce
  quadrantSpacing: 114300 // 0.125 pouce entre quadrants
};
```

## Utilisation dans les services

Ces utilitaires servent de référence pour :

1. **Service SWOT PPTX** (`src/domains/business-plan/services/swot-pptx.service.ts`)
2. **Nouveaux services PPTX** à développer
3. **Debug et validation** des exports PPTX

## Dépendances

- `jszip` - Manipulation des fichiers ZIP/PPTX
- `fs` - Opérations sur le système de fichiers
- `path` - Gestion des chemins de fichiers

## Notes importantes

- ⚠️ Ces scripts sont des **utilitaires de développement** uniquement
- ⚠️ Ne pas utiliser en production (utiliser les services dans `src/domains/`)
- ✅ Structure XML validée et fonctionnelle dans PowerPoint
- ✅ Compatible avec les standards OpenXML
- ✅ Génère des fichiers de taille appropriée (20-25KB)

## Dépannage

### Erreur "Fichier non trouvé"
```bash
# Vérifier que le dossier output existe
ls -la cdk/output/

# Générer un fichier de test
npx ts-node scripts/pptx-utils/generate-swot-pptx.ts
```

### Erreur "Signature ZIP invalide"
Le fichier généré n'est pas un ZIP valide. Vérifier :
- La génération s'est terminée sans erreur
- Le fichier n'est pas corrompu
- Les permissions de fichier sont correctes

### PowerPoint ne peut pas ouvrir le fichier
1. Valider avec le script de test
2. Vérifier la structure XML
3. Comparer avec un fichier de référence fonctionnel