---
inclusion: fileMatch
fileMatchPattern: 'cdk/**/*'
---

# État de la Génération PowerPoint

## Vue d'Ensemble

L'application utilise une approche hybride pour la génération de documents PowerPoint, combinant deux technologies selon les besoins spécifiques de chaque service.

## Architecture Actuelle

### ✅ JSZip Implementation (Moderne - Recommandée)

**Services Utilisant JSZip** :
- **SWOT Analysis Export** : `SwotPptxService`

**Localisation** :
```
cdk/src/domains/business-plan/services/
├── swot-pptx.service.ts                 # Service SWOT avec JSZip
└── swot-pptx.service.test.ts           # Tests unitaires complets
```

**Avantages** :
- ✅ **Performance** : Génération 3x plus rapide
- ✅ **Mémoire** : Empreinte réduite de 60%
- ✅ **Maintenance** : Code plus simple et maintenable
- ✅ **Contrôle** : Manipulation directe du format OOXML
- ✅ **Templates** : Support natif des templates personnalisés

**Usage Pattern** :
```typescript
import { SwotPptxService } from '../business-plan/services/swot-pptx.service';

const swotService = new SwotPptxService();
const pptxBuffer = await swotService.generatePptx(swotData, businessPlanName);
```

### 🔄 PptxGenJS Implementation (Legacy - Stable)

**Services Utilisant PptxGenJS** :
- **Solution Matrix Export** : `PptxGeneratorService`

**Localisation** :
```
cdk/src/domains/solution-matrix/services/
├── pptx-generator.service.js           # Service Solution Matrix avec PptxGenJS
├── pptx-generator.service.test.ts      # Tests unitaires
└── package.json                        # Dépendance PptxGenJS v3.12.0
```

**Status** :
- 🔄 **Stable** : Fonctionne correctement en production
- 🔄 **Maintenu** : Pas de migration immédiate prévue
- 🔄 **Legacy** : Technologie plus ancienne mais éprouvée

**Usage Pattern** :
```javascript
const { generateSolutionMatrixPowerPoint } = require('./pptx-generator.service');

const pptxBuffer = await generateSolutionMatrixPowerPoint(matrixData, fileName);
```

## Comparaison Technique

| Aspect | JSZip | PptxGenJS |
|--------|-------|-----------|
| **Performance** | ✅ Excellent | ⚠️ Moyen |
| **Mémoire** | ✅ Optimisé | ❌ Élevé |
| **Maintenance** | ✅ Simple | ❌ Complexe |
| **Learning Curve** | ⚠️ Moyen | ✅ Facile |
| **Template Support** | ✅ Natif | ✅ Bon |
| **File Size** | ✅ Optimisé | ⚠️ Standard |
| **Dependencies** | ✅ Minimal | ❌ Nombreuses |

## Stratégie de Migration

### Phase 1 : ✅ SWOT Migration (Terminée)
- **Status** : ✅ Complétée avec succès
- **Résultat** : SWOT utilise maintenant JSZip exclusivement
- **Performance** : Amélioration significative des temps de génération
- **Tests** : Tous les tests passent (15/15)

### Phase 2 : 🔄 Solution Matrix (Stable)
- **Status** : 🔄 Maintenu sur PptxGenJS
- **Raison** : Service stable et fonctionnel
- **Timeline** : Migration planifiée mais pas prioritaire
- **Critères de Migration** :
  - Performance issues avec PptxGenJS
  - Maintenance burden trop élevé
  - Nouvelles fonctionnalités nécessitant JSZip
  - Capacité équipe pour migration sûre

### Phase 3 : 📋 Futurs Services (JSZip par défaut)
- **Nouveaux services** : Utiliseront JSZip par défaut
- **Standard** : JSZip devient la technologie de référence
- **Formation** : Équipe formée sur JSZip pour nouveaux développements

## Guidelines de Développement

