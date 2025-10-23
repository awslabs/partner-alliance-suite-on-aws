import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

interface FrontendStackProps extends cdk.StackProps {
  apiUrl: string;
  userPoolId: string;
  userPoolClientId: string;
  cognitoDomain: string;
  identityPoolId: string;
}

export class FrontendStack extends cdk.Stack {
  public readonly websiteBucket: s3.Bucket;
  public readonly distribution: cloudfront.Distribution;

  constructor(scope: Construct, id: string, props: FrontendStackProps) {
    super(scope, id, props);

    // S3 Bucket pour les fichiers statiques
    this.websiteBucket = new s3.Bucket(this, 'WebsiteBucket', {
      bucketName: `aws-partner-alliance-suite-frontend-${this.account}`,
      publicReadAccess: false, // Accès via CloudFront uniquement
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      versioned: false,
      cors: [
        {
          allowedMethods: [
            s3.HttpMethods.GET,
            s3.HttpMethods.HEAD,
          ],
          allowedOrigins: ['*'],
          allowedHeaders: ['*'],
        },
      ],
    });

    // CloudFront Origin Access Identity
    const originAccessIdentity = new cloudfront.OriginAccessIdentity(
      this,
      'OAI',
      {
        comment: 'OAI for Partner Alliance Suite Frontend',
      }
    );

    // Politique S3 pour CloudFront
    this.websiteBucket.addToResourcePolicy(
      new iam.PolicyStatement({
        actions: ['s3:GetObject'],
        resources: [this.websiteBucket.arnForObjects('*')],
        principals: [
          new iam.CanonicalUserPrincipal(
            originAccessIdentity.cloudFrontOriginAccessIdentityS3CanonicalUserId
          ),
        ],
      })
    );

    // Cache Policy pour index.html (pas de cache)
    // Note: Quand le cache est désactivé (TTL=0), on ne peut pas activer la compression
    const noCachePolicy = new cloudfront.CachePolicy(this, 'NoCachePolicy', {
      cachePolicyName: `partner-alliance-no-cache-${this.account}`,
      comment: 'No cache for index.html and SPA routes',
      defaultTtl: cdk.Duration.seconds(0),
      minTtl: cdk.Duration.seconds(0),
      maxTtl: cdk.Duration.seconds(0),
      // Pas de compression quand cache désactivé (limitation CloudFront)
    });

    // Cache Policy pour les assets (cache long terme)
    const assetsCachePolicy = new cloudfront.CachePolicy(this, 'AssetsCachePolicy', {
      cachePolicyName: `partner-alliance-assets-cache-${this.account}`,
      comment: 'Long-term cache for immutable assets',
      defaultTtl: cdk.Duration.days(365),
      minTtl: cdk.Duration.days(365),
      maxTtl: cdk.Duration.days(365),
      enableAcceptEncodingGzip: true,
      enableAcceptEncodingBrotli: true,
    });

    // CloudFront Distribution
    this.distribution = new cloudfront.Distribution(this, 'Distribution', {
      defaultBehavior: {
        origin: new origins.S3Origin(this.websiteBucket, {
          originAccessIdentity,
        }),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        cachedMethods: cloudfront.CachedMethods.CACHE_GET_HEAD_OPTIONS,
        compress: true,
        cachePolicy: noCachePolicy, // Pas de cache par défaut (pour index.html et routes SPA)
      },
      additionalBehaviors: {
        // Cache long terme pour les assets versionnés : /{COMMIT_HASH}/_app/*
        // Pattern wildcard pour supporter tous les hash de commit
        '*/_app/*': {
          origin: new origins.S3Origin(this.websiteBucket, {
            originAccessIdentity,
          }),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
          cachedMethods: cloudfront.CachedMethods.CACHE_GET_HEAD_OPTIONS,
          compress: true,
          cachePolicy: assetsCachePolicy,
        },
      },
      defaultRootObject: 'index.html',
      errorResponses: [
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: cdk.Duration.seconds(0), // Pas de cache pour les erreurs
        },
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: cdk.Duration.seconds(0), // Pas de cache pour les erreurs
        },
      ],
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      enableIpv6: true,
      comment: 'Partner Alliance Suite on AWS - Frontend Distribution',
    });

    // Génération automatique du fichier de configuration AWS
    const awsConfig = {
      metadata: {
        generatedAt: new Date().toISOString(),
        environment: 'production',
        awsAccountId: this.account,
        awsRegion: this.region
      },
      aws: {
        region: this.region,
        userPoolId: props.userPoolId,
        userPoolWebClientId: props.userPoolClientId,
        identityPoolId: props.identityPoolId,
        apiUrl: props.apiUrl
      },
      cognito: {
        authority: `https://cognito-idp.${this.region}.amazonaws.com/${props.userPoolId}`,
        domainName: props.cognitoDomain,
        domainURL: `https://${props.cognitoDomain}.auth.${this.region}.amazoncognito.com`
      },
      api: {
        baseUrl: props.apiUrl,
        endpoints: {
          customerReferences: '/customer-references',
          packagedOfferings: '/packaged-offerings',
          apnDesignations: '/apn-designations'
        }
      },
      app: {
        name: 'Partner Alliance Suite on AWS',
        version: '1.0.0',
        environment: 'production'
      }
    };

    // Déploiement automatique des fichiers + configuration
    // Utilise build-s3 qui contient la structure versionnée : /{COMMIT_HASH}/_app/
    new s3deploy.BucketDeployment(this, 'DeployWebsite', {
      sources: [
        s3deploy.Source.asset('../frontend/build-s3'),
        s3deploy.Source.jsonData('aws-config.json', awsConfig) // ✨ Génération automatique
      ],
      destinationBucket: this.websiteBucket,
      distribution: this.distribution,
      distributionPaths: ['/*'],
      prune: true, // Supprimer les anciens fichiers
    });

    // Outputs
    new cdk.CfnOutput(this, 'WebsiteURL', {
      value: `https://${this.distribution.distributionDomainName}`,
      description: 'CloudFront Distribution URL',
      exportName: 'FrontendWebsiteURL',
    });

    new cdk.CfnOutput(this, 'DistributionId', {
      value: this.distribution.distributionId,
      description: 'CloudFront Distribution ID',
      exportName: 'FrontendDistributionId',
    });

    new cdk.CfnOutput(this, 'BucketName', {
      value: this.websiteBucket.bucketName,
      description: 'S3 Bucket Name',
      exportName: 'FrontendBucketName',
    });

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: props.apiUrl,
      description: 'API Gateway URL for Frontend',
      exportName: 'FrontendApiUrl',
    });

    new cdk.CfnOutput(this, 'UserPoolId', {
      value: props.userPoolId,
      description: 'Cognito User Pool ID for Frontend',
      exportName: 'FrontendUserPoolId',
    });

    new cdk.CfnOutput(this, 'UserPoolClientId', {
      value: props.userPoolClientId,
      description: 'Cognito User Pool Client ID for Frontend',
      exportName: 'FrontendUserPoolClientId',
    });

    new cdk.CfnOutput(this, 'CognitoDomain', {
      value: props.cognitoDomain,
      description: 'Cognito Domain for Frontend',
      exportName: 'FrontendCognitoDomain',
    });

    new cdk.CfnOutput(this, 'IdentityPoolId', {
      value: props.identityPoolId,
      description: 'Cognito Identity Pool ID for Frontend',
      exportName: 'FrontendIdentityPoolId',
    });
  }
}
