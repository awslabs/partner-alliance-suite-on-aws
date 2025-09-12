// ============================================================================
// ENTERPRISE GUARD - MIDDLEWARE DE VÉRIFICATION D'ENTREPRISE
// ============================================================================

import { goto } from '$app/navigation';
import { enterpriseService } from '$lib/services/enterprise.service';
import { logger } from '$lib/utils/logger';

/**
 * Options pour le guard d'entreprise
 */
export interface EnterpriseGuardOptions {
  /** URL de retour après configuration de l'entreprise */
  returnUrl?: string;
  /** Forcer la vérification même si le cache est valide */
  forceCheck?: boolean;
  /** Timeout pour la vérification (ms) */
  timeout?: number;
  /** Message personnalisé à afficher */
  message?: string;
}

/**
 * Résultat de la vérification d'entreprise
 */
export interface EnterpriseGuardResult {
  /** L'entreprise existe et est configurée */
  hasEnterprise: boolean;
  /** L'utilisateur a été redirigé vers la configuration */
  redirected: boolean;
  /** Erreur éventuelle */
  error?: string;
}

/**
 * Middleware de vérification d'entreprise
 * 
 * Vérifie si l'utilisateur a configuré son entreprise.
 * Si ce n'est pas le cas, redirige vers la page de configuration
 * avec possibilité de retour automatique.
 */
export class EnterpriseGuard {
  private static readonly DEFAULT_TIMEOUT = 5000; // 5 secondes
  private static readonly RETURN_URL_PARAM = 'returnUrl';

  /**
   * Vérifier si l'entreprise est configurée
   * Redirige automatiquement si nécessaire
   */
  static async checkEnterprise(options: EnterpriseGuardOptions = {}): Promise<EnterpriseGuardResult> {
    try {
      logger.debug('Vérification de l\'entreprise', { options });

      // Vérifier l'existence de l'entreprise
      const hasEnterprise = await enterpriseService.checkEnterpriseExists({
        cache: !options.forceCheck,
        timeout: options.timeout || this.DEFAULT_TIMEOUT
      });

      if (hasEnterprise) {
        logger.debug('Entreprise configurée, accès autorisé');
        return {
          hasEnterprise: true,
          redirected: false
        };
      }

      // Entreprise non configurée, redirection nécessaire
      logger.info('Entreprise non configurée, redirection vers la configuration');
      
      await this.redirectToEnterpriseConfig(options.returnUrl, options.message);
      
      return {
        hasEnterprise: false,
        redirected: true
      };

    } catch (error: any) {
      logger.error('Erreur lors de la vérification d\'entreprise:', error);
      
      return {
        hasEnterprise: false,
        redirected: false,
        error: error.message || 'Erreur de vérification'
      };
    }
  }

  /**
   * Vérifier l'entreprise sans redirection automatique
   * Utile pour les vérifications conditionnelles
   */
  static async checkEnterpriseOnly(options: EnterpriseGuardOptions = {}): Promise<boolean> {
    try {
      return await enterpriseService.checkEnterpriseExists({
        cache: !options.forceCheck,
        timeout: options.timeout || this.DEFAULT_TIMEOUT
      });
    } catch (error: any) {
      logger.error('Erreur lors de la vérification d\'entreprise:', error);
      return false;
    }
  }

  /**
   * Rediriger vers la configuration d'entreprise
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
    
    logger.debug('Redirection vers la configuration d\'entreprise:', { configUrl, returnUrl, message });
    
    await goto(configUrl);
  }

  /**
   * Obtenir l'URL de retour depuis les paramètres d'URL
   */
  static getReturnUrl(searchParams: URLSearchParams): string | null {
    return searchParams.get(this.RETURN_URL_PARAM);
  }

  /**
   * Obtenir le message personnalisé depuis les paramètres d'URL
   */
  static getMessage(searchParams: URLSearchParams): string | null {
    return searchParams.get('message');
  }

  /**
   * Nettoyer les paramètres de redirection de l'URL
   */
  static async cleanupRedirectParams(): Promise<void> {
    const url = new URL(window.location.href);
    let hasChanges = false;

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
   * Effectuer la redirection de retour après configuration
   */
  static async handleReturnRedirect(returnUrl: string): Promise<void> {
    try {
      logger.debug('Redirection de retour après configuration:', { returnUrl });
      
      // Valider l'URL de retour (sécurité)
      if (this.isValidReturnUrl(returnUrl)) {
        await goto(returnUrl);
      } else {
        logger.warn('URL de retour invalide, redirection vers le dashboard:', { returnUrl });
        await goto('/dashboard');
      }
    } catch (error: any) {
      logger.error('Erreur lors de la redirection de retour:', error);
      await goto('/dashboard');
    }
  }

  /**
   * Valider l'URL de retour pour éviter les redirections malveillantes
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
    } catch {
      return false;
    }
  }
}

/**
 * Hook Svelte pour la vérification d'entreprise
 * Utilise le guard dans les composants Svelte
 */
export function useEnterpriseGuard() {
  return {
    checkEnterprise: EnterpriseGuard.checkEnterprise,
    checkEnterpriseOnly: EnterpriseGuard.checkEnterpriseOnly,
    getReturnUrl: EnterpriseGuard.getReturnUrl,
    getMessage: EnterpriseGuard.getMessage,
    cleanupRedirectParams: EnterpriseGuard.cleanupRedirectParams,
    handleReturnRedirect: EnterpriseGuard.handleReturnRedirect
  };
}

/**
 * Fonction utilitaire pour vérifier l'entreprise dans les pages
 * Usage simplifié pour les cas courants
 */
export async function requireEnterprise(returnUrl?: string, message?: string): Promise<boolean> {
  const result = await EnterpriseGuard.checkEnterprise({ returnUrl, message });
  return result.hasEnterprise;
}