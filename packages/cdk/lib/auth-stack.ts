import * as cdk from 'aws-cdk-lib';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class AuthStack extends cdk.Stack {
  public readonly userPool: cognito.UserPool;
  public readonly userPoolClient: cognito.UserPoolClient;
  public readonly userPoolDomain: cognito.UserPoolDomain;
  public readonly identityPool: cognito.CfnIdentityPool;
  public readonly authenticatedRole: iam.Role;
  public readonly unauthenticatedRole: iam.Role;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Cognito User Pool (persistant) - utilise un ID fixe pour éviter la duplication
    this.userPool = new cognito.UserPool(this, 'AWSPartnerAllianceSuiteUserPool', {
      userPoolName: 'aws-partner-alliance-suite-users',
      selfSignUpEnabled: true,
      signInAliases: {
        email: true,
        username: true,
      },
      autoVerify: {
        email: true,
      },
      standardAttributes: {
        email: {
          required: true,
          mutable: true,
        },
        givenName: {
          required: true,
          mutable: true,
        },
        familyName: {
          required: true,
          mutable: true,
        },
      },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: false,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      // Configuration de persistance - le User Pool ne sera jamais supprimé
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Ajout de tags pour identifier les ressources
    cdk.Tags.of(this.userPool).add('Project', 'aws-partner-alliance-suite');
    cdk.Tags.of(this.userPool).add('Environment', 'production');

    // Génération d'un nom de domaine unique et stable
    // Utilise les initiales du projet (APAS) + account ID uniquement
    // Note: AWS interdit l'utilisation du mot "aws" dans les préfixes de domaine
    // IMPORTANT: Le domainPrefix doit rester CONSTANT pour éviter les erreurs de remplacement
    const accountSuffix = this.account.slice(-8); // 8 derniers chiffres de l'account ID
    const domainPrefix = `apas-${accountSuffix}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');

    // Domaine Cognito pour l'authentification OIDC
    // ATTENTION: Le UserPoolDomain ne peut pas être remplacé facilement par CloudFormation
    // Si le domainPrefix change, il faut supprimer manuellement l'ancien domaine avant le déploiement
    this.userPoolDomain = new cognito.UserPoolDomain(this, 'UserPoolDomain', {
      userPool: this.userPool,
      cognitoDomain: {
        domainPrefix: domainPrefix,
      },
    });

    // Resource Server pour définir les scopes API personnalisés
    const readScope = { scopeName: 'read', scopeDescription: 'Read access to API resources' };
    const writeScope = { scopeName: 'write', scopeDescription: 'Write access to API resources' };
    const adminScope = { scopeName: 'admin', scopeDescription: 'Admin access to all API resources' };

    const resourceServer = new cognito.UserPoolResourceServer(this, 'ApiResourceServer', {
      userPool: this.userPool,
      identifier: 'aws-partner-alliance-suite-api',
      userPoolResourceServerName: 'Partner Alliance Suite on AWS API',
      scopes: [readScope, writeScope, adminScope],
    });

    // User Pool Client avec configuration pour API Gateway
    this.userPoolClient = new cognito.UserPoolClient(this, 'UserPoolClient', {
      userPool: this.userPool,
      userPoolClientName: 'Partner Alliance Suite on AWS - Application de gestion',
      generateSecret: false, // Pour les applications frontend
      authFlows: {
        userSrp: true,
        userPassword: true,
        adminUserPassword: true,
      },
      oAuth: {
        flows: {
          authorizationCodeGrant: true,
          implicitCodeGrant: false, // Désactivé pour plus de sécurité
          clientCredentials: false, // Pas nécessaire pour les apps frontend
        },
        scopes: [
          cognito.OAuthScope.EMAIL,
          cognito.OAuthScope.OPENID,
          cognito.OAuthScope.PROFILE,
          // Ajout des scopes du Resource Server pour l'API Gateway
          cognito.OAuthScope.resourceServer(resourceServer, readScope),
          cognito.OAuthScope.resourceServer(resourceServer, writeScope),
          cognito.OAuthScope.resourceServer(resourceServer, adminScope),
        ],
        callbackUrls: [
          'http://localhost:5173/auth/callback',
          'https://localhost:5173/auth/callback',
          // Ajoutez ici vos URLs de production
        ],
        logoutUrls: [
          'http://localhost:5173/login',
          'https://localhost:5173/login',
          // Ajoutez ici vos URLs de production
        ],
      },
      preventUserExistenceErrors: true,
      refreshTokenValidity: cdk.Duration.days(30),
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
      supportedIdentityProviders: [
        cognito.UserPoolClientIdentityProvider.COGNITO,
      ],
    });

    // S'assurer que le UserPoolClient est créé après le ResourceServer
    this.userPoolClient.node.addDependency(resourceServer);

    // Personnalisation de l'interface utilisateur Cognito pour correspondre au design de l'application
    const uiCustomization = new cognito.CfnUserPoolUICustomizationAttachment(this, 'UserPoolUICustomization', {
      userPoolId: this.userPool.userPoolId,
      clientId: this.userPoolClient.userPoolClientId,
      css: `
        .label-customizable {
          color: #374151;
          font-weight: 500;
          font-size: 14px;
        }
        
        .submitButton-customizable {
          background-color: #3b82f6;
          border: 1px solid #3b82f6;
          border-radius: 8px;
          color: white;
          font-weight: 500;
          font-size: 16px;
          padding: 12px 24px;
          width: 100%;
          margin-top: 16px;
        }
        
        .submitButton-customizable:hover {
          background-color: #2563eb;
          border-color: #2563eb;
        }
        
        .textDescription-customizable {
          color: #6b7280;
          text-align: center;
          font-size: 16px;
        }
        
        .redirect-customizable {
          display: none;
        }
      `
    });

    // S'assurer que la personnalisation UI est créée après le domaine
    uiCustomization.addDependency(this.userPoolDomain.node.defaultChild as cdk.CfnResource);

    // Création de l'Identity Pool pour permettre l'accès aux ressources AWS
    this.identityPool = new cognito.CfnIdentityPool(this, 'AWSPartnerAllianceSuiteIdentityPool', {
      identityPoolName: 'aws-partner-alliance-suite-identity-pool',
      allowUnauthenticatedIdentities: false,
      cognitoIdentityProviders: [{
        clientId: this.userPoolClient.userPoolClientId,
        providerName: this.userPool.userPoolProviderName,
        serverSideTokenCheck: false,
      }],
    });

    // Rôle IAM pour les utilisateurs authentifiés
    this.authenticatedRole = new iam.Role(this, 'AWSPartnerAllianceSuiteAuthenticatedRole', {
      roleName: 'aws-partner-alliance-suite-authenticated-role',
      assumedBy: new iam.FederatedPrincipal('cognito-identity.amazonaws.com', {
        'StringEquals': {
          'cognito-identity.amazonaws.com:aud': this.identityPool.ref,
        },
        'ForAnyValue:StringLike': {
          'cognito-identity.amazonaws.com:amr': 'authenticated',
        },
      }, 'sts:AssumeRoleWithWebIdentity'),
      description: 'Role for authenticated users to access API Gateway',
    });

    // Rôle IAM pour les utilisateurs non authentifiés (minimal)
    this.unauthenticatedRole = new iam.Role(this, 'AWSPartnerAllianceSuiteUnauthenticatedRole', {
      roleName: 'aws-partner-alliance-suite-unauthenticated-role',
      assumedBy: new iam.FederatedPrincipal('cognito-identity.amazonaws.com', {
        'StringEquals': {
          'cognito-identity.amazonaws.com:aud': this.identityPool.ref,
        },
        'ForAnyValue:StringLike': {
          'cognito-identity.amazonaws.com:amr': 'unauthenticated',
        },
      }, 'sts:AssumeRoleWithWebIdentity'),
      description: 'Role for unauthenticated users (minimal permissions)',
    });

    // Permissions API Gateway pour les utilisateurs authentifiés (wildcard pour éviter dépendances circulaires)
    this.authenticatedRole.addToPolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['execute-api:Invoke'],
      resources: [`arn:aws:execute-api:${this.region}:${this.account}:*/*/*`]
    }));

    // Attribution des rôles à l'Identity Pool
    new cognito.CfnIdentityPoolRoleAttachment(this, 'IdentityPoolRoleAttachment', {
      identityPoolId: this.identityPool.ref,
      roles: {
        authenticated: this.authenticatedRole.roleArn,
        unauthenticated: this.unauthenticatedRole.roleArn,
      },
    });

    // Outputs pour référencer dans d'autres stacks
    new cdk.CfnOutput(this, 'UserPoolId', {
      value: this.userPool.userPoolId,
      description: 'Cognito User Pool ID',
      exportName: 'UserPoolId',
    });

    new cdk.CfnOutput(this, 'UserPoolClientId', {
      value: this.userPoolClient.userPoolClientId,
      description: 'Cognito User Pool Client ID',
      exportName: 'UserPoolClientId',
    });

    new cdk.CfnOutput(this, 'UserPoolArn', {
      value: this.userPool.userPoolArn,
      description: 'Cognito User Pool ARN',
      exportName: 'UserPoolArn',
    });

    new cdk.CfnOutput(this, 'CognitoDomainName', {
      value: this.userPoolDomain.domainName,
      description: 'Cognito User Pool OIDC Domain',
      exportName: 'CognitoDomainName',
    });

    new cdk.CfnOutput(this, 'CognitoDomainURL', {
      value: `https://${this.userPoolDomain.domainName}.auth.${this.region}.amazoncognito.com`,
      description: 'Cognito User Pool Domain URL',
      exportName: 'CognitoDomainURL',
    });

    new cdk.CfnOutput(this, 'UserPoolClientName', {
      value: this.userPoolClient.userPoolClientName!,
      description: 'Cognito User Pool Client Name',
      exportName: 'UserPoolClientName',
    });

    new cdk.CfnOutput(this, 'IdentityPoolId', {
      value: this.identityPool.ref,
      description: 'Cognito Identity Pool ID',
      exportName: 'IdentityPoolId',
    });

    new cdk.CfnOutput(this, 'AuthenticatedRoleArn', {
      value: this.authenticatedRole.roleArn,
      description: 'Authenticated Role ARN',
      exportName: 'AuthenticatedRoleArn',
    });

    new cdk.CfnOutput(this, 'UnauthenticatedRoleArn', {
      value: this.unauthenticatedRole.roleArn,
      description: 'Unauthenticated Role ARN',
      exportName: 'UnauthenticatedRoleArn',
    });

    // Outputs supplémentaires pour l'identification des ressources
    new cdk.CfnOutput(this, 'UserPoolName', {
      value: 'aws-partner-alliance-suite-users',
      description: 'Cognito User Pool Name',
      exportName: 'UserPoolName',
    });

    new cdk.CfnOutput(this, 'IdentityPoolName', {
      value: 'aws-partner-alliance-suite-identity-pool',
      description: 'Cognito Identity Pool Name',
      exportName: 'IdentityPoolName',
    });
  }
}