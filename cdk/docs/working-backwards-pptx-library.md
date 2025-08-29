# Librairie PPTX Working Backwards

Une librairie TypeScript native pour générer des présentations PowerPoint (.pptx) à partir de données Working Backwards, sans dépendances externes lourdes.

## 🎯 Objectifs

- **Performance**: Génération rapide de fichiers PPTX sans dépendances lourdes
- **Contrôle**: Maîtrise complète du format et du contenu généré
- **Compatibilité**: Fichiers compatibles avec PowerPoint, LibreOffice, Google Slides
- **Flexibilité**: Personnalisation avancée du layout et des styles

## 🏗️ Architecture

### Composants Principaux

```
src/domains/cvp/services/
├── working-backwards-pptx.service.ts    # Service principal de génération
├── types/
│   └── working-backwards-export.types.ts # Types pour l'export
└── handlers/
    └── working-backwards-export-handler.ts # Handler Lambda pour l'API
```

### Technologies Utilisées

- **JSZip**: Création et manipulation d'archives ZIP (format PPTX)
- **TypeScript**: Type safety et développement robuste
- **AWS Lambda**: Déploiement serverless pour l'API d'export

## 📋 Fonctionnalités

### ✅ Implémentées

- [x] Génération de fichiers PPTX valides
- [x] Layout en colonnes pour les 5 questions Working Backwards
- [x] Tri automatique des post-its par nombre de votes
- [x] Couleurs distinctes par colonne
- [x] Échappement XML sécurisé
- [x] Gestion des métadonnées (dates, description)
- [x] Options d'export personnalisables
- [x] Validation des données d'entrée
- [x] Tests unitaires complets
- [x] Handler Lambda pour API REST

### 🔄 En Cours

- [ ] Support des connexions entre post-its
- [ ] Templates de slides multiples
- [ ] Export avec graphiques et diagrammes
- [ ] Thèmes visuels personnalisables

### 🎯 Roadmap

- [ ] Support des images et logos
- [ ] Génération de slides de synthèse
- [ ] Export en PDF intégré
- [ ] Templates par industrie
- [ ] Animations PowerPoint

## 🚀 Utilisation

### Service PPTX

```typescript
import { WorkingBackwardsPptxService } from './services/working-backwards-pptx.service';
import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from './types';

const service = new WorkingBackwardsPptxService();

const analysisData: WorkingBackwardsAnalysis = {
  id: 'analysis-001',
  cvpId: 'cvp-001',
  title: 'Mon Analyse Working Backwards',
  description: 'Description de l\'analyse',
  currentStep: 'customer',
  status: 'draft',
  createdAt: '2024-01-15T10:00:00Z',
  updatedAt: '2024-01-15T15:30:00Z',
  createdBy: 'user@example.com'
};

const postItsData: WorkingBackwardsPostIt[] = [
  {
    id: 'postit-1',
    analysisId: 'analysis-001',
    question: 'customer',
    content: 'Client cible identifié',
    votes: 5,
    position: { x: 100, y: 200 },
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: '2024-01-15T10:30:00Z',
    createdBy: 'user@example.com'
  }
  // ... autres post-its
];

const options = {
  customTitle: 'Titre Personnalisé',
  includeVotes: true,
  includeConnections: false
};

// Générer le fichier PPTX
const pptxBuffer = await service.generatePptx(analysisData, postItsData, options);

// Sauvegarder ou retourner le fichier
fs.writeFileSync('output.pptx', pptxBuffer);
```

### API Lambda

```bash
# Endpoint d'export
POST /cvp/{cvpId}/working-backwards/export

# Body de la requête
{
  "analysisData": { /* WorkingBackwardsAnalysis */ },
  "postItsData": [ /* WorkingBackwardsPostIt[] */ ],
  "options": {
    "customTitle": "Titre personnalisé",
    "includeVotes": true,
    "includeConnections": false
  }
}

# Réponse
Content-Type: application/vnd.openxmlformats-officedocument.presentationml.presentation
Content-Disposition: attachment; filename="Working_Backwards_Analysis_2024-01-15.pptx"
```

### Exemple Complet

```bash
# Exécuter l'exemple de démonstration
cd cdk
npx ts-node examples/working-backwards-pptx-example.ts
```

## 🎨 Structure du PPTX Généré

### Layout Principal

```
┌─────────────────────────────────────────────────────────────────┐
│                    Titre de l'Analyse                          │
│                   Métadonnées (dates)                          │
├─────────┬─────────┬─────────┬─────────┬─────────────────────────┤
│ Qui est │ Quel est│ Quelle  │ Comment │ À quoi ressemble        │
│ le      │ le      │ est la  │ sait-on │ l'expérience           │
│ client? │ problème│ grande  │ ce que  │ client?                │
│         │ /opport.│ idée?   │ veut le │                        │
│         │         │         │ client? │                        │
├─────────┼─────────┼─────────┼─────────┼─────────────────────────┤
│ • Post- │ • Post- │ • Post- │ • Post- │ • Post-it 1 (8 votes)  │
│   it 1  │   it 1  │   it 1  │   it 1  │ • Post-it 2 (5 votes)  │
│ (votes) │ (votes) │ (votes) │ (votes) │ • Post-it 3 (3 votes)  │
│ • Post- │ • Post- │ • Post- │ • Post- │                        │
│   it 2  │   it 2  │   it 2  │   it 2  │                        │
│ • ...   │ • ...   │ • ...   │ • ...   │                        │
└─────────┴─────────┴─────────┴─────────┴─────────────────────────┘
```

