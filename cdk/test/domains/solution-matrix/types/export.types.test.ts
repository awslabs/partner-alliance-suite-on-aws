import { describe, expect, it, test } from 'vitest';
import {
  ExportFormat,
  ExportStatus,
  ExportError,
  ExportErrorCodes,
  type ExportOptions,
  type MatrixExportData,
  type RoadmapExportData,
  type ExportRequest,
  type ExportResponse,
  type ExportResult,
  type ExportMetadata,
  type CellExportData,
  type WorkstreamExportData,
  type ActivityExportData,
  type MilestoneExportData,
  type PptxSlideConfig,
  type SolutionMatrixExportData
} from '../../../../src/domains/solution-matrix/types/export.types';

describe('Export Types', () => {
    describe('ExportFormat', () => {
        it('should have correct format constants', () => {
            expect(ExportFormat.PPTX).toBe('pptx');
            expect(ExportFormat.PDF).toBe('pdf');
            expect(ExportFormat.CSV).toBe('csv');
            expect(ExportFormat.JSON).toBe('json');
        });

        it('should support all format types', () => {
            const formats: ExportFormat[] = ['pptx', 'pdf', 'csv', 'json'];
            formats.forEach(format => {
                expect(typeof format).toBe('string');
                expect(format.length).toBeGreaterThan(0);
            });
        });
    });

    describe('ExportStatus', () => {
        it('should have correct status values', () => {
            expect(ExportStatus.PENDING).toBe('pending');
            expect(ExportStatus.IN_PROGRESS).toBe('in_progress');
            expect(ExportStatus.COMPLETED).toBe('completed');
            expect(ExportStatus.FAILED).toBe('failed');
        });

        it('should handle all status transitions', () => {
            const statuses = [
                ExportStatus.PENDING,
                ExportStatus.IN_PROGRESS,
                ExportStatus.COMPLETED,
                ExportStatus.FAILED
            ];

            statuses.forEach(status => {
                expect(typeof status).toBe('string');
                expect(status.length).toBeGreaterThan(0);
            });
        });
    });

    describe('ExportError', () => {
        it('should create error with message and code', () => {
            const error = new ExportError('Test error', 'TEST_CODE');

            expect(error.message).toBe('Test error');
            expect(error.code).toBe('TEST_CODE');
            expect(error.name).toBe('ExportError');
            expect(error).toBeInstanceOf(Error);
        });

        it('should create error with details', () => {
            const details = { field: 'test', value: 123 };
            const error = new ExportError('Test error', 'TEST_CODE', details);

            expect(error.details).toEqual(details);
        });

        it('should create error without details', () => {
            const error = new ExportError('Simple error', 'SIMPLE_CODE');

            expect(error.details).toBeUndefined();
            expect(error.message).toBe('Simple error');
            expect(error.code).toBe('SIMPLE_CODE');
        });

        it('should inherit from Error properly', () => {
            const error = new ExportError('Inheritance test', 'INHERIT_CODE');

            expect(error instanceof Error).toBe(true);
            expect(error instanceof ExportError).toBe(true);
            expect(error.stack).toBeDefined();
        });
    });

    describe('ExportErrorCodes', () => {
        it('should have correct error codes', () => {
            expect(ExportErrorCodes.INVALID_DATA).toBe('INVALID_DATA');
            expect(ExportErrorCodes.GENERATION_FAILED).toBe('GENERATION_FAILED');
            expect(ExportErrorCodes.FILE_TOO_LARGE).toBe('FILE_TOO_LARGE');
            expect(ExportErrorCodes.UNSUPPORTED_FORMAT).toBe('UNSUPPORTED_FORMAT');
            expect(ExportErrorCodes.MISSING_DEPENDENCIES).toBe('MISSING_DEPENDENCIES');
        });

        it('should have all error codes as strings', () => {
            const codes = Object.values(ExportErrorCodes);
            codes.forEach(code => {
                expect(typeof code).toBe('string');
                expect(code.length).toBeGreaterThan(0);
            });
        });
    });

    describe('Type interfaces', () => {
        describe('ExportOptions', () => {
            it('should create valid ExportOptions with all fields', () => {
                const options: ExportOptions = {
                    includeMatrix: true,
                    includeRoadmap: false,
                    customTitle: 'Test Export',
                    format: 'pptx',
                    includeVoting: true,
                    includeMetadata: false,
                    templateId: 'template-1'
                };

                expect(options.includeMatrix).toBe(true);
                expect(options.customTitle).toBe('Test Export');
                expect(options.format).toBe('pptx');
                expect(options.templateId).toBe('template-1');
            });

            it('should create minimal ExportOptions', () => {
                const options: ExportOptions = {};

                expect(options.includeMatrix).toBeUndefined();
                expect(options.includeRoadmap).toBeUndefined();
                expect(options.customTitle).toBeUndefined();
            });

            it('should support all export formats', () => {
                const formats: ExportFormat[] = ['pptx', 'pdf', 'csv', 'json'];
                
                formats.forEach(format => {
                    const options: ExportOptions = { format };
                    expect(options.format).toBe(format);
                });
            });
        });

        describe('CellExportData', () => {
            it('should create valid CellExportData with all fields', () => {
                const cellData: CellExportData = {
                    customTexts: ['Text 1', 'Text 2'],
                    customNote: 'Important note',
                    linkedReferences: ['ref-1', 'ref-2'],
                    linkedOfferings: ['offer-1'],
                    isEmpty: false
                };

                expect(cellData.customTexts).toHaveLength(2);
                expect(cellData.customNote).toBe('Important note');
                expect(cellData.linkedReferences).toEqual(['ref-1', 'ref-2']);
                expect(cellData.isEmpty).toBe(false);
            });

            it('should create empty CellExportData', () => {
                const cellData: CellExportData = {
                    customTexts: [],
                    linkedReferences: [],
                    linkedOfferings: [],
                    isEmpty: true
                };

                expect(cellData.customTexts).toHaveLength(0);
                expect(cellData.customNote).toBeUndefined();
                expect(cellData.isEmpty).toBe(true);
            });

            it('should handle special characters in texts', () => {
                const cellData: CellExportData = {
                    customTexts: ['Text with àéèù special chars', 'Émojis: 🚀 ✅ 📊'],
                    customNote: 'Note with special chars: àáâãäåæçèéêë',
                    linkedReferences: [],
                    linkedOfferings: [],
                    isEmpty: false
                };

                expect(cellData.customTexts[0]).toContain('àéèù');
                expect(cellData.customTexts[1]).toContain('🚀');
                expect(cellData.customNote).toContain('àáâãäåæçèéêë');
            });
        });

        describe('MatrixExportData', () => {
            it('should create valid MatrixExportData with all fields', () => {
                const matrixData: MatrixExportData = {
                    name: 'Test Matrix',
                    description: 'Test description',
                    verticals: ['V1', 'V2'],
                    horizontals: ['H1', 'H2'],
                    cells: [
                        [
                            { customTexts: ['Text1'], linkedReferences: [], linkedOfferings: [], isEmpty: false },
                            { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
                        ]
                    ],
                    voting: {
                        verticalVotes: [1, 2],
                        horizontalVotes: [3, 4]
                    },
                    status: 'active',
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z'
                };

                expect(matrixData.name).toBe('Test Matrix');
                expect(matrixData.verticals).toHaveLength(2);
                expect(matrixData.cells[0]).toHaveLength(2);
                expect(matrixData.voting?.verticalVotes).toEqual([1, 2]);
            });

            it('should create MatrixExportData without optional fields', () => {
                const matrixData: MatrixExportData = {
                    name: 'Minimal Matrix',
                    verticals: ['V1'],
                    horizontals: ['H1'],
                    cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
                    status: 'draft',
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z'
                };

                expect(matrixData.description).toBeUndefined();
                expect(matrixData.voting).toBeUndefined();
                expect(matrixData.name).toBe('Minimal Matrix');
            });

            it('should handle empty arrays', () => {
                const matrixData: MatrixExportData = {
                    name: 'Empty Matrix',
                    verticals: [],
                    horizontals: [],
                    cells: [],
                    status: 'draft',
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z'
                };

                expect(matrixData.verticals).toHaveLength(0);
                expect(matrixData.horizontals).toHaveLength(0);
                expect(matrixData.cells).toHaveLength(0);
            });
        });

        describe('ActivityExportData', () => {
            it('should create valid ActivityExportData with all fields', () => {
                const activity: ActivityExportData = {
                    name: 'Test Activity',
                    description: 'Activity description',
                    startQuarter: 'Q1 2024',
                    endQuarter: 'Q3 2024',
                    status: 'in-progress'
                };

                expect(activity.name).toBe('Test Activity');
                expect(activity.description).toBe('Activity description');
                expect(activity.startQuarter).toBe('Q1 2024');
                expect(activity.status).toBe('in-progress');
            });

            it('should create ActivityExportData without description', () => {
                const activity: ActivityExportData = {
                    name: 'Minimal Activity',
                    startQuarter: 'Q2 2024',
                    endQuarter: 'Q2 2024',
                    status: 'completed'
                };

                expect(activity.description).toBeUndefined();
                expect(activity.name).toBe('Minimal Activity');
            });
        });

        describe('MilestoneExportData', () => {
            it('should create valid MilestoneExportData with all fields', () => {
                const milestone: MilestoneExportData = {
                    name: 'Test Milestone',
                    description: 'Milestone description',
                    quarter: 'Q2 2024',
                    status: 'completed'
                };

                expect(milestone.name).toBe('Test Milestone');
                expect(milestone.description).toBe('Milestone description');
                expect(milestone.quarter).toBe('Q2 2024');
                expect(milestone.status).toBe('completed');
            });

            it('should create MilestoneExportData without description', () => {
                const milestone: MilestoneExportData = {
                    name: 'Minimal Milestone',
                    quarter: 'Q4 2024',
                    status: 'pending'
                };

                expect(milestone.description).toBeUndefined();
                expect(milestone.name).toBe('Minimal Milestone');
            });
        });

        describe('WorkstreamExportData', () => {
            it('should create valid WorkstreamExportData with all fields', () => {
                const workstream: WorkstreamExportData = {
                    name: 'Test Workstream',
                    color: '#00FF00',
                    activities: [
                        {
                            name: 'Activity 1',
                            startQuarter: 'Q1 2024',
                            endQuarter: 'Q2 2024',
                            status: 'active'
                        }
                    ],
                    milestones: [
                        {
                            name: 'Milestone 1',
                            quarter: 'Q2 2024',
                            status: 'completed'
                        }
                    ]
                };

                expect(workstream.name).toBe('Test Workstream');
                expect(workstream.color).toBe('#00FF00');
                expect(workstream.activities).toHaveLength(1);
                expect(workstream.milestones).toHaveLength(1);
            });

            it('should create WorkstreamExportData without color', () => {
                const workstream: WorkstreamExportData = {
                    name: 'No Color Workstream',
                    activities: [],
                    milestones: []
                };

                expect(workstream.color).toBeUndefined();
                expect(workstream.name).toBe('No Color Workstream');
                expect(workstream.activities).toHaveLength(0);
                expect(workstream.milestones).toHaveLength(0);
            });
        });

        describe('RoadmapExportData', () => {
            it('should create valid RoadmapExportData', () => {
                const roadmapData: RoadmapExportData = {
                    startQuarter: 'Q1 2024',
                    endQuarter: 'Q4 2024',
                    workstreams: [
                        {
                            name: 'Workstream 1',
                            color: '#FF0000',
                            activities: [
                                {
                                    name: 'Activity 1',
                                    description: 'Test activity',
                                    startQuarter: 'Q1 2024',
                                    endQuarter: 'Q2 2024',
                                    status: 'active'
                                }
                            ],
                            milestones: [
                                {
                                    name: 'Milestone 1',
                                    description: 'Test milestone',
                                    quarter: 'Q2 2024',
                                    status: 'completed'
                                }
                            ]
                        }
                    ],
                    quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024']
                };

                expect(roadmapData.startQuarter).toBe('Q1 2024');
                expect(roadmapData.workstreams).toHaveLength(1);
                expect(roadmapData.workstreams[0].activities).toHaveLength(1);
                expect(roadmapData.workstreams[0].milestones).toHaveLength(1);
            });

            it('should handle empty workstreams', () => {
                const roadmapData: RoadmapExportData = {
                    startQuarter: 'Q1 2024',
                    endQuarter: 'Q2 2024',
                    workstreams: [],
                    quarters: ['Q1 2024', 'Q2 2024']
                };

                expect(roadmapData.workstreams).toHaveLength(0);
                expect(roadmapData.quarters).toHaveLength(2);
            });
        });

        describe('ExportRequest', () => {
            it('should create valid ExportRequest with matrix only', () => {
                const request: ExportRequest = {
                    matrixData: {
                        name: 'Test Matrix',
                        verticals: ['V1'],
                        horizontals: ['H1'],
                        cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
                        status: 'active',
                        createdAt: '2024-01-01T00:00:00Z',
                        updatedAt: '2024-01-01T00:00:00Z'
                    },
                    options: {
                        includeMatrix: true,
                        format: 'pptx'
                    }
                };

                expect(request.matrixData.name).toBe('Test Matrix');
                expect(request.options.includeMatrix).toBe(true);
                expect(request.roadmapData).toBeUndefined();
            });

            it('should create ExportRequest with roadmap data', () => {
                const request: ExportRequest = {
                    matrixData: {
                        name: 'Test Matrix',
                        verticals: ['V1'],
                        horizontals: ['H1'],
                        cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
                        status: 'active',
                        createdAt: '2024-01-01T00:00:00Z',
                        updatedAt: '2024-01-01T00:00:00Z'
                    },
                    roadmapData: {
                        startQuarter: 'Q1 2024',
                        endQuarter: 'Q2 2024',
                        workstreams: [],
                        quarters: ['Q1 2024', 'Q2 2024']
                    },
                    options: {
                        includeMatrix: true,
                        includeRoadmap: true,
                        format: 'pptx'
                    }
                };

                expect(request.roadmapData).toBeDefined();
                expect(request.roadmapData?.startQuarter).toBe('Q1 2024');
                expect(request.options.includeRoadmap).toBe(true);
            });
        });

        describe('ExportResponse', () => {
            it('should create successful ExportResponse', () => {
                const response: ExportResponse = {
                    success: true,
                    fileName: 'export.pptx',
                    fileSize: 1024
                };

                expect(response.success).toBe(true);
                expect(response.fileName).toBe('export.pptx');
                expect(response.fileSize).toBe(1024);
                expect(response.error).toBeUndefined();
            });

            it('should create error ExportResponse', () => {
                const response: ExportResponse = {
                    success: false,
                    error: 'Export failed due to invalid data'
                };

                expect(response.success).toBe(false);
                expect(response.error).toBe('Export failed due to invalid data');
                expect(response.fileName).toBeUndefined();
                expect(response.fileSize).toBeUndefined();
            });
        });

        describe('ExportResult', () => {
            it('should create successful ExportResult', () => {
                const result: ExportResult = {
                    success: true,
                    filename: 'test.pptx',
                    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                    size: 2048
                };

                expect(result.success).toBe(true);
                expect(result.filename).toBe('test.pptx');
                expect(result.size).toBe(2048);
                expect(result.error).toBeUndefined();
            });

            it('should create failed ExportResult', () => {
                const error = new ExportError('Generation failed', 'GENERATION_FAILED');
                const result: ExportResult = {
                    success: false,
                    error: error
                };

                expect(result.success).toBe(false);
                expect(result.error).toBeInstanceOf(ExportError);
                expect(result.error?.code).toBe('GENERATION_FAILED');
                expect(result.filename).toBeUndefined();
            });
        });

        describe('ExportMetadata', () => {
            it('should create valid ExportMetadata with all fields', () => {
                const metadata: ExportMetadata = {
                    exportedAt: '2024-01-01T00:00:00Z',
                    exportedBy: 'user-123',
                    version: '1.0.0',
                    format: 'pptx',
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z',
                    createdBy: 'creator-456',
                    tags: ['test', 'export'],
                    businessPlanId: 'bp-123'
                };

                expect(metadata.exportedBy).toBe('user-123');
                expect(metadata.format).toBe('pptx');
                expect(metadata.tags).toEqual(['test', 'export']);
                expect(metadata.businessPlanId).toBe('bp-123');
                expect(metadata.createdBy).toBe('creator-456');
            });

            it('should create minimal ExportMetadata', () => {
                const metadata: ExportMetadata = {
                    exportedAt: '2024-01-01T00:00:00Z',
                    exportedBy: 'user-456',
                    version: '2.0.0',
                    format: 'pdf'
                };

                expect(metadata.exportedBy).toBe('user-456');
                expect(metadata.format).toBe('pdf');
                expect(metadata.tags).toBeUndefined();
                expect(metadata.businessPlanId).toBeUndefined();
                expect(metadata.createdBy).toBeUndefined();
            });
        });

        describe('PptxSlideConfig', () => {
            it('should create valid PptxSlideConfig with matrix', () => {
                const config: PptxSlideConfig = {
                    matrix: {
                        title: 'Solution Matrix',
                        headers: {
                            verticals: ['Vertical 1', 'Vertical 2'],
                            horizontals: ['Horizontal 1', 'Horizontal 2']
                        },
                        cells: [
                            {
                                text: 'Cell content',
                                isEmpty: false,
                                row: 0,
                                col: 0
                            },
                            {
                                text: '',
                                isEmpty: true,
                                row: 0,
                                col: 1
                            }
                        ]
                    }
                };

                expect(config.matrix?.title).toBe('Solution Matrix');
                expect(config.matrix?.headers.verticals).toHaveLength(2);
                expect(config.matrix?.cells).toHaveLength(2);
                expect(config.roadmap).toBeUndefined();
            });

            it('should create valid PptxSlideConfig with roadmap', () => {
                const config: PptxSlideConfig = {
                    roadmap: {
                        title: 'Project Roadmap',
                        timeline: {
                            startQuarter: 'Q1 2024',
                            endQuarter: 'Q4 2024',
                            quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024']
                        },
                        workstreams: [
                            {
                                name: 'Development',
                                color: '#FF0000',
                                activities: [
                                    {
                                        name: 'Phase 1',
                                        startQuarter: 'Q1 2024',
                                        endQuarter: 'Q2 2024',
                                        status: 'active',
                                        startPos: 0,
                                        width: 2
                                    }
                                ],
                                milestones: [
                                    {
                                        name: 'Release 1.0',
                                        quarter: 'Q2 2024',
                                        status: 'completed',
                                        position: 1
                                    }
                                ]
                            }
                        ]
                    }
                };

                expect(config.roadmap?.title).toBe('Project Roadmap');
                expect(config.roadmap?.timeline.quarters).toHaveLength(4);
                expect(config.roadmap?.workstreams).toHaveLength(1);
                expect(config.matrix).toBeUndefined();
            });

            it('should create empty PptxSlideConfig', () => {
                const config: PptxSlideConfig = {};

                expect(config.matrix).toBeUndefined();
                expect(config.roadmap).toBeUndefined();
            });
        });

        describe('SolutionMatrixExportData', () => {
            it('should create valid SolutionMatrixExportData with all fields', () => {
                const solutionMatrix: SolutionMatrixExportData = {
                    id: 'matrix-123',
                    name: 'Solution Matrix',
                    verticals: ['V1', 'V2'],
                    horizontals: ['H1', 'H2'],
                    cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
                    status: 'active',
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z',
                    solutions: [{ id: 'sol-1', name: 'Solution 1' }],
                    metadata: { version: '1.0' }
                };

                expect(solutionMatrix.id).toBe('matrix-123');
                expect(solutionMatrix.solutions).toHaveLength(1);
                expect(solutionMatrix.metadata).toEqual({ version: '1.0' });
            });

            it('should create SolutionMatrixExportData without optional fields', () => {
                const solutionMatrix: SolutionMatrixExportData = {
                    name: 'Basic Solution Matrix',
                    verticals: ['V1'],
                    horizontals: ['H1'],
                    cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
                    status: 'draft',
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z'
                };

                expect(solutionMatrix.id).toBeUndefined();
                expect(solutionMatrix.solutions).toBeUndefined();
                expect(solutionMatrix.metadata).toBeUndefined();
            });
        });
    });

    describe('Edge cases and validation', () => {
        it('should handle complex nested data structures', () => {
            const complexMatrix: MatrixExportData = {
                name: 'Complex Matrix',
                description: 'A complex matrix with multiple cells and data',
                verticals: ['V1', 'V2', 'V3'],
                horizontals: ['H1', 'H2', 'H3', 'H4'],
                cells: [
                    [
                        { customTexts: ['Text 1', 'Text 2'], customNote: 'Note 1', linkedReferences: ['ref1'], linkedOfferings: ['offer1'], isEmpty: false },
                        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
                        { customTexts: ['Single text'], linkedReferences: ['ref2', 'ref3'], linkedOfferings: [], isEmpty: false },
                        { customTexts: [], linkedReferences: [], linkedOfferings: ['offer2', 'offer3'], isEmpty: false }
                    ],
                    [
                        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
                        { customTexts: ['Complex text with special chars: àéèù'], linkedReferences: [], linkedOfferings: [], isEmpty: false },
                        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
                        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
                    ],
                    [
                        { customTexts: ['Final row'], linkedReferences: [], linkedOfferings: [], isEmpty: false },
                        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
                        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true },
                        { customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }
                    ]
                ],
                voting: {
                    verticalVotes: [5, 3, 8],
                    horizontalVotes: [2, 7, 1, 9]
                },
                status: 'active',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-02T12:30:00Z'
            };

            expect(complexMatrix.cells).toHaveLength(3);
            expect(complexMatrix.cells[0]).toHaveLength(4);
            expect(complexMatrix.voting?.verticalVotes).toHaveLength(3);
            expect(complexMatrix.voting?.horizontalVotes).toHaveLength(4);
        });

        it('should handle large roadmap data', () => {
            const largeRoadmap: RoadmapExportData = {
                startQuarter: 'Q1 2024',
                endQuarter: 'Q4 2025',
                quarters: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024', 'Q1 2025', 'Q2 2025', 'Q3 2025', 'Q4 2025'],
                workstreams: Array.from({ length: 5 }, (_, i) => ({
                    name: `Workstream ${i + 1}`,
                    color: `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`,
                    activities: Array.from({ length: 3 }, (_, j) => ({
                        name: `Activity ${i + 1}.${j + 1}`,
                        description: `Description for activity ${i + 1}.${j + 1}`,
                        startQuarter: `Q${(j % 4) + 1} 2024`,
                        endQuarter: `Q${((j + 1) % 4) + 1} 2024`,
                        status: j % 2 === 0 ? 'active' : 'completed'
                    })),
                    milestones: Array.from({ length: 2 }, (_, k) => ({
                        name: `Milestone ${i + 1}.${k + 1}`,
                        description: `Milestone description ${i + 1}.${k + 1}`,
                        quarter: `Q${(k * 2 + 1)} 2024`,
                        status: k === 0 ? 'completed' : 'pending'
                    }))
                }))
            };

            expect(largeRoadmap.workstreams).toHaveLength(5);
            expect(largeRoadmap.quarters).toHaveLength(8);
            largeRoadmap.workstreams.forEach(ws => {
                expect(ws.activities).toHaveLength(3);
                expect(ws.milestones).toHaveLength(2);
            });
        });

        it('should handle error scenarios with ExportError', () => {
            const errors = [
                new ExportError('Invalid data format', ExportErrorCodes.INVALID_DATA, { field: 'matrix' }),
                new ExportError('Generation process failed', ExportErrorCodes.GENERATION_FAILED),
                new ExportError('File exceeds size limit', ExportErrorCodes.FILE_TOO_LARGE, { size: 50000000 }),
                new ExportError('Format not supported', ExportErrorCodes.UNSUPPORTED_FORMAT, { format: 'xlsx' }),
                new ExportError('Missing required libraries', ExportErrorCodes.MISSING_DEPENDENCIES, { library: 'pptxgenjs' })
            ];

            errors.forEach(error => {
                expect(error).toBeInstanceOf(ExportError);
                expect(error).toBeInstanceOf(Error);
                expect(error.name).toBe('ExportError');
                expect(error.message.length).toBeGreaterThan(0);
                expect(error.code.length).toBeGreaterThan(0);
            });
        });

        it('should handle various date formats in metadata', () => {
            const dateFormats = [
                '2024-01-01T00:00:00.000Z',
                '2024-01-01T12:30:45.123Z',
                '2024-12-31T23:59:59.000Z'
            ];

            dateFormats.forEach(dateStr => {
                const metadata: ExportMetadata = {
                    exportedAt: dateStr,
                    exportedBy: 'test-user',
                    version: '1.0.0',
                    format: 'pptx'
                };

                expect(metadata.exportedAt).toBe(dateStr);
                expect(new Date(metadata.exportedAt).toISOString()).toBe(dateStr);
            });
        });

        it('should handle different status values', () => {
            const statusValues = ['draft', 'active', 'archived', 'deleted', 'pending', 'completed', 'in-progress', 'failed'];

            statusValues.forEach(status => {
                const matrixData: MatrixExportData = {
                    name: `Matrix with ${status} status`,
                    verticals: ['V1'],
                    horizontals: ['H1'],
                    cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
                    status: status,
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z'
                };

                expect(matrixData.status).toBe(status);
            });
        });

        it('should handle empty and null-like values gracefully', () => {
            const cellWithEmptyValues: CellExportData = {
                customTexts: ['', '   ', '\n\t'],
                customNote: '',
                linkedReferences: [],
                linkedOfferings: [],
                isEmpty: false
            };

            expect(cellWithEmptyValues.customTexts).toHaveLength(3);
            expect(cellWithEmptyValues.customNote).toBe('');
            expect(cellWithEmptyValues.linkedReferences).toHaveLength(0);
        });
    });

    describe('Type compatibility and inheritance', () => {
        it('should verify SolutionMatrixExportData extends MatrixExportData', () => {
            const solutionMatrix: SolutionMatrixExportData = {
                name: 'Test Matrix',
                verticals: ['V1'],
                horizontals: ['H1'],
                cells: [[{ customTexts: [], linkedReferences: [], linkedOfferings: [], isEmpty: true }]],
                status: 'active',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z'
            };

            // Should be assignable to MatrixExportData
            const matrixData: MatrixExportData = solutionMatrix;
            expect(matrixData.name).toBe('Test Matrix');
        });

        it('should verify ExportError inheritance chain', () => {
            const error = new ExportError('Test error', 'TEST_CODE');

            expect(error instanceof Error).toBe(true);
            expect(error instanceof ExportError).toBe(true);
            expect(Object.getPrototypeOf(error).constructor.name).toBe('ExportError');
        });

        it('should verify format type compatibility', () => {
            const formatString: string = ExportFormat.PPTX;
            const formatType: ExportFormat = 'pptx';

            expect(formatString).toBe(formatType);
            expect(formatString).toBe('pptx');
        });
    });
});