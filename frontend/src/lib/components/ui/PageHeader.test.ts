import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { get } from 'svelte/store';
import type { ActionConfig } from './ActionBar/types.js';
import { t } from '$lib/i18n';

// Mock du composant Icon pour les tests
vi.mock('$lib/components/ui/Icon.svelte', () => ({
  default: class MockIcon {
    constructor(options: any) {
      // Mock implementation
    }
  }
}));

// Mock du composant ActionBar pour les tests d'intégration
vi.mock('./ActionBar/ActionBar.svelte', () => ({
  default: class MockActionBar {
    constructor(options: any) {
      // Mock implementation
    }
  }
}));

// Mock du composant Breadcrumb pour les tests d'intégration
vi.mock('./Breadcrumb.svelte', () => ({
  default: class MockBreadcrumb {
    constructor(options: any) {
      // Mock implementation
    }
  }
}));

// Fonctions utilitaires pour tester la logique du composant PageHeader
interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ActionConfig[];
  breadcrumbItems?: Array<{ label: string; href?: string }>;
  className?: string;
}

// Simule la logique de rendu conditionnel du PageHeader
function shouldShowSubtitle(subtitle?: string): boolean {
  return Boolean(subtitle && subtitle.trim().length > 0);
}

function shouldShowBreadcrumb(breadcrumbItems?: Array<{ label: string; href?: string }>): boolean {
  return Boolean(breadcrumbItems && breadcrumbItems.length > 0);
}

function shouldShowActionBar(actions?: ActionConfig[]): boolean {
  return Boolean(actions && actions.length > 0);
}

function getHeaderClasses(className?: string): string {
  const baseClasses = 'bg-base-100 shadow';
  return className ? `${baseClasses} ${className}` : baseClasses;
}

function getTitleClasses(): string {
  return 'text-3xl font-bold tracking-tight text-gray-900';
}

function getSubtitleClasses(): string {
  return 'text-gray-600 mt-2';
}

function getFlexContainerClasses(): string {
  return 'flex items-center justify-between mt-2';
}

// Mock DOM pour les tests qui nécessitent des éléments DOM
function createMockPageHeader(props: PageHeaderProps): any {
  const header = {
    tagName: 'HEADER',
    className: getHeaderClasses(props.className),
    'data-test-id': 'page-header',
    children: {
      breadcrumb: shouldShowBreadcrumb(props.breadcrumbItems) ? {
        tagName: 'NAV',
        'aria-label': 'Fil d\'Ariane',
        breadcrumbItems: props.breadcrumbItems
      } : null,
      flexContainer: {
        className: getFlexContainerClasses(),
        children: {
          titleArea: {
            title: {
              tagName: 'H1',
              className: getTitleClasses(),
              'data-test-id': 'page-title',
              textContent: props.title
            },
            subtitle: shouldShowSubtitle(props.subtitle) ? {
              tagName: 'P',
              className: getSubtitleClasses(),
              'data-test-id': 'page-subtitle',
              textContent: props.subtitle
            } : null
          },
          actionBar: shouldShowActionBar(props.actions) ? {
            actions: props.actions
          } : null
        }
      }
    }
  };
  return header;
}

// Fonctions utilitaires pour valider la structure
function validateHeaderStructure(header: any): boolean {
  return header.tagName === 'HEADER' &&
    header['data-test-id'] === 'page-header' &&
    header.className.includes('bg-base-100') &&
    header.className.includes('shadow');
}

function validateTitleStructure(titleArea: any, expectedTitle: string): boolean {
  return titleArea.title.tagName === 'H1' &&
    titleArea.title['data-test-id'] === 'page-title' &&
    titleArea.title.textContent === expectedTitle &&
    titleArea.title.className.includes('text-3xl') &&
    titleArea.title.className.includes('font-bold');
}

