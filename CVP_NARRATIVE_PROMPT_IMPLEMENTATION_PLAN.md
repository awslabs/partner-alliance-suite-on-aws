# Plan d'Implémentation - Prompts Spécifiques CVP Narratives

## 🎯 **Objectif**

Créer un prompt spécialisé pour les CVP narratives qui reflète leur objectif unique : **convaincre la direction d'une entreprise partenaire d'AWS d'investir sur une mise en marché (GTM) d'une offre particulière**.

## 🔍 **Analyse du Contexte Actuel (Mis à Jour)**

### **État Actuel Post-Simplification**
- ✅ **UX CVP Simplifiée** : Interface identique aux Business Plans (plus de validations complexes)
- ✅ **Génération Permissive** : Possible dès qu'une CVP et Working Backwards existent
- ✅ **Composant NarrativeBlock** : Utilisé directement sans conditions complexes
- ❌ **Prompt Unique** : Tous les types (Business Plan, CVP, Solution Matrix) utilisent le même prompt

### **Prompt Business Plan Existant (Utilisé pour Tout)**
- **Rôle** : Alliance Lead AWS
- **Audience** : Exécutifs partenaire + Leadership AWS  
- **Objectif** : Business plan AWS Partnership
- **Focus** : Cloud Migration (maturité 3/5)
- **Structure** : 7 paragraphes (vision, défis, solutions, bénéfices, recommandations, roadmap, appel à l'action)

### **Besoin CVP Narrative Spécialisé**
- **Rôle** : Alliance Lead AWS
- **Audience** : Direction entreprise partenaire d'AWS + Leadership AWS
- **Objectif** : Convaincre d'investir sur un GTM spécifique + demander support AWS
- **Focus** : Cristalliser problématique + solution pour 3 ans (Working Backwards → GTM)
- **Contenu** : Personas/challenges, solutions, positionnement unique, recommandations accélération ventes

## 📋 **Plan d'Implémentation**

### **Phase 1 : Création du Prompt CVP Spécialisé**

#### **1.1 Nouveau Prompt CVP Spécialisé**
```typescript
// Dans narrative-generation.service.ts
private buildCVPPrompt(sourceData: any, userName: string): string {
  const cleanData = this.extractCVPData(sourceData);
  const swotData = this.extractSwotData(sourceData);
  
  const prompt = `TÂCHE: Rédiger un narrative CVP pour convaincre la direction partenaire d'investir sur un Go-To-Market (3500 caractères max)

CONTEXTE:
- Rôle: Alliance Lead AWS
- Audience: Direction entreprise partenaire d'AWS + Leadership AWS
- Objectif: Convaincre d'investir sur une mise en marché spécifique + demander support AWS
- Période: Engagement 3 ans (cristallisation problématique/solution)
- Focus: Working Backwards Analysis → GTM Investment Decision

DONNÉES CVP WORKING BACKWARDS:
${cleanData}

${swotData ? `ANALYSE SWOT INTÉGRÉE:
${swotData}

INSTRUCTIONS SPÉCIALES SWOT:
- Intégrer l'analyse SWOT dans la justification d'investissement GTM
- Utiliser les forces pour démontrer la capacité d'exécution
- Adresser les faiblesses avec des plans de mitigation concrets
- Exploiter les opportunités pour quantifier le potentiel marché
- Gérer les risques avec des stratégies d'atténuation

` : ''}FORMAT: 7 paragraphes fluides couvrant (SANS TITRES DE SECTIONS):
1. Problématique marché et personas cibles identifiés via Working Backwards (ne pas écrire ce titre)
2. Challenges spécifiques des personas et leur impact business quantifié (ne pas écrire ce titre)  
3. Solution proposée et différenciation concurrentielle unique (ne pas écrire ce titre)
4. Positionnement unique et "grande idée" de l'offre (pourquoi maintenant) (ne pas écrire ce titre)
5. Bénéfices business quantifiés, ROI attendu et métriques de succès (ne pas écrire ce titre)
6. Recommandations pour accélérer les ventes, plan GTM et support AWS requis (ne pas écrire ce titre)
7. Appel à l'investissement, engagement 3 ans et prochaines étapes (ne pas écrire ce titre)

STYLE:
- Français professionnel, ton décisionnel et convaincant
- Phrases courtes (15-20 mots)
- INTERDICTION ABSOLUE: pas de titres, sous-titres, listes, gras, formatage
- INTERDICTION ABSOLUE: ne pas écrire "Problématique marché", "Challenges spécifiques", etc.
- Ton: conviction, données factuelles, orienté ROI et investissement
- Style dissertation: flux narratif continu orienté décision d'investissement
- Vocabulaire GTM: "investissement", "mise en marché", "accélération ventes", "positionnement", "support AWS"

INTERDICTIONS CRITIQUES:
- Ne JAMAIS écrire "Problématique marché et personas cibles"
- Ne JAMAIS écrire "Challenges spécifiques des personas"  
- Ne JAMAIS écrire "Solution proposée et différenciation"
- Ne JAMAIS écrire "Positionnement unique"
- Ne JAMAIS écrire "Bénéfices business quantifiés"
- Ne JAMAIS écrire "Recommandations pour accélérer"
- Ne JAMAIS écrire "Appel à l'investissement"
- Ne JAMAIS utiliser de titres, sous-titres, ou marqueurs de section

IMPORTANT: 
- Commencer directement par l'analyse marché issue du Working Backwards, sans introduction
- Chaque paragraphe doit justifier l'investissement GTM avec des données concrètes
- Cristalliser la problématique pour engagement 3 ans
- Intégrer naturellement les insights Working Backwards sans mentionner explicitement "Working Backwards"
- Démontrer pourquoi cette offre mérite un investissement maintenant`;

  return prompt;
}
```##
## **1.2 Modification du Service de Génération**

```typescript
// Dans narrative-generation.service.ts
private buildPromptWithSwotIntegration(sourceData: any, sourceType: SourceType, userName: string): string {
  
  // Extraire les données nettoyées et pertinentes
  const cleanData = this.extractCleanData(sourceData, sourceType);
  
  // Extraire et formater les données SWOT si disponibles
  const swotData = this.extractSwotData(sourceData);
  
  // ✅ NOUVEAU: Différenciation par type de source
  if (sourceType === SourceType.CVP) {
    return this.buildCVPPrompt(sourceData, userName);
  }
  
  // ✅ Prompt Business Plan existant (inchangé)
  const prompt = `TÂCHE: Rédiger un business plan AWS Partnership (3500 caractères max)
  // ... reste du prompt business plan existant inchangé
  `;
  
  return prompt;
}
```

### **Phase 2 : Extraction de Données CVP Spécialisée**

#### **2.1 Méthode d'Extraction CVP Spécialisée**
```typescript
// Dans narrative-generation.service.ts
private extractCVPData(sourceData: any): string {
  let dataText = '';
  
  // Informations de base CVP
  dataText += `CVP: ${sourceData.name}\n`;
  if (sourceData.description) {
    dataText += `Description: ${sourceData.description}\n`;
  }
  
  const cvpData = sourceData.data;
  
  // Working Backwards Analysis - Structure spécialisée pour CVP
  if (cvpData.workingBackwards) {
    const wb = cvpData.workingBackwards;
    dataText += `\nANALYSE WORKING BACKWARDS:\n`;
    
    // Extraire toutes les questions/réponses Working Backwards
    if (wb.questions && Array.isArray(wb.questions)) {
      wb.questions.forEach((question: any, index: number) => {
        if (question.question && question.postIts && question.postIts.length > 0) {
          dataText += `\nQuestion ${index + 1}: ${question.question}\n`;
          question.postIts.forEach((postIt: any) => {
            if (postIt.content && postIt.content.trim()) {
              dataText += `- ${postIt.content.trim()}\n`;
            }
          });
        }
      });
    }
    
    // Fallback pour ancienne structure
    if (wb.customerProblems) {
      dataText += `\nPersonas et Problématiques:\n${wb.customerProblems}\n`;
    }
    if (wb.businessChallenges) {
      dataText += `\nChallenges Business:\n${wb.businessChallenges}\n`;
    }
    if (wb.solution) {
      dataText += `\nSolution Proposée:\n${wb.solution}\n`;
    }
    if (wb.uniqueValue) {
      dataText += `\nPositionnement Unique:\n${wb.uniqueValue}\n`;
    }
  }
  
  // Données de l'offre packagée associée (crucial pour CVP)
  if (sourceData.packagedOffering) {
    const offering = sourceData.packagedOffering;
    dataText += `\nOFFRE PACKAGÉE ASSOCIÉE:\n`;
    dataText += `Nom: ${offering.name}\n`;
    if (offering.description) {
      dataText += `Description: ${offering.description}\n`;
    }
    if (offering.targetMarket) {
      dataText += `Marché Cible: ${offering.targetMarket}\n`;
    }
    if (offering.valueProposition) {
      dataText += `Proposition de Valeur: ${offering.valueProposition}\n`;
    }
  }
  
  // Roadmap GTM (focus sur l'exécution)
  if (sourceData.roadmap) {
    const roadmap = sourceData.roadmap;
    
    if (roadmap.workstreams && roadmap.workstreams.length > 0) {
      dataText += `\nPLAN D'EXÉCUTION GTM:\n`;
      roadmap.workstreams.forEach((ws: any) => {
        dataText += `Workstream: ${ws.name}\n`;
        if (ws.description) {
          dataText += `  Objectif: ${ws.description}\n`;
        }
        
        if (ws.activities && ws.activities.length > 0) {
          dataText += `  Activités clés:\n`;
          ws.activities.forEach((act: any) => {
            const timeline = act.startDate && act.endDate ? ` (${act.startDate} - ${act.endDate})` : '';
            dataText += `    - ${act.name}${timeline}\n`;
            if (act.description) {
              dataText += `      ${act.description}\n`;
            }
          });
        }
      });
    }
    
    if (roadmap.milestones && roadmap.milestones.length > 0) {
      dataText += `\nJALONS CRITIQUES GTM:\n`;
      roadmap.milestones.forEach((ms: any) => {
        const date = ms.targetDate || 'Date à définir';
        dataText += `- ${ms.name} (${date})\n`;
        if (ms.description) {
          dataText += `  Impact: ${ms.description}\n`;
        }
      });
    }
  }
  
  return dataText;
}
```

#### **2.2 Modification de extractCleanData**
```typescript
// Dans narrative-generation.service.ts
private extractCleanData(sourceData: any, sourceType: SourceType): string {
  
  // ✅ NOUVEAU: Extraction spécialisée pour CVP
  if (sourceType === SourceType.CVP) {
    return this.extractCVPData(sourceData);
  }
  
  // ✅ Logique existante pour Business Plan et Solution Matrix (inchangée)
  let dataText = '';
  
  // Informations de base
  dataText += `Source: ${sourceData.name}\n`;
  if (sourceData.description) {
    dataText += `Description: ${sourceData.description}\n`;
  }
  
  // ... reste de la logique existante inchangée
  
  return dataText;
}
```

### **Phase 3 : Tests de Non-Régression et Validation**

#### **3.1 Tests Business Plan (Non-Régression)**
```typescript
// Dans narrative-generation.service.test.ts
describe('Business Plan Narratives - Non-Regression Tests', () => {
  it('should generate business plan narrative with existing prompt format', async () => {
    // Arrange
    const mockBusinessPlanData = {
      id: 'bp-test',
      name: 'Test Business Plan',
      data: { title: 'Test BP', date: '2024-01-01' }
    };
    
    // Act
    const narrative = await narrativeGenerationService.generateNarrative('business-plan', 'bp-test', 'user-123');
    
    // Assert
    const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
    expect(promptUsed).toContain('TÂCHE: Rédiger un business plan AWS Partnership');
    expect(promptUsed).toContain('Alliance Lead AWS');
    expect(promptUsed).toContain('Exécutifs partenaire + Leadership AWS');
    expect(promptUsed).toContain('Cloud Migration (maturité 3/5)');
    expect(promptUsed).not.toContain('Go-To-Market');
    expect(promptUsed).not.toContain('convaincre la direction partenaire');
    expect(promptUsed).not.toContain('Working Backwards Analysis');
  });
});
```

#### **3.2 Tests CVP (Nouveau Prompt)**
```typescript
// Dans narrative-generation.service.test.ts
describe('CVP Narratives - New Prompt Tests', () => {
  it('should generate CVP narrative with specialized GTM prompt format', async () => {
    // Arrange
    const mockCVPData = {
      id: 'cvp-test',
      name: 'Test CVP',
      data: {
        workingBackwards: {
          questions: [
            {
              question: 'Qui est le client cible ?',
              postIts: [{ content: 'Entreprises moyennes en transformation digitale' }]
            }
          ]
        }
      },
      packagedOffering: {
        name: 'Digital Transformation Accelerator',
        description: 'Offre complète de transformation digitale'
      }
    };
    
    // Act
    const narrative = await narrativeGenerationService.generateNarrative('cvp', 'cvp-test', 'user-123');
    
    // Assert
    const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
    expect(promptUsed).toContain('TÂCHE: Rédiger un narrative CVP pour convaincre la direction partenaire');
    expect(promptUsed).toContain('Go-To-Market');
    expect(promptUsed).toContain('Direction entreprise partenaire d\'AWS + Leadership AWS');
    expect(promptUsed).toContain('Working Backwards Analysis → GTM Investment Decision');
    expect(promptUsed).toContain('ANALYSE WORKING BACKWARDS:');
    expect(promptUsed).toContain('investissement');
    expect(promptUsed).toContain('support AWS requis');
    expect(promptUsed).not.toContain('business plan AWS Partnership');
    expect(promptUsed).not.toContain('Cloud Migration (maturité 3/5)');
  });
  
  it('should extract CVP Working Backwards data correctly', async () => {
    // Arrange
    const mockCVPData = {
      id: 'cvp-test',
      name: 'Test CVP',
      data: {
        workingBackwards: {
          questions: [
            {
              question: 'Quel est le problème client ?',
              postIts: [
                { content: 'Manque de visibilité sur les coûts cloud' },
                { content: 'Difficultés de migration' }
              ]
            }
          ]
        }
      }
    };
    
    // Act
    const narrative = await narrativeGenerationService.generateNarrative('cvp', 'cvp-test', 'user-123');
    
    // Assert
    const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
    expect(promptUsed).toContain('Question 1: Quel est le problème client ?');
    expect(promptUsed).toContain('- Manque de visibilité sur les coûts cloud');
    expect(promptUsed).toContain('- Difficultés de migration');
  });
});
```

#### **3.3 Tests Solution Matrix (Non-Régression)**
```typescript
// Dans narrative-generation.service.test.ts
describe('Solution Matrix Narratives - Non-Regression Tests', () => {
  it('should generate solution matrix narrative with existing prompt format', async () => {
    // Arrange
    const mockMatrixData = {
      id: 'matrix-test',
      name: 'Test Solution Matrix',
      data: {
        verticalHeaders: ['Secteur 1', 'Secteur 2'],
        horizontalHeaders: ['Service A', 'Service B']
      }
    };
    
    // Act
    const narrative = await narrativeGenerationService.generateNarrative('solution-matrix', 'matrix-test', 'user-123');
    
    // Assert
    const promptUsed = mockBedrockService.generateText.mock.calls[0][0];
    expect(promptUsed).toContain('TÂCHE: Rédiger un business plan AWS Partnership');
    expect(promptUsed).toContain('Exécutifs partenaire + Leadership AWS');
    expect(promptUsed).not.toContain('Go-To-Market');
    expect(promptUsed).not.toContain('Working Backwards Analysis');
  });
});
```

### **Phase 4 : Validation Backend**

#### **4.1 Handler Modifications**
```typescript
// Dans handler.ts - Aucune modification requise
// La logique existante utilise déjà narrativeGenerationService.generateNarrative()
// qui va automatiquement utiliser le bon prompt selon le sourceType
```

#### **4.2 Tests d'Intégration**
```bash
# Tests spécifiques CVP
cd cdk
npx jest --testNamePattern="CVP.*narrative"

