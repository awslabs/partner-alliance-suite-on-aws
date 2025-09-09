// ============================================================================
// ENTERPRISE COMPONENTS - INDEX
// ============================================================================
// Exports centralisés pour tous les composants du domaine Enterprise

export { default as EnterpriseForm } from './EnterpriseForm.svelte';
export { default as EnterpriseDetails } from './EnterpriseDetails.svelte';
export { default as AIPopulateButton } from './AIPopulateButton.svelte';

// Types réexportés pour faciliter l'utilisation
export type {
  Enterprise,
  EnterpriseFormState,
  EnterpriseFormErrors,
  EnterpriseFormMode,
  EnterpriseFormProps,
  EnterpriseDetailsProps,
  AIPopulateButtonProps,
  CreateEnterpriseRequest,
  UpdateEnterpriseRequest,
  AIPopulateRequest,
  AIPopulateResponse
} from '$lib/types/enterprise.types';