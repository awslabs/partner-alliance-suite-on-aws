/**
 * Utilitaires de validation et d'insertion DynamoDB
 */

import { BatchWriteCommand } from '@aws-sdk/lib-dynamodb';
import { dynamoDbClient } from './config';
import {
  CustomerReference,
  PackagedOffering,
  APNDesignation
} from '../../src/shared/types/index';

// Fonction de validation et correction des données
export function validateAndFixData(
  customerReferences: CustomerReference[],
  packagedOfferings: PackagedOffering[],
  apnDesignations: APNDesignation[]
): {
  customerReferences: CustomerReference[];
  packagedOfferings: PackagedOffering[];
  apnDesignations: APNDesignation[];
} {
  console.log('🔍 Validation et correction des données...');

  const customerIds = new Set(customerReferences.map(ref => ref.id));
  const offeringIds = new Set(packagedOfferings.map(offering => offering.id));

  let offeringsFixed = 0;
  let designationsFixed = 0;

  // Corriger les références dans les package offerings
  const correctedOfferings = packagedOfferings.map(offering => {
    const validCustomerReferenceIds = offering.customerReferenceIds.filter(id => customerIds.has(id));
    const validPrimaryReferenceId = offering.primaryCustomerReferenceId && customerIds.has(offering.primaryCustomerReferenceId) 
      ? offering.primaryCustomerReferenceId 
      : validCustomerReferenceIds[0];

    if (validCustomerReferenceIds.length !== offering.customerReferenceIds.length || 
        validPrimaryReferenceId !== offering.primaryCustomerReferenceId) {
      offeringsFixed++;
    }

    return {
      ...offering,
      customerReferenceIds: validCustomerReferenceIds,
      primaryCustomerReferenceId: validPrimaryReferenceId
    };
  });

  // Corriger les références dans les APN designations
  const correctedDesignations = apnDesignations.map(designation => {
    const validCustomerReferenceIds = designation.customerReferenceIds.filter(id => customerIds.has(id));
    const validPackagedOfferingId = designation.packagedOfferingId && offeringIds.has(designation.packagedOfferingId)
      ? designation.packagedOfferingId
      : undefined;

    if (validCustomerReferenceIds.length !== designation.customerReferenceIds.length ||
        validPackagedOfferingId !== designation.packagedOfferingId) {
      designationsFixed++;
    }

    return {
      ...designation,
      customerReferenceIds: validCustomerReferenceIds,
      packagedOfferingId: validPackagedOfferingId
    };
  });

  console.log('   ✅ Corrections appliquées:');
  console.log(`      • ${offeringsFixed} offres packagées corrigées`);
  console.log(`      • ${designationsFixed} désignations APN corrigées`);

  return {
    customerReferences,
    packagedOfferings: correctedOfferings,
    apnDesignations: correctedDesignations
  };
}

// Validation finale de l'intégrité des données
export function validateDataIntegrity(
  customerReferences: CustomerReference[],
  packagedOfferings: PackagedOffering[],
  apnDesignations: APNDesignation[]
): boolean {
  console.log('🔍 Validation finale de l\'intégrité des données...');

  const customerIds = new Set(customerReferences.map(ref => ref.id));
  const offeringIds = new Set(packagedOfferings.map(offering => offering.id));

  let isValid = true;

  // Vérifier les références dans les package offerings
  for (const offering of packagedOfferings) {
    if (offering.primaryCustomerReferenceId && !customerIds.has(offering.primaryCustomerReferenceId)) {
      console.error(`❌ Package offering ${offering.id} référence un client inexistant: ${offering.primaryCustomerReferenceId}`);
      isValid = false;
    }

    for (const refId of offering.customerReferenceIds) {
      if (!customerIds.has(refId)) {
        console.error(`❌ Package offering ${offering.id} référence un client inexistant: ${refId}`);
        isValid = false;
      }
    }
  }

  // Vérifier les références dans les APN designations
  for (const designation of apnDesignations) {
    for (const refId of designation.customerReferenceIds) {
      if (!customerIds.has(refId)) {
        console.error(`❌ APN designation ${designation.id} référence un client inexistant: ${refId}`);
        isValid = false;
      }
    }

    if (designation.packagedOfferingId && !offeringIds.has(designation.packagedOfferingId)) {
      console.error(`❌ APN designation ${designation.id} référence une offre inexistante: ${designation.packagedOfferingId}`);
      isValid = false;
    }
  }

  if (isValid) {
    console.log('   ✅ Toutes les données sont cohérentes !');
  }

  return isValid;
}

// Fonction d'insertion par batch dans DynamoDB
export async function batchInsert(tableName: string, items: any[]): Promise<void> {
  if (items.length === 0) {
    console.log(`   ⚠️  Table ${tableName}: Aucun élément à insérer`);
    return;
  }

  const batchSize = 25; // Limite DynamoDB
  const batches = [];

  for (let i = 0; i < items.length; i += batchSize) {
    batches.push(items.slice(i, i + batchSize));
  }

  let insertedCount = 0;
  let skippedTables = 0;

  for (const batch of batches) {
    const putRequests = batch.map(item => ({
      PutRequest: {
        Item: item
      }
    }));

    try {
      const command = new BatchWriteCommand({
        RequestItems: {
          [tableName]: putRequests
        }
      });

      await dynamoDbClient.send(command);
      insertedCount += batch.length;
    } catch (error: any) {
      if (error.name === 'ResourceNotFoundException') {
        console.log(`   ⚠️  Table ${tableName} n'existe pas - ignorée gracieusement`);
        skippedTables++;
        break;
      } else {
        console.error(`   ❌ Erreur lors de l'insertion dans ${tableName}:`, error.message);
        throw error;
      }
    }
  }

  if (skippedTables === 0) {
    console.log(`   ✅ ${insertedCount} éléments insérés dans ${tableName}`);
  }
}