# Tests de non-régression Business Plan  
npx jest --testNamePattern="business.*plan.*narrative"

# Tests complets du service
npx jest test/domains/narratives/services/narrative-generation.service.test.ts
```

### **Phase 5 : Validation Frontend**

#### **5.1 Tests CVP Pages**
```bash
cd frontend
npm run test -- --testNamePattern="CVP.*narrative"
```

#### **5.2 Tests de Non-Régression**
```bash
cd frontend
npm run test -- --testNamePattern="business.*plan"
```

## 🔒 **Garanties de Non-Régression**

### **✅ Business Plans Inchangés**
- Le prompt business plan existant reste **exactement identique**
- La logique d'extraction de données business plan **inchangée**
- Tous les tests existants business plan **continuent de passer**

### **✅ Solution Matrix Inchangées**  
- Aucune modification de la logique solution matrix
- Prompt et extraction de données **identiques**

### **✅ Architecture Préservée**
- Même service `narrativeGenerationService`
- Même handler backend
- Même API endpoints
- Même interface frontend

## 📊 **Points de Validation**

### **Avant Déploiement**
1. ✅ Tous les tests business plan passent
2. ✅ Tous les tests solution matrix passent  
3. ✅ Nouveaux tests CVP passent
4. ✅ Tests d'intégration end-to-end passent

### **Après Déploiement**
1. ✅ Génération business plan fonctionne (prompt inchangé)
2. ✅ Génération solution matrix fonctionne (prompt inchangé)
3. ✅ Génération CVP utilise le nouveau prompt spécialisé
4. ✅ Contenu CVP reflète l'objectif GTM/investissement

## 🚀 **Commandes de Déploiement**

```bash
# Backend
cd cdk
npm run build
npm run test
npm run deploy

