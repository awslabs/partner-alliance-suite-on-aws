/**
 * Enterprise Guard - Utilitaire pour vérifier la configuration d'entreprise
 * 
 * Ce module fournit des fonctions pour vérifier si l'entreprise est configurée
 * et rediriger vers la page de configuration si nécessaire.
 */

import { goto } from '$app/navigation';
import { enterpriseService } from '$lib/services/enterprise.service';
import { logger } from '$lib/utils/logger';
import { _, translate } from '$lib/i18n';
import { get } from 'svelte/store';

export interface EnterpriseGuardOptions {
  returnUrl?: string;
  message?: string;
  forceCheck?: boolean;
  timeout?: number;
}

export interface EnterpriseCheckResult {
  hasEnterprise: boolean;
  redirected: boolean;
  error?: string;
}

/**
 * Classe principale pour la gestion des vérifications d'entreprise
 */
export class EnterpriseGuard {
  private static readonly DEFAULT_TIMEOUT = 5000;
  private static readonly RETURN_URL_PARAM = 'returnUrl';

  /**
   * Vérifie si l'entreprise est configurée et redirige si nécessaire
   */
  static async checkEnterprise(options: EnterpriseGuardOptions = {}): Promise<EnterpriseCheckResult> {
    try {
      const hasEnterprise = await (enterpriseService as any).checkEnterpriseExists({
        cache: !options.forceCheck,
        timeout: options.timeout || this.DEFAULT_TIMEOUT
      });

      if (!hasEnterprise) {
        await this.redirectToEnterpriseConfig(options.returnUrl, options.message);
        return {
          hasEnterprise: false,
          redirected: true
        };
      }

      return {
        hasEnterprise: true,
        redirected: false
      };

    } catch (error: any) {
      logger.error(translate('states.erreurLorsDeLaVerificationDEntreprise'), error);
      
      return {
        hasEnterprise: false,
        redirected: false,
        error: error.message || translate('states.erreurDeVerification')
      };
    }
  }

  /**
   * Vérifie uniquement si l'entreprise existe sans redirection
   */
  static async checkEnterpriseOnly(options: EnterpriseGuardOptions = {}): Promise<boolean> {
    try {
      return await (enterpriseService as any).checkEnterpriseExists({
        cache: !options.forceCheck,
        timeout: options.timeout || this.DEFAULT_TIMEOUT
      });
    } catch (error: any) {
      logger.error(translate('states.erreurLorsDeLaVerificationDEntreprise'), error);
      return false;
    }
  }

  /**
   * Redirige vers la page de configuration d'entreprise
   */
  private static async redirectToEnterpriseConfig(returnUrl?: string, message?: string): Promise<void> {
    const params = new URLSearchParams();

    // Ajouter l'URL de retour si fournie
    if (returnUrl) {
      params.set(this.RETURN_URL_PARAM, returnUrl);
    }

    // Ajouter le message personnalisé si fourni
    if (message) {
      params.set('message', message);
    }

    const configUrl = `/dashboard/enterprise/setup${params.toString() ? '?' + params.toString() : ''}`;

    logger.debug("Translation: domains.common.general.redirectionVersLaConfigurat", { configUrl, returnUrl, message });

    await goto(configUrl);
  }

  /**
   * Récupère l'URL de retour depuis les paramètres de recherche
   */
  static getReturnUrl(searchParams: URLSearchParams): string | null {
    return searchParams.get(this.RETURN_URL_PARAM);
  }

  /**
   * Récupère le message depuis les paramètres de recherche
   */
  static getMessage(searchParams: URLSearchParams): string | null {
    return searchParams.get('message');
  }

  /**
   * Nettoie les paramètres de redirection de l'URL
   */
  static async cleanupRedirectParams(): Promise<void> {
    const url = new URL(window.location.href);
    let hasChanges: boolean = false;

    if (url.searchParams.has(this.RETURN_URL_PARAM)) {
      url.searchParams.delete(this.RETURN_URL_PARAM);
      hasChanges = true;
    }

    if (url.searchParams.has('message')) {
      url.searchParams.delete('message');
      hasChanges = true;
    }

    if (hasChanges) {
      await goto(url.pathname + (url.searchParams.toString() ? '?' + url.searchParams.toString() : ''), {
        replaceState: true
      });
    }
  }

  /**
   * Gère la redirection de retour après configuration
   */
  static async handleReturnRedirect(): Promise<boolean> {
    try {
      const returnUrl = this.getReturnUrl(new URLSearchParams(window.location.search));
      
      if (returnUrl) {
        // Valider l'URL de retour (sécurité)
        if (this.isValidReturnUrl(returnUrl)) {
          await goto(returnUrl);
        } else {
          logger.warn("Translation: domains.common.general.urlDeRetourInvalideRedirec", { returnUrl });
          await goto('/dashboard');
        }
        return true;
      }
    } catch (error: any) {
      logger.error(translate('actions.erreurLorsDeLaRedirectionDeRetour'), error);
      await goto('/dashboard');
    }
    return false;
  }

  /**
   * Valide une URL de retour pour des raisons de sécurité
   */
  private static isValidReturnUrl(url: string): boolean {
    try {
      // Doit commencer par /dashboard
      if (!url.startsWith('/dashboard')) {
        return false;
      }

      // Ne doit pas contenir de protocole (éviter les redirections externes)
      if (url.includes('://')) {
        return false;
      }

      // Ne doit pas être la page d'entreprise elle-même (éviter les boucles)
      if (url.startsWith('/dashboard/enterprise')) {
        return false;
      }

      return true;
    } catch (error) {
      return false;
    }
  }
}

// Export des fonctions utilitaires pour compatibilité
export const enterpriseGuard = {
  checkEnterprise: EnterpriseGuard.checkEnterprise,
  checkEnterpriseOnly: EnterpriseGuard.checkEnterpriseOnly,
  getReturnUrl: EnterpriseGuard.getReturnUrl,
  getMessage: EnterpriseGuard.getMessage,
  cleanupRedirectParams: EnterpriseGuard.cleanupRedirectParams,
  handleReturnRedirect: EnterpriseGuard.handleReturnRedirect
};

/**
 * Fonction helper pour vérifier l'entreprise avec redirection automatique
 */
export async function requireEnterprise(returnUrl?: string, message?: string): Promise<boolean> {
  const result = await EnterpriseGuard.checkEnterprise({ returnUrl, message });
  return result.hasEnterprise;
}