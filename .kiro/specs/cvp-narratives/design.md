# Design Document - Narratives CVP

## Overview

Cette fonctionnalité étend le système de narratives existant pour supporter les CVP en réutilisant au maximum l'architecture actuelle. Le système génère des narratives au format Press Release basés sur les données Working Backwards et les informations de l'offre packagée associée. L'interface utilisateur maintient la cohérence en utilisant le terme "Narrative" tandis que le prompt de génération demande spécifiquement une Press Release.

## Architecture

### Composants Existants Réutilisés

1. **NarrativeBlock.svelte** - Composant principal réutilisé sans modification
2. **NarrativeService** - Service étendu pour supporter le sourceType 'cvp'
3. **Types TypeScript** - Interfaces existantes déjà compatibles
4. **ActionBar** - Système d'actions réutilisé pour la cohérence UX

### Nouveaux Composants

Aucun nouveau composant n'est nécessaire. L'architecture existante est suffisamment flexible pour supporter les CVP.

## Components and Interfaces

### 1. Intégration dans la Page CVP

**Fichier:** `frontend/src/routes/dashboard/cvp/[id]/+page.svelte`

```svelte
<!-- Section Narrative CVP - Ajoutée après Working Backwards -->
{#if $selectedCVP?.id && hasWorkingBackwardsData}
  <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="text-xl font-semibold text-gray-900">
          Narrative CVP
        </h2>
        <p class="text-gray-600 text-sm">
          Document de synthèse basé sur l'analyse Working Backwards
        </p>
      </div>
    </div>

    <NarrativeBlock
      sourceType="cvp"
      sourceId={$selectedCVP.id}
      sourceName={$selectedCVP.title}
      onNarrativeGenerated={(narrative) => {
        logger.debug("Narrative CVP généré", { narrative });
      }}
    />
  </div>
{:else}
  <!-- Message d'état si Working Backwards incomplet -->
  <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div class="hero min-h-48">
      <div class="hero-content text-center">
        <div class="max-w-md">
          <Icon name="document" size="xl" className="mx-auto text-base-content/30 mb-4" />
          <h4 class="text-lg font-bold">Narrative non disponible</h4>
          <div class="alert bg-gray-50 border-gray-200 text-gray-700 mt-4 mb-4">
            <Icon name="lightbulb" size="sm" />
            <div class="text-sm">
              <strong>Complétez d'abord l'analyse Working Backwards</strong>
              <p class="mt-2">Le narrative nécessite une analyse Working Backwards complète pour générer un contenu de qualité.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}
```

### 2. Extension du Service Narrative

**Fichier:** `frontend/src/lib/services/narrative.service.ts`

Le service existant supporte déjà les CVP via :
- `getNarrativesForCVP(cvpId: string)`
- `getNarrativesBySourceType(sourceType, sourceId)` avec support de 'cvp'

Aucune modification nécessaire.

### 3. Logique de Condition d'Affichage

**Fonction:** Déterminer si l'analyse Working Backwards est suffisante

```typescript
// Dans la page CVP
$: hasWorkingBackwardsData = checkWorkingBackwardsCompleteness($workingBackwardsStore.currentAnalysis);

function checkWorkingBackwardsCompleteness(analysis: any): boolean {
  if (!analysis) return false;
  
  // Vérifier que les éléments essentiels sont présents
  const hasEssentialElements = 
    analysis.pressRelease?.content?.trim() ||
    analysis.faq?.length > 0 ||
    analysis.customerExperience?.content?.trim();
    
  return hasEssentialElements;
}
```

## Data Models

### Types Existants Réutilisés

Les types existants dans `shared-types.ts` supportent déjà les CVP :

```typescript
export interface Narrative {
  id: string;
  version: number;
  cvpId?: string;            // ✅ Déjà supporté
  content: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  isGenerated: boolean;
}

export type NarrativeSource = 'solution-matrix' | 'cvp' | 'business-plan'; // ✅ 'cvp' déjà inclus

export interface GenerateNarrativeRequest {
  cvpId?: string;            // ✅ Déjà supporté
  userId: string;
  modelId: string;
}
```

### Données Sources pour la Génération

**Working Backwards Data:**
```typescript
interface WorkingBackwardsAnalysis {
  pressRelease?: {
    content: string;
    title?: string;
  };
  faq?: Array<{
    question: string;
    answer: string;
  }>;
  customerExperience?: {
    content: string;
  };
  // Autres éléments Working Backwards...
}
```

**Packaged Offering Data:**
```typescript
interface PackagedOffering {
  name: string;
  description: string;
  services: string[];
  benefits: string[];
  targetAudience?: string;
  // Autres propriétés...
}
```

## Error Handling

### Gestion des États d'Erreur

1. **Working Backwards Incomplet**
   - Affichage d'un message explicatif
   - Suggestion d'actions à effectuer
   - Pas de bouton de génération

2. **Erreurs de Génération**
   - Réutilisation du système d'erreur existant du NarrativeBlock
   - Messages d'erreur contextualisés pour les CVP

