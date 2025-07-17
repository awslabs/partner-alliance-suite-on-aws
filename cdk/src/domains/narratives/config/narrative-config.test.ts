import { narrativeConfigService } from './narrative-config';

describe('NarrativeConfigService', () => {
  describe('loadConfig', () => {
    it('should load configuration successfully', () => {
      const config = narrativeConfigService.loadConfig();
      
      expect(config).toBeDefined();
      expect(config.rules).toBeDefined();
      expect(Array.isArray(config.rules)).toBe(true);
      expect(config.rules.length).toBeGreaterThan(0);
      expect(config.maxLength).toBeDefined();
      expect(typeof config.maxLength).toBe('number');
      expect(config.format).toBeDefined();
      expect(config.structure).toBeDefined();
      expect(config.structure.sections).toBeDefined();
      expect(Array.isArray(config.structure.sections)).toBe(true);
    });

    it('should return the same config instance on multiple calls', () => {
      const config1 = narrativeConfigService.loadConfig();
      const config2 = narrativeConfigService.loadConfig();
      
      expect(config1).toBe(config2);
    });
  });

  describe('getRulesAsPrompt', () => {
    it('should return rules formatted as prompt', () => {
      const prompt = narrativeConfigService.getRulesAsPrompt();
      
      expect(prompt).toBeDefined();
      expect(typeof prompt).toBe('string');
      expect(prompt.length).toBeGreaterThan(0);
    });
  });

  describe('getRequiredSections', () => {
    it('should return only required sections', () => {
      const requiredSections = narrativeConfigService.getRequiredSections();
      
      expect(Array.isArray(requiredSections)).toBe(true);
      requiredSections.forEach(section => {
        expect(section.required).toBe(true);
        expect(section.name).toBeDefined();
        expect(typeof section.name).toBe('string');
      });
    });
  });

  describe('getAllSections', () => {
    it('should return all sections', () => {
      const allSections = narrativeConfigService.getAllSections();
      
      expect(Array.isArray(allSections)).toBe(true);
      expect(allSections.length).toBeGreaterThan(0);
      
      allSections.forEach(section => {
        expect(section.name).toBeDefined();
        expect(typeof section.name).toBe('string');
        expect(typeof section.required).toBe('boolean');
      });
    });
  });

  describe('getMaxLength', () => {
    it('should return max length as number', () => {
      const maxLength = narrativeConfigService.getMaxLength();
      
      expect(typeof maxLength).toBe('number');
      expect(maxLength).toBeGreaterThan(0);
    });
  });

  describe('getFormat', () => {
    it('should return format as string', () => {
      const format = narrativeConfigService.getFormat();
      
      expect(typeof format).toBe('string');
      expect(format.length).toBeGreaterThan(0);
    });
  });
});