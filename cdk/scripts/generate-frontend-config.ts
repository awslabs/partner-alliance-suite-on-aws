#!/usr/bin/env node

/**
 * Script de génération de configuration frontend depuis les stacks CDK
 * 
 * Ce script récupère les outputs des stacks CDK déployées et génère
 * un fichier de configuration JSON pour le frontend.
 * 
 * Usage:
 *   npm run generate-frontend-config
 *   ou
 *   npx ts-node scripts/generate-frontend-config.ts [aws-profile] [environment]
 *   npx ts-node scripts/generate-frontend-config.ts --list-outputs  # Lister les outputs disponibles
 * 
 * @author Partner Alliance Suite on AWS Team
 * @version 1.0.0
 */

import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';
import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { fromIni } from '@aws-sdk/credential-providers';
import * as fs from 'fs';
import * as path from 'path';

// Configuration
const DEFAULT_PROFILE = 'dev';
const DEFAULT_ENVIRONMENT = 'dev';
const DEFAULT_REGION = 'us-east-1';

// Arguments de ligne de commande
const listOutputs = process.argv.includes('--list-outputs');
const nonFlagArgs = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
const awsProfile = nonFlagArgs[0] || process.env.AWS_PROFILE || DEFAULT_PROFILE;
const environment = nonFlagArgs[1] || DEFAULT_ENVIRONMENT;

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

interface StackOutput {
    OutputKey?: string;
    OutputValue?: string;
    Description?: string;
}

interface FrontendConfig {
    metadata: {
        generatedAt: string;
        environment: string;
        awsProfile: string;
        awsAccountId: string;
        awsRegion: string;
    };
    aws: {
        region: string;
        userPoolId: string | null;
        userPoolWebClientId: string | null;
        identityPoolId: string | null;
        apiUrl: string | null;
    };
    cognito: {
        authority: string | null;
        domainName: string | null;
        domainURL: string | null;
    };
    api: {
        baseUrl: string | null;
        endpoints: {
            customerReferences: string;
            packagedOfferings: string;
            apnDesignations: string;
        };
    };
    database: {
        tableName: string | null;
    };
    app: {
        name: string;
        version: string;
        environment: string;
    };
}

async function getAWSRegion(profile: string): Promise<string> {
    try {
        // Essayer de récupérer la région depuis la configuration AWS
        const credentials = fromIni({ profile });
        // Pour récupérer la région, on peut utiliser STS qui nous donne des infos sur la session
        const stsClient = new STSClient({
            credentials,
            region: DEFAULT_REGION // Fallback temporaire
        });

        // La région est généralement dans la configuration, mais on peut utiliser us-east-1 par défaut
        return process.env.AWS_REGION || DEFAULT_REGION;
    } catch (error) {
        log(`Impossible de récupérer la région, utilisation de ${DEFAULT_REGION}`, 'yellow');
        return DEFAULT_REGION;
    }
}

async function verifyAWSConfiguration(profile: string, region: string): Promise<string> {
    try {
        const credentials = fromIni({ profile });
        const stsClient = new STSClient({ credentials, region });

        const command = new GetCallerIdentityCommand({});
        const response = await stsClient.send(command);

        if (response.Account) {
            log(`Connecté au compte AWS: ${response.Account}`, 'green');
            return response.Account;
        } else {
            throw new Error('Impossible de récupérer l\'ID du compte');
        }
    } catch (error) {
        log(`AWS CLI n'est pas configuré correctement pour le profil: ${profile}`, 'red');
        log(`Configurez-le avec: aws configure --profile ${profile}`, 'yellow');
        process.exit(1);
    }
}

async function getStackOutput(
    stackName: string,
    outputKey: string,
    profile: string,
    region: string
): Promise<string | null> {
    try {
        const credentials = fromIni({ profile });
        const cloudFormationClient = new CloudFormationClient({ credentials, region });

        const command = new DescribeStacksCommand({ StackName: stackName });
        const response = await cloudFormationClient.send(command);

        if (response.Stacks && response.Stacks.length > 0) {
            const stack = response.Stacks[0];
            if (stack.Outputs) {
                const output = stack.Outputs.find((o: StackOutput) => o.OutputKey === outputKey);
                if (output && output.OutputValue && output.OutputValue !== 'None') {
                    return output.OutputValue;
                }
            }
        }

        log(`Output '${outputKey}' non trouvé dans la stack '${stackName}'`, 'yellow');
        return null;
    } catch (error) {
        log(`Erreur lors de la récupération de l'output '${outputKey}' de la stack '${stackName}': ${error}`, 'yellow');
        return null;
    }
}