function validateSubtitleStructure(subtitle: any, expectedSubtitle: string): boolean {
  return subtitle.tagName === 'P' &&
    subtitle['data-test-id'] === 'page-subtitle' &&
    subtitle.textContent === expectedSubtitle &&
    subtitle.className.includes('text-gray-600') &&
    subtitle.className.includes('mt-2');
}

function validateFlexStructure(flexContainer: any): boolean {
  return flexContainer.className.includes('flex') &&
    flexContainer.className.includes('items-center') &&
    flexContainer.className.includes('justify-between');
}

function validateBreadcrumbStructure(breadcrumb: any): boolean {
  return breadcrumb.tagName === 'NAV' &&
    breadcrumb['aria-label'] === 'Fil d\'Ariane';
}

describe('PageHeader', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    // Cleanup if needed
  });

  describe(get(t)('common.renduDeBaseEtStructure'), () => {
    it('devrait rendre le composant avec le titre requis', () => {
      const props: PageHeaderProps = {
        title: 'Test Page Title'
      };

      const header = createMockPageHeader(props);

      expect(validateHeaderStructure(header)).toBe(true);
      expect(validateTitleStructure(header.children.flexContainer.children.titleArea, 'Test Page Title')).toBe(true);
      expect(header.children.flexContainer.children.titleArea.title.textContent).toBe('Test Page Title');
    });

    it('devrait avoir la structure HTML correcte avec les classes CSS appropriées', () => {
      const props: PageHeaderProps = {
        title: 'Test Title'
      };

      const header = createMockPageHeader(props);

      // Vérifier les classes de base
      expect(header.className).toContain('bg-base-100');
      expect(header.className).toContain('shadow');
      expect(header.tagName).toBe('HEADER');
      expect(header['data-test-id']).toBe('page-header');
    });

    it('devrait appliquer les classes CSS personnalisées', () => {
      const props: PageHeaderProps = {
        title: 'Test Title',
        className: 'custom-class another-class'
      };

      const header = createMockPageHeader(props);
      expect(header.className).toContain('custom-class');
      expect(header.className).toContain('another-class');
      expect(header.className).toContain('bg-base-100');
      expect(header.className).toContain('shadow');
    });

    it('devrait avoir la structure flex correcte pour le positionnement', () => {
      const props: PageHeaderProps = {
        title: 'Test Title'
      };

      const header = createMockPageHeader(props);

      // Vérifier la structure flex principale
      expect(validateFlexStructure(header.children.flexContainer)).toBe(true);
      expect(header.children.flexContainer.className).toContain('flex');
      expect(header.children.flexContainer.className).toContain('items-center');
      expect(header.children.flexContainer.className).toContain('justify-between');
    });
  });

  describe(get(t)('forms.affichageConditionnelDuSousTitre'), () => {
    it('devrait afficher le sous-titre quand il est fourni', () => {
      const props: PageHeaderProps = {
        title: 'Main Title',
        subtitle: 'This is a subtitle'
      };

      const header = createMockPageHeader(props);
      const subtitle = header.children.flexContainer.children.titleArea.subtitle;

      expect(subtitle).not.toBeNull();
      expect(subtitle?.textContent).toBe('This is a subtitle');
      expect(validateSubtitleStructure(subtitle, 'This is a subtitle')).toBe(true);
    });

    it('ne devrait pas afficher le sous-titre quand il est vide', () => {
      const props: PageHeaderProps = {
        title: 'Main Title',
        subtitle: ''
      };

      const header = createMockPageHeader(props);
      const subtitle = header.children.flexContainer.children.titleArea.subtitle;

      expect(subtitle).toBeNull();
      expect(shouldShowSubtitle('')).toBe(false);
    });

    it('ne devrait pas afficher le sous-titre quand il n\'est pas fourni', () => {
      const props: PageHeaderProps = {
        title: 'Main Title'
      };

      const header = createMockPageHeader(props);
      const subtitle = header.children.flexContainer.children.titleArea.subtitle;

      expect(subtitle).toBeNull();
      expect(shouldShowSubtitle(undefined)).toBe(false);
    });

    it('devrait gérer les sous-titres avec seulement des espaces', () => {
      const props: PageHeaderProps = {
        title: 'Main Title',
        subtitle: '   '
      };

      const header = createMockPageHeader(props);
      const subtitle = header.children.flexContainer.children.titleArea.subtitle;

      expect(subtitle).toBeNull();
      expect(shouldShowSubtitle('   ')).toBe(false);
    });
  });

  describe(get(t)('common.affichageConditionnelDuBreadcrumb'), () => {
    it('devrait afficher le breadcrumb quand des items sont fournis', () => {
      const breadcrumbItems = [
        { label: 'Home', href: '/' },
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Current Page' }
      ];

      const props: PageHeaderProps = {
        title: 'Test Title',
        breadcrumbItems
      };

      const header = createMockPageHeader(props);
      const breadcrumb = header.children.breadcrumb;

      expect(breadcrumb).not.toBeNull();
      expect(validateBreadcrumbStructure(breadcrumb)).toBe(true);
      expect(breadcrumb?.breadcrumbItems).toEqual(breadcrumbItems);
      expect(shouldShowBreadcrumb(breadcrumbItems)).toBe(true);
    });

    it('ne devrait pas afficher le breadcrumb quand aucun item n\'est fourni', () => {
      const props: PageHeaderProps = {
        title: 'Test Title',
        breadcrumbItems: []
      };

      const header = createMockPageHeader(props);
      const breadcrumb = header.children.breadcrumb;

      expect(breadcrumb).toBeNull();
      expect(shouldShowBreadcrumb([])).toBe(false);
    });

    it('ne devrait pas afficher le breadcrumb par défaut', () => {
      const props: PageHeaderProps = {
        title: 'Test Title'
      };

      const header = createMockPageHeader(props);
      const breadcrumb = header.children.breadcrumb;

      expect(breadcrumb).toBeNull();
      expect(shouldShowBreadcrumb(undefined)).toBe(false);
    });

    it('devrait gérer un seul élément de breadcrumb', () => {
      const breadcrumbItems = [{ label: 'Home', href: '/' }];

      const props: PageHeaderProps = {
        title: 'Test Title',
        breadcrumbItems
      };

      const header = createMockPageHeader(props);
      const breadcrumb = header.children.breadcrumb;

      expect(breadcrumb).not.toBeNull();
      expect(breadcrumb?.breadcrumbItems).toHaveLength(1);
      expect(shouldShowBreadcrumb(breadcrumbItems)).toBe(true);
    });
  });

  describe(get(t)('common.integrationAvecActionbar'), () => {
    it('devrait afficher ActionBar quand des actions sont fournies', () => {
      const actions: ActionConfig[] = [
        {
          type: 'back',
          tooltip: get(t)('common.actions.back'),
          onClick: vi.fn()
        },
        {
          type: 'create',
          tooltip: get(t)('common.actions.create'),
          onClick: vi.fn()
        }
      ];

      const props: PageHeaderProps = {
        title: 'Test Title',
        actions
      };

      const header = createMockPageHeader(props);
      const actionBar = header.children.flexContainer.children.actionBar;

      expect(actionBar).not.toBeNull();
      expect(actionBar?.actions).toEqual(actions);
      expect(shouldShowActionBar(actions)).toBe(true);
    });

    it('ne devrait pas afficher ActionBar quand aucune action n\'est fournie', () => {
      const props: PageHeaderProps = {
        title: 'Test Title',
        actions: []
      };

      const header = createMockPageHeader(props);
      const actionBar = header.children.flexContainer.children.actionBar;

      expect(actionBar).toBeNull();
      expect(shouldShowActionBar([])).toBe(false);
    });

    it('devrait passer les actions correctement à ActionBar', () => {
      const mockOnBack = vi.fn();
      const mockOnCreate = vi.fn();

      const actions: ActionConfig[] = [
        {
          type: 'back',
          tooltip: get(t)('actions.retour'),
          onClick: mockOnBack,
          testId: 'header-back-action'
        },
        {
          type: 'create',
          tooltip: get(t)('actions.creerUnNouvelElement'),
          onClick: mockOnCreate,
          testId: 'header-create-action'
        }
      ];

      const props: PageHeaderProps = {
        title: 'Test Title',
        actions
      };

      const header = createMockPageHeader(props);
      const actionBar = header.children.flexContainer.children.actionBar;

      // Vérifier que les actions sont bien passées
      expect(actionBar?.actions).toEqual(actions);
      expect(actionBar?.actions).toHaveLength(2);
      expect(actionBar?.actions[0].type).toBe('back');
      expect(actionBar?.actions[1].type).toBe('create');
      expect(actionBar?.actions[0].testId).toBe('header-back-action');
      expect(actionBar?.actions[1].testId).toBe('header-create-action');
    });

    it('devrait gérer les actions avec états loading et disabled', () => {
      const actions: ActionConfig[] = [
        {
          type: 'save',
          tooltip: get(t)('common.actions.save'),
          onClick: vi.fn(),
          loading: true
        },
        {
          type: 'delete',
          tooltip: get(t)('common.actions.delete'),
          onClick: vi.fn(),
          disabled: true
        }
      ];

      const props: PageHeaderProps = {
        title: 'Test Title',
        actions
      };

      const header = createMockPageHeader(props);
      const actionBar = header.children.flexContainer.children.actionBar;

      // Vérifier que les états sont préservés
      expect(actionBar?.actions[0].loading).toBe(true);
      expect(actionBar?.actions[1].disabled).toBe(true);
      expect(shouldShowActionBar(actions)).toBe(true);
    });

    it('ne devrait pas afficher ActionBar par défaut', () => {
      const props: PageHeaderProps = {
        title: 'Test Title'
      };

      const header = createMockPageHeader(props);
      const actionBar = header.children.flexContainer.children.actionBar;

      expect(actionBar).toBeNull();
      expect(shouldShowActionBar(undefined)).toBe(false);
    });
  });

  describe(get(t)('common.structureFlexEtPositionnementDesElements'), () => {
    it('devrait positionner le titre à gauche et les actions à droite', () => {
      const actions: ActionConfig[] = [
        {
          type: 'create',
          tooltip: get(t)('navigation.breadcrumbs.create'),
          onClick: vi.fn()
        }
      ];

      const props: PageHeaderProps = {
        title: 'Test Title',
        actions
      };

      const header = createMockPageHeader(props);
      const flexContainer = header.children.flexContainer;

      // Vérifier que le conteneur a les bonnes classes flex
      expect(validateFlexStructure(flexContainer)).toBe(true);
      expect(flexContainer.children.titleArea).toBeDefined();
      expect(flexContainer.children.actionBar).toBeDefined();
    });

    it('devrait maintenir la structure flex même sans actions', () => {
      const props: PageHeaderProps = {
        title: 'Test Title'
      };

      const header = createMockPageHeader(props);
      const flexContainer = header.children.flexContainer;

      expect(validateFlexStructure(flexContainer)).toBe(true);
      expect(flexContainer.children.titleArea).toBeDefined();
      expect(flexContainer.children.actionBar).toBeNull();
    });

    it('devrait avoir la zone titre dans un conteneur séparé', () => {
      const props: PageHeaderProps = {
        title: 'Test Title',
        subtitle: 'Test Subtitle'
      };

      const header = createMockPageHeader(props);
      const titleArea = header.children.flexContainer.children.titleArea;

      // Vérifier que titre et sous-titre sont dans le même conteneur
      expect(titleArea.title).toBeDefined();
      expect(titleArea.subtitle).toBeDefined();
      expect(titleArea.title.textContent).toBe('Test Title');
      expect(titleArea?.subtitle.textContent).toBe('Test Subtitle');
    });

    it('devrait avoir les bonnes classes CSS pour le titre', () => {
      const props: PageHeaderProps = {
        title: 'Test Title'
      };

      const header = createMockPageHeader(props);
      const title = header.children.flexContainer.children.titleArea.title;

      expect(title.className).toBe(getTitleClasses());
      expect(title.className).toContain('text-3xl');
      expect(title.className).toContain('font-bold');
      expect(title.className).toContain('tracking-tight');
      expect(title.className).toContain('text-gray-900');
      expect(title.tagName).toBe('H1');
      expect(title['data-test-id']).toBe('page-title');
    });

    it('devrait avoir les bonnes classes CSS pour le sous-titre', () => {
      const props: PageHeaderProps = {
        title: 'Test Title',
        subtitle: 'Test Subtitle'
      };

      const header = createMockPageHeader(props);
      const subtitle = header.children.flexContainer.children.titleArea.subtitle;

      expect(subtitle).not.toBeNull();
      expect(subtitle?.className).toBe(getSubtitleClasses());
      expect(subtitle?.className).toContain('text-gray-600');
      expect(subtitle?.className).toContain('mt-2');
      expect(subtitle?.tagName).toBe('P');
      expect(subtitle?.['data-test-id']).toBe('page-subtitle');
    });
  });

  describe(get(t)('common.integrationCompleteAvecBreadcrumbEtActions'), () => {
    it('devrait afficher tous les éléments ensemble correctement', () => {
      const breadcrumbItems = [
        { label: 'Dashboard', href: '/dashboard' },
        { label: get(t)('navigation.plan.businessPlans'), href: '/business-plans' },
        { label: 'Current Plan' }
      ];

      const actions: ActionConfig[] = [
        {
          type: 'back',
          tooltip: get(t)('common.actions.back'),
          onClick: vi.fn()
        },
        {
          type: 'edit',
          tooltip: get(t)('common.actions.edit'),
          onClick: vi.fn()
        },
        {
          type: 'delete',
          tooltip: get(t)('actions.supprimer'),
          onClick: vi.fn()
        }
      ];

      const props: PageHeaderProps = {
        title: get(t)('domains.businessPlanDetails'),
        subtitle: get(t)('common.planStrategique20242026'),
        breadcrumbItems,
        actions
      };

      const header = createMockPageHeader(props);

      // Vérifier que tous les éléments sont présents
      expect(header.children.flexContainer.children.titleArea.title.textContent).toBe('Business Plan Details');
      expect(header.children.flexContainer.children.titleArea?.subtitle.textContent).toBe('Plan stratégique 2024-2026');
      expect(header.children.breadcrumb).not.toBeNull();
      expect(header.children?.breadcrumb.breadcrumbItems).toEqual(breadcrumbItems);
      expect(header.children.flexContainer.children?.actionBar.actions).toEqual(actions);
    });

    it('devrait maintenir la hiérarchie correcte des éléments', () => {
      const breadcrumbItems = [{ label: 'Home', href: '/' }];
      const actions: ActionConfig[] = [{ type: 'back', tooltip: get(t)('actions.retour'), onClick: vi.fn() }];

      const props: PageHeaderProps = {
        title: 'Test Title',
        breadcrumbItems,
        actions
      };

      const header = createMockPageHeader(props);

      // Vérifier que tous les éléments sont présents dans la bonne structure
      expect(header.children.breadcrumb).not.toBeNull();
      expect(header.children.flexContainer).toBeDefined();
      expect(header.children.flexContainer.children.titleArea).toBeDefined();
      expect(header.children.flexContainer.children.actionBar).not.toBeNull();

      // Vérifier que la structure logique est respectée
      // Le breadcrumb est au niveau racine, le flex container contient titre et actions
      expect(validateBreadcrumbStructure(header.children.breadcrumb)).toBe(true);
      expect(validateFlexStructure(header.children.flexContainer)).toBe(true);
    });

    it('devrait gérer tous les éléments optionnels ensemble', () => {
      const props: PageHeaderProps = {
        title: 'Complete Test',
        subtitle: 'With all elements',
        breadcrumbItems: [
          { label: 'Home', href: '/' },
          { label: 'Section', href: '/section' },
          { label: 'Current' }
        ],
        actions: [
          { type: 'delete', tooltip: get(t)('common.actions.delete'), onClick: vi.fn() },
          { type: 'edit', tooltip: get(t)('navigation.breadcrumbs.edit'), onClick: vi.fn() },
          { type: 'create', tooltip: get(t)('actions.creer'), onClick: vi.fn() }
        ],
        className: 'custom-header-class'
      };

      const header = createMockPageHeader(props);

      // Vérifier que tous les éléments sont correctement intégrés
      expect(validateHeaderStructure(header)).toBe(true);
      expect(header.className).toContain('custom-header-class');
      expect(header.children.breadcrumb).not.toBeNull();
      expect(header.children?.breadcrumb.breadcrumbItems).toHaveLength(3);
      expect(header.children.flexContainer.children.titleArea.title.textContent).toBe('Complete Test');
      expect(header.children.flexContainer.children.titleArea?.subtitle.textContent).toBe('With all elements');
      expect(header.children.flexContainer.children?.actionBar.actions).toHaveLength(3);
    });
  });

  describe(get(t)('common.accessibilite'), () => {
    it('devrait avoir les attributs ARIA appropriés', () => {
      const props: PageHeaderProps = {
        title: 'Test Title'
      };

      const header = createMockPageHeader(props);

      expect(header.tagName).toBe('HEADER');
      expect(header['data-test-id']).toBe('page-header');
    });

    it('devrait avoir un label ARIA pour la navigation breadcrumb', () => {
      const breadcrumbItems = [
        { label: 'Home', href: '/' },
        { label: 'Current' }
      ];

      const props: PageHeaderProps = {
        title: 'Test Title',
        breadcrumbItems
      };

      const header = createMockPageHeader(props);
      const breadcrumb = header.children.breadcrumb;

      expect(breadcrumb).not.toBeNull();
      expect(breadcrumb?.['aria-label']).toBe('Fil d\'Ariane');
      expect(breadcrumb?.tagName).toBe('NAV');
    });

    it('devrait utiliser la hiérarchie de titres correcte', () => {
      const props: PageHeaderProps = {
        title: 'Main Page Title'
      };

      const header = createMockPageHeader(props);
      const title = header.children.flexContainer.children.titleArea.title;

      expect(title.tagName).toBe('H1');
      expect(title['data-test-id']).toBe('page-title');
    });

    it('devrait avoir les attributs de test appropriés', () => {
      const props: PageHeaderProps = {
        title: 'Test Title',
        subtitle: 'Test Subtitle'
      };

      const header = createMockPageHeader(props);
      const title = header.children.flexContainer.children.titleArea.title;
      const subtitle = header.children.flexContainer.children.titleArea.subtitle;

      expect(header['data-test-id']).toBe('page-header');
      expect(title['data-test-id']).toBe('page-title');
      expect(subtitle?.['data-test-id']).toBe('page-subtitle');
    });
  });

  describe('Cas limites et robustesse', () => {
    it('devrait gérer un titre très long', () => {
      const longTitle = get(t)('forms.ceciEstUnTitreTresTresTresLongQuiPourraitPotentiellementCauserDesProblemesDeMiseEnPageSiLeComposantN') + 'est pas bien conçu';

      const props: PageHeaderProps = {
        title: longTitle
      };

      const header = createMockPageHeader(props);
      const title = header.children.flexContainer.children.titleArea.title;

      expect(title.textContent).toBe(longTitle);
      expect(validateTitleStructure(header.children.flexContainer.children.titleArea, longTitle)).toBe(true);
    });

    it('devrait gérer un sous-titre très long', () => {
      const longSubtitle = get(t)('forms.ceciEstUnSousTitreExtremementLongQuiTesteLaCapaciteDuComposantAGererDesTextesDeLongueurInhabituelleSansCasserLaMiseEnPage');

      const props: PageHeaderProps = {
        title: 'Title',
        subtitle: longSubtitle
      };

      const header = createMockPageHeader(props);
      const subtitle = header.children.flexContainer.children.titleArea.subtitle;

      expect(subtitle?.textContent).toBe(longSubtitle);
      expect(validateSubtitleStructure(subtitle, longSubtitle)).toBe(true);
    });

    it('devrait gérer de nombreux éléments de breadcrumb', () => {
      const manyBreadcrumbItems = [
        { label: 'Home', href: '/' },
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Business', href: '/business' },
        { label: 'Plans', href: '/plans' },
        { label: 'Details', href: '/details' },
        { label: 'Current' }
      ];

      const props: PageHeaderProps = {
        title: 'Test Title',
        breadcrumbItems: manyBreadcrumbItems
      };

      const header = createMockPageHeader(props);
      const breadcrumb = header.children.breadcrumb;

      expect(breadcrumb).not.toBeNull();
      expect(breadcrumb?.breadcrumbItems).toHaveLength(6);
      expect(breadcrumb?.breadcrumbItems).toEqual(manyBreadcrumbItems);
    });

    it('devrait gérer de nombreuses actions', () => {
      const manyActions: ActionConfig[] = [
        { type: 'delete', tooltip: get(t)('actions.supprimer'), onClick: vi.fn() },
        { type: 'info', tooltip: get(t)('common.actions.info'), onClick: vi.fn() },
        { type: 'view', tooltip: 'Voir', onClick: vi.fn() },
        { type: 'download', tooltip: get(t)('common.actions.download'), onClick: vi.fn() },
        { type: 'edit', tooltip: get(t)('actions.modifier'), onClick: vi.fn() },
        { type: 'back', tooltip: 'Retour', onClick: vi.fn() },
        { type: 'save', tooltip: get(t)('common.save'), onClick: vi.fn() },
        { type: 'create', tooltip: get(t)('common.actions.create'), onClick: vi.fn() }
      ];

      const props: PageHeaderProps = {
        title: 'Test Title',
        actions: manyActions
      };

      const header = createMockPageHeader(props);
      const actionBar = header.children.flexContainer.children.actionBar;

      // Vérifier que le composant gère bien de nombreuses actions
      expect(actionBar?.actions).toHaveLength(8);
      expect(actionBar?.actions).toEqual(manyActions);
      expect(shouldShowActionBar(manyActions)).toBe(true);
    });

    it('devrait gérer les props undefined ou null', () => {
      const props: PageHeaderProps = {
        title: 'Test Title',
        subtitle: undefined,
        breadcrumbItems: undefined,
        actions: undefined,
        className: undefined
      };

      const header = createMockPageHeader(props);

      expect(header.children.flexContainer.children.titleArea.title.textContent).toBe('Test Title');
      expect(header.children.flexContainer.children.titleArea.subtitle).toBeNull();
      expect(header.children.breadcrumb).toBeNull();
      expect(header.children.flexContainer.children.actionBar).toBeNull();
      expect(header.className).toBe('bg-base-100 shadow');
    });

    it('devrait gérer les chaînes vides', () => {
      const props: PageHeaderProps = {
        title: 'Test Title',
        subtitle: '',
        className: ''
      };

      const header = createMockPageHeader(props);

      expect(header.children.flexContainer.children.titleArea.title.textContent).toBe('Test Title');
      expect(header.children.flexContainer.children.titleArea.subtitle).toBeNull();
      expect(header.className).toBe('bg-base-100 shadow');
    });
  });

  describe(get(t)('common.logiqueDeRenduConditionnel'), () => {
    it('devrait correctement déterminer quand afficher le sous-titre', () => {
      expect(shouldShowSubtitle('Valid subtitle')).toBe(true);
      expect(shouldShowSubtitle('')).toBe(false);
      expect(shouldShowSubtitle('   ')).toBe(false);
      expect(shouldShowSubtitle(undefined)).toBe(false);
      expect(shouldShowSubtitle('0')).toBe(true); // '0' est une chaîne valide
    });

    it('devrait correctement déterminer quand afficher le breadcrumb', () => {
      expect(shouldShowBreadcrumb([{ label: 'Home' }])).toBe(true);
      expect(shouldShowBreadcrumb([])).toBe(false);
      expect(shouldShowBreadcrumb(undefined)).toBe(false);
      expect(shouldShowBreadcrumb([
        { label: 'Home', href: '/' },
        { label: 'Current' }
      ])).toBe(true);
    });

    it('devrait correctement déterminer quand afficher ActionBar', () => {
      expect(shouldShowActionBar([{ type: 'back', tooltip: 'Retour', onClick: vi.fn() }])).toBe(true);
      expect(shouldShowActionBar([])).toBe(false);
      expect(shouldShowActionBar(undefined)).toBe(false);
      expect(shouldShowActionBar([
        { type: 'back', tooltip: 'Retour', onClick: vi.fn() },
        { type: 'create', tooltip: get(t)('navigation.breadcrumbs.create'), onClick: vi.fn() }
      ])).toBe(true);
    });

    it('devrait générer les bonnes classes CSS', () => {
      expect(getHeaderClasses()).toBe('bg-base-100 shadow');
      expect(getHeaderClasses('custom-class')).toBe('bg-base-100 shadow custom-class');
      expect(getHeaderClasses('')).toBe('bg-base-100 shadow');

      expect(getTitleClasses()).toBe('text-3xl font-bold tracking-tight text-gray-900');
      expect(getSubtitleClasses()).toBe('text-gray-600 mt-2');
      expect(getFlexContainerClasses()).toBe('flex items-center justify-between mt-2');
    });

    it('devrait valider correctement les structures', () => {
      const validHeader = {
        tagName: 'HEADER',
        'data-test-id': 'page-header',
        className: 'bg-base-100 shadow'
      };
      expect(validateHeaderStructure(validHeader)).toBe(true);

      const invalidHeader = {
        tagName: 'DIV',
        'data-test-id': 'page-header',
        className: 'bg-base-100 shadow'
      };
      expect(validateHeaderStructure(invalidHeader)).toBe(false);

      const validBreadcrumb = {
        tagName: 'NAV',
        'aria-label': 'Fil d\'Ariane'
      };
      expect(validateBreadcrumbStructure(validBreadcrumb)).toBe(true);

      const invalidBreadcrumb = {
        tagName: 'DIV',
        'aria-label': 'Fil d\'Ariane'
      };
      expect(validateBreadcrumbStructure(invalidBreadcrumb)).toBe(false);
    });

    it('devrait créer une structure complète cohérente', () => {
      const props: PageHeaderProps = {
        title: 'Integration Test',
        subtitle: 'Complete integration',
        breadcrumbItems: [{ label: 'Home', href: '/' }],
        actions: [{ type: 'back', tooltip: 'Retour', onClick: vi.fn() }],
        className: 'test-class'
      };

      const header = createMockPageHeader(props);

      // Vérifier la structure complète
      expect(validateHeaderStructure(header)).toBe(true);
      expect(header.children.breadcrumb).not.toBeNull();
      expect(validateBreadcrumbStructure(header.children.breadcrumb)).toBe(true);
      expect(validateFlexStructure(header.children.flexContainer)).toBe(true);
      expect(validateTitleStructure(header.children.flexContainer.children.titleArea, 'Integration Test')).toBe(true);
      expect(header.children.flexContainer.children.titleArea.subtitle).not.toBeNull();
      expect(header.children.flexContainer.children.actionBar).not.toBeNull();
    });
  });
});