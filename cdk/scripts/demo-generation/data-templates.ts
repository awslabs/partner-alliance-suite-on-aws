/**
 * Templates et données de base pour la génération
 */

// Données de base pour la génération
export const INDUSTRIES = [
  'Technology', 'Finance', 'Healthcare', 'Retail', 'Manufacturing',
  'Education', 'Government', 'Media', 'Transportation', 'Energy',
  'Real Estate', 'Non-Profit', 'Automotive', 'Telecommunications'
];

export const REGIONS = [
  'North America', 'Europe', 'Asia Pacific', 'Latin America',
  'Middle East', 'Africa', 'Global'
];

export const AWS_SERVICES = [
  'EC2', 'Lambda', 'S3', 'DynamoDB', 'RDS', 'API Gateway',
  'CloudFront', 'VPC', 'IAM', 'Cognito', 'SQS', 'SNS',
  'CloudWatch', 'CloudFormation', 'ECS', 'EKS', 'Fargate'
];

export const COMPANY_NAMES = [
  'TechCorp Solutions', 'Global Finance Ltd', 'HealthTech Innovations',
  'RetailMax Systems', 'Manufacturing Pro', 'EduTech Platform',
  'GovCloud Services', 'MediaStream Corp', 'TransLogistics Inc',
  'EnergyFlow Systems', 'PropTech Solutions', 'CharityConnect',
  'AutoTech Industries', 'TelecomNext', 'DataAnalytics Pro',
  'CloudFirst Corp', 'SecureBank Systems', 'MedDevice Solutions',
  'ShopSmart Technologies', 'IndustrialIoT Corp', 'LearnOnline Platform',
  'CityServices Tech', 'StreamMedia Solutions', 'LogiTech Transport',
  'GreenEnergy Systems', 'RealEstate Digital', 'NonProfit Cloud',
  'SmartCar Technologies', 'ConnectTel Systems', 'FinanceSecure Corp',
  'HealthCloud Solutions', 'RetailAnalytics Inc', 'ManufacturingAI',
  'EduCloud Platform', 'GovTech Solutions', 'MediaCloud Corp',
  'TransportTech Inc', 'EnergyAnalytics', 'PropCloud Systems',
  'CharityTech Solutions', 'AutoCloud Corp', 'TelecomCloud Inc',
  'DataSecure Systems', 'CloudAnalytics Pro', 'BankTech Solutions',
  'MedCloud Innovations', 'ShopCloud Technologies', 'IndustrialCloud',
  'LearnTech Platform', 'CityCloud Services', 'StreamTech Solutions',
  'LogiCloud Transport', 'GreenTech Systems', 'RealCloud Digital',
  'NonProfitTech', 'SmartTech Industries', 'ConnectCloud Systems',
  'SecureFinance Corp', 'HealthTech Cloud', 'RetailTech Inc',
  'ManufacturingCloud', 'EduTech Solutions', 'GovCloud Corp',
  'MediaTech Solutions', 'TransportCloud Inc', 'EnergyTech Systems',
  'PropTech Digital', 'CharityCloud Solutions', 'AutoTech Cloud',
  'TelecomTech Corp', 'DataCloud Systems', 'AnalyticsCloud Pro',
  'BankCloud Solutions', 'MedTech Innovations', 'ShopTech Cloud',
  'IndustrialTech Corp', 'LearnCloud Platform', 'CityTech Solutions',
  'StreamCloud Corp', 'LogiTech Cloud', 'GreenCloud Systems',
  'RealTech Digital', 'NonProfitCloud', 'SmartCloud Industries',
  'ConnectTech Systems', 'SecureCloud Corp', 'HealthAnalytics',
  'RetailCloud Inc', 'ManufacturingTech', 'EduAnalytics Platform',
  'GovAnalytics Corp', 'MediaAnalytics Solutions', 'TransportAnalytics',
  'EnergyCloud Systems', 'PropAnalytics Digital', 'CharityAnalytics',
  'AutoAnalytics Corp', 'TelecomAnalytics', 'DataTech Systems',
  'CloudTech Pro', 'BankAnalytics Solutions', 'MedAnalytics Corp',
  'ShopAnalytics Tech', 'IndustrialAnalytics', 'LearnAnalytics',
  'CityAnalytics Tech', 'StreamAnalytics Corp', 'LogiAnalytics',
  'GreenAnalytics Systems', 'RealAnalytics Digital', 'NonProfitAnalytics',
  'SmartAnalytics Corp', 'ConnectAnalytics', 'SecureAnalytics Corp',
  'HealthData Solutions', 'RetailData Inc', 'ManufacturingData',
  'EduData Platform', 'GovData Corp', 'MediaData Solutions',
  'TransportData Inc', 'EnergyData Systems', 'PropData Digital',
  'CharityData Solutions', 'AutoData Corp', 'TelecomData Inc',
  'DataFlow Systems', 'CloudData Pro', 'BankData Solutions'
];

export const PROJECT_TYPES = [
  'Cloud Migration', 'Digital Transformation', 'Data Analytics Platform',
  'Serverless Architecture', 'Microservices Implementation', 'DevOps Automation',
  'Security Enhancement', 'Cost Optimization', 'Performance Optimization',
  'Disaster Recovery', 'Multi-Region Deployment', 'Container Orchestration',
  'Machine Learning Pipeline', 'Real-time Analytics', 'API Modernization'
];

export const PACKAGE_CATEGORIES = [
  'Cloud Migration', 'Data & Analytics', 'DevOps & Automation',
  'Security & Compliance', 'Serverless Solutions', 'Container Solutions',
  'Machine Learning', 'IoT Solutions', 'API Development', 'Monitoring & Observability'
];

