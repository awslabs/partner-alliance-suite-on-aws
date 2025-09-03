# Standards d'Export PPTX

## Vue d'Ensemble

Ce document définit les standards et bonnes pratiques pour tous les exports PPTX dans l'application AWS Partner Alliance Suite. Ces standards sont basés sur la structure XML OpenXML validée et fonctionnelle.

## Architecture Standard

### Structure de Service Recommandée

Tous les services d'export PPTX doivent suivre cette architecture :

```typescript
export class [Domain]PptxService {
  /**
   * Méthode publique principale d'export
   */
  async generatePptx(
    data: [DomainData],
    options: [DomainExportOptions] = {}
  ): Promise<Buffer> {
    // Validation des données
    this.validateInputData(data);
    
    // Création du fichier PPTX avec JSZip
    const zip = new JSZip();
    
    // Structure OpenXML complète (OBLIGATOIRE)
    this.createPptxStructure(zip, data, options);
    
    // Génération du buffer
    return await zip.generateAsync({ type: 'nodebuffer' });
  }
  
  // Méthodes privées pour la structure XML...
}
```

### Dépendances Requises

```typescript
import JSZip from 'jszip';
import type { [DomainTypes] } from '../../../shared/types/index';
```

## Structure OpenXML Obligatoire

### Fichiers Essentiels

Tous les exports PPTX DOIVENT inclure ces fichiers :

1. **`[Content_Types].xml`** - Définition des types de contenu
2. **`_rels/.rels`** - Relations racine
3. **`ppt/presentation.xml`** - Présentation principale
4. **`ppt/slides/slide1.xml`** - Slide(s) de contenu
5. **`ppt/slides/_rels/slide1.xml.rels`** - Relations de slide
6. **`ppt/slideLayouts/slideLayout1.xml`** - Layout de slide
7. **`ppt/slideLayouts/_rels/slideLayout1.xml.rels`** - Relations de layout
8. **`ppt/slideMasters/slideMaster1.xml`** - Master de slide
9. **`ppt/slideMasters/_rels/slideMaster1.xml.rels`** - Relations de master
10. **`ppt/theme/theme1.xml`** - Thème Office

### Template de Référence

Utiliser comme base la structure validée dans :
- **Service fonctionnel** : `cdk/src/domains/cvp/services/working-backwards-pptx.service.ts`
- **Générateur de référence** : `cdk/generate-swot-pptx.ts`

## Standards de Développement

### ✅ Bonnes Pratiques OBLIGATOIRES

#### 1. Validation des Données
```typescript
private validateInputData(data: DomainData): void {
  if (!data) {
    throw new Error('[Domain] data is required');
  }
  if (!data.title || typeof data.title !== 'string') {
    throw new Error('[Domain] title is required and must be a string');
  }
  // Validation spécifique au domaine...
}
```

#### 2. Gestion des Erreurs
```typescript
try {
  const pptxBuffer = await this.createPptxFile(data, options);
  return pptxBuffer;
} catch (error: any) {
  console.error('❌ Erreur génération PPTX [Domain]:', {
    error: error.message,
    stack: error.stack,
    name: error.name
  });
  throw new Error(`Erreur génération PPTX [Domain]: ${error.message}`);
}
```

#### 3. Échappement XML
```typescript
private escapeXml(text: string): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
```

#### 4. Dimensions Standard
```typescript
const LAYOUT_CONFIG = {
  slideWidth: 9144000,   // 10 pouces en EMU
  slideHeight: 6858000,  // 7.5 pouces en EMU (16:9)
  marginTop: 571500,     // 0.625 pouce
  marginSide: 228600,    // 0.25 pouce
  marginBottom: 228600   // 0.25 pouce
};
```

### ❌ Pratiques INTERDITES

#### 1. Structure XML Incomplète
```typescript
// ❌ INTERDIT - Structure minimale qui ne fonctionne pas
zip.file('ppt/slides/slide1.xml', `<?xml version="1.0"?>
<p:sld xmlns:p="...">
  <p:cSld>
    <!-- Structure incomplète -->
  </p:cSld>
