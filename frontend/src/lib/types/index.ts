// Re-export all types from shared-types for easier imports
export * from '../../shared-types';

// Re-export service types
export type { BedrockModel } from '../services/bedrock.service';

// Import SvelteKit mocks for TypeScript checking
import './sveltekit-mocks';