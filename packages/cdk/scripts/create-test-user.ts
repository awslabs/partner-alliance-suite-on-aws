#!/usr/bin/env node

/**
 * Script de création d'utilisateur de test Cognito
 * 
 * Ce script crée un utilisateur de test dans le User Pool Cognito
 * avec un mot de passe permanent pour les tests de développement.
 * 
 * Usage:
 *   npm run create-test-user
 *   ou
 *   npx ts-node scripts/create-test-user.ts [aws-profile] [username] [email] [password]
 * 
 * @author Partner Alliance Suite on AWS Team
 * @version 1.0.0
 */

import { 
  CognitoIdentityProviderClient, 
  ListUserPoolsCommand, 
  AdminGetUserCommand, 
  AdminDeleteUserCommand, 
  AdminCreateUserCommand, 
  AdminSetUserPasswordCommand,
  UserPoolType,
  AttributeType
} from '@aws-sdk/client-cognito-identity-provider';
import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { fromIni } from '@aws-sdk/credential-providers';
import * as readline from 'readline';

// Configuration par défaut
const DEFAULT_PROFILE = 'dev';
const DEFAULT_USERNAME = 'testuser';
const DEFAULT_EMAIL = 'testuser@example.com';
const DEFAULT_PASSWORD = 'TestPassword123!';
const DEFAULT_REGION = 'us-east-1';

// Arguments de ligne de commande
const awsProfile = process.argv[2] || process.env.AWS_PROFILE || DEFAULT_PROFILE;
const username = process.argv[3] || DEFAULT_USERNAME;
const email = process.argv[4] || DEFAULT_EMAIL;
const password = process.argv[5] || DEFAULT_PASSWORD;

// Couleurs pour les logs
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

