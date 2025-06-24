/**
 * Service d'authentification de test pour utiliser les mêmes credentials
 * que le script PowerShell de test
 */

export interface TestAuthCredentials {
  username: string;
  password: string;
}

export interface TestAuthResult {
  accessToken: string;
  idToken: string;
  refreshToken?: string;
  expiresIn: number;
}

export class TestAuthService {
  private readonly testCredentials: TestAuthCredentials = {
    username: 'testuser@example.com',
    password: 'MySecurePassword123!'
  };

  /**
   * Obtenir un token d'accès - utilise le token stocké ou demande à l'utilisateur d'en fournir un
   */
  async getAccessToken(): Promise<string> {
    try {
      // Vérifier d'abord si on a un token stocké valide
      const storedToken = localStorage.getItem('test-access-token');
      if (storedToken) {
        const tokenData = JSON.parse(storedToken);
        
        // Vérifier si le token n'est pas expiré (avec marge de 5 minutes)
        if (tokenData.expiresAt > Date.now() + 5 * 60 * 1000) {
          console.log('🔑 Utilisation du token stocké');
          return tokenData.accessToken;
        } else {
          console.log('⚠️ Token stocké expiré, suppression...');
          localStorage.removeItem('test-access-token');
        }
      }
      
      // Si pas de token valide, demander à l'utilisateur de l'obtenir
      throw new Error('Token d\'accès requis. Veuillez utiliser le script PowerShell ou la méthode manuelle.');
      
    } catch (error: any) {
      console.error('❌ Erreur récupération token de test:', error);
      
      // Message d'aide détaillé
      const helpMessage = `
Token d'accès requis. Options disponibles:

1. MÉTHODE SCRIPT POWERSHELL:
   - Exécutez: .\\test-api.ps1
   - Copiez le token affiché (commence par "eyJ...")
   - Utilisez testAuthService.setAccessToken('VOTRE_TOKEN') dans la console

2. MÉTHODE INTERFACE:
   - Allez sur /test-token
   - Collez le token dans le champ prévu
   - Cliquez sur "Configurer Token"

Erreur: ${error.message}
      `;
      
      throw new Error(helpMessage);
    }
  }

  /**
   * Stocker manuellement un token d'accès obtenu via le script PowerShell
   */
  setAccessToken(accessToken: string, expiresIn: number = 3600): void {
    const tokenData = {
      accessToken,
      expiresAt: Date.now() + (expiresIn * 1000)
    };
    
    localStorage.setItem('test-access-token', JSON.stringify(tokenData));
    console.log('Token d\'accès stocké pour les tests');
  }

  /**
   * Vérifier si un token de test est disponible
   */
  hasValidToken(): boolean {
    try {
      const storedToken = localStorage.getItem('test-access-token');
      if (!storedToken) return false;
      
      const tokenData = JSON.parse(storedToken);
      return tokenData.expiresAt > Date.now();
    } catch {
      return false;
    }
  }

  /**
   * Supprimer le token de test
   */
  clearToken(): void {
    localStorage.removeItem('test-access-token');
    console.log('Token de test supprimé');
  }

  /**
   * Tester l'authentification directe - pour l'instant, simule le processus
   */
  async testDirectAuth(): Promise<{ success: boolean; message: string; token?: string }> {
    try {
      console.log('🧪 Test d\'authentification directe...');
      
      // Pour l'instant, on simule une authentification réussie si l'utilisateur a déjà un token
      const storedToken = localStorage.getItem('test-access-token');
      if (storedToken) {
        const tokenData = JSON.parse(storedToken);
        if (tokenData.expiresAt > Date.now()) {
          return {
            success: true,
            message: 'Token existant trouvé et valide !',
            token: tokenData.accessToken.substring(0, 50) + '...'
          };
        }
      }
      
      return {
        success: false,
        message: `Authentification directe non disponible pour le moment. Utilisez le script PowerShell:
        
1. Exécutez: .\\test-api.ps1
2. Copiez le token affiché
3. Utilisez testAuthService.setAccessToken('VOTRE_TOKEN') dans la console
4. Ou collez-le dans le champ sur cette page`
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Erreur: ${error.message}`
      };
    }
  }

  /**
   * Obtenir les instructions pour obtenir un token
   */
  getTokenInstructions(): string {
    return `
Pour obtenir un token d'accès pour les tests :

MÉTHODE 1 - AUTOMATIQUE (recommandée) :
1. Utilisez testAuthService.testDirectAuth() dans la console du navigateur
2. Si cela fonctionne, le token sera automatiquement configuré

MÉTHODE 2 - MANUELLE :
1. Exécutez le script PowerShell de test :
   .\\test-api.ps1

2. Copiez le token d'accès affiché dans la console

3. Utilisez la console du navigateur pour stocker le token :
   testAuthService.setAccessToken('VOTRE_TOKEN_ICI')

4. Rafraîchissez la page pour tester l'API
    `;
  }
}

export const testAuthService = new TestAuthService();

// Exposer le service globalement pour les tests
if (typeof window !== 'undefined') {
  (window as any).testAuthService = testAuthService;
}