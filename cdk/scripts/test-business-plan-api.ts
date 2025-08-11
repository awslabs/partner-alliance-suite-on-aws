#!/usr/bin/env ts-node

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { fromIni } from '@aws-sdk/credential-providers';

// Configuration AWS avec profil dev
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: fromIni({ profile: 'dev' })
});

async function testBusinessPlanAPI(businessPlanId: string) {
  console.log(`🔍 Test API Business Plan: ${businessPlanId}\n`);

  try {
    // Simuler l'appel API avec fetch
    const apiUrl = 'https://vh65iv8f69.execute-api.us-east-1.amazonaws.com/prod';
    const response = await fetch(`${apiUrl}/business-plans/${businessPlanId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        // Note: En production, il faudrait un token d'authentification
      }
    });

    if (!response.ok) {
      console.log(`❌ Erreur HTTP: ${response.status} ${response.statusText}`);
      const errorText = await response.text();
      console.log('Réponse d\'erreur:', errorText);
      return;
    }

    const data = await response.json();
    console.log('✅ Réponse API reçue:');
    console.log(JSON.stringify(data, null, 2));

    // Vérifier la structure
    if (data.success && data.data) {
      const businessPlan = data.data;
      console.log('\n📊 Analyse de la réponse:');
      console.log(`- ID: ${businessPlan.id}`);
      console.log(`- Titre: ${businessPlan.title}`);
      console.log(`- hasSwot: ${businessPlan.hasSwot || 'non défini'}`);
      console.log(`- hasMatrix: ${businessPlan.hasMatrix || 'non défini'}`);
      console.log(`- hasRoadmap: ${businessPlan.hasRoadmap || 'non défini'}`);
      console.log(`- hasNarrative: ${businessPlan.hasNarrative || 'non défini'}`);

      if (businessPlan.hasSwot === undefined) {
        console.log('\n⚠️  Les relations ne sont pas calculées dans l\'API');
      } else {
        console.log('\n✅ Les relations sont correctement calculées');
      }
    }

  } catch (error) {
    console.error('❌ Erreur lors du test API:', error);
  }
}

// Exécution
const businessPlanId = process.argv[2] || 'c121896e-d34d-4541-944a-f56094b4dc42';
testBusinessPlanAPI(businessPlanId);