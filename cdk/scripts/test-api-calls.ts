#!/usr/bin/env ts-node

/**
 * Script de test des appels API HTTP pour vérifier les endpoints
 */

import fetch from 'node-fetch';

const API_BASE_URL = 'https://vh65iv8f69.execute-api.us-east-1.amazonaws.com/prod';
const BUSINESS_PLAN_ID = '6bb9303e-e5b8-422f-8ffc-d7e741b92de0';

async function testAPICall(endpoint: string, description: string) {
  console.log(`🔍 Test: ${description}`);
  console.log(`   URL: ${endpoint}`);
  
  try {
    const response = await fetch(endpoint);
    console.log(`   Status: ${response.status} ${response.statusText}`);
    
    if (response.ok) {
      const data = await response.json();
      console.log(`   ✅ Données reçues: ${JSON.stringify(data).length} caractères`);
      
      if (Array.isArray(data)) {
        console.log(`   📊 Nombre d'éléments: ${data.length}`);
      } else if (data && typeof data === 'object') {
        console.log(`   📊 Propriétés: ${Object.keys(data).join(', ')}`);
      }
    } else {
      const errorText = await response.text();
      console.log(`   ❌ Erreur: ${errorText}`);
    }
  } catch (error) {
    console.log(`   ❌ Erreur de connexion: ${error}`);
  }
  
  console.log('');
}

async function testAllEndpoints() {
  console.log('🧪 Test des appels API HTTP\n');
  
  // Test 1: SWOT
  await testAPICall(
    `${API_BASE_URL}/swot?businessPlanId=${BUSINESS_PLAN_ID}`,
    'Récupération des données SWOT'
  );
  
  // Test 2: Solution Matrix
  await testAPICall(
    `${API_BASE_URL}/solution-matrix?businessPlanId=${BUSINESS_PLAN_ID}`,
    'Récupération des données de matrice'
  );
  
  // Test 3: Narratives
  await testAPICall(
    `${API_BASE_URL}/narratives?businessPlanId=${BUSINESS_PLAN_ID}`,
    'Récupération des narratives'
  );
  
  // Test 4: Business Plan details
  await testAPICall(
    `${API_BASE_URL}/business-plan/${BUSINESS_PLAN_ID}`,
    'Récupération des détails du Business Plan'
  );
  
  console.log('✅ Tests terminés !');
}

// Exécution du script
if (require.main === module) {
  testAllEndpoints().catch(console.error);
}