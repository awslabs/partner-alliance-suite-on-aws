// ============================================================================
// ENTERPRISE DYNAMODB INTEGRATION TESTS
// ============================================================================

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { afterAll, beforeAll, describe, expect, it, test } from 'vitest';
import {
  Enterprise, 
  CreateEnterpriseRequest, 
  UpdateEnterpriseRequest,
  EnterpriseSize 
} from '../../../src/shared/types';
import { 
  EnterpriseRepository,
  createEnterpriseRepository,
  EnterpriseNotFoundError,
  EnterpriseAlreadyExistsError,
  EnterpriseValidationError
} from '../../../src/domains/enterprise/infrastructure';

describe('Enterprise DynamoDB Integration Tests', () => {
  let dynamoClient: DynamoDBDocumentClient;
  let repository: EnterpriseRepository;
  let credentialsAvailable = false;

  // Nom de la table (à adapter selon votre environnement)
  const ENTERPRISE_TABLE = process.env.ENTERPRISE_TABLE_NAME || 'Enterprise';
  
  // IDs de test
  const testUserId1 = 'test-user-' + Date.now();
  const testUserId2 = 'test-user-2-' + Date.now();
  const nonExistentUserId = 'non-existent-user-' + Date.now();

  // Helper function to check credentials
  const skipIfNoCredentials = () => {
    if (!credentialsAvailable) {
      console.log('⚠️  Credentials AWS non disponibles - test skippé');
      return true;
    }
    return false;
  };

  beforeAll(async () => {
    // S'assurer que le profil AWS est configuré
    if (!process.env.AWS_PROFILE) {
      process.env.AWS_PROFILE = 'dev';
    }

    // Configuration du client DynamoDB pour les tests
    const client = new DynamoDBClient({
      region: process.env.AWS_REGION || 'us-east-1',
      // Pour les tests locaux avec DynamoDB Local
      ...(process.env.DYNAMODB_ENDPOINT && {
        endpoint: process.env.DYNAMODB_ENDPOINT
      })
    });

    dynamoClient = DynamoDBDocumentClient.from(client, {
      marshallOptions: {
        convertEmptyValues: true,
        removeUndefinedValues: true,
        convertClassInstanceToMap: true,
      },
      unmarshallOptions: {
        wrapNumbers: false,
      },
    });

    // Créer le repository
    repository = createEnterpriseRepository(ENTERPRISE_TABLE);

    // Test des credentials AWS
    try {
      const { STSClient, GetCallerIdentityCommand } = await import('@aws-sdk/client-sts');
      const stsClient = new STSClient({ region: process.env.AWS_REGION || 'us-east-1' });
      await stsClient.send(new GetCallerIdentityCommand({}));
      credentialsAvailable = true;
      console.log('✓ Credentials AWS disponibles');
    } catch (error) {
      console.log('⚠️  Credentials AWS non disponibles - tests DynamoDB seront skippés');
      credentialsAvailable = false;
    }
  }, 30000); // 30 seconds timeout

  // ============================================================================
  // TESTS DE CONNECTIVITÉ
  // ============================================================================

  describe('Table Connectivity', () => {
    it('should connect to Enterprise table', async () => {
      if (skipIfNoCredentials()) return;

      // Test de connexion basique avec scan
      const command = new ScanCommand({
        TableName: ENTERPRISE_TABLE,
        Limit: 1
      });

      const result = await dynamoClient.send(command);
      expect(result).toBeDefined();
      expect(result.Items).toBeDefined();
    });

    it('should create repository instance', () => {
      expect(repository).toBeDefined();
      expect(repository).toBeInstanceOf(EnterpriseRepository);
    });
  });

  // ============================================================================
  // TESTS CRUD OPERATIONS
  // ============================================================================

  describe('CRUD Operations', () => {
    const testEnterpriseRequest: CreateEnterpriseRequest = {
      name: 'Test Enterprise Corp',
      sector: 'Technologies de l\'information',
      size: 'PME' as EnterpriseSize,
      revenue: 5000000,
      revenueCurrency: 'EUR',
      employeeCount: 50,
      headquarters: '123 Test Street, Test City, France',
      website: 'https://test-enterprise.com',
      description: 'Une entreprise de test pour les tests d\'intégration DynamoDB'
    };

    describe('Create Enterprise', () => {
      it('should create a new enterprise successfully', async () => {
        if (skipIfNoCredentials()) return;

        const result = await repository.createEnterprise(testEnterpriseRequest, testUserId1);

        expect(result).toBeDefined();
        expect(result.id).toBeDefined();
        expect(result.name).toBe(testEnterpriseRequest.name);
        expect(result.sector).toBe(testEnterpriseRequest.sector);
        expect(result.size).toBe(testEnterpriseRequest.size);
        expect(result.revenue).toBe(testEnterpriseRequest.revenue);
        expect(result.revenueCurrency).toBe(testEnterpriseRequest.revenueCurrency);
        expect(result.employeeCount).toBe(testEnterpriseRequest.employeeCount);
        expect(result.headquarters).toBe(testEnterpriseRequest.headquarters);
        expect(result.website).toBe(testEnterpriseRequest.website);
        expect(result.description).toBe(testEnterpriseRequest.description);
        expect(result.createdAt).toBeDefined();
        expect(result.updatedAt).toBeDefined();
        expect(result.createdBy).toBe(testUserId1);
        expect(result.isAIGenerated).toBe(false);
      });

      it('should prevent creating duplicate enterprise for same user', async () => {
        if (skipIfNoCredentials()) return;

        await expect(
          repository.createEnterprise(testEnterpriseRequest, testUserId1)
        ).rejects.toThrow(EnterpriseAlreadyExistsError);
      });

      it('should allow creating enterprise for different user', async () => {
        if (skipIfNoCredentials()) return;

        const result = await repository.createEnterprise(
          { ...testEnterpriseRequest, name: 'Another Test Enterprise' }, 
          testUserId2
        );

        expect(result).toBeDefined();
        expect(result.name).toBe('Another Test Enterprise');
        expect(result.createdBy).toBe(testUserId2);
      });
    });

    describe('Read Enterprise', () => {
      it('should retrieve existing enterprise', async () => {
        if (skipIfNoCredentials()) return;

        const result = await repository.getEnterprise(testUserId1);

        expect(result).toBeDefined();
        expect(result!.name).toBe(testEnterpriseRequest.name);
        expect(result!.sector).toBe(testEnterpriseRequest.sector);
        expect(result!.createdBy).toBe(testUserId1);
      });

      it('should return null for non-existent enterprise', async () => {
        if (skipIfNoCredentials()) return;

        const result = await repository.getEnterprise(nonExistentUserId);

        expect(result).toBeNull();
      });
    });

    describe('Update Enterprise', () => {
      it('should update existing enterprise successfully', async () => {
        if (skipIfNoCredentials()) return;

        const updateRequest: UpdateEnterpriseRequest = {
          name: 'Updated Test Enterprise Corp',
          sector: 'Conseil et services professionnels',
          employeeCount: 75,
          description: 'Description mise à jour pour les tests'
        };

        const result = await repository.updateEnterprise(updateRequest, testUserId1);

        expect(result).toBeDefined();
        expect(result.name).toBe(updateRequest.name);
        expect(result.sector).toBe(updateRequest.sector);
        expect(result.employeeCount).toBe(updateRequest.employeeCount);
        expect(result.description).toBe(updateRequest.description);
        expect(result.updatedBy).toBe(testUserId1);
        
        // Les champs non mis à jour doivent rester inchangés
        expect(result.size).toBe(testEnterpriseRequest.size);
        expect(result.revenue).toBe(testEnterpriseRequest.revenue);
        expect(result.website).toBe(testEnterpriseRequest.website);
      });

      it('should fail to update non-existent enterprise', async () => {
        if (skipIfNoCredentials()) return;

        const updateRequest: UpdateEnterpriseRequest = {
          name: 'This should fail'
        };

        await expect(
          repository.updateEnterprise(updateRequest, nonExistentUserId)
        ).rejects.toThrow(EnterpriseNotFoundError);
      });

      it('should handle partial updates correctly', async () => {
        if (skipIfNoCredentials()) return;

        const partialUpdate: UpdateEnterpriseRequest = {
          website: 'https://updated-website.com'
        };

        const result = await repository.updateEnterprise(partialUpdate, testUserId1);

        expect(result).toBeDefined();
        expect(result.website).toBe(partialUpdate.website);
        // Les autres champs doivent rester inchangés
        expect(result.name).toBe('Updated Test Enterprise Corp');
        expect(result.sector).toBe('Conseil et services professionnels');
      });
    });

    describe('Check Enterprise Exists', () => {
      it('should return true for existing enterprise', async () => {
        if (skipIfNoCredentials()) return;

        const exists = await repository.checkEnterpriseExists(testUserId1);

        expect(exists).toBe(true);
      });

      it('should return false for non-existent enterprise', async () => {
        if (skipIfNoCredentials()) return;

        const exists = await repository.checkEnterpriseExists(nonExistentUserId);

        expect(exists).toBe(false);
      });
    });
  });

  // ============================================================================
  // TESTS DE VALIDATION
  // ============================================================================

  describe('Data Validation', () => {
    it('should reject enterprise with empty name', async () => {
      if (skipIfNoCredentials()) return;

      const invalidRequest: CreateEnterpriseRequest = {
        name: '', // Nom vide
        sector: 'Technology'
      };

      await expect(
        repository.createEnterprise(invalidRequest, 'test-validation-user-1')
      ).rejects.toThrow(EnterpriseValidationError);
    });

    it('should reject enterprise with invalid website URL', async () => {
      if (skipIfNoCredentials()) return;

      const invalidRequest: CreateEnterpriseRequest = {
        name: 'Test Enterprise',
        website: 'not-a-valid-url' // URL invalide
      };

      await expect(
        repository.createEnterprise(invalidRequest, 'test-validation-user-2')
      ).rejects.toThrow(EnterpriseValidationError);
    });

    it('should reject enterprise with negative revenue', async () => {
      if (skipIfNoCredentials()) return;

      const invalidRequest: CreateEnterpriseRequest = {
        name: 'Test Enterprise',
        revenue: -1000 // Chiffre d'affaires négatif
      };

      await expect(
        repository.createEnterprise(invalidRequest, 'test-validation-user-3')
      ).rejects.toThrow(EnterpriseValidationError);
    });

    it('should reject enterprise with invalid employee count', async () => {
      if (skipIfNoCredentials()) return;

      const invalidRequest: CreateEnterpriseRequest = {
        name: 'Test Enterprise',
        employeeCount: 0 // Nombre d'employés invalide
      };

      await expect(
        repository.createEnterprise(invalidRequest, 'test-validation-user-4')
      ).rejects.toThrow(EnterpriseValidationError);
    });

    it('should accept enterprise with minimal valid data', async () => {
      if (skipIfNoCredentials()) return;

      const minimalRequest: CreateEnterpriseRequest = {
        name: 'Minimal Test Enterprise'
        // Seulement le nom obligatoire
      };

      const result = await repository.createEnterprise(minimalRequest, 'test-minimal-user');

      expect(result).toBeDefined();
      expect(result.name).toBe(minimalRequest.name);
      expect(result.sector).toBeUndefined();
      expect(result.size).toBeUndefined();
      expect(result.revenue).toBeUndefined();

      // Nettoyage
      await repository.resetEnterprise('test-minimal-user');
    });
  });

  // ============================================================================
  // TESTS DE CONTRAINTES D'UNICITÉ
  // ============================================================================

  describe('Uniqueness Constraints', () => {
    it('should enforce one enterprise per user constraint', async () => {
      if (skipIfNoCredentials()) return;

      const firstRequest: CreateEnterpriseRequest = {
        name: 'First Enterprise'
      };

      const secondRequest: CreateEnterpriseRequest = {
        name: 'Second Enterprise'
      };

      const uniqueUserId = 'test-uniqueness-user-' + Date.now();

      // Créer la première entreprise
      const first = await repository.createEnterprise(firstRequest, uniqueUserId);
      expect(first).toBeDefined();

      // Tenter de créer une seconde entreprise pour le même utilisateur
      await expect(
        repository.createEnterprise(secondRequest, uniqueUserId)
      ).rejects.toThrow(EnterpriseAlreadyExistsError);

      // Nettoyage
      await repository.resetEnterprise(uniqueUserId);
    });

    it('should allow different users to have enterprises with same name', async () => {
      if (skipIfNoCredentials()) return;

      const sameName = 'Same Name Enterprise';
      const user1 = 'test-same-name-user-1-' + Date.now();
      const user2 = 'test-same-name-user-2-' + Date.now();

      const request: CreateEnterpriseRequest = {
        name: sameName
      };

      // Créer pour le premier utilisateur
      const enterprise1 = await repository.createEnterprise(request, user1);
      expect(enterprise1.name).toBe(sameName);

      // Créer pour le second utilisateur (doit réussir)
      const enterprise2 = await repository.createEnterprise(request, user2);
      expect(enterprise2.name).toBe(sameName);
      expect(enterprise2.id).not.toBe(enterprise1.id);

      // Nettoyage
      await repository.resetEnterprise(user1);
      await repository.resetEnterprise(user2);
    });
  });

  // ============================================================================
  // TESTS DE PERSISTANCE ET RÉCUPÉRATION
  // ============================================================================

  describe('Data Persistence and Retrieval', () => {
    it('should persist all enterprise fields correctly', async () => {
      if (skipIfNoCredentials()) return;

      const completeRequest: CreateEnterpriseRequest = {
        name: 'Complete Test Enterprise',
        sector: 'Intelligence artificielle',
        size: 'ETI' as EnterpriseSize,
        revenue: 25000000,
        revenueCurrency: 'EUR',
        employeeCount: 250,
        headquarters: '456 Complete Street, Complete City, 75001 Paris, France',
        website: 'https://complete-test-enterprise.fr',
        description: 'Une entreprise complète avec tous les champs renseignés pour tester la persistance des données'
      };

      const persistenceUserId = 'test-persistence-user-' + Date.now();

      // Créer l'entreprise
      const created = await repository.createEnterprise(completeRequest, persistenceUserId);

      // Récupérer l'entreprise
      const retrieved = await repository.getEnterprise(persistenceUserId);

      // Vérifier que tous les champs sont correctement persistés
      expect(retrieved).toBeDefined();
      expect(retrieved!.name).toBe(completeRequest.name);
      expect(retrieved!.sector).toBe(completeRequest.sector);
      expect(retrieved!.size).toBe(completeRequest.size);
      expect(retrieved!.revenue).toBe(completeRequest.revenue);
      expect(retrieved!.revenueCurrency).toBe(completeRequest.revenueCurrency);
      expect(retrieved!.employeeCount).toBe(completeRequest.employeeCount);
      expect(retrieved!.headquarters).toBe(completeRequest.headquarters);
      expect(retrieved!.website).toBe(completeRequest.website);
      expect(retrieved!.description).toBe(completeRequest.description);
      expect(retrieved!.id).toBe(created.id);
      expect(retrieved!.createdAt).toBe(created.createdAt);
      expect(retrieved!.updatedAt).toBe(created.updatedAt);
      expect(retrieved!.createdBy).toBe(persistenceUserId);

      // Nettoyage
      await repository.resetEnterprise(persistenceUserId);
    });

    it('should handle special characters and unicode correctly', async () => {
      if (skipIfNoCredentials()) return;

      const unicodeRequest: CreateEnterpriseRequest = {
        name: 'Entreprise Spéciale & Cie™',
        sector: 'Médias et divertissement',
        description: 'Description avec caractères spéciaux: àáâãäåæçèéêëìíîïñòóôõöøùúûüý €£¥'
      };

      const unicodeUserId = 'test-unicode-user-' + Date.now();

      // Créer et récupérer
      await repository.createEnterprise(unicodeRequest, unicodeUserId);
      const retrieved = await repository.getEnterprise(unicodeUserId);

      expect(retrieved).toBeDefined();
      expect(retrieved!.name).toBe(unicodeRequest.name);
      expect(retrieved!.sector).toBe(unicodeRequest.sector);
      expect(retrieved!.description).toBe(unicodeRequest.description);

      // Nettoyage
      await repository.resetEnterprise(unicodeUserId);
    });
  });

  // ============================================================================
  // TESTS DE RÉINITIALISATION
  // ============================================================================

  describe('Reset Enterprise', () => {
    it('should reset (delete) existing enterprise', async () => {
      if (skipIfNoCredentials()) return;

      const resetUserId = 'test-reset-user-' + Date.now();
      const resetRequest: CreateEnterpriseRequest = {
        name: 'Enterprise to Reset'
      };

      // Créer l'entreprise
      await repository.createEnterprise(resetRequest, resetUserId);
      
      // Vérifier qu'elle existe
      let enterprise = await repository.getEnterprise(resetUserId);
      expect(enterprise).toBeDefined();

      // Réinitialiser
      await repository.resetEnterprise(resetUserId);

      // Vérifier qu'elle n'existe plus
      enterprise = await repository.getEnterprise(resetUserId);
      expect(enterprise).toBeNull();
    });

    it('should fail to reset non-existent enterprise', async () => {
      if (skipIfNoCredentials()) return;

      await expect(
        repository.resetEnterprise(nonExistentUserId)
      ).rejects.toThrow(EnterpriseNotFoundError);
    });
  });

  // ============================================================================
  // TESTS DE REQUÊTES ADMINISTRATIVES
  // ============================================================================

  describe('Administrative Queries', () => {
    it('should get table statistics', async () => {
      if (skipIfNoCredentials()) return;

      const stats = await repository.getTableStats();

      expect(stats).toBeDefined();
      expect(typeof stats.totalEnterprises).toBe('number');
      expect(stats.totalEnterprises).toBeGreaterThanOrEqual(0);
    });

    it('should get all enterprises (admin function)', async () => {
      if (skipIfNoCredentials()) return;

      const allEnterprises = await repository.getAllEnterprises(10);

      expect(allEnterprises).toBeDefined();
      expect(Array.isArray(allEnterprises)).toBe(true);
      // Peut être vide si aucune entreprise n'existe
    });
  });

  // ============================================================================
  // NETTOYAGE FINAL
  // ============================================================================

  afterAll(async () => {
    if (!credentialsAvailable) return;

    // Nettoyage : supprimer tous les items de test avec timeout
    const cleanupPromises = [
      repository.getEnterprise(testUserId1).then(enterprise => {
        if (enterprise) return repository.resetEnterprise(testUserId1);
        return Promise.resolve();
      }),
      repository.getEnterprise(testUserId2).then(enterprise => {
        if (enterprise) return repository.resetEnterprise(testUserId2);
        return Promise.resolve();
      })
    ];

    try {
      await Promise.race([
        Promise.allSettled(cleanupPromises),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Cleanup timeout')), 5000))
      ]);
      console.log('✓ Nettoyage des données de test terminé');
    } catch (error) {
      console.warn('⚠️  Échec du nettoyage des données de test:', error);
    }
  });
});