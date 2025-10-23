/**
 * Types et interfaces pour le système ActionBar standardisé
 */

/**
 * Types d'actions disponibles dans le système
 */
export type ActionType = 
  | 'back'
  | 'create' 
  | 'edit'
  | 'delete'
  | 'save'
  | 'cancel'
  | 'info'
  | 'download'
  | 'view';

/**
 * Configuration d'une action individuelle
 */
export interface ActionConfig {
  /** Type d'action qui détermine l'icône et les couleurs */
  type: ActionType;
  /** Texte affiché dans le tooltip */
  tooltip: string;
  /** Fonction appelée lors du clic */
  onClick: () => void | Promise<void>;
  /** État désactivé du bouton */
  disabled?: boolean;
  /** État de chargement avec spinner */
  loading?: boolean;
  /** ID de test pour les tests automatisés */
  testId?: string;
  /** Label ARIA pour l'accessibilité */
  ariaLabel?: string;
}

/**
 * Configuration d'une action supplémentaire personnalisée
 */
export interface ExtraActionConfig {
  /** Nom de l'icône Bootstrap */
  icon: string;
  /** Texte affiché dans le tooltip */
  tooltip: string;
  /** Fonction appelée lors du clic */
  onClick: () => void | Promise<void>;
  /** État désactivé du bouton */
  disabled?: boolean;
  /** État de chargement avec spinner */
  loading?: boolean;
  /** Classes CSS personnalisées pour la couleur par défaut */
  colorClass?: string;
  /** Classes CSS personnalisées pour l'état hover */
  hoverClass?: string;
  /** ID de test pour les tests automatisés */
  testId?: string;
  /** Label ARIA pour l'accessibilité */
  ariaLabel?: string;
}

/**
 * Props du composant ActionBar
 */
export interface ActionBarProps {
  /** Liste des actions à afficher */
  actions: ActionConfig[];
  /** Liste des actions supplémentaires personnalisées */
  extraActions?: ExtraActionConfig[];
  /** Taille des boutons */
  size?: 'sm' | 'md' | 'lg';
  /** Classes CSS additionnelles */
  className?: string;
}

/**
 * Configuration des mappings d'actions (icônes et couleurs)
 */
export interface ActionMapping {
  /** Nom de l'icône Bootstrap */
  icon: string;
  /** Classe CSS pour la couleur par défaut */
  colorClass: string;
  /** Classe CSS pour l'état hover */
  hoverClass: string;
}

/**
 * États possibles pour les actions avec chargement
 */
export interface ActionStates {
  /** Actions en cours de chargement */
  loading: Set<ActionType>;
  /** Actions désactivées */
  disabled: Set<ActionType>;
}

/**
 * Configuration pour les contextes d'actions spécifiques
 */
export interface ActionContext {
  /** Nom du contexte */
  name: string;
  /** Actions disponibles dans ce contexte */
  actions: ActionType[];
  /** Description du contexte */
  description?: string;
}

/**
 * Props pour les fonctions utilitaires de création d'actions
 */
export interface CreateActionsProps {
  /** Fonction de retour en arrière */
  onBack?: () => void;
  /** Fonction de création */
  onCreate?: () => void;
  /** Fonction d'édition */
  onEdit?: () => void;
  /** Fonction de suppression */
  onDelete?: () => void;
  /** Fonction de sauvegarde */
  onSave?: () => void;
  /** Fonction d'annulation */
  onCancel?: () => void;
  /** Fonction d'information/vue */
  onInfo?: () => void;
  /** Fonction de téléchargement */
  onDownload?: () => void;
  /** Fonction de visualisation */
  onView?: () => void;
  /** États de chargement par type d'action */
  loadingStates?: Partial<Record<ActionType, boolean>>;
  /** États désactivés par type d'action */
  disabledStates?: Partial<Record<ActionType, boolean>>;
}

/**
 * Configuration spécifique pour les actions de sous-composants
 */
export interface SubComponentActionConfig extends ActionConfig {
  /** Contexte de l'action (composant ou page) */
  context: 'component' | 'page';
  /** Priorité d'affichage */
  priority: number;
}

/**
 * États spécifiques pour les actions de narrative
 */
export interface NarrativeActionStates {
  /** Suppression en cours */
  deleting: boolean;
  /** Chargement du prompt en cours */
  loadingPrompt: boolean;
  /** Téléchargement en cours */
  downloading: boolean;
}