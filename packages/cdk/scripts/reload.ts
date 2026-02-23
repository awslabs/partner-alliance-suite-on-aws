#!/usr/bin/env node

/**
 * Script de rechargement complet de l'infrastructure AWS
 * 
 * Ce script effectue un rechargement complet en 5 étapes :
 * 1. Nettoyage des ressources persistantes
 * 2. Destruction des stacks CloudFormation
 * 3. Déploiement de l'infrastructure
 * 4. Génération de la configuration frontend
 * 5. Création d'un utilisateur de test
 * 6. Génération du contenu de démonstration
 * 
 * Usage:
 *   npm run reload
 *   npx ts-node scripts/reload.ts
 * 
 * @author Partner Alliance Suite on AWS Team
 * @version 1.0.0
 */

import { execSync } from 'child_process';
import { existsSync } from 'fs';

// Configuration
const DEFAULT_PROFILE = 'dev';
const awsProfile = process.env.AWS_PROFILE || DEFAULT_PROFILE;

// Couleurs pour les logs
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
    magenta: '\x1b[35m'
};

function log(message: string, color: keyof typeof colors = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function logStep(step: number, title: string) {
    log(`\n🔄 Étape ${step}/6: ${title}`, 'bright');
    log('─'.repeat(60), 'cyan');
}

function executeCommand(command: string, description: string): void {
    log(`📋 ${description}`, 'cyan');
    log(`💻 Commande: ${command}`, 'white');

    try {
        const startTime = Date.now();
        execSync(command, {
            stdio: 'inherit',
            cwd: process.cwd(),
            env: { ...process.env, AWS_PROFILE: awsProfile }
        });
        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        log(`✅ Terminé en ${duration}s`, 'green');
    } catch (error) {
        log(`❌ Erreur lors de l'exécution: ${error}`, 'red');
        throw error;
    }
}

function checkPrerequisites(): void {
    log('🔍 Vérification des prérequis...', 'cyan');

    // Vérifier que nous sommes dans le bon répertoire
    if (!existsSync('package.json')) {
        throw new Error('❌ package.json non trouvé. Exécutez ce script depuis le répertoire cdk/');
    }

    // Vérifier que les scripts TypeScript existent
    const requiredScripts = [
        'scripts/clean-retained-resources.ts',
        'scripts/generate-frontend-config.ts',
        'scripts/create-test-user.ts'
    ];

    for (const script of requiredScripts) {
        if (!existsSync(script)) {
            throw new Error(`❌ Script requis non trouvé: ${script}`);
        }
    }

    log('✅ Tous les prérequis sont satisfaits', 'green');
}

async function reloadInfrastructure(): Promise<void> {
    log('🚀 Rechargement complet de l\'infrastructure Partner Alliance Suite on AWS', 'bright');
    log(`Profil AWS: ${awsProfile}`, 'magenta');
    log('', 'reset');

    // Vérification des prérequis
    checkPrerequisites();

    try {
        // Étape 1: Nettoyage des ressources persistantes
        logStep(1, 'Nettoyage des ressources persistantes');
        executeCommand('npm run clean-retained-resources', 'Nettoyage des ressources AWS orphelines');

        // Étape 2: Destruction des stacks
        logStep(2, 'Destruction des stacks CloudFormation');
        executeCommand('npx cdk destroy --all --profile dev --force', 'Destruction des stacks CloudFormation');

        // Étape 3: Déploiement de l'infrastructure
        logStep(3, 'Déploiement de l\'infrastructure');
        executeCommand('npm run deploy', 'Déploiement des stacks CloudFormation');

        // Étape 4: Configuration frontend
        logStep(4, 'Génération de la configuration frontend');
        executeCommand('npm run generate-frontend-config', 'Génération du fichier aws-config.json');

        // Étape 5: Utilisateur de test
        logStep(5, 'Création d\'un utilisateur de test');
        executeCommand('npm run create-test-user', 'Création de l\'utilisateur de test Cognito');

        // Étape 6: Contenu de démonstration
        logStep(6, 'Génération du contenu de démonstration');
        executeCommand('npm run generate-demo-content', 'Peuplement de la base de données');

        // Résumé final
        log('\n🎉 Rechargement complet terminé avec succès !', 'bright');
        log('─'.repeat(60), 'green');
        log('✅ Infrastructure déployée et configurée', 'green');
        log('✅ Configuration frontend générée', 'green');
        log('✅ Utilisateur de test créé', 'green');
        log('✅ Contenu de démonstration généré', 'green');

        log('\n🚀 L\'application est prête à être utilisée !', 'bright');
        log('💡 Démarrez le frontend avec: cd ../frontend && npm run dev', 'cyan');

    } catch (error) {
        log('\n❌ Échec du rechargement de l\'infrastructure', 'red');
        log(`Erreur: ${error}`, 'red');
        log('\n💡 Conseils de dépannage:', 'yellow');
        log('   - Vérifiez vos credentials AWS', 'white');
        log('   - Assurez-vous que le profil AWS est configuré', 'white');
        log('   - Consultez les logs ci-dessus pour plus de détails', 'white');
        process.exit(1);
    }
}

// Point d'entrée principal
if (require.main === module) {
    reloadInfrastructure().catch((error) => {
        log(`❌ Erreur fatale: ${error}`, 'red');
        process.exit(1);
    });
}

export { reloadInfrastructure };