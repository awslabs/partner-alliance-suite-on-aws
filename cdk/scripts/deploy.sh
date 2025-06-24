#!/bin/bash

# Script de déploiement AWS CDK DDD API
# Usage: ./scripts/deploy.sh [environment] [aws-profile]

set -e

# Configuration
ENVIRONMENT=${1:-dev}
AWS_PROFILE=${2:-dev}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Configuration du profil AWS
export AWS_PROFILE="$AWS_PROFILE"
echo "🔧 Utilisation du profil AWS: $AWS_PROFILE"

echo "🚀 Déploiement AWS CDK DDD API"
echo "📁 Répertoire du projet: $PROJECT_DIR"
echo "🌍 Environnement: $ENVIRONMENT"
echo "👤 Profil AWS: $AWS_PROFILE"

# Vérification des prérequis
echo "🔍 Vérification des prérequis..."

# Vérifier Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé"
    exit 1
fi

# Vérifier AWS CLI
if ! command -v aws &> /dev/null; then
    echo "❌ AWS CLI n'est pas installé"
    exit 1
fi

# Vérifier CDK CLI
if ! command -v cdk &> /dev/null; then
    echo "❌ AWS CDK CLI n'est pas installé"
    echo "💡 Installez-le avec: npm install -g aws-cdk"
    exit 1
fi

# Vérifier la configuration AWS
echo "🔍 Vérification de la configuration AWS pour le profil: $AWS_PROFILE"
if ! aws sts get-caller-identity --profile "$AWS_PROFILE" &> /dev/null; then
    echo "❌ AWS CLI n'est pas configuré correctement pour le profil: $AWS_PROFILE"
    echo "💡 Configurez-le avec: aws configure --profile $AWS_PROFILE"
    exit 1
fi

# Afficher les informations du compte AWS
ACCOUNT_INFO=$(aws sts get-caller-identity --profile "$AWS_PROFILE" --output json)
ACCOUNT_ID=$(echo "$ACCOUNT_INFO" | jq -r '.Account')
USER_ARN=$(echo "$ACCOUNT_INFO" | jq -r '.Arn')
echo "✅ Connecté au compte AWS: $ACCOUNT_ID"
echo "👤 Utilisateur/Rôle: $USER_ARN"

echo "✅ Tous les prérequis sont satisfaits"

# Aller dans le répertoire du projet
cd "$PROJECT_DIR"

# Installation des dépendances
echo "📦 Installation des dépendances..."
npm ci

# Compilation TypeScript
echo "🔨 Compilation TypeScript..."
npm run build

# Tests unitaires
echo "🧪 Exécution des tests..."
npm test

# Bootstrap CDK si nécessaire
echo "🏗️ Vérification du bootstrap CDK pour le profil: $AWS_PROFILE..."
if ! cdk bootstrap --profile "$AWS_PROFILE" --show-template &> /dev/null; then
    echo "🔧 Bootstrap CDK en cours pour le profil: $AWS_PROFILE..."
    cdk bootstrap --profile "$AWS_PROFILE"
else
    echo "✅ CDK déjà bootstrappé pour le profil: $AWS_PROFILE"
fi

# Synthèse CDK
echo "🔍 Synthèse de l'infrastructure..."
cdk synth --profile "$AWS_PROFILE"

# Déploiement par étapes
echo "🚀 Déploiement de l'infrastructure..."

echo "1️⃣ Déploiement du stack d'authentification (persistant)..."
cdk deploy AuthStack --profile "$AWS_PROFILE" --require-approval never

echo "2️⃣ Déploiement du stack de base de données..."
cdk deploy DatabaseStack --profile "$AWS_PROFILE" --require-approval never

echo "3️⃣ Déploiement du stack API..."
cdk deploy ApiStack --profile "$AWS_PROFILE" --require-approval never

# Récupération des outputs
echo "📋 Récupération des informations de déploiement..."
API_URL=$(aws cloudformation describe-stacks --stack-name ApiStack --profile "$AWS_PROFILE" --query 'Stacks[0].Outputs[?OutputKey==`ApiUrl`].OutputValue' --output text 2>/dev/null || echo "Non disponible")
USER_POOL_ID=$(aws cloudformation describe-stacks --stack-name AuthStack --profile "$AWS_PROFILE" --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' --output text 2>/dev/null || echo "Non disponible")
USER_POOL_CLIENT_ID=$(aws cloudformation describe-stacks --stack-name AuthStack --profile "$AWS_PROFILE" --query 'Stacks[0].Outputs[?OutputKey==`UserPoolClientId`].OutputValue' --output text 2>/dev/null || echo "Non disponible")

echo ""
echo "🎉 Déploiement terminé avec succès!"
echo ""
echo "📊 Informations de déploiement:"
echo "├── 🌍 Environnement: $ENVIRONMENT"
echo "├── 👤 Profil AWS: $AWS_PROFILE"
echo "├── 🏢 Compte AWS: $ACCOUNT_ID"
echo "├──  URL de l'API: $API_URL"
echo "├── 🔐 User Pool ID: $USER_POOL_ID"
echo "├── 🔑 User Pool Client ID: $USER_POOL_CLIENT_ID"
echo "└── 📅 Date: $(date)"
echo ""
echo "📚 Endpoints disponibles:"
echo "├── GET    $API_URL/customer-references"
echo "├── POST   $API_URL/customer-references"
echo "├── GET    $API_URL/packaged-offerings"
echo "├── POST   $API_URL/packaged-offerings"
echo "├── GET    $API_URL/apn-designations"
echo "└── POST   $API_URL/apn-designations"
echo ""
echo "🔐 Pour tester l'API:"
echo "1. Créer un utilisateur via AWS Cognito (profil: $AWS_PROFILE)"
echo "2. Obtenir un token JWT"
echo "3. Utiliser le token dans l'header Authorization: Bearer <token>"
echo ""
echo "💡 Exemples de commandes avec profil AWS:"
echo "aws cognito-idp admin-create-user --profile $AWS_PROFILE --user-pool-id $USER_POOL_ID --username testuser"
echo ""
echo "📖 Consultez le README.md pour plus d'informations"