// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

// SvelteKit module declarations for TypeScript checking
declare module "Translation: domains.common.general.appEnvironment" {
  export const browser: boolean;
  export const dev: boolean;
  export const building: boolean;
  export const version: string;
}

declare module "Translation: domains.common.general.appNavigation" {
  export function goto(url: string | URL, opts?: {
    replaceState?: boolean;
    noScroll?: boolean;
    keepFocus?: boolean;
    invalidateAll?: boolean;
    state?: any;
  }): Promise<void>;
  
  export function invalidate(dependency: string | ((url: URL) => boolean)): Promise<void>;
  export function invalidateAll(): Promise<void>;
  export function preloadData(href: string): Promise<void>;
  export function preloadCode(...urls: string[]): Promise<void>;
  export function beforeNavigate(fn: (navigation: any) => void): void;
  export function afterNavigate(fn: (navigation: any) => void): void;
  export function pushState(url: string | URL, state: any): void;
  export function replaceState(url: string | URL, state: any): void;
}

declare module "Translation: domains.common.general.appStores" {
  import { Readable } from 'svelte/store';
import { _ } from '$lib/i18n';
import { get } from 'svelte/store';
  
  export const page: Readable<{
    url: URL;
    params: Record<string, string>;
    route: { id: string | null };
    status: number;
    error: Error | null;
    data: Record<string, any>;
    form: any;
    state: Record<string, any>;
  }>;
  
  export const navigating: Readable<{
    from: { url: URL; params: Record<string, string>; route: { id: string | null } } | null;
    to: { url: URL; params: Record<string, string>; route: { id: string | null } } | null;
    type: "Translation: domains.common.general.enter" | "Translation: domains.common.general.leave" | 'link' | 'goto' | 'popstate';
  } | null>;
  
  export const updated: Readable<boolean>;
}

export {};