</p:sld>`);
```

#### 2. Namespaces Manquants
```typescript
// ❌ INTERDIT - Namespaces incomplets
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <!-- Manque xmlns:a et xmlns:r -->
```

#### 3. Relations Incorrectes
```typescript
// ❌ INTERDIT - Relations manquantes ou incorrectes
// Toujours inclure TOUS les fichiers de relations
```

## Palette de Couleurs Standard

### Couleurs Métier Approuvées

```typescript
const BRAND_COLORS = {
  // Couleurs principales
  primary: '4472C4',      // Bleu AWS
  secondary: '70AD47',    // Vert
  accent: 'FF9800',       // Orange
  
  // Couleurs SWOT standardisées
  strengths: { bg: 'E8F5E8', border: '4CAF50', text: '2E7D32' },
  weaknesses: { bg: 'FFEBEE', border: 'F44336', text: 'C62828' },
  opportunities: { bg: 'E3F2FD', border: '2196F3', text: '1565C0' },
  threats: { bg: 'FFF3E0', border: 'FF9800', text: 'E65100' },
  
  // Couleurs neutres
  neutral: { bg: 'F5F5F5', border: '9E9E9E', text: '424242' },
  white: 'FFFFFF',
  black: '000000'
};
```

## Tests et Validation

### Tests Obligatoires

Chaque service d'export PPTX DOIT inclure :

#### 1. Tests Unitaires
```typescript
describe('[Domain]PptxService', () => {
  let service: [Domain]PptxService;

  beforeEach(() => {
    service = new [Domain]PptxService();
  });

  it('should generate valid PPTX buffer', async () => {
    const result = await service.generatePptx(mockData);
    expect(result).toBeInstanceOf(Buffer);
    expect(result.length).toBeGreaterThan(0);
  });

  it('should validate input data', async () => {
    await expect(service.generatePptx(null as any))
      .rejects.toThrow('[Domain] data is required');
  });
});
```

#### 2. Tests d'Intégration
```typescript
it('should generate PPTX with correct ZIP signature', async () => {
  const buffer = await service.generatePptx(mockData);
  const signature = buffer.subarray(0, 4);
  expect(signature.toString('hex')).toBe('504b0304');
});
```

#### 3. Validation avec Script Standard
```bash
# Utiliser le script de validation centralisé
npx ts-node test-pptx-validity.ts [fichier-genere].pptx
```

## Gestion des Erreurs Standard

### Messages d'Erreur Standardisés

```typescript
// Format standard des messages d'erreur
throw new Error(`Erreur génération PPTX ${domainName}: ${specificError}`);

// Exemples
throw new Error('Erreur génération PPTX SWOT: Données business plan requises');
throw new Error('Erreur génération PPTX CVP: Titre manquant');
throw new Error('Erreur génération PPTX Matrix: Éléments solution requis');
```

### Logging Standard

```typescript
console.error('❌ Erreur génération PPTX [Domain]:', {
  error: error.message,
  stack: error.stack,
  name: error.name,
  code: error.code,
  domainData: {
    id: data.id,
    title: data.title,
    itemCount: data.items?.length || 0
  }
});
```

## Performance et Optimisation

### Bonnes Pratiques Performance

#### 1. Génération Asynchrone
```typescript
// ✅ CORRECT - Génération asynchrone
return await zip.generateAsync({ type: 'nodebuffer' });
```

#### 2. Gestion Mémoire
```typescript
// ✅ CORRECT - Éviter les fuites mémoire
const zip = new JSZip();
try {
  // Génération...
  return await zip.generateAsync({ type: 'nodebuffer' });
} finally {
  // Nettoyage si nécessaire
}
```

#### 3. Optimisation Contenu
```typescript
// ✅ CORRECT - Limiter le contenu par slide
const MAX_ITEMS_PER_SLIDE = 20;
if (items.length > MAX_ITEMS_PER_SLIDE) {
  // Créer plusieurs slides ou paginer
}
```

