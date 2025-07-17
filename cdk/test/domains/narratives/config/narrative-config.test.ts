import { narrativeConfigService } from '../../../../src/domains/narratives/config/narrative-config';
import * as fs from 'fs';
import * as path from 'path';

// Mock du module fs
jest.mock('fs', () => ({
  readFileSync: jest.fn(),
}));

// Mock du module path
jest.mock('path', () => ({
  join: jest.fn(),
}));

describe('NarrativeConfigService', () => {
  beforeEach(() => {
    // Réinitialiser les mocks
    jest.clearAllMocks();
    
    // Réinitialiser le cache du service
    (narrativeConfigService as any).config = null;
    
    // Configurer les mocks
    (path.join as jest.Mock).mockReturnValue('/mock/path/narrative-rules.json');
    
    const mockConfig = {
      rules: [
        'Règle 1',
        'Règle 2',
        'Règle 3'
      ],
      maxLength: 3500,
      format: 'markdown',
      structure: {
        sections: [
          { name: 'Section 1', required: true },
          { name: 'Section 2', required: true },
          { name: 'Section 3', required: false }
        ]
      }
    };
    
    (fs.readFileSync as jest.Mock).mockReturnValue(JSON.stringify(mockConfig));
  });

  describe('loadConfig', () => {
    it('should load configuration successfully', () => {
      const config = narrativeConfigService.loadConfig();
      
      expect(config).toBeDefined();
      expect(config.rules).toBeDefined();
      expect(Array.isArray(config.rules)).toBe(true);
      expect(config.rules.length).toBe(3);
      expect(config.maxLength).toBe(3500);
      expect(config.format).toBe('markdown');
      expect(config.structure).toBeDefined();
      expect(config.structure.sections).toBeDefined();
      expect(config.structure.sections.length).toBe(3);
      
      // Vérifier que fs.readFileSync a été appelé correctement
      expect(fs.readFileSync).toHaveBeenCalledWith('/mock/path/narrative-rules.json', 'utf8');
    });

    it('should return the same config instance on multiple calls', () => {
      const config1 = narrativeConfigService.loadConfig();
      const config2 = narrativeConfigService.loadConfig();
      
      expect(config1).toBe(config2);
      
      // Vérifier que fs.readFileSync n'a été appelé qu'une seule fois
      expect(fs.readFileSync).toHaveBeenCalledTimes(1);
    });

    it('should throw an error when file cannot be read', () => {
      (fs.readFileSync as jest.Mock).mockImplementation(() => {
        throw new Error('File not found');
      });
      
      expect(() => narrativeConfigService.loadConfig()).toThrow('Impossible de charger la configuration');
    });

    it('should throw an error when JSON is invalid', () => {
      (fs.readFileSync as jest.Mock).mockReturnValue('invalid json');
      
      expect(() => narrativeConfigService.loadConfig()).toThrow('Impossible de charger la configuration');
    });
  });

  describe('validation', () => {
    it('should validate rules array', () => {
      (fs.readFileSync as jest.Mock).mockReturnValue(JSON.stringify({
        maxLength: 3500,
        format: 'markdown',
        structure: { sections: [] }
      }));
      
      expect(() => narrativeConfigService.loadConfig()).toThrow('La configuration doit contenir un tableau de règles non vide');
    });

    it('should validate maxLength', () => {
      (fs.readFileSync as jest.Mock).mockReturnValue(JSON.stringify({
        rules: ['Rule 1'],
        format: 'markdown',
        structure: { sections: [] }
      }));
      
      expect(() => narrativeConfigService.loadConfig()).toThrow('La configuration doit contenir une longueur maximale valide');
    });

    it('should validate format', () => {
      (fs.readFileSync as jest.Mock).mockReturnValue(JSON.stringify({
        rules: ['Rule 1'],
        maxLength: 3500,
        structure: { sections: [] }
      }));
      
      expect(() => narrativeConfigService.loadConfig()).toThrow('La configuration doit contenir un format valide');
    });

    it('should validate structure', () => {
      (fs.readFileSync as jest.Mock).mockReturnValue(JSON.stringify({
        rules: ['Rule 1'],
        maxLength: 3500,
        format: 'markdown'
      }));
      
      expect(() => narrativeConfigService.loadConfig()).toThrow('La configuration doit contenir une structure avec des sections');
    });

    it('should validate section names', () => {
      (fs.readFileSync as jest.Mock).mockReturnValue(JSON.stringify({
        rules: ['Rule 1'],
        maxLength: 3500,
        format: 'markdown',
        structure: {
          sections: [
            { required: true }
          ]
        }
      }));
      
      expect(() => narrativeConfigService.loadConfig()).toThrow('La section 0 doit avoir un nom valide');
    });

    it('should validate section required flag', () => {
      (fs.readFileSync as jest.Mock).mockReturnValue(JSON.stringify({
        rules: ['Rule 1'],
        maxLength: 3500,
        format: 'markdown',
        structure: {
          sections: [
            { name: 'Section 1' }
          ]
        }
      }));
      
      expect(() => narrativeConfigService.loadConfig()).toThrow('La section 0 doit avoir un indicateur');
    });
  });

  describe('utility methods', () => {
    it('getRulesAsPrompt should return formatted rules', () => {
      const prompt = narrativeConfigService.getRulesAsPrompt();
      
      expect(prompt).toBe('Règle 1\n- Règle 2\n- Règle 3');
    });

    it('getRequiredSections should return only required sections', () => {
      const requiredSections = narrativeConfigService.getRequiredSections();
      
      expect(requiredSections.length).toBe(2);
      expect(requiredSections[0].name).toBe('Section 1');
      expect(requiredSections[1].name).toBe('Section 2');
    });

    it('getAllSections should return all sections', () => {
      const allSections = narrativeConfigService.getAllSections();
      
      expect(allSections.length).toBe(3);
    });

    it('getMaxLength should return max length', () => {
      const maxLength = narrativeConfigService.getMaxLength();
      
      expect(maxLength).toBe(3500);
    });

    it('getFormat should return format', () => {
      const format = narrativeConfigService.getFormat();
      
      expect(format).toBe('markdown');
    });
  });
});