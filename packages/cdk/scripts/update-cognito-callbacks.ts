#!/usr/bin/env node
/**
 * Script pour mettre à jour les callback URLs Cognito avec l'URL CloudFront
 */

import { CognitoIdentityProviderClient, DescribeUserPoolClientCommand, UpdateUserPoolClientCommand } from '@aws-sdk/client-cognito-identity-provider';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';

const AUTH_STACK_NAME = 'AuthStack';
const FRONTEND_STACK_NAME = 'FrontendStack';

async function getStackOutput(stackName: string, outputKey: string): Promise<string> {
  const cfnClient = new CloudFormationClient({});
  
  try {
    const response = await cfnClient.send(
      new DescribeStacksCommand({ StackName: stackName })
    );
    
    const stack = response.Stacks?.[0];
    if (!stack) {
      throw new Error(`Stack ${stackName} non trouvée`);
    }
    
    const output = stack.Outputs?.find(o => o.OutputKey === outputKey);
    if (!output?.OutputValue) {
      throw new Error(`Output ${outputKey} non trouvé dans la stack ${stackName}`);
    }
    
    return output.OutputValue;
  } catch (error: any) {
    console.error(`❌ Erreur lors de la récupération de l'output ${outputKey}:`, error.message);
    throw error;
  }
}

async function updateCallbackUrls(
  userPoolId: string,
  clientId: string,
  cloudfrontUrl: string
): Promise<void> {
  const cognitoClient = new CognitoIdentityProviderClient({});
  
  try {
    console.log('📋 Récupération de la configuration actuelle du User Pool Client...');
    
    const describeResponse = await cognitoClient.send(
      new DescribeUserPoolClientCommand({
        UserPoolId: userPoolId,
        ClientId: clientId,
      })
    );
    
    const currentClient = describeResponse.UserPoolClient;
    if (!currentClient) {
      throw new Error('User Pool Client non trouvé');
    }
    
    console.log('✅ Configuration actuelle récupérée');
    
    const newCallbackUrls = [
      'http://localhost:5173/auth/callback',
      'https://localhost:5173/auth/callback',
      `${cloudfrontUrl}/auth/callback`,
    ];
    
    const newLogoutUrls = [
      'http://localhost:5173/login',
      'https://localhost:5173/login',
      `${cloudfrontUrl}/login`,
    ];
    
    console.log('\n📝 Nouvelles callback URLs:');
    newCallbackUrls.forEach(url => console.log(`   - ${url}`));
    
    console.log('\n📝 Nouvelles logout URLs:');
    newLogoutUrls.forEach(url => console.log(`   - ${url}`));
    
    console.log('\n🔄 Mise à jour du User Pool Client...');
    
    await cognitoClient.send(
      new UpdateUserPoolClientCommand({
        UserPoolId: userPoolId,
        ClientId: clientId,
        ClientName: currentClient.ClientName,
        RefreshTokenValidity: currentClient.RefreshTokenValidity,
        AccessTokenValidity: currentClient.AccessTokenValidity,
        IdTokenValidity: currentClient.IdTokenValidity,
        TokenValidityUnits: currentClient.TokenValidityUnits,
        ReadAttributes: currentClient.ReadAttributes,
        WriteAttributes: currentClient.WriteAttributes,
        ExplicitAuthFlows: currentClient.ExplicitAuthFlows,
        SupportedIdentityProviders: currentClient.SupportedIdentityProviders,
        CallbackURLs: newCallbackUrls,
        LogoutURLs: newLogoutUrls,
        AllowedOAuthFlows: currentClient.AllowedOAuthFlows,
        AllowedOAuthScopes: currentClient.AllowedOAuthScopes,
        AllowedOAuthFlowsUserPoolClient: currentClient.AllowedOAuthFlowsUserPoolClient,
        PreventUserExistenceErrors: currentClient.PreventUserExistenceErrors,
      })
    );
    
    console.log('✅ User Pool Client mis à jour avec succès !');
  } catch (error: any) {
    console.error('❌ Erreur lors de la mise à jour du User Pool Client:', error.message);
    throw error;
  }
}

async function main() {
  console.log('🚀 Mise à jour des callback URLs Cognito\n');
  
  try {
    console.log('📡 Récupération des informations depuis CloudFormation...\n');
    
    const userPoolId = await getStackOutput(AUTH_STACK_NAME, 'UserPoolId');
    console.log(`✅ User Pool ID: ${userPoolId}`);
    
    const clientId = await getStackOutput(AUTH_STACK_NAME, 'UserPoolClientId');
    console.log(`✅ Client ID: ${clientId}`);
    
    const cloudfrontUrl = await getStackOutput(FRONTEND_STACK_NAME, 'WebsiteURL');
    console.log(`✅ CloudFront URL: ${cloudfrontUrl}\n`);
    
    await updateCallbackUrls(userPoolId, clientId, cloudfrontUrl);
    
    console.log('\n🎉 Mise à jour terminée avec succès !');
  } catch (error: any) {
    console.error('\n❌ Échec de la mise à jour:', error.message);
    process.exit(1);
  }
}

main();