function log(message: string, color: keyof typeof colors = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function createReadlineInterface(): readline.Interface {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
}

function askQuestion(question: string): Promise<string> {
  const rl = createReadlineInterface();
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function verifyAWSConfiguration(profile: string, region: string): Promise<void> {
  try {
    const credentials = fromIni({ profile });
    const stsClient = new STSClient({ credentials, region });
    
    const command = new GetCallerIdentityCommand({});
    const response = await stsClient.send(command);
    
    if (response.Account) {
      log(`Connecté au compte AWS: ${response.Account}`, 'green');
    } else {
      throw new Error('Impossible de récupérer l\'ID du compte');
    }
  } catch (error) {
    log(`AWS CLI n'est pas configuré correctement pour le profil: ${profile}`, 'red');
    process.exit(1);
  }
}

async function findLatestUserPool(profile: string, region: string): Promise<{ id: string; name: string }> {
  try {
    const credentials = fromIni({ profile });
    const cognitoClient = new CognitoIdentityProviderClient({ credentials, region });
    
    const command = new ListUserPoolsCommand({ MaxResults: 50 });
    const response = await cognitoClient.send(command);
    
    if (!response.UserPools || response.UserPools.length === 0) {
      log('❌ Aucun User Pool trouvé. Déployez d\'abord le stack AuthStack.', 'red');
      process.exit(1);
    }
    
    // Prendre le User Pool le plus récent (dernier créé)
    const sortedPools = response.UserPools
      .filter((pool): pool is UserPoolType & { Id: string; Name: string; CreationDate: Date } => 
        !!(pool.Id && pool.Name && pool.CreationDate))
      .sort((a, b) => b.CreationDate.getTime() - a.CreationDate.getTime());
    
    if (sortedPools.length === 0) {
      log('❌ Aucun User Pool valide trouvé.', 'red');
      process.exit(1);
    }
    
    const latestUserPool = sortedPools[0];
    log(`User Pool trouvé: ${latestUserPool.Name} (${latestUserPool.Id})`, 'green');
    
    return {
      id: latestUserPool.Id,
      name: latestUserPool.Name
    };
  } catch (error) {
    log('❌ Erreur lors de la récupération des User Pools', 'red');
    log(`Détails: ${error}`, 'red');
    process.exit(1);
  }
}

async function checkUserExists(
  userPoolId: string, 
  username: string, 
  profile: string, 
  region: string
): Promise<boolean> {
  try {
    const credentials = fromIni({ profile });
    const cognitoClient = new CognitoIdentityProviderClient({ credentials, region });
    
    const command = new AdminGetUserCommand({
      UserPoolId: userPoolId,
      Username: username
    });
    
    await cognitoClient.send(command);
    return true; // L'utilisateur existe
  } catch (error: any) {
    if (error.name === 'UserNotFoundException') {
      return false; // L'utilisateur n'existe pas
    }
    throw error; // Autre erreur
  }
}

async function deleteUser(
  userPoolId: string, 
  username: string, 
  profile: string, 
  region: string
): Promise<void> {
  try {
    const credentials = fromIni({ profile });
    const cognitoClient = new CognitoIdentityProviderClient({ credentials, region });
    
    const command = new AdminDeleteUserCommand({
      UserPoolId: userPoolId,
      Username: username
    });
    
    await cognitoClient.send(command);
    log('✅ Utilisateur existant supprimé', 'green');
  } catch (error) {
    log('❌ Erreur lors de la suppression de l\'utilisateur existant', 'red');
    throw error;
  }
}

async function createUser(
  userPoolId: string, 
  username: string, 
  email: string, 
  password: string, 
  profile: string, 
  region: string
): Promise<void> {
  try {
    const credentials = fromIni({ profile });
    const cognitoClient = new CognitoIdentityProviderClient({ credentials, region });
    
    // Créer l'utilisateur avec un mot de passe temporaire
    const createCommand = new AdminCreateUserCommand({
      UserPoolId: userPoolId,
      Username: username,
      UserAttributes: [
        { Name: 'email', Value: email },
        { Name: 'email_verified', Value: 'true' }
      ],
      TemporaryPassword: 'TempPass123!',
      MessageAction: 'SUPPRESS' // Ne pas envoyer d'email
    });
    
    await cognitoClient.send(createCommand);
    log('✅ Utilisateur créé avec succès', 'green');
    
    // Définir le mot de passe permanent
    log('Configuration du mot de passe permanent...', 'yellow');
    const setPasswordCommand = new AdminSetUserPasswordCommand({
      UserPoolId: userPoolId,
      Username: username,
      Password: password,
      Permanent: true
    });
    
    await cognitoClient.send(setPasswordCommand);
    log('✅ Mot de passe configuré', 'green');
  } catch (error) {
    log('❌ Erreur lors de la création de l\'utilisateur', 'red');
    throw error;
  }
}

async function getUserInfo(
  userPoolId: string, 
  username: string, 
  profile: string, 
  region: string
): Promise<any> {
  try {
    const credentials = fromIni({ profile });
    const cognitoClient = new CognitoIdentityProviderClient({ credentials, region });
    
    const command = new AdminGetUserCommand({
      UserPoolId: userPoolId,
      Username: username
    });
    
    const response = await cognitoClient.send(command);
    return response;
  } catch (error) {
    log('⚠️  Utilisateur créé mais impossible de récupérer les détails', 'yellow');
    return null;
  }
}

async function createTestUser(): Promise<void> {
  log('Création d\'utilisateur de test Cognito', 'green');
  log(`Profil AWS: ${awsProfile}`, 'cyan');
  log(`Nom d'utilisateur: ${username}`, 'cyan');
  log(`Email: ${email}`, 'cyan');

  const region = process.env.AWS_REGION || DEFAULT_REGION;

  // Vérifier la configuration AWS
  log('Vérification de la configuration AWS...', 'yellow');
  await verifyAWSConfiguration(awsProfile, region);

  // Récupérer les User Pools
  log('Recherche des User Pools...', 'yellow');
  const userPool = await findLatestUserPool(awsProfile, region);

  // Vérifier si l'utilisateur existe déjà
  log('Vérification de l\'existence de l\'utilisateur...', 'yellow');
  const userExists = await checkUserExists(userPool.id, username, awsProfile, region);
  
  if (userExists) {
    log(`⚠️  L'utilisateur '${username}' existe déjà.`, 'yellow');
    const overwrite = await askQuestion('Voulez-vous le supprimer et le recréer? (o/N): ');
    
    if (overwrite.toLowerCase() === 'o') {
      log('Suppression de l\'utilisateur existant...', 'yellow');
      await deleteUser(userPool.id, username, awsProfile, region);
    } else {
      log('Opération annulée.', 'yellow');
      process.exit(0);
    }
  } else {
    log('L\'utilisateur n\'existe pas encore, création en cours...', 'white');
  }

  // Créer l'utilisateur
  log('Création de l\'utilisateur de test...', 'yellow');
  await createUser(userPool.id, username, email, password, awsProfile, region);

  // Récupérer les informations de l'utilisateur créé
  log('Récupération des informations utilisateur...', 'yellow');
  const userInfo = await getUserInfo(userPool.id, username, awsProfile, region);

  // Affichage du résumé
  log('', 'reset');
  log('✅ Utilisateur de test créé avec succès!', 'green');
  log('', 'reset');
  log('Informations de connexion:', 'cyan');
  log(`User Pool ID: ${userPool.id}`, 'white');
  log(`Nom d'utilisateur: ${username}`, 'white');
  log(`Email: ${email}`, 'white');
  log(`Mot de passe: ${password}`, 'white');
  if (userInfo) {
    log(`Statut: ${userInfo.UserStatus}`, 'white');
  }
  log('', 'reset');
  log('Vous pouvez maintenant vous connecter à l\'application avec ces identifiants.', 'cyan');
  log('URL de l\'application: http://localhost:5173', 'white');
  log('', 'reset');
  log('Script terminé.', 'green');
}

// Exécution du script
if (require.main === module) {
  createTestUser().catch((error) => {
    log(`Erreur lors de la création de l'utilisateur: ${error}`, 'red');
    process.exit(1);
  });
}

export { createTestUser };