#!/usr/bin/env ts-node

/**
 * Script de test pour générer un fichier PPTX de matrice de solutions
 * Usage: npx ts-node generate-matrix-pptx.ts
 */

import { MatrixPptxService } from './src/domains/solution-matrix/services/matrix-pptx.service';
import type { MatrixExportData, RoadmapExportData, ExportOptions } from './src/domains/solution-matrix/types/export.types';
import * as fs from 'fs';
import * as path from 'path';

async function generateTestMatrixPptx() {
  console.log('🚀 Génération d\'un fichier PPTX de test pour matrice de solutions...');

  // Données de test pour la matrice
  const mockMatrixData: MatrixExportData = {
    name: 'Matrice Solutions AWS Partner Alliance',
    description: 'Matrice de solutions pour les partenaires AWS',
    verticals: [
      'Finance & Banking',
      'Healthcare & Life Sciences',
      'Retail & E-commerce',
      'Manufacturing',
      'Government & Public Sector'
    ],
    horizontals: [
      'Data & Analytics',
      'Cloud Migration & Modernization',
      'DevOps & CI/CD',
      'Security & Compliance',
      'AI/ML & Innovation'
    ],
    cells: [
      // Ligne 1: Data & Analytics
      [
        {
          customTexts: ['Real-time fraud detection', 'Risk analytics platform'],
          customNote: 'High priority for Q1 2024',
          linkedReferences: ['AWS FinTech Reference'],
          linkedOfferings: ['Data Lake Solution'],
          isEmpty: false
        },
        {
          customTexts: ['Patient data analytics', 'Clinical decision support'],
          customNote: 'HIPAA compliance required',
          linkedReferences: ['Healthcare Data Guide'],
          linkedOfferings: ['Healthcare Analytics Suite'],
          isEmpty: false
        },
        {
          customTexts: ['Customer behavior analysis', 'Inventory optimization'],
          customNote: '',
          linkedReferences: [],
          linkedOfferings: ['Retail Analytics Platform'],
          isEmpty: false
        },
        {
          customTexts: ['Predictive maintenance', 'Quality control analytics'],
          customNote: 'IoT integration needed',
          linkedReferences: [],
          linkedOfferings: [],
          isEmpty: false
        },
        {
          customTexts: [],
          customNote: '',
          linkedReferences: [],
          linkedOfferings: [],
          isEmpty: true
        }
      ],
      // Ligne 2: Cloud Migration & Modernization
      [
        {
          customTexts: ['Core banking modernization', 'Legacy system migration'],
          customNote: 'Phased approach recommended',
          linkedReferences: ['Banking Migration Guide'],
          linkedOfferings: ['Migration Acceleration Program'],
          isEmpty: false
        },
        {
          customTexts: [],
          customNote: '',
          linkedReferences: [],
          linkedOfferings: [],
          isEmpty: true
        },
        {
          customTexts: ['E-commerce platform migration', 'Microservices architecture'],
          customNote: 'High availability required',
          linkedReferences: [],
          linkedOfferings: ['Cloud Native Platform'],
          isEmpty: false
        },
        {
          customTexts: ['ERP system modernization', 'Supply chain digitization'],
          customNote: '',
          linkedReferences: ['Manufacturing Cloud Guide'],
          linkedOfferings: [],
          isEmpty: false
        },
        {
          customTexts: ['Government cloud adoption', 'Citizen services platform'],
          customNote: 'FedRAMP compliance needed',
          linkedReferences: ['GovCloud Reference'],
          linkedOfferings: ['Government Cloud Suite'],
          isEmpty: false
        }
      ],
      // Ligne 3: DevOps & CI/CD
      [
        {
          customTexts: ['Automated deployment pipeline', 'Infrastructure as Code'],
          customNote: '',
          linkedReferences: [],
          linkedOfferings: ['DevOps Acceleration'],
          isEmpty: false
        },
        {
          customTexts: ['Medical device CI/CD', 'Regulatory compliance automation'],
          customNote: 'FDA validation required',
          linkedReferences: [],
          linkedOfferings: [],
          isEmpty: false
        },
        {
          customTexts: [],
          customNote: '',
          linkedReferences: [],
          linkedOfferings: [],
          isEmpty: true
        },
        {
          customTexts: ['Manufacturing DevOps', 'Production line automation'],
          customNote: 'Zero downtime deployment',
          linkedReferences: [],
          linkedOfferings: ['Industrial DevOps'],
          isEmpty: false
        },
        {
          customTexts: [],
          customNote: '',
          linkedReferences: [],
          linkedOfferings: [],
          isEmpty: true
        }
      ],
      // Ligne 4: Security & Compliance
      [
        {
          customTexts: ['PCI DSS compliance', 'Financial fraud prevention'],
          customNote: 'Critical security requirements',
          linkedReferences: ['Financial Security Framework'],
          linkedOfferings: ['Security Compliance Suite'],
          isEmpty: false
        },
        {
          customTexts: ['HIPAA compliance', 'Patient data protection'],
          customNote: 'Healthcare security standards',
          linkedReferences: ['Healthcare Security Guide'],
          linkedOfferings: ['Healthcare Security Platform'],
          isEmpty: false
        },
        {
          customTexts: ['PCI compliance', 'Customer data protection'],
          customNote: '',
          linkedReferences: [],
          linkedOfferings: ['Retail Security Solution'],
          isEmpty: false
        },
        {
          customTexts: ['Industrial security', 'OT/IT convergence'],
          customNote: 'Manufacturing security focus',
          linkedReferences: [],
          linkedOfferings: [],
          isEmpty: false
        },
        {
          customTexts: ['Government security standards', 'Citizen data protection'],
          customNote: 'High security clearance',
          linkedReferences: ['Government Security Framework'],
          linkedOfferings: ['GovSec Platform'],
          isEmpty: false
        }
      ],
      // Ligne 5: AI/ML & Innovation
      [
        {
          customTexts: ['Algorithmic trading', 'Credit scoring ML models'],
          customNote: 'Advanced AI capabilities',
          linkedReferences: [],
          linkedOfferings: ['FinTech AI Platform'],
          isEmpty: false
        },
        {
          customTexts: ['Medical imaging AI', 'Drug discovery acceleration'],
          customNote: 'Research collaboration',
          linkedReferences: ['Healthcare AI Research'],
          linkedOfferings: [],
          isEmpty: false
        },
        {
          customTexts: ['Recommendation engines', 'Dynamic pricing'],
          customNote: '',
          linkedReferences: [],
          linkedOfferings: ['Retail AI Suite'],
          isEmpty: false
        },
        {
          customTexts: [],
          customNote: '',
          linkedReferences: [],
          linkedOfferings: [],
          isEmpty: true
        },
        {
          customTexts: ['Smart city initiatives', 'Citizen service AI'],
          customNote: 'Innovation pilot program',
          linkedReferences: [],
          linkedOfferings: ['Smart Government AI'],
          isEmpty: false
        }
      ]
    ],
    voting: {
      verticalVotes: [8, 6, 9, 5, 7],
      horizontalVotes: [9, 7, 5, 8, 6]
    },
    status: 'published',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-15T10:30:00Z'
  };

  // Données de test pour la roadmap
  const mockRoadmapData: RoadmapExportData = {
    startQuarter: 'Q1 2024',
    endQuarter: 'Q4 2024',
    quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
    workstreams: [
      {
        name: 'Data Platform Foundation',
        color: '#2196F3',
        activities: [
          {
            name: 'Data Lake Setup',
            description: 'Establish centralized data lake infrastructure',
            startQuarter: 'Q1 2024',
            endQuarter: 'Q2 2024',
            status: 'in-progress'
          },
          {
            name: 'Analytics Framework',
            description: 'Build analytics and reporting framework',
            startQuarter: 'Q2 2024',
            endQuarter: 'Q3 2024',
            status: 'planned'
          }
        ],
        milestones: [
          {
            name: 'Data Lake Live',
            description: 'Data lake infrastructure operational',
            quarter: 'Q2 2024',
            status: 'planned'
          },
          {
            name: 'Analytics Ready',
            description: 'Analytics framework deployed',
            quarter: 'Q3 2024',
            status: 'planned'
          }
        ]
      },
      {
        name: 'Cloud Migration Program',
        color: '#4CAF50',
        activities: [
          {
            name: 'Assessment & Planning',
            description: 'Assess current systems and plan migration',
            startQuarter: 'Q1 2024',
            endQuarter: 'Q1 2024',
            status: 'completed'
          },
          {
            name: 'Core Systems Migration',
            description: 'Migrate critical business systems',
            startQuarter: 'Q2 2024',
            endQuarter: 'Q4 2024',
            status: 'in-progress'
          }
        ],
        milestones: [
          {
            name: 'Migration Plan Approved',
            description: 'Migration strategy and plan approved',
            quarter: 'Q1 2024',
            status: 'completed'
          },
          {
            name: 'Phase 1 Complete',
            description: 'First wave of systems migrated',
            quarter: 'Q3 2024',
            status: 'planned'
          }
        ]
      },
      {
        name: 'Security & Compliance',
        color: '#FF9800',
        activities: [
          {
            name: 'Security Framework',
            description: 'Implement comprehensive security framework',
            startQuarter: 'Q1 2024',
            endQuarter: 'Q3 2024',
            status: 'in-progress'
          },
          {
            name: 'Compliance Certification',
            description: 'Achieve required compliance certifications',
            startQuarter: 'Q3 2024',
            endQuarter: 'Q4 2024',
            status: 'planned'
          }
        ],
        milestones: [
          {
            name: 'Security Baseline',
            description: 'Basic security controls implemented',
            quarter: 'Q2 2024',
            status: 'planned'
          },
          {
            name: 'Compliance Achieved',
            description: 'All compliance requirements met',
            quarter: 'Q4 2024',
            status: 'planned'
          }
        ]
      },
      {
        name: 'AI/ML Innovation Lab',
        color: '#9C27B0',
        activities: [
          {
            name: 'ML Platform Setup',
            description: 'Establish machine learning platform',
            startQuarter: 'Q2 2024',
            endQuarter: 'Q3 2024',
            status: 'planned'
          },
          {
            name: 'AI Use Cases',
            description: 'Develop and deploy AI use cases',
            startQuarter: 'Q3 2024',
            endQuarter: 'Q4 2024',
            status: 'planned'
          }
        ],
        milestones: [
          {
            name: 'ML Platform Ready',
            description: 'Machine learning platform operational',
            quarter: 'Q3 2024',
            status: 'planned'
          },
          {
            name: 'First AI Models',
            description: 'First AI models in production',
            quarter: 'Q4 2024',
            status: 'planned'
          }
        ]
      }
    ]
  };

  try {
    const service = new MatrixPptxService();

    // Test 1: Matrice seule
    console.log('📊 Génération de la matrice seule...');
    const matrixOnlyOptions: ExportOptions = {
      includeMatrix: true,
      includeRoadmap: false,
      customTitle: 'Matrice de Solutions AWS Partner Alliance - Vue Matrice'
    };

    const matrixOnlyBuffer = await service.generatePptx(mockMatrixData, undefined, matrixOnlyOptions);
    const matrixOnlyPath = path.join(__dirname, 'test-matrix-only.pptx');
    fs.writeFileSync(matrixOnlyPath, matrixOnlyBuffer);
    console.log(`✅ Matrice seule générée: ${matrixOnlyPath} (${(matrixOnlyBuffer.length / 1024).toFixed(1)} KB)`);

    // Test 2: Roadmap seule
    console.log('🗓️ Génération de la roadmap seule...');
    const roadmapOnlyOptions: ExportOptions = {
      includeMatrix: false,
      includeRoadmap: true,
      customTitle: 'Matrice de Solutions AWS Partner Alliance - Vue Roadmap'
    };

    const roadmapOnlyBuffer = await service.generatePptx(mockMatrixData, mockRoadmapData, roadmapOnlyOptions);
    const roadmapOnlyPath = path.join(__dirname, 'test-roadmap-only.pptx');
    fs.writeFileSync(roadmapOnlyPath, roadmapOnlyBuffer);
    console.log(`✅ Roadmap seule générée: ${roadmapOnlyPath} (${(roadmapOnlyBuffer.length / 1024).toFixed(1)} KB)`);

    // Test 3: Export complet (matrice + roadmap)
    console.log('📈 Génération de l\'export complet...');
    const completeOptions: ExportOptions = {
      includeMatrix: true,
      includeRoadmap: true,
      customTitle: 'Matrice de Solutions AWS Partner Alliance - Export Complet'
    };

    const completeBuffer = await service.generatePptx(mockMatrixData, mockRoadmapData, completeOptions);
    const completePath = path.join(__dirname, 'test-matrix-complete.pptx');
    fs.writeFileSync(completePath, completeBuffer);
    console.log(`✅ Export complet généré: ${completePath} (${(completeBuffer.length / 1024).toFixed(1)} KB)`);

    // Validation des signatures ZIP
    console.log('\n🔍 Validation des fichiers générés...');
    
    const files = [
      { name: 'Matrice seule', buffer: matrixOnlyBuffer },
      { name: 'Roadmap seule', buffer: roadmapOnlyBuffer },
      { name: 'Export complet', buffer: completeBuffer }
    ];

    files.forEach(({ name, buffer }) => {
      const signature = buffer.subarray(0, 4);
      const signatureHex = signature.toString('hex');
      const isValidZip = signatureHex === '504b0304';
      
      console.log(`  ${name}: ${isValidZip ? '✅' : '❌'} Signature ZIP: ${signatureHex}`);
      
      if (!isValidZip) {
        console.error(`    ❌ Signature ZIP invalide pour ${name}. Attendu: 504b0304, Reçu: ${signatureHex}`);
      }
    });

    console.log('\n🎉 Génération terminée avec succès !');
    console.log('\n📝 Instructions:');
    console.log('1. Ouvrez les fichiers .pptx générés dans PowerPoint');
    console.log('2. Vérifiez que les slides s\'affichent correctement');
    console.log('3. Testez l\'export depuis l\'interface utilisateur');
    console.log('\n📁 Fichiers générés:');
    console.log(`   - ${matrixOnlyPath}`);
    console.log(`   - ${roadmapOnlyPath}`);
    console.log(`   - ${completePath}`);

  } catch (error: any) {
    console.error('❌ Erreur lors de la génération:', {
      message: error.message,
      stack: error.stack
    });
    process.exit(1);
  }
}

// Exécuter le script si appelé directement
if (require.main === module) {
  generateTestMatrixPptx().catch(console.error);
}

export { generateTestMatrixPptx };