# Frontend  
cd frontend
npm run build
npm run test
```

## 📝 **Résumé des Changements (Mis à Jour)**

### **Contexte Post-Simplification**
- ✅ **UX CVP Simplifiée** : Plus de validations complexes, interface identique aux Business Plans
- ✅ **Génération Permissive** : Possible dès qu'une CVP et Working Backwards existent
- ❌ **Prompt Unique** : Actuellement, tous les types utilisent le même prompt Business Plan

### **Fichiers à Modifier**
- `cdk/src/domains/narratives/services/narrative-generation.service.ts`
  - ✅ **Ajout méthode `buildCVPPrompt()`** : Prompt spécialisé GTM/investissement
  - ✅ **Ajout méthode `extractCVPData()`** : Extraction Working Backwards + offre packagée
  - ✅ **Modification `buildPromptWithSwotIntegration()`** : Différenciation par sourceType
  - ✅ **Modification `extractCleanData()`** : Appel extractCVPData pour CVP

### **Fichiers de Tests à Ajouter/Modifier**
- `cdk/test/domains/narratives/services/narrative-generation.service.test.ts`
  - ✅ **Tests CVP spécifiques** : Validation nouveau prompt GTM
  - ✅ **Tests de non-régression** : Business Plan et Solution Matrix inchangés
  - ✅ **Tests d'extraction CVP** : Validation Working Backwards + offre packagée

### **Comportement Attendu**
- **Business Plan** : Prompt et logique **identiques** (0% de changement)
- **Solution Matrix** : Prompt et logique **identiques** (0% de changement)  
- **CVP** : **Nouveau prompt spécialisé** GTM/investissement avec Working Backwards

### **Avantages de l'Approche**
- ✅ **Compatibilité Totale** : Aucun impact sur Business Plan et Solution Matrix
- ✅ **UX Cohérente** : Interface CVP déjà simplifiée et alignée
- ✅ **Prompt Spécialisé** : Contenu CVP orienté GTM/investissement/support AWS
- ✅ **Extraction Optimisée** : Données Working Backwards + offre packagée
- ✅ **Tests Complets** : Validation et non-régression

Cette approche garantit une **compatibilité totale** avec l'existant tout en apportant la spécialisation CVP demandée, en s'appuyant sur la simplification UX déjà réalisée.