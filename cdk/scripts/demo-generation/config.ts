/**
 * Configuration et utilitaires pour la génération de données de démonstration
 */

import { randomUUID } from 'crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { fromIni } from '@aws-sdk/credential-providers';

// Configuration AWS avec profil dev
export const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: fromIni({ profile: 'dev' })
});

export const dynamoDbClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    convertEmptyValues: true,
    removeUndefinedValues: true,
    convertClassInstanceToMap: true,
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
});

// Noms des tables
export const TABLES = {
  ENTERPRISE: 'Enterprise',
  CUSTOMER_REFERENCES: 'CustomerReferences',
  PACKAGED_OFFERINGS: 'PackagedOfferings',
  APN_DESIGNATIONS: 'APNDesignations',
  SOLUTION_MATRIX: 'SolutionMatrix',
  CVP: 'CVP',
  WORKING_BACKWARDS_ANALYSIS: 'WorkingBackwardsAnalysis',
  WORKING_BACKWARDS_POSTITS: 'WorkingBackwardsPostIt',
  BUSINESS_PLANS: 'BusinessPlans',
  SWOT_ITEMS: 'Swot',
  NARRATIVES: 'Narratives'
};

// Utilitaires
export function generateId(): string {
  try {
    return randomUUID();
  } catch {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}

export function generateTimestamp(): string {
  return new Date().toISOString();
}

export function randomChoice<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

export function randomChoices<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, Math.min(count, array.length));
}

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateEmail(name: string, company: string): string {
  const firstName = name.split(' ')[0].toLowerCase();
  const companyDomain = company.toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .substring(0, 10);
  return `${firstName}@${companyDomain}.com`;
}

export function generatePhone(): string {
  const formats = [
    '+1-555-###-####',
    '+33-1-##-##-##-##',
    '+44-20-####-####',
    '+49-30-########'
  ];
  const format = randomChoice(formats);
  return format.replace(/#/g, () => Math.floor(Math.random() * 10).toString());
}