import { describe, it, expect } from 'vitest';

describe('Internationalisation', () => {
  it('should have valid translation files structure', async () => {
    const frTranslations = await import('./locales/fr.json');
    const enTranslations = await import('./locales/en.json');
    
    // Vérifier que les structures sont cohérentes
    expect(frTranslations.default).toHaveProperty('dashboard');
    expect(enTranslations.default).toHaveProperty('dashboard');
    expect(frTranslations.default).toHaveProperty('common');
    expect(enTranslations.default).toHaveProperty('common');
    expect(frTranslations.default).toHaveProperty('navigation');
    expect(enTranslations.default).toHaveProperty('navigation');
  });

  it('should have correct key translations', async () => {
    const frTranslations = await import('./locales/fr.json');
    const enTranslations = await import('./locales/en.json');
    
    // Vérifier quelques traductions clés
    expect(frTranslations.default.dashboard.title).toBe('Tableau de bord');
    expect(enTranslations.default.dashboard.title).toBe('Dashboard');
    
    expect(frTranslations.default.common.save).toBe('Sauvegarder');
    expect(enTranslations.default.common.save).toBe('Save');
  });
});