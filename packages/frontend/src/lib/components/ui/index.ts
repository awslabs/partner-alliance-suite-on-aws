// Exports centralisés pour les composants UI
// Permet d'importer plusieurs composants en une seule ligne

export { default as Icon } from './Icon.svelte';
export { default as ActionBar } from './ActionBar/ActionBar.svelte';
export { default as Pagination } from './Pagination.svelte';
export { default as PageHeader } from './PageHeader.svelte';
export { default as LoadingSpinner } from './LoadingSpinner.svelte';
export { default as ErrorMessage } from './ErrorMessage.svelte';
export { default as Breadcrumb } from './Breadcrumb.svelte';
export { default as SearchAndFilter } from './SearchAndFilter.svelte';
export { default as GenericList } from './GenericList.svelte';

// Types
export type { ActionConfig, ExtraActionConfig } from './ActionBar/types';

// Contextes ActionBar
export * from './ActionBar/contexts';