3. **Données Manquantes**
   - Validation côté frontend avant envoi
   - Messages d'erreur spécifiques selon les données manquantes

### Validation des Prérequis

```typescript
function validateCVPNarrativePrerequisites(cvp: CVP, workingBackwards: any, packagedOffering?: any): ValidationResult {
  const errors: string[] = [];
  
  if (!workingBackwards) {
    errors.push("Analyse Working Backwards manquante");
  } else {
    if (!workingBackwards.pressRelease?.content?.trim() && 
        !workingBackwards.faq?.length && 
        !workingBackwards.customerExperience?.content?.trim()) {
      errors.push("L'analyse Working Backwards doit contenir au moins un élément (Press Release, FAQ, ou Customer Experience)");
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}
```

## Testing Strategy

### Tests d'Intégration

1. **Test de Rendu Conditionnel**
   ```typescript
   describe('CVP Narrative Integration', () => {
     it('should show narrative section when working backwards is complete', () => {
       // Test avec données Working Backwards complètes
     });
     
     it('should show placeholder when working backwards is incomplete', () => {
       // Test avec données Working Backwards incomplètes
     });
   });
   ```

2. **Test de Génération**
   ```typescript
   describe('CVP Narrative Generation', () => {
     it('should generate narrative with working backwards and packaged offering data', () => {
       // Test de génération avec toutes les données
     });
     
     it('should generate narrative with working backwards data only', () => {
       // Test de génération sans offre packagée
     });
   });
   ```

### Tests Unitaires

1. **Validation des Prérequis**
   - Test des différents cas de données manquantes
   - Test des seuils de complétude

2. **Logique de Condition d'Affichage**
   - Test de la fonction `checkWorkingBackwardsCompleteness`
   - Test des différents états de l'analyse Working Backwards

### Tests End-to-End

1. **Workflow Complet**
   - Création CVP → Analyse Working Backwards → Génération Narrative
   - Test des actions (téléchargement, suppression, versions)

2. **Navigation et États**
   - Test de navigation entre les sections
   - Test des états de chargement et d'erreur

## Prompt Engineering

### Template de Prompt CVP

Le prompt pour les narratives CVP sera spécialisé pour générer une Press Release :

```
Vous êtes un expert en communication d'entreprise spécialisé dans la rédaction de Press Releases pour les solutions technologiques AWS.

CONTEXTE:
- CVP: {cvpTitle}
- Offre Packagée: {packagedOfferingName} (si disponible)

DONNÉES WORKING BACKWARDS:
{workingBackwardsData}

INSTRUCTIONS:
Rédigez une Press Release professionnelle qui :
1. Utilise un titre accrocheur et informatif
2. Inclut un sous-titre explicatif
3. Structure le contenu avec des paragraphes clairs
4. Intègre des citations pertinentes
5. Met en avant les bénéfices clients
6. Respecte le format standard des Press Releases

FORMAT ATTENDU:
- Titre principal (H1)
- Sous-titre (H2)
- Corps du texte avec paragraphes
- Citations entre guillemets
- Informations de contact (génériques)

LONGUEUR: 300-500 mots maximum
STYLE: Professionnel, engageant, orienté bénéfices clients
```

### Adaptation Dynamique du Prompt

Le prompt s'adapte selon les données disponibles :

1. **Avec Offre Packagée** : Intègre les services et bénéfices
2. **Sans Offre Packagée** : Se concentre sur les données Working Backwards
3. **Données Partielles** : Adapte le contenu selon les éléments disponibles

## Migration et Déploiement

### Étapes de Déploiement

1. **Phase 1 : Backend**
   - Vérifier que l'API supporte déjà les narratives CVP
   - Tester les endpoints existants

2. **Phase 2 : Frontend**
   - Intégrer le NarrativeBlock dans la page CVP
   - Implémenter la logique de condition d'affichage
   - Tester l'intégration

3. **Phase 3 : Validation**
   - Tests end-to-end complets
   - Validation UX avec utilisateurs
   - Optimisation des prompts

### Compatibilité

- **Rétrocompatibilité** : Aucun impact sur les narratives existants
- **API** : Réutilisation des endpoints existants
- **Types** : Extension des types existants sans breaking changes

## Performance Considerations

### Optimisations

1. **Chargement Conditionnel**
   - Le NarrativeBlock n'est rendu que si les prérequis sont remplis
   - Évite les appels API inutiles

2. **Cache des Données**
   - Réutilisation du cache Working Backwards existant
   - Pas de rechargement inutile des données

3. **Lazy Loading**
   - Le composant narrative peut être chargé de manière différée
   - Améliore les performances de chargement initial de la page

### Métriques de Performance

- Temps de chargement de la section narrative
- Temps de génération des narratives CVP
- Taux de succès de génération
- Utilisation des différents modèles IA

Cette architecture garantit une intégration fluide et cohérente des narratives CVP tout en réutilisant au maximum l'infrastructure existante.