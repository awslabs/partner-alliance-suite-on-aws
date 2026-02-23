/**
 * PREMIÈRE VAGUE : Génération des données de base
 * - CustomerReferences
 * - PackagedOfferings  
 * - APNDesignations
 */

import {
  CustomerReference,
  PackagedOffering,
  APNDesignation,
  ContactPerson,
  CustomerReferenceStatus,
  PackagedOfferingStatus,
  APNDesignationStatus,
  APNDesignationType
} from '../../src/shared/types/index';

import {
  generateId,
  generateEmail,
  generatePhone,
  randomChoice,
  randomChoices,
  randomInt
} from './config';

import {
  INDUSTRIES,
  REGIONS,
  AWS_SERVICES,
  COMPANY_NAMES,
  PROJECT_TYPES,
  PACKAGED_OFFERING_TEMPLATES,
  APN_DESIGNATION_TEMPLATES
} from './data-templates';

export function generateCustomerReferences(count: number): CustomerReference[] {
  const references: CustomerReference[] = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const clientName = randomChoice(COMPANY_NAMES);
    const projectType = randomChoice(PROJECT_TYPES);
    const industry = randomChoice(INDUSTRIES);
    const region = randomChoice(REGIONS);
    const services = randomChoices(AWS_SERVICES, randomInt(3, 8));
    const createdDate = new Date(now.getTime() - randomInt(0, 365 * 24 * 60 * 60 * 1000));

    const contactName = `${randomChoice(['John', 'Jane', 'Michael', 'Sarah', 'David', 'Lisa', 'Robert', 'Emily'])} ${randomChoice(['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis'])}`;

    const contactPerson: ContactPerson = {
      name: contactName,
      title: randomChoice(['CTO', 'IT Director', 'VP Engineering', 'Lead Architect', 'DevOps Manager']),
      email: generateEmail(contactName, clientName),
      phone: generatePhone()
    };

    const outcomes = [
      `Reduced infrastructure costs by ${randomInt(20, 60)}%`,
      `Improved application performance by ${randomInt(30, 80)}%`,
      `Reduced deployment time by ${randomInt(40, 90)}%`,
      `Enhanced security posture`,
      `Achieved 99.9% uptime`,
      `Scaled to handle ${randomInt(10, 100)}x more traffic`
    ];

    const reference: CustomerReference = {
      id: generateId(),
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      clientName,
      projectName: `${clientName} ${projectType}`,
      description: `Comprehensive ${projectType.toLowerCase()} project for ${clientName} in the ${industry.toLowerCase()} sector. This project involved modernizing their infrastructure using AWS services to improve scalability, security, and cost-effectiveness. The solution leveraged ${services.slice(0, 3).join(', ')} and other AWS services to deliver a robust, cloud-native architecture.`,
      industry,
      region,
      services,
      outcomes: randomChoices(outcomes, randomInt(2, 4)),
      testimonial: `"The team delivered exceptional results, transforming our infrastructure and significantly improving our operational efficiency. The ${projectType.toLowerCase()} was completed on time and exceeded our expectations." - ${contactName}, ${contactPerson.title}`,
      contactPerson,
      status: randomChoice(['active', 'active', 'active', 'inactive'] as CustomerReferenceStatus[]),
      isPublic: Math.random() > 0.3, // 70% public
      publishedDate: Math.random() > 0.5 ? createdDate.toISOString() : undefined,
      tags: [
        industry.toLowerCase(),
        region.toLowerCase().replace(' ', '-'),
        ...services.slice(0, 3).map(s => s.toLowerCase())
      ],
      logoUrl: `https://logo.clearbit.com/${clientName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      caseStudyUrl: Math.random() > 0.7 ? `https://aws.amazon.com/solutions/case-studies/${clientName.toLowerCase().replace(/[^a-z0-9]/g, '-')}/` : undefined
    };

    references.push(reference);
  }

  return references;
}

