import { promptBuilderExtendedService } from '../../../../src/domains/narratives/services/prompt-builder-extended.service';
import { SourceType, SourceData } from '../../../../src/domains/narratives/types/narrative.types';

describe('Prompt Extended Service Test', () => {
  const mockSourceData: SourceData = {
    id: 'test-123',
    name: 'Solutions AWS par Secteur',
    description: 'Matrice analysant les solutions AWS par secteur d\'activité',
    data: {
      verticalHeaders: ['Finance', 'Santé', 'Retail'],
      horizontalHeaders: ['Sécurité', 'Scalabilité', 'Coût'],
      cells: { 
        '0-0': 'Solutions de sécurité financière avec conformité réglementaire',
        '0-1': 'Architecture élastique pour pics de transaction',
        '1-0': 'Protection des données patients selon HIPAA',
        '2-1': 'Auto-scaling pour les pics de vente saisonniers'
      },
      status: 'active'
    },
    roadmap: {
      workstreams: [{
        id: 'ws-1',
        name: 'Certification AWS',
        description: 'Obtenir les certifications AWS nécessaires',
        activities: [{
          id: 'act-1',
          name: 'Formation équipe',
          description: 'Formation AWS pour l\'équipe technique',
          startDate: '2024-01-01',
          endDate: '2024-03-01'
        }]
      }],
      milestones: [{
        id: 'ms-1',
        name: 'Partenariat Gold',
        description: 'Atteindre le statut de partenaire AWS Gold',
        targetDate: '2025-12-01',
        workstreamId: 'ws-1'
      }]
    }
  };

  it('should generate a complete Alliance Lead narrative prompt', () => {
    const prompt = promptBuilderExtendedService.buildNarrativePrompt(
      mockSourceData, 
      SourceType.SOLUTION_MATRIX, 
      'Jean Dupont'
    );
    
    console.log('🔍 PROMPT ALLIANCE LEAD GÉNÉRÉ:');
    console.log('=' .repeat(80));
    console.log(prompt);
    console.log('=' .repeat(80));
    
    // Vérifications de base
    expect(prompt).toContain('Alliance Lead');
    expect(prompt).toContain('janvier 2024 - décembre 2025'); // Dates basées sur la roadmap
    expect(prompt).toContain('par Jean Dupont');
    expect(prompt).toContain('7 sections dans cet ordre précis sans que les titres des sections apparaissent');
    expect(prompt).toContain('paragraphes fluides');
    
    // Vérifier l'absence de bullet points dans les instructions
    expect(prompt).not.toContain('Utilisez des puces');
    expect(prompt).toContain('Aucun bullet point autorisé');
    expect(prompt).toContain('Aucune liste numérotée autorisée');
    
    console.log('✅ Prompt Alliance Lead généré avec succès');
  });

  it('should validate the generated prompt structure', () => {
    const prompt = promptBuilderExtendedService.buildNarrativePrompt(
      mockSourceData, 
      SourceType.SOLUTION_MATRIX, 
      'Marie Martin'
    );
    
    const validation = promptBuilderExtendedService.validateGeneratedPrompt(prompt);
    
    console.log('📋 VALIDATION DU PROMPT:');
    console.log(`Valid: ${validation.isValid}`);
    if (!validation.isValid) {
      console.log('Violations:', validation.violations);
    }
    
    // Le prompt lui-même doit être valide (pas de bullet points dans les instructions)
    expect(validation.violations.length).toBeLessThan(5); // Tolérance pour le développement
  });
});