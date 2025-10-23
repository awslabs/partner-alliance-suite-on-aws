import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, ScanCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { createRepository } from '../../src/shared/infrastructure/dynamodb-client';
import { APNDesignation, CustomerReference, PackagedOffering } from '../../src/shared/types';
import { afterAll, beforeAll, describe, expect, it, test } from 'vitest';


describe('DynamoDB Connectivity Tests', () => {
  let dynamoClient: DynamoDBDocumentClient;
  let credentialsAvailable = false;

  // Noms des tables (à adapter selon votre environnement)
  const APN_DESIGNATIONS_TABLE = process.env.APN_DESIGNATIONS_TABLE_NAME || 'APNDesignations';
  const CUSTOMER_REFERENCES_TABLE = process.env.CUSTOMER_REFERENCES_TABLE_NAME || 'CustomerReferences';
  const PACKAGED_OFFERINGS_TABLE = process.env.PACKAGED_OFFERINGS_TABLE_NAME || 'PackagedOfferings';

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
        convertEmptyValues: false,
        removeUndefinedValues: true,
        convertClassInstanceToMap: false,
      },
      unmarshallOptions: {
        wrapNumbers: false,
      },
    });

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

  describe('APN Designations Domain', () => {
    const repository = createRepository<APNDesignation>(APN_DESIGNATIONS_TABLE);
    const testId = 'test-apn-designation-' + Date.now();

    const testAPNDesignation: APNDesignation = {
      id: testId,
      nom: 'Test APN Designation',
      type: 'Competency',
      designation: 'Migration Competency',
      statut: 'passée',
      dateObtention: '2024-01-01T00:00:00.000Z',
      dateRenouvellement: '2025-12-31T23:59:59.999Z',
      customerReferenceIds: ['test-ref-1', 'test-ref-2'],
      packagedOfferingId: 'test-offering-1',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      createdBy: 'test-user',
      updatedBy: 'test-user'
    };

    it('should connect to APN Designations table', async () => {
      if (skipIfNoCredentials()) return;

      // Test de connexion basique avec scan
      const command = new ScanCommand({
        TableName: APN_DESIGNATIONS_TABLE,
        Limit: 1
      });

      const result = await dynamoClient.send(command);
      expect(result).toBeDefined();
      expect(result.Items).toBeDefined();
    });

    it('should create an APN designation', async () => {
      if (skipIfNoCredentials()) return;

      await repository.put(testAPNDesignation);

      // Vérifier que l'item a été créé
      const retrieved = await repository.get(testId);
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(testId);
      expect(retrieved?.nom).toBe('Test APN Designation');
    });

    it('should read an APN designation', async () => {
      if (skipIfNoCredentials()) return;

      const item = await repository.get(testId);
      expect(item).toBeDefined();
      expect(item?.id).toBe(testId);
      expect(item?.type).toBe('Competency');
    });

    it('should scan APN designations', async () => {
      if (skipIfNoCredentials()) return;

      const result = await repository.scan(10);
      expect(result).toBeDefined();
      expect(result.items).toBeDefined();
      expect(Array.isArray(result.items)).toBe(true);
    });

    it('should query APN designations by status index', async () => {
      if (skipIfNoCredentials()) return;

      const items = await repository.queryByIndex(
        'StatusIndex',
        '#status = :status',
        { ':status': 'active' },
        10,
        { '#status': 'status' }
      );
      expect(items).toBeDefined();
      expect(Array.isArray(items)).toBe(true);
    });

    afterAll(async () => {
      // Nettoyage : supprimer l'item de test avec timeout
      try {
        await Promise.race([
          repository.delete(testId),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Cleanup timeout')), 3000))
        ]);
      } catch (error) {
        console.warn('Failed to cleanup test APN designation:', error);
      }
    });
  });

  describe('Customer References Domain', () => {
    const repository = createRepository<CustomerReference>(CUSTOMER_REFERENCES_TABLE);
    const testId = 'test-customer-ref-' + Date.now();
    const testCreatedAt = new Date().toISOString();

    const testCustomerReference: CustomerReference = {
      id: testId,
      clientName: 'Test Client',
      projectName: 'Test Project',
      description: 'Test customer reference for connectivity validation',
      industry: 'Technology',
      region: 'North America',
      services: ['Consulting', 'Implementation'],
      outcomes: ['Improved performance', 'Cost reduction'],
      isPublic: true,
      status: 'active',
      tags: ['test', 'connectivity'],
      contactPerson: {
        name: 'John Doe',
        title: 'Project Manager',
        email: 'john.doe@example.com'
      },
      createdAt: testCreatedAt,
      updatedAt: testCreatedAt,
      createdBy: 'test-user',
      updatedBy: 'test-user'
    };

    it('should connect to Customer References table', async () => {
      if (skipIfNoCredentials()) return;

      const command = new ScanCommand({
        TableName: CUSTOMER_REFERENCES_TABLE,
        Limit: 1
      });

      const result = await dynamoClient.send(command);
      expect(result).toBeDefined();
      expect(result.Items).toBeDefined();
    });

    it('should create a customer reference', async () => {
      if (skipIfNoCredentials()) return;

      await repository.put(testCustomerReference);

      // Vérifier que l'item a été créé
      const retrieved = await repository.get(testId, testCreatedAt);
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(testId);
      expect(retrieved?.clientName).toBe('Test Client');
    });

    it('should read a customer reference', async () => {
      if (skipIfNoCredentials()) return;

      const item = await repository.get(testId, testCreatedAt);
      expect(item).toBeDefined();
      expect(item?.id).toBe(testId);
      expect(item?.projectName).toBe('Test Project');
    });

    it('should scan customer references', async () => {
      if (skipIfNoCredentials()) return;

      const result = await repository.scan(10);
      expect(result).toBeDefined();
      expect(result.items).toBeDefined();
      expect(Array.isArray(result.items)).toBe(true);
    });

    it('should query customer references by client index', async () => {
      if (skipIfNoCredentials()) return;

      const items = await repository.queryByIndex(
        'ClientIndex',
        'clientName = :clientName',
        { ':clientName': 'Test Client' },
        10
      );
      expect(items).toBeDefined();
      expect(Array.isArray(items)).toBe(true);
    });

    afterAll(async () => {
      // Nettoyage : supprimer l'item de test avec timeout
      try {
        await Promise.race([
          repository.delete(testId, testCreatedAt),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Cleanup timeout')), 3000))
        ]);
      } catch (error) {
        console.warn('Failed to cleanup test customer reference:', error);
      }
    });
  });

  describe('Packaged Offerings Domain', () => {
    const repository = createRepository<PackagedOffering>(PACKAGED_OFFERINGS_TABLE);
    const testId = 'test-packaged-offering-' + Date.now();
    const testCreatedAt = new Date().toISOString();

    const testPackagedOffering: PackagedOffering = {
      id: testId,
      name: 'Test Packaged Offering',
      description: 'Test packaged offering for connectivity validation',
      category: 'Cloud Migration',
      services: ['Assessment', 'Migration', 'Optimization'],
      features: ['Feature 1', 'Feature 2'],
      benefits: ['Benefit 1', 'Benefit 2'],
      targetAudience: ['Enterprise customers', 'SMB customers'],
      prerequisites: ['AWS Account', 'Basic cloud knowledge'],
      deliverables: ['Migration plan', 'Implementation guide'],
      duration: {
        min: 8,
        max: 12,
        unit: 'weeks'
      },
      pricing: {
        model: 'fixed',
        amount: 50000,
        currency: 'USD'
      },
      status: 'active',
      customerReferenceIds: [],
      tags: ['test', 'connectivity'],
      createdAt: testCreatedAt,
      updatedAt: testCreatedAt,
      createdBy: 'test-user',
      updatedBy: 'test-user'
    };

    it('should connect to Packaged Offerings table', async () => {
      if (skipIfNoCredentials()) return;

      const command = new ScanCommand({
        TableName: PACKAGED_OFFERINGS_TABLE,
        Limit: 1
      });

      const result = await dynamoClient.send(command);
      expect(result).toBeDefined();
      expect(result.Items).toBeDefined();
    });

    it('should create a packaged offering', async () => {
      if (skipIfNoCredentials()) return;

      await repository.put(testPackagedOffering);

      // Vérifier que l'item a été créé
      const retrieved = await repository.get(testId);
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(testId);
      expect(retrieved?.name).toBe('Test Packaged Offering');
    });

    it('should read a packaged offering', async () => {
      if (skipIfNoCredentials()) return;

      const item = await repository.get(testId);
      expect(item).toBeDefined();
      expect(item?.id).toBe(testId);
      expect(item?.name).toBe('Test Packaged Offering');
    });

    it('should scan packaged offerings', async () => {
      if (skipIfNoCredentials()) return;

      const result = await repository.scan(10);
      expect(result).toBeDefined();
      expect(result.items).toBeDefined();
      expect(Array.isArray(result.items)).toBe(true);
    });

    it('should query packaged offerings by category index', async () => {
      if (skipIfNoCredentials()) return;

      const items = await repository.queryByIndex(
        'CategoryIndex',
        'category = :category',
        { ':category': 'Cloud Migration' },
        10
      );
      expect(items).toBeDefined();
      expect(Array.isArray(items)).toBe(true);
    });

    afterAll(async () => {
      // Nettoyage : supprimer l'item de test avec timeout
      try {
        await Promise.race([
          repository.delete(testId),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Cleanup timeout')), 3000))
        ]);
      } catch (error) {
        console.warn('Failed to cleanup test packaged offering:', error);
      }
    });
  });

  describe('Repository Factory', () => {
    it('should create repositories for each domain', () => {
      if (skipIfNoCredentials()) return;

      const apnRepo = createRepository<APNDesignation>(APN_DESIGNATIONS_TABLE);
      const customerRepo = createRepository<CustomerReference>(CUSTOMER_REFERENCES_TABLE);
      const offeringRepo = createRepository<PackagedOffering>(PACKAGED_OFFERINGS_TABLE);

      expect(apnRepo).toBeDefined();
      expect(customerRepo).toBeDefined();
      expect(offeringRepo).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle non-existent table gracefully', async () => {
      if (skipIfNoCredentials()) return;

      const invalidRepo = createRepository<any>('NonExistentTable');

      await expect(invalidRepo.scan(1)).rejects.toThrow();
    });

    it('should handle non-existent item gracefully', async () => {
      if (skipIfNoCredentials()) return;

      const repo = createRepository<APNDesignation>(APN_DESIGNATIONS_TABLE);
      const result = await repo.get('non-existent-id');

      expect(result).toBeNull();
    });
  });
});