export function generatePackagedOfferings(count: number, customerReferences: CustomerReference[]): PackagedOffering[] {
  const offerings: PackagedOffering[] = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const template = PACKAGED_OFFERING_TEMPLATES[i % PACKAGED_OFFERING_TEMPLATES.length];
    const createdDate = new Date(now.getTime() - randomInt(0, 180 * 24 * 60 * 60 * 1000));

    // Sélectionner des références clients aléatoires (2-6 références par offering)
    const selectedReferences = randomChoices(customerReferences, randomInt(2, 6));
    const primaryReference = randomChoice(selectedReferences);

    const offering: PackagedOffering = {
      id: generateId(),
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      name: i > 9 ? `${template.name} v${Math.floor(i / 10) + 2}` : template.name,
      description: template.description,
      category: template.category,
      subcategory: randomChoice(['Standard', 'Premium', 'Enterprise']),
      services: template.services,
      features: template.features,
      benefits: [
        'Faster time to market',
        'Reduced operational costs',
        'Improved scalability',
        'Enhanced security',
        'Better performance'
      ],
      targetAudience: [
        randomChoice(['Startups', 'SMBs', 'Enterprise']),
        randomChoice(['Technology', 'Finance', 'Healthcare', 'Retail'])
      ],
      prerequisites: [
        'AWS Account setup',
        'Basic cloud knowledge',
        'Dedicated project team'
      ],
      deliverables: [
        'Architecture documentation',
        'Implementation guide',
        'Training materials',
        'Support documentation'
      ],
      duration: template.duration,
      pricing: {
        model: randomChoice(['fixed', 'hourly', 'custom']),
        amount: Math.random() > 0.5 ? randomInt(50000, 500000) : undefined,
        currency: 'USD',
        description: 'Pricing varies based on scope and requirements'
      },
      status: randomChoice(['active', 'active', 'active', 'review', 'draft'] as PackagedOfferingStatus[]),
      tags: [
        template.category.toLowerCase().replace(' ', '-'),
        ...template.services.slice(0, 3).map(s => s.toLowerCase())
      ],
      documentationUrl: `https://docs.company.com/offerings/${template.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      salesSheetUrl: `https://sales.company.com/sheets/${template.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.pdf`,
      primaryCustomerReferenceId: primaryReference.id,
      customerReferenceIds: selectedReferences.map(ref => ref.id),
      apn: Math.random() > 0.5 ? {
        ftr: Math.random() > 0.5,
        fieldReadyKit: Math.random() > 0.7 ? {
          salesKitUrl: `https://private.company.com/apn/sales-kit-${generateId()}.pdf`,
          techKitUrl: `https://private.company.com/apn/tech-kit-${generateId()}.pdf`
        } : undefined,
        solutionId: Math.random() > 0.6 ? `S-${randomInt(100000, 999999)}` : undefined
      } : undefined
    };

    offerings.push(offering);
  }

  return offerings;
}

export function generateAPNDesignations(count: number, customerReferences: CustomerReference[], packagedOfferings: PackagedOffering[]): APNDesignation[] {
  const designations: APNDesignation[] = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const template = APN_DESIGNATION_TEMPLATES[i % APN_DESIGNATION_TEMPLATES.length];
    const createdDate = new Date(now.getTime() - randomInt(0, 365 * 24 * 60 * 60 * 1000));

    // Sélectionner des références clients (max 4)
    const selectedReferences = randomChoices(customerReferences, randomInt(2, 4));

    // Sélectionner une offre packagée associée (optionnel)
    const associatedOffering = Math.random() > 0.3 ? randomChoice(packagedOfferings) : undefined;

    const statuses: APNDesignationStatus[] = ['à démarrer', 'en cours', 'soumise', 'passée', 'archivée'];
    const status = randomChoice(statuses);

    let dateObtention: string | undefined;
    let dateRenouvellement: string | undefined;

    if (status === 'passée') {
      dateObtention = new Date(createdDate.getTime() + randomInt(30, 180) * 24 * 60 * 60 * 1000).toISOString();
      dateRenouvellement = new Date(new Date(dateObtention).getTime() + 365 * 24 * 60 * 60 * 1000).toISOString();
    }

    const designation: APNDesignation = {
      id: generateId(),
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      nom: `${template.designation} ${i > 8 ? `(${Math.floor(i / 9) + 1})` : ''}`,
      type: template.type,
      designation: template.designation,
      statut: status,
      dateObtention,
      dateRenouvellement,
      customerReferenceIds: selectedReferences.map(ref => ref.id),
      packagedOfferingId: associatedOffering?.id
    };

    designations.push(designation);
  }

  return designations;
}