async function listStackOutputs(stackName: string, profile: string, region: string): Promise<void> {
    try {
        const credentials = fromIni({ profile });
        const cloudFormationClient = new CloudFormationClient({ credentials, region });

        const command = new DescribeStacksCommand({ StackName: stackName });
        const response = await cloudFormationClient.send(command);

        if (response.Stacks && response.Stacks.length > 0) {
            const stack = response.Stacks[0];
            if (stack.Outputs && stack.Outputs.length > 0) {
                log(`📋 Outputs disponibles pour ${stackName}:`, 'cyan');
                stack.Outputs.forEach((output: StackOutput) => {
                    log(`  ✅ ${output.OutputKey}: ${output.OutputValue}`, 'white');
                });
            } else {
                log(`⚠️  Aucun output trouvé pour ${stackName}`, 'yellow');
            }
        }
    } catch (error) {
        log(`❌ Stack ${stackName} non trouvée ou inaccessible`, 'red');
    }
    log('', 'reset');
}

async function generateFrontendConfig(): Promise<void> {
    log('Génération de la configuration frontend depuis les stacks CDK', 'green');
    log(`Profil AWS: ${awsProfile}`, 'cyan');
    log(`Environnement: ${environment}`, 'cyan');

    // Vérification de la configuration AWS
    log('Vérification de la configuration AWS...', 'yellow');
    const region = await getAWSRegion(awsProfile);
    log(`Région AWS: ${region}`, 'green');

    const accountId = await verifyAWSConfiguration(awsProfile, region);

    log('Récupération des outputs des stacks CDK...', 'yellow');

    // Si l'option --list-outputs est activée, afficher tous les outputs disponibles
    if (listOutputs) {
        log('🔍 Listing des outputs disponibles:', 'bright');
        await listStackOutputs('AuthStack', awsProfile, region);
        await listStackOutputs('ApiStack', awsProfile, region);
        await listStackOutputs('DatabaseStack', awsProfile, region);
        return;
    }

    // Récupération des outputs AuthStack
    log('Récupération des informations d\'authentification...', 'cyan');
    const userPoolId = await getStackOutput('AuthStack', 'UserPoolId', awsProfile, region);
    const userPoolClientId = await getStackOutput('AuthStack', 'UserPoolClientId', awsProfile, region);
    const identityPoolId = await getStackOutput('AuthStack', 'IdentityPoolId', awsProfile, region);
    const cognitoDomain = await getStackOutput('AuthStack', 'CognitoDomainName', awsProfile, region);

    // Récupération des outputs ApiStack
    log('Récupération des informations API...', 'cyan');
    const apiUrl = await getStackOutput('ApiStack', 'ApiUrl', awsProfile, region);

    // Récupération des outputs DatabaseStack (optionnel)
    log('Récupération des informations de base de données...', 'cyan');
    const dynamoTableName = await getStackOutput('DatabaseStack', 'CustomerReferencesTableName', awsProfile, region);

    // Informations sur les outputs optionnels
    if (!cognitoDomain) {
        log('ℹ️  CognitoDomainName non trouvé - le domaine Cognito sera généré automatiquement', 'cyan');
    }
    if (!dynamoTableName) {
        log('ℹ️  CustomerReferencesTableName non trouvé - information de table optionnelle', 'cyan');
    }

    // Vérification des valeurs critiques
    const criticalMissing: string[] = [];
    if (!userPoolId) criticalMissing.push('UserPoolId');
    if (!userPoolClientId) criticalMissing.push('UserPoolClientId');
    if (!apiUrl) criticalMissing.push('ApiUrl');

    if (criticalMissing.length > 0) {
        log(`Erreur: Valeurs critiques manquantes: ${criticalMissing.join(', ')}`, 'red');
        log('Vérifiez que les stacks CDK sont correctement déployées', 'yellow');
        process.exit(1);
    }

    // Construction de la configuration
    const config: FrontendConfig = {
        metadata: {
            generatedAt: new Date().toISOString(),
            environment,
            awsProfile,
            awsAccountId: accountId,
            awsRegion: region
        },
        aws: {
            region,
            userPoolId,
            userPoolWebClientId: userPoolClientId,
            identityPoolId,
            apiUrl
        },
        cognito: {
            authority: userPoolId ? `https://cognito-idp.${region}.amazonaws.com/${userPoolId}` : null,
            domainName: cognitoDomain,
            domainURL: cognitoDomain ? `https://${cognitoDomain}.auth.${region}.amazoncognito.com` : null
        },
        api: {
            baseUrl: apiUrl,
            endpoints: {
                customerReferences: '/customer-references',
                packagedOfferings: '/packaged-offerings',
                apnDesignations: '/apn-designations'
            }
        },
        database: {
            tableName: dynamoTableName
        },
        app: {
            name: 'Partner Alliance Suite on AWS Frontend',
            version: '1.0.0',
            environment
        }
    };

    // Détermination du chemin de destination
    const scriptDir = __dirname;
    const projectDir = path.dirname(scriptDir);
    const frontendConfigPath = path.join(projectDir, '..', 'frontend', 'src', 'aws-config.json');

    // Création du répertoire de destination si nécessaire
    const configDir = path.dirname(frontendConfigPath);
    if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
    }

    // Écriture du fichier de configuration
    log('Génération du fichier de configuration...', 'yellow');
    try {
        const configJson = JSON.stringify(config, null, 2);
        fs.writeFileSync(frontendConfigPath, configJson, 'utf8');
        log(`Configuration générée avec succès: ${frontendConfigPath}`, 'green');
    } catch (error) {
        log(`Erreur lors de l'écriture du fichier de configuration: ${error}`, 'red');
        process.exit(1);
    }

    // Affichage du résumé
    log('', 'reset');
    log('Configuration générée avec succès!', 'green');
    log('', 'reset');
    log('Résumé de la configuration:', 'cyan');
    log(`Fichier: ${frontendConfigPath}`, 'white');
    log(`Région AWS: ${region}`, 'white');
    log(`User Pool ID: ${userPoolId}`, 'white');
    log(`User Pool Client ID: ${userPoolClientId}`, 'white');
    if (identityPoolId) log(`Identity Pool ID: ${identityPoolId}`, 'white');
    log(`URL API: ${apiUrl}`, 'white');
    if (cognitoDomain) log(`Domaine Cognito: ${cognitoDomain}`, 'white');
    if (dynamoTableName) log(`Table DynamoDB: ${dynamoTableName}`, 'white');
    log('', 'reset');
    log('💡 IMPORTANT:', 'yellow');
    log('Ce fichier est généré automatiquement lors du déploiement CDK.', 'white');
    log('Ce script est utile uniquement pour le développement local.', 'white');
    log('', 'reset');
    log('Pour utiliser cette configuration dans votre frontend:', 'yellow');
    log('1. Importez le fichier aws-config.json dans votre code', 'white');
    log('2. Utilisez les valeurs pour configurer vos services AWS', 'white');
    log('', 'reset');
    log('Exemple d\'import TypeScript:', 'yellow');
    log('import awsConfig from \'./aws-config.json\';', 'white');
    log('const { aws, cognito, api } = awsConfig;', 'white');
    log('', 'reset');
    log('📦 DÉPLOIEMENT:', 'cyan');
    log('Lors du déploiement CDK (npm run deploy), le fichier aws-config.json', 'white');
    log('est automatiquement généré et déployé avec le frontend.', 'white');
}

// Exécution du script
if (require.main === module) {
    generateFrontendConfig().catch((error) => {
        log(`Erreur lors de la génération de la configuration: ${error}`, 'red');
        process.exit(1);
    });
}

export { generateFrontendConfig };