// Templates d'offres packagées
export const PACKAGED_OFFERING_TEMPLATES = [
  {
    name: 'AWS Cloud Migration Accelerator',
    category: 'Cloud Migration',
    description: 'Comprehensive cloud migration service to move your workloads to AWS with minimal downtime and maximum efficiency.',
    services: ['EC2', 'S3', 'RDS', 'VPC', 'CloudFormation'],
    features: ['Assessment & Planning', 'Migration Strategy', 'Automated Migration Tools', 'Testing & Validation'],
    duration: { min: 8, max: 16, unit: 'weeks' as const }
  },
  {
    name: 'Serverless Application Development',
    category: 'Serverless Solutions',
    description: 'Build scalable, cost-effective applications using AWS serverless technologies.',
    services: ['Lambda', 'API Gateway', 'DynamoDB', 'S3', 'CloudWatch'],
    features: ['Event-driven Architecture', 'Auto-scaling', 'Pay-per-use Model', 'Monitoring & Logging'],
    duration: { min: 6, max: 12, unit: 'weeks' as const }
  },
  {
    name: 'Data Analytics Platform',
    category: 'Data & Analytics',
    description: 'End-to-end data analytics solution for real-time insights and business intelligence.',
    services: ['Kinesis', 'Glue', 'Athena', 'QuickSight', 'S3'],
    features: ['Real-time Processing', 'Data Lake Architecture', 'Interactive Dashboards', 'ML Integration'],
    duration: { min: 10, max: 20, unit: 'weeks' as const }
  },
  {
    name: 'DevOps Automation Suite',
    category: 'DevOps & Automation',
    description: 'Complete CI/CD pipeline implementation with infrastructure as code.',
    services: ['CodePipeline', 'CodeBuild', 'CodeDeploy', 'CloudFormation', 'ECR'],
    features: ['Automated Testing', 'Infrastructure as Code', 'Blue-Green Deployment', 'Monitoring'],
    duration: { min: 4, max: 8, unit: 'weeks' as const }
  },
  {
    name: 'Container Orchestration Platform',
    category: 'Container Solutions',
    description: 'Kubernetes-based container platform for microservices architecture.',
    services: ['EKS', 'ECR', 'Fargate', 'Load Balancer', 'CloudWatch'],
    features: ['Auto-scaling', 'Service Mesh', 'Security Scanning', 'Multi-AZ Deployment'],
    duration: { min: 6, max: 14, unit: 'weeks' as const }
  },
  {
    name: 'Security & Compliance Framework',
    category: 'Security & Compliance',
    description: 'Comprehensive security implementation following AWS best practices and compliance standards.',
    services: ['IAM', 'WAF', 'Shield', 'KMS', 'CloudTrail'],
    features: ['Identity Management', 'Threat Detection', 'Compliance Monitoring', 'Encryption'],
    duration: { min: 8, max: 12, unit: 'weeks' as const }
  },
  {
    name: 'Machine Learning Pipeline',
    category: 'Machine Learning',
    description: 'End-to-end ML pipeline for model training, deployment, and monitoring.',
    services: ['SageMaker', 'Lambda', 'S3', 'Kinesis', 'CloudWatch'],
    features: ['Model Training', 'Automated Deployment', 'A/B Testing', 'Performance Monitoring'],
    duration: { min: 12, max: 24, unit: 'weeks' as const }
  },
  {
    name: 'IoT Data Processing Platform',
    category: 'IoT Solutions',
    description: 'Scalable IoT platform for device management and data processing.',
    services: ['IoT Core', 'Kinesis', 'Lambda', 'DynamoDB', 'QuickSight'],
    features: ['Device Management', 'Real-time Processing', 'Data Visualization', 'Alerting'],
    duration: { min: 10, max: 18, unit: 'weeks' as const }
  },
  {
    name: 'API Management Platform',
    category: 'API Development',
    description: 'Complete API lifecycle management with security and monitoring.',
    services: ['API Gateway', 'Lambda', 'Cognito', 'CloudWatch', 'WAF'],
    features: ['API Design', 'Authentication', 'Rate Limiting', 'Analytics'],
    duration: { min: 4, max: 10, unit: 'weeks' as const }
  },
  {
    name: 'Monitoring & Observability Suite',
    category: 'Monitoring & Observability',
    description: 'Comprehensive monitoring solution for applications and infrastructure.',
    services: ['CloudWatch', 'X-Ray', 'CloudTrail', 'SNS', 'Lambda'],
    features: ['Application Monitoring', 'Distributed Tracing', 'Alerting', 'Log Analysis'],
    duration: { min: 3, max: 6, unit: 'weeks' as const }
  }
];

// Templates de désignations APN
export const APN_DESIGNATION_TEMPLATES = [
  { type: 'Competency' as const, designation: 'Migration Competency' },
  { type: 'Competency' as const, designation: 'Data & Analytics Competency' },
  { type: 'Competency' as const, designation: 'DevOps Competency' },
  { type: 'Competency' as const, designation: 'Security Competency' },
  { type: 'Competency' as const, designation: 'Serverless Competency' },
  { type: 'Service Delivery' as const, designation: 'Migration Consulting Services' },
  { type: 'Service Delivery' as const, designation: 'Application Development Services' },
  { type: 'Service Ready' as const, designation: 'Well-Architected Review' },
  { type: 'MSP' as const, designation: 'Managed Service Provider (MSP)' }
];