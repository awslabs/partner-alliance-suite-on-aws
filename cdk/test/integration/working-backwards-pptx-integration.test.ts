import * as fs from 'fs';
import * as path from 'path';
import { workingBackwardsExportHandler } from '../../src/domains/cvp/handlers/working-backwards-export-handler';
import type { APIGatewayProxyEvent } from 'aws-lambda';
import type { WorkingBackwardsExportRequest } from '../../src/domains/cvp/types/working-backwards-export.types';
import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from '../../src/shared/types/index';
import { afterAll, beforeAll, describe, expect, it, test } from 'vitest';


describe('Working Backwards PPTX Integration Tests', () => {
  const outputDir = path.join(__dirname, '../output');

  beforeAll(() => {
    // Créer le dossier de sortie s'il n'existe pas
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
  });

  afterAll(() => {
    // Nettoyer les fichiers de test générés
    if (fs.existsSync(outputDir)) {
      const files = fs.readdirSync(outputDir);
      files.forEach(file => {
        if (file.startsWith('integration_test_')) {
          fs.unlinkSync(path.join(outputDir, file));
        }
      });
    }
  });

  it('should generate a complete PPTX file through the Lambda handler', async () => {
    // Données de test réalistes
    const analysisData: WorkingBackwardsAnalysis = {
      id: 'integration-test-001',
      cvpId: 'cvp-integration-001',
      title: 'Test d\'Intégration PPTX',
      description: 'Test complet de génération PPTX via Lambda handler',
      currentStep: 'experience',
      status: 'draft',
      createdAt: '2024-01-15T09:00:00Z',
      updatedAt: '2024-01-15T16:30:00Z',
      createdBy: 'integration-test@example.com'
    };

    const postItsData: WorkingBackwardsPostIt[] = [
      {
        id: 'integration-postit-001',
        analysisId: 'integration-test-001',
        question: 'customer',
        content: 'Entreprises technologiques en croissance',
        votes: 12,
        position: { x: 100, y: 150 },
        createdAt: '2024-01-15T10:00:00Z',
        updatedAt: '2024-01-15T10:00:00Z',
        createdBy: 'integration-test@example.com'
      },
      {
        id: 'integration-postit-002',
        analysisId: 'integration-test-001',
        question: 'problem',
        content: 'Complexité des infrastructures cloud actuelles',
        votes: 15,
        position: { x: 300, y: 150 },
        createdAt: '2024-01-15T10:05:00Z',
        updatedAt: '2024-01-15T10:05:00Z',
        createdBy: 'integration-test@example.com'
      },
      {
        id: 'integration-postit-003',
        analysisId: 'integration-test-001',
        question: 'big_idea',
        content: 'Plateforme d\'automatisation intelligente',
        votes: 18,
        position: { x: 500, y: 150 },
        createdAt: '2024-01-15T10:10:00Z',
        updatedAt: '2024-01-15T10:10:00Z',
        createdBy: 'integration-test@example.com'
      },
      {
        id: 'integration-postit-004',
        analysisId: 'integration-test-001',
        question: 'validation',
        content: 'Étude de marché avec 100+ entreprises',
        votes: 8,
        position: { x: 700, y: 150 },
        createdAt: '2024-01-15T10:15:00Z',
        updatedAt: '2024-01-15T10:15:00Z',
        createdBy: 'integration-test@example.com'
      },
      {
        id: 'integration-postit-005',
        analysisId: 'integration-test-001',
        question: 'experience',
        content: 'Interface no-code avec déploiement en 1-clic',
        votes: 22,
        position: { x: 900, y: 150 },
        createdAt: '2024-01-15T10:20:00Z',
        updatedAt: '2024-01-15T10:20:00Z',
        createdBy: 'integration-test@example.com'
      }
    ];

    const exportRequest: WorkingBackwardsExportRequest = {
      analysisData,
      postItsData,
      options: {
        customTitle: 'Test d\'Intégration - Génération PPTX Complète',
        includeVotes: true,
        includeConnections: false
      }
    };

    // Créer l'événement Lambda
    const event: APIGatewayProxyEvent = {
      httpMethod: 'POST',
      path: '/cvp/cvp-integration-001/working-backwards/export',
      pathParameters: { id: 'cvp-integration-001' },
      queryStringParameters: null,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(exportRequest),
      multiValueHeaders: {},
      multiValueQueryStringParameters: null,
      stageVariables: null,
      requestContext: {
        accountId: 'integration-test',
        apiId: 'integration-api',
        protocol: 'HTTP/1.1',
        httpMethod: 'POST',
        path: '/cvp/cvp-integration-001/working-backwards/export',
        stage: 'test',
        requestId: 'integration-request-id',
        requestTime: '2024-01-15T10:00:00Z',
        requestTimeEpoch: 1705312800000,
        authorizer: {},
        identity: {
          cognitoIdentityPoolId: null,
          accountId: null,
          cognitoIdentityId: null,
          caller: null,
          sourceIp: '127.0.0.1',
          principalOrgId: null,
          accessKey: null,
          cognitoAuthenticationType: null,
          cognitoAuthenticationProvider: null,
          userArn: null,
          userAgent: 'integration-test-agent',
          user: null,
          apiKey: null,
          apiKeyId: null,
          clientCert: null
        },
        resourceId: 'integration-resource',
        resourcePath: '/cvp/{id}/working-backwards/export'
      },
      resource: '/cvp/{id}/working-backwards/export',
      isBase64Encoded: false
    };

    // Exécuter le handler
    const result = await workingBackwardsExportHandler(event);

    // Vérifications de base
    expect(result.statusCode).toBe(200);
    expect(result.isBase64Encoded).toBe(true);
    expect(result.headers).toBeDefined();
    expect(result.headers!['Content-Type']).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
    expect(result.headers!['Content-Disposition']).toContain('attachment');
    expect(result.headers!['Content-Disposition']).toContain('.pptx');

    // Décoder et sauvegarder le fichier pour inspection
    const pptxBuffer = Buffer.from(result.body, 'base64');
    expect(pptxBuffer.length).toBeGreaterThan(20000); // Au moins 20KB

    // Vérifier la signature ZIP (PPTX est un fichier ZIP)
    const zipSignature = pptxBuffer.subarray(0, 4);
    expect(zipSignature.toString('hex')).toBe('504b0304');

    // Sauvegarder pour inspection manuelle
    const filename = `integration_test_${Date.now()}.pptx`;
    const outputPath = path.join(outputDir, filename);
    fs.writeFileSync(outputPath, pptxBuffer);

    console.log(`✅ Fichier PPTX d'intégration généré: ${outputPath}`);
    console.log(`   - Taille: ${(pptxBuffer.length / 1024).toFixed(2)} KB`);

    // Vérifier que le fichier peut être lu
    expect(fs.existsSync(outputPath)).toBe(true);
    const savedBuffer = fs.readFileSync(outputPath);
    expect(savedBuffer.length).toBe(pptxBuffer.length);
  }, 30000); // Timeout de 30 secondes pour ce test d'intégration

  it('should handle large datasets efficiently', async () => {
    // Générer un grand nombre de post-its pour tester les performances
    const analysisData: WorkingBackwardsAnalysis = {
      id: 'large-dataset-test',
      cvpId: 'cvp-large-001',
      title: 'Test de Performance - Grand Dataset',
      description: 'Test avec un grand nombre de post-its',
      currentStep: 'experience',
      status: 'draft',
      createdAt: '2024-01-15T09:00:00Z',
      updatedAt: '2024-01-15T16:30:00Z',
      createdBy: 'performance-test@example.com'
    };

    // Générer 100 post-its répartis sur les 5 questions
    const questions: Array<'customer' | 'problem' | 'big_idea' | 'validation' | 'experience'> = 
      ['customer', 'problem', 'big_idea', 'validation', 'experience'];
    
    const postItsData: WorkingBackwardsPostIt[] = Array.from({ length: 100 }, (_, i) => ({
      id: `large-postit-${i}`,
      analysisId: 'large-dataset-test',
      question: questions[i % 5],
      content: `Post-it numéro ${i + 1} avec du contenu détaillé pour tester la performance de génération PPTX`,
      votes: Math.floor(Math.random() * 20),
      position: { x: 100 + (i % 10) * 50, y: 150 + Math.floor(i / 10) * 30 },
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-15T10:00:00Z',
      createdBy: 'performance-test@example.com'
    }));

    const exportRequest: WorkingBackwardsExportRequest = {
      analysisData,
      postItsData,
      options: {
        customTitle: 'Test de Performance - 100 Post-its',
        includeVotes: true,
        includeConnections: false
      }
    };

    const event: APIGatewayProxyEvent = {
      httpMethod: 'POST',
      path: '/cvp/cvp-large-001/working-backwards/export',
      pathParameters: { id: 'cvp-large-001' },
      queryStringParameters: null,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(exportRequest),
      multiValueHeaders: {},
      multiValueQueryStringParameters: null,
      stageVariables: null,
      requestContext: {
        accountId: 'performance-test',
        apiId: 'performance-api',
        protocol: 'HTTP/1.1',
        httpMethod: 'POST',
        path: '/cvp/cvp-large-001/working-backwards/export',
        stage: 'test',
        requestId: 'performance-request-id',
        requestTime: '2024-01-15T10:00:00Z',
        requestTimeEpoch: 1705312800000,
        authorizer: {},
        identity: {
          cognitoIdentityPoolId: null,
          accountId: null,
          cognitoIdentityId: null,
          caller: null,
          sourceIp: '127.0.0.1',
          principalOrgId: null,
          accessKey: null,
          cognitoAuthenticationType: null,
          cognitoAuthenticationProvider: null,
          userArn: null,
          userAgent: 'performance-test-agent',
          user: null,
          apiKey: null,
          apiKeyId: null,
          clientCert: null
        },
        resourceId: 'performance-resource',
        resourcePath: '/cvp/{id}/working-backwards/export'
      },
      resource: '/cvp/{id}/working-backwards/export',
      isBase64Encoded: false
    };

    const startTime = Date.now();
    const result = await workingBackwardsExportHandler(event);
    const endTime = Date.now();
    const executionTime = endTime - startTime;

    // Vérifications
    expect(result.statusCode).toBe(200);
    expect(executionTime).toBeLessThan(10000); // Moins de 10 secondes

    const pptxBuffer = Buffer.from(result.body, 'base64');
    expect(pptxBuffer.length).toBeGreaterThan(30000); // Au moins 30KB pour 100 post-its

    console.log(`⚡ Test de performance terminé:`);
    console.log(`   - Post-its traités: 100`);
    console.log(`   - Temps d'exécution: ${executionTime}ms`);
    console.log(`   - Taille du fichier: ${(pptxBuffer.length / 1024).toFixed(2)} KB`);
    console.log(`   - Débit: ${(100 / (executionTime / 1000)).toFixed(2)} post-its/seconde`);

    // Sauvegarder pour inspection
    const filename = `performance_test_${Date.now()}.pptx`;
    const outputPath = path.join(outputDir, filename);
    fs.writeFileSync(outputPath, pptxBuffer);
    
    console.log(`   - Fichier sauvegardé: ${outputPath}`);
  }, 60000); // Timeout de 60 secondes pour le test de performance
});