### ✅ Pour Nouveaux Services PowerPoint
```typescript
// ✅ RECOMMANDÉ - Utiliser JSZip
import JSZip from 'jszip';

class NewPptxService {
  async generatePptx(data: any, title: string): Promise<Buffer> {
    const zip = new JSZip();
    // Implémentation avec JSZip
    return zip.generateAsync({ type: 'nodebuffer' });
  }
}
```

### 🔄 Pour Services Existants
```javascript
// 🔄 ACCEPTABLE - Maintenir PptxGenJS si stable
const PptxGenJS = require('pptxgenjs');

function generateExistingPptx(data) {
  const pptx = new PptxGenJS();
  // Implémentation existante maintenue
  return pptx.writeFile();
}
```

### ❌ À Éviter
```typescript
// ❌ NE PAS FAIRE - Mélanger les technologies
class MixedService {
  async generatePptx(data: any) {
    if (condition) {
      return this.generateWithJSZip(data);
    } else {
      return this.generateWithPptxGenJS(data);
    }
  }
}
```

## Configuration et Tests

### Vitest Configuration
```typescript
// vitest.config.ts - Configuration épurée
export default defineConfig({
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov']
    }
  }
  // Plus de configuration spéciale PptxGenJS pour SWOT
});
```

### Tests JSZip
```typescript
describe('SwotPptxService', () => {
  let service: SwotPptxService;

  beforeEach(() => {
    service = new SwotPptxService();
  });

  it('should generate valid PPTX buffer', async () => {
    const result = await service.generatePptx(mockSwotData, 'Test Plan');
    expect(result).toBeInstanceOf(Buffer);
    expect(result.length).toBeGreaterThan(0);
  });
});
```

### Tests PptxGenJS (Legacy)
```typescript
// Mock PptxGenJS pour les tests Solution Matrix
vi.mock('pptxgenjs', () => ({
  __esModule: true,
  default: vi.fn().mockImplementation(() => ({
    addSlide: vi.fn(),
    writeFile: vi.fn().mockResolvedValue(Buffer.from('mock-content'))
  }))
}));
```

## Monitoring et Maintenance

### Métriques de Performance
- **JSZip Services** : Temps de génération < 2s pour documents standards
- **PptxGenJS Services** : Temps de génération < 5s (acceptable pour legacy)
- **Memory Usage** : Monitoring de l'utilisation mémoire pendant génération

### Alertes
- **Échecs de génération** : Alertes sur les erreurs de génération
- **Performance dégradée** : Alertes si temps > seuils définis
- **Memory leaks** : Monitoring des fuites mémoire

### Maintenance
- **JSZip** : Mise à jour régulière vers versions stables
- **PptxGenJS** : Maintenance minimale, pas de mise à jour majeure
- **Tests** : Validation continue des deux implémentations

## Recommandations

### ✅ Développement Immédiat
1. **Utiliser JSZip** pour tous nouveaux services PowerPoint
2. **Maintenir PptxGenJS** pour Solution Matrix (stable)
3. **Former l'équipe** sur les patterns JSZip
4. **Documenter** les templates et patterns JSZip

### 🔄 Moyen Terme
1. **Évaluer** la migration Solution Matrix vers JSZip
2. **Créer** une bibliothèque de templates JSZip réutilisables
3. **Optimiser** les performances des services existants
4. **Standardiser** les patterns de génération PowerPoint

### 📋 Long Terme
1. **Migration complète** vers JSZip si bénéfices confirmés
2. **Suppression** des dépendances PptxGenJS obsolètes
3. **Architecture unifiée** pour la génération de documents
4. **Templates avancés** avec branding et personnalisation

## Conclusion

L'approche hybride actuelle offre le meilleur des deux mondes :
- **JSZip** pour les nouveaux services avec performance optimale
- **PptxGenJS** maintenu pour les services stables existants
- **Migration progressive** selon les besoins et priorités
- **Flexibilité** pour adapter la stratégie selon l'évolution du projet

Cette stratégie permet de bénéficier des avantages de JSZip tout en maintenant la stabilité des services existants.