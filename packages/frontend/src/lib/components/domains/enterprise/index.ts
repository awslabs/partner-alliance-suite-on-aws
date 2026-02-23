// ============================================================================
// ENTERPRISE COMPONENTS - INDEX
// ============================================================================
// Exports centralisés pour tous les composants du domaine Enterprise

import EnterpriseForm from './EnterpriseForm.svelte';
import EnterpriseDetails from './EnterpriseDetails.svelte';
import AIPopulateButton from './AIPopulateButton.svelte';

export { EnterpriseForm, EnterpriseDetails, AIPopulateButton };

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