### Couleurs par Colonne

| Question | Couleur | Code Hex |
|----------|---------|----------|
| Customer | Bleu | `#1976D2` |
| Problem | Vert | `#388E3C` |
| Big Idea | Orange | `#F57C00` |
| Validation | Rose | `#C2185B` |
| Experience | Violet | `#7B1FA2` |

## 🧪 Tests

### Exécution des Tests

```bash
# Tests du service PPTX
npx jest test/domains/cvp/services/working-backwards-pptx.service.test.ts --verbose

# Tests du handler Lambda
npx jest test/domains/cvp/handlers/working-backwards-export-handler.test.ts --verbose

# Tous les tests Working Backwards
npx jest --testPathPattern="working-backwards" --verbose
```

### Couverture de Tests

- ✅ Génération de fichiers PPTX valides
- ✅ Gestion des données vides
- ✅ Validation des entrées
- ✅ Échappement des caractères spéciaux
- ✅ Options d'export personnalisées
- ✅ Gestion d'erreurs
- ✅ Handler Lambda complet
- ✅ Validation CORS

## 🔧 Format PPTX Technique

### Structure ZIP

```
presentation.pptx
├── [Content_Types].xml          # Types MIME
├── _rels/
│   └── .rels                    # Relations racine
├── ppt/
│   ├── presentation.xml         # Présentation principale
│   ├── _rels/
│   │   └── presentation.xml.rels # Relations présentation
│   ├── slides/
│   │   ├── slide1.xml           # Slide principal
│   │   └── _rels/
│   │       └── slide1.xml.rels  # Relations slide
│   ├── slideLayouts/
│   │   ├── slideLayout1.xml     # Layout de slide
│   │   └── _rels/
│   │       └── slideLayout1.xml.rels
│   ├── slideMasters/
│   │   ├── slideMaster1.xml     # Master slide
│   │   └── _rels/
│   │       └── slideMaster1.xml.rels
│   └── theme/
│       └── theme1.xml           # Thème visuel
```

### Unités de Mesure

- **EMU (English Metric Units)**: Unité de base PowerPoint
- **1 pouce = 914,400 EMU**
- **1 cm ≈ 360,000 EMU**

### Dimensions Standard

```typescript
const LAYOUT_CONFIG = {
  slideWidth: 9144000,   // 10 pouces
  slideHeight: 6858000,  // 7.5 pouces
  titleHeight: 914400,   // 1 pouce
  columnSpacing: 50000,  // Espacement colonnes
  marginTop: 1371600,    // Marge du haut
  marginSide: 457200     // Marge latérale
};
```

## 🐛 Dépannage

### Erreurs Communes

#### Fichier PPTX Corrompu
```
Cause: XML mal formé ou structure ZIP invalide
Solution: Vérifier l'échappement XML et la structure des fichiers
```

#### Taille de Fichier Excessive
```
Cause: Trop de contenu ou données non optimisées
Solution: Limiter le nombre de post-its ou optimiser le contenu
```

#### Erreur de Validation
```
Cause: Données d'entrée invalides
Solution: Vérifier les types et la structure des données
```

### Debugging

```typescript
// Activer les logs détaillés
console.log('PPTX generation debug:', {
  analysisTitle: analysisData.title,
  postItsCount: postItsData.length,
  bufferSize: pptxBuffer.length
});

// Vérifier la signature ZIP
const zipSignature = pptxBuffer.subarray(0, 4);
console.log('ZIP signature:', zipSignature.toString('hex')); // Doit être '504b0304'
```

## 📚 Ressources

### Documentation Officielle

- [Open XML SDK Documentation](https://docs.microsoft.com/en-us/office/open-xml/open-xml-sdk)
- [PowerPoint Open XML Format](https://docs.microsoft.com/en-us/openspecs/office_standards/ms-pptx/)
- [JSZip Documentation](https://stuk.github.io/jszip/)

### Outils Utiles

- **PowerPoint**: Visualisation et test des fichiers générés
- **7-Zip**: Inspection de la structure ZIP des fichiers PPTX
- **XML Validator**: Validation de la syntaxe XML

### Exemples de Référence

- `examples/working-backwards-pptx-example.ts`: Exemple complet d'utilisation
- `test/`: Tests unitaires avec cas d'usage variés
- `docs/`: Documentation technique détaillée

## 🤝 Contribution

### Ajout de Nouvelles Fonctionnalités

1. **Créer une branche**: `git checkout -b feature/nouvelle-fonctionnalite`
2. **Implémenter**: Ajouter le code dans `working-backwards-pptx.service.ts`
3. **Tester**: Créer des tests dans le dossier `test/`
4. **Documenter**: Mettre à jour cette documentation
5. **Pull Request**: Soumettre pour review

### Standards de Code

- **TypeScript strict**: Tous les types doivent être explicites
- **Tests obligatoires**: Couverture > 90%
- **Documentation**: Commentaires JSDoc pour toutes les méthodes publiques
- **Validation**: Validation stricte des données d'entrée

Cette librairie PPTX native offre une solution performante et flexible pour générer des présentations Working Backwards directement depuis votre application TypeScript/Node.js.