## Sécurité

### Validation et Échappement

#### 1. Validation des Entrées
```typescript
// Valider toutes les entrées utilisateur
if (typeof title !== 'string' || title.length > 200) {
  throw new Error('Titre invalide');
}
```

#### 2. Échappement Obligatoire
```typescript
// TOUJOURS échapper le contenu XML
const escapedContent = this.escapeXml(userContent);
```

#### 3. Limitation de Taille
```typescript
// Limiter la taille des exports
const MAX_EXPORT_SIZE = 50 * 1024 * 1024; // 50MB
if (buffer.length > MAX_EXPORT_SIZE) {
  throw new Error('Export trop volumineux');
}
```

## Documentation et Maintenance

### Documentation Requise

Chaque service d'export PPTX DOIT inclure :

1. **JSDoc complet** sur la méthode publique
2. **Exemples d'utilisation** dans les commentaires
3. **Description des options** d'export
4. **Gestion des cas d'erreur**

### Exemple de Documentation

```typescript
/**
 * Génère un fichier PPTX pour l'analyse [Domain]
 * 
 * @param data - Données [domain] à exporter
 * @param options - Options d'export (titre personnalisé, etc.)
 * @returns Buffer du fichier PPTX généré
 * 
 * @throws {Error} Si les données sont invalides
 * @throws {Error} Si la génération échoue
 * 
 * @example
 * ```typescript
 * const service = new [Domain]PptxService();
 * const buffer = await service.generatePptx(data, {
 *   customTitle: 'Mon Export Personnalisé'
 * });
 * fs.writeFileSync('export.pptx', buffer);
 * ```
 */
async generatePptx(
  data: [Domain]Data,
  options: [Domain]ExportOptions = {}
): Promise<Buffer>
```

## Migration des Services Existants

### Checklist de Migration

Pour migrer un service existant vers ces standards :

- [ ] **Sauvegarder** le service existant
- [ ] **Copier** la structure XML de référence
- [ ] **Adapter** aux types de données spécifiques
- [ ] **Ajouter** la validation des données
- [ ] **Implémenter** la gestion d'erreurs standard
- [ ] **Créer** les tests unitaires
- [ ] **Valider** avec le script de test
- [ ] **Tester** l'ouverture dans PowerPoint
- [ ] **Documenter** les changements

### Services à Migrer

1. **SWOT Analysis** - `SwotPptxService` (priorité haute)
2. **Solution Matrix** - `PptxGeneratorService` (migration de PptxGenJS vers JSZip)
3. **Futurs services** - Utiliser ces standards dès le début

## Outils et Scripts

### Scripts de Développement

- **`test-pptx-validity.ts`** - Validation automatique des fichiers PPTX
- **`generate-[domain]-pptx.ts`** - Générateurs de référence par domaine
- **Templates de service** - Structures de base pour nouveaux services

### Commandes Utiles

```bash
# Validation d'un export
npx ts-node test-pptx-validity.ts [fichier].pptx

# Test d'un service
npx jest [service-name].test.ts

# Génération de référence
npx ts-node generate-[domain]-pptx.ts
```

## Évolution et Maintenance

### Versioning

- **Version 1.0** - Standards initiaux basés sur la solution SWOT validée
- **Versions futures** - Évolutions selon les besoins métier

### Points de Contact

- **Architecture** - Référence : `working-backwards-pptx.service.ts`
- **Tests** - Référence : `test-pptx-validity.ts`
- **Documentation** - Ce document de steering

### Amélioration Continue

Ces standards évoluent selon :
- Les retours d'expérience des développeurs
- Les besoins métier émergents
- Les mises à jour des spécifications OpenXML
- Les optimisations de performance identifiées

---

**Note** : Ces standards sont basés sur la solution validée qui génère des fichiers PPTX fonctionnels dans PowerPoint. Tout écart par rapport à ces standards doit être justifié et validé par des tests complets.