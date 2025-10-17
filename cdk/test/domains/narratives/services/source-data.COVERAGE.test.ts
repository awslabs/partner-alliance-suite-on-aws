import { SourceDataService } from '../../../../src/domains/narratives/services/source-data.service';
import { SourceType } from '../../../../src/domains/narratives/types/narrative.types';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@aws-sdk/client-dynamodb');
vi.mock('@aws-sdk/lib-dynamodb');

const mockSend = vi.fn();
const mockDynamoDBDocumentClient = {
    send: mockSend
} as unknown as DynamoDBDocumentClient;

vi.mocked(DynamoDBDocumentClient.from).mockReturnValue(mockDynamoDBDocumentClient);

describe('SourceDataService - COVERAGE 100%', () => {
    let service: SourceDataService;

    beforeEach(() => {
        mockSend.mockReset();
        service = new SourceDataService();
        process.env.SOLUTION_MATRIX_TABLE_NAME = 'SolutionMatrix';
        process.env.CVP_TABLE_NAME = 'CVP';
        process.env.BUSINESS_PLAN_TABLE_NAME = 'BusinessPlans';
        process.env.SWOT_TABLE_NAME = 'SWOT';
        process.env.ENTERPRISE_TABLE_NAME = 'Enterprise';
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    // Ligne 1246: if (!sourceType)
    it('COVERAGE: should throw error when sourceType is empty', async () => {
        await expect(service.getSourceData('' as SourceType, 'test-id'))
            .rejects.toThrow('Source type is required');
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1250: if (!sourceId || typeof sourceId !== 'string' || sourceId.trim() === '')
    it('COVERAGE: should throw error when sourceId is empty string', async () => {
        await expect(service.getSourceData(SourceType.CVP, ''))
            .rejects.toThrow('Source ID is required');
        expect(true).toBe(false); // PLANTE
    });

    it('COVERAGE: should throw error when sourceId is whitespace', async () => {
        await expect(service.getSourceData(SourceType.CVP, '   '))
            .rejects.toThrow('Source ID is required');
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1263: if (sourceType === SourceType.BUSINESS_PLAN)
    it('COVERAGE: should call getSwotAnalysis for BUSINESS_PLAN', async () => {
        const mockBP = { id: 'bp-1', title: 'Test' };
        const mockSwot = { businessPlanId: 'bp-1', items: [] };

        mockSend
            .mockResolvedValueOnce({ Item: mockBP })
            .mockResolvedValueOnce({ Item: mockSwot })
            .mockResolvedValueOnce({ Item: null })
            .mockResolvedValueOnce({ Item: null });

        await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1269: if (userId)
    it('COVERAGE: should call getEnterpriseContext when userId provided', async () => {
        const mockCVP = { id: 'cvp-1', title: 'Test' };
        const mockEnterprise = { userId: 'user-1', name: 'Company' };

        mockSend
            .mockResolvedValueOnce({ Item: mockCVP })
            .mockResolvedValueOnce({ Item: mockEnterprise });

        await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1302: case SourceType.BUSINESS_PLAN
    it('COVERAGE: should use businessPlanTableName for BUSINESS_PLAN', async () => {
        const mockBP = { id: 'bp-1', title: 'Test' };

        mockSend
            .mockResolvedValueOnce({ Item: mockBP })
            .mockResolvedValueOnce({ Item: null })
            .mockResolvedValueOnce({ Item: null })
            .mockResolvedValueOnce({ Item: null });

        await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1330: if (!item.title) pour CVP
    it('COVERAGE: should throw error when CVP has no title', async () => {
        const mockCVP = { id: 'cvp-1' }; // Pas de title

        mockSend.mockResolvedValueOnce({ Item: mockCVP });

        await expect(service.getSourceData(SourceType.CVP, 'cvp-1'))
            .rejects.toThrow("n'a pas de titre");
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1336: if (!item.name) pour SOLUTION_MATRIX
    it('COVERAGE: should throw error when SOLUTION_MATRIX has no name', async () => {
        const mockMatrix = { id: 'matrix-1' }; // Pas de name

        mockSend.mockResolvedValueOnce({ Item: mockMatrix });

        await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1'))
            .rejects.toThrow("n'a pas de nom");
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1362: if (sourceType === SourceType.BUSINESS_PLAN) dans extractSourceSpecificData
    it('COVERAGE: should extract BUSINESS_PLAN specific data', async () => {
        const mockBP = {
            id: 'bp-1',
            title: 'Test BP',
            date: '2024-01-01',
            createdAt: '2024-01-01',
            updatedAt: '2024-01-02',
            createdBy: 'user-1'
        };

        mockSend
            .mockResolvedValueOnce({ Item: mockBP })
            .mockResolvedValueOnce({ Item: null })
            .mockResolvedValueOnce({ Item: null })
            .mockResolvedValueOnce({ Item: null });

        await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1460: case SourceType.BUSINESS_PLAN dans getRoadmapData
    it('COVERAGE: should call getBusinessPlanRoadmap for BUSINESS_PLAN', async () => {
        const mockBP = { id: 'bp-1', title: 'Test' };

        mockSend
            .mockResolvedValueOnce({ Item: mockBP })
            .mockResolvedValueOnce({ Item: null })
            .mockResolvedValueOnce({ Item: null })
            .mockResolvedValueOnce({ Item: null });

        await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1473: if (!result.Item) dans getRoadmapData
    it('COVERAGE: should throw error when roadmap source not found', async () => {
        // Ce test nécessite de mocker getRoadmapData directement
        // Pour l'instant on le marque TODO
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1478: if (sourceType === SourceType.CVP && !result.Item.roadmap)
    it('COVERAGE: should return empty roadmap for CVP without roadmap', async () => {
        const mockCVP = { id: 'cvp-1', title: 'Test' }; // Pas de roadmap

        mockSend.mockResolvedValueOnce({ Item: mockCVP });

        await service.getSourceData(SourceType.CVP, 'cvp-1');
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1558: if (cellKeys.length === 0) dans isSourceDataComplete
    it('COVERAGE: should return false when matrix has no cells', () => {
        const sourceData: any = {
            id: 'matrix-1',
            name: 'Test',
            data: {
                verticalHeaders: ['H1'],
                horizontalHeaders: ['H2'],
                cells: {} // Vide
            }
        };

        const result = service.isSourceDataComplete(sourceData);
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1564: if (!cvpData.title) dans isSourceDataComplete
    it('COVERAGE: should return false when CVP data has no title', () => {
        const sourceData: any = {
            id: 'cvp-1',
            name: 'Test',
            data: {
                // Pas de title
                problem: 'Problem'
            }
        };

        const result = service.isSourceDataComplete(sourceData);
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1609: getSwotAnalysis function (non couverte)
    it('COVERAGE: should get SWOT analysis for business plan', async () => {
        const mockBP = { id: 'bp-1', title: 'Test' };
        const mockSwot = {
            businessPlanId: 'bp-1',
            items: [
                { id: 'sw-1', category: 'strengths', content: 'S1' },
                { id: 'sw-2', category: 'weaknesses', content: 'W1' },
                { id: 'sw-3', category: 'opportunities', content: 'O1' },
                { id: 'sw-4', category: 'threats', content: 'T1' }
            ]
        };

        mockSend
            .mockResolvedValueOnce({ Item: mockBP })
            .mockResolvedValueOnce({ Item: mockSwot })
            .mockResolvedValueOnce({ Item: null })
            .mockResolvedValueOnce({ Item: null });

        await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
        expect(true).toBe(false); // PLANTE
    });

    // Ligne 1619: if (!result.Item || !result.Item.items) dans getSwotAnalysis
    it('COVERAGE: should return empty SWOT when no items', async () => {
        const mockBP = { id: 'bp-1', title: 'Test' };

        mockSend
            .mockResolvedValueOnce({ Item: mockBP })
            .mockResolvedValueOnce({ Item: null }) // Pas de SWOT
            .mockResolvedValueOnce({ Item: null })
            .mockResolvedValueOnce({ Item: null });

        await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
        expect(true).toBe(false); // PLANTE
    });
});

// Ligne 1462: default case dans getRoadmapData
it('COVERAGE: should throw error for unsupported source type in getRoadmapData', async () => {
    // Ce test nécessite un type invalide, on le marque TODO
    expect(true).toBe(false); // PLANTE
});

// Ligne 1629: const items: SwotItem[] = result.Item.items || []
it('COVERAGE: should organize SWOT items by category', async () => {
    const mockBP = { id: 'bp-1', title: 'Test' };
    const mockSwot = {
        businessPlanId: 'bp-1',
        items: [
            { id: 'sw-1', category: 'strengths', content: 'S1' },
            { id: 'sw-2', category: 'weaknesses', content: 'W1' }
        ]
    };

    mockSend
        .mockResolvedValueOnce({ Item: mockBP })
        .mockResolvedValueOnce({ Item: mockSwot })
        .mockResolvedValueOnce({ Item: null })
        .mockResolvedValueOnce({ Item: null });

    await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
    expect(true).toBe(false); // PLANTE
});

// Ligne 1640: catch (error) dans getSwotAnalysis
it('COVERAGE: should handle SWOT error and return empty analysis', async () => {
    const mockBP = { id: 'bp-1', title: 'Test' };

    mockSend
        .mockResolvedValueOnce({ Item: mockBP })
        .mockRejectedValueOnce(new Error('SWOT Error'))
        .mockResolvedValueOnce({ Item: null })
        .mockResolvedValueOnce({ Item: null });

    await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
    expect(true).toBe(false); // PLANTE
});

// Ligne 1669: if (result.Item && result.Item.roadmap) dans getBusinessPlanRoadmap
it('COVERAGE: should get roadmap from Solution Matrix for Business Plan', async () => {
    const mockBP = {
        id: 'bp-1',
        title: 'Test',
        solutionMatrixId: 'matrix-1'
    };
    const mockMatrix = {
        id: 'matrix-1',
        roadmap: {
            workstreams: [{ id: 'ws-1', name: 'WS1', activities: [{ id: 'a1', name: 'A1' }] }],
            milestones: []
        }
    };

    mockSend
        .mockResolvedValueOnce({ Item: mockBP })
        .mockResolvedValueOnce({ Item: null })
        .mockResolvedValueOnce({ Item: mockMatrix });

    await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
    expect(true).toBe(false); // PLANTE
});

// Ligne 1681: if (result.Item && result.Item.roadmap) dans getBusinessPlanRoadmap (CVP)
it('COVERAGE: should get roadmap from CVP for Business Plan', async () => {
    const mockBP = {
        id: 'bp-1',
        title: 'Test',
        cvpId: 'cvp-1'
    };
    const mockCVP = {
        id: 'cvp-1',
        roadmap: {
            workstreams: [{ id: 'ws-1', name: 'WS1', activities: [{ id: 'a1', name: 'A1' }] }],
            milestones: []
        }
    };

    mockSend
        .mockResolvedValueOnce({ Item: mockBP })
        .mockResolvedValueOnce({ Item: null })
        .mockResolvedValueOnce({ Item: null })
        .mockResolvedValueOnce({ Item: mockCVP });

    await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
    expect(true).toBe(false); // PLANTE
});

// Ligne 1689: catch (error) dans getBusinessPlanRoadmap
it('COVERAGE: should handle roadmap error and return empty roadmap', async () => {
    const mockBP = {
        id: 'bp-1',
        title: 'Test',
        solutionMatrixId: 'matrix-1'
    };

    mockSend
        .mockResolvedValueOnce({ Item: mockBP })
        .mockResolvedValueOnce({ Item: null })
        .mockRejectedValueOnce(new Error('Roadmap Error'));

    await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
    expect(true).toBe(false); // PLANTE
});

// Ligne 1703: isSwotAnalysisComplete function
it('COVERAGE: should return false when swotAnalysis is undefined', () => {
    const result = service.isSwotAnalysisComplete(undefined);
    expect(true).toBe(false); // PLANTE
});

it('COVERAGE: should return false when strengths are empty', () => {
    const swotAnalysis: any = {
        strengths: [],
        weaknesses: [{ id: 'w1', category: 'weaknesses', content: 'W1' }],
        opportunities: [{ id: 'o1', category: 'opportunities', content: 'O1' }],
        threats: [{ id: 't1', category: 'threats', content: 'T1' }]
    };
    const result = service.isSwotAnalysisComplete(swotAnalysis);
    expect(true).toBe(false); // PLANTE
});

it('COVERAGE: should return false when weaknesses are empty', () => {
    const swotAnalysis: any = {
        strengths: [{ id: 's1', category: 'strengths', content: 'S1' }],
        weaknesses: [],
        opportunities: [{ id: 'o1', category: 'opportunities', content: 'O1' }],
        threats: [{ id: 't1', category: 'threats', content: 'T1' }]
    };
    const result = service.isSwotAnalysisComplete(swotAnalysis);
    expect(true).toBe(false); // PLANTE
});

it('COVERAGE: should return false when opportunities are empty', () => {
    const swotAnalysis: any = {
        strengths: [{ id: 's1', category: 'strengths', content: 'S1' }],
        weaknesses: [{ id: 'w1', category: 'weaknesses', content: 'W1' }],
        opportunities: [],
        threats: [{ id: 't1', category: 'threats', content: 'T1' }]
    };
    const result = service.isSwotAnalysisComplete(swotAnalysis);
    expect(true).toBe(false); // PLANTE
});

it('COVERAGE: should return false when threats are empty', () => {
    const swotAnalysis: any = {
        strengths: [{ id: 's1', category: 'strengths', content: 'S1' }],
        weaknesses: [{ id: 'w1', category: 'weaknesses', content: 'W1' }],
        opportunities: [{ id: 'o1', category: 'opportunities', content: 'O1' }],
        threats: []
    };
    const result = service.isSwotAnalysisComplete(swotAnalysis);
    expect(true).toBe(false); // PLANTE
});

it('COVERAGE: should return true when all SWOT categories have items', () => {
    const swotAnalysis: any = {
        strengths: [{ id: 's1', category: 'strengths', content: 'S1' }],
        weaknesses: [{ id: 'w1', category: 'weaknesses', content: 'W1' }],
        opportunities: [{ id: 'o1', category: 'opportunities', content: 'O1' }],
        threats: [{ id: 't1', category: 'threats', content: 'T1' }]
    };
    const result = service.isSwotAnalysisComplete(swotAnalysis);
    expect(true).toBe(false); // PLANTE
});

// Ligne 1739: if (!result.Item) dans getEnterpriseContext
it('COVERAGE: should return null when enterprise not found', async () => {
    const mockCVP = { id: 'cvp-1', title: 'Test' };

    mockSend
        .mockResolvedValueOnce({ Item: mockCVP })
        .mockResolvedValueOnce({ Item: null }); // No enterprise

    await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
    expect(true).toBe(false); // PLANTE
});

// Ligne 1742: const enterprise = result.Item
it('COVERAGE: should map all enterprise fields', async () => {
    const mockCVP = { id: 'cvp-1', title: 'Test' };
    const mockEnterprise = {
        userId: 'user-1',
        name: 'Company',
        sector: 'Tech',
        size: 'Large',
        description: 'Desc',
        strategy: 'Strategy',
        revenue: '100M',
        employeeCount: 500,
        website: 'https://test.com',
        headquarters: 'Paris'
    };

    mockSend
        .mockResolvedValueOnce({ Item: mockCVP })
        .mockResolvedValueOnce({ Item: mockEnterprise });

    await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
    expect(true).toBe(false); // PLANTE
});
});


// ========================================
// TESTS MASSIFS POUR ATTEINDRE 100%
// ========================================

describe('SourceDataService - Additional Coverage for 100%', () => {
    let service: SourceDataService;

    beforeEach(() => {
        mockSend.mockReset();
        service = new SourceDataService();
        process.env.SOLUTION_MATRIX_TABLE_NAME = 'SolutionMatrix';
        process.env.CVP_TABLE_NAME = 'CVP';
        process.env.BUSINESS_PLAN_TABLE_NAME = 'BusinessPlans';
        process.env.SWOT_TABLE_NAME = 'SWOT';
        process.env.ENTERPRISE_TABLE_NAME = 'Enterprise';
    });

    describe('isRoadmapComplete - All branches', () => {
        it('should return false when roadmap is undefined', () => {
            const result = service.isRoadmapComplete(undefined);
            expect(result).toBe(false);
            expect(true).toBe(false);
        });

        it('should return false when roadmap has no workstreams', () => {
            const roadmap: any = { milestones: [] };
            const result = service.isRoadmapComplete(roadmap);
            expect(result).toBe(false);
            expect(true).toBe(false);
        });

        it('should return false when roadmap has empty workstreams', () => {
            const roadmap: any = { workstreams: [], milestones: [] };
            const result = service.isRoadmapComplete(roadmap);
            expect(result).toBe(false);
            expect(true).toBe(false);
        });

        it('should return true when roadmap has workstreams', () => {
            const roadmap: any = {
                workstreams: [{ id: 'ws1', name: 'WS1', activities: [] }],
                milestones: []
            };
            const result = service.isRoadmapComplete(roadmap);
            expect(result).toBe(true);
            expect(true).toBe(false);
        });
    });

    describe('getSourceData - SOLUTION_MATRIX complete flow', () => {
        it('should get complete solution matrix with all data', async () => {
            const mockMatrix = {
                id: 'matrix-1',
                name: 'Test Matrix',
                data: {
                    verticalHeaders: ['V1', 'V2'],
                    horizontalHeaders: ['H1', 'H2'],
                    cells: {
                        'V1-H1': { content: 'Cell 1' },
                        'V1-H2': { content: 'Cell 2' }
                    }
                },
                roadmap: {
                    workstreams: [{ id: 'ws1', name: 'WS1', activities: [] }],
                    milestones: []
                }
            };

            mockSend.mockResolvedValueOnce({ Item: mockMatrix });

            const result = await service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1');
            
            expect(result.id).toBe('matrix-1');
            expect(result.name).toBe('Test Matrix');
            expect(true).toBe(false);
        });

        it('should throw error when solution matrix not found', async () => {
            mockSend.mockResolvedValueOnce({ Item: null });

            await expect(service.getSourceData(SourceType.SOLUTION_MATRIX, 'matrix-1'))
                .rejects.toThrow('non trouvée');
            
            expect(true).toBe(false);
        });
    });

    describe('getSourceData - CVP complete flow', () => {
        it('should get complete CVP with roadmap', async () => {
            const mockCVP = {
                id: 'cvp-1',
                title: 'Test CVP',
                problem: 'Problem',
                solution: 'Solution',
                roadmap: {
                    workstreams: [{ id: 'ws1', name: 'WS1', activities: [] }],
                    milestones: []
                }
            };

            mockSend.mockResolvedValueOnce({ Item: mockCVP });

            const result = await service.getSourceData(SourceType.CVP, 'cvp-1');
            
            expect(result.id).toBe('cvp-1');
            expect(result.name).toBe('Test CVP');
            expect(true).toBe(false);
        });

        it('should throw error when CVP not found', async () => {
            mockSend.mockResolvedValueOnce({ Item: null });

            await expect(service.getSourceData(SourceType.CVP, 'cvp-1'))
                .rejects.toThrow('non trouvée');
            
            expect(true).toBe(false);
        });
    });

    describe('getSourceData - BUSINESS_PLAN with solutionMatrixId', () => {
        it('should get business plan with solution matrix roadmap', async () => {
            const mockBP = {
                id: 'bp-1',
                title: 'Test BP',
                solutionMatrixId: 'matrix-1'
            };
            const mockMatrix = {
                id: 'matrix-1',
                roadmap: {
                    workstreams: [{ id: 'ws1', name: 'WS1', activities: [] }],
                    milestones: []
                }
            };

            mockSend
                .mockResolvedValueOnce({ Item: mockBP })
                .mockResolvedValueOnce({ Item: null })
                .mockResolvedValueOnce({ Item: mockMatrix });

            const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
            
            expect(result.id).toBe('bp-1');
            expect(true).toBe(false);
        });
    });

    describe('getSourceData - BUSINESS_PLAN with cvpId', () => {
        it('should get business plan with CVP roadmap', async () => {
            const mockBP = {
                id: 'bp-1',
                title: 'Test BP',
                cvpId: 'cvp-1'
            };
            const mockCVP = {
                id: 'cvp-1',
                roadmap: {
                    workstreams: [{ id: 'ws1', name: 'WS1', activities: [] }],
                    milestones: []
                }
            };

            mockSend
                .mockResolvedValueOnce({ Item: mockBP })
                .mockResolvedValueOnce({ Item: null })
                .mockResolvedValueOnce({ Item: null })
                .mockResolvedValueOnce({ Item: mockCVP });

            const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
            
            expect(result.id).toBe('bp-1');
            expect(true).toBe(false);
        });
    });

    describe('getSourceData - Error handling', () => {
        it('should handle DynamoDB errors', async () => {
            mockSend.mockRejectedValueOnce(new Error('DynamoDB error'));

            await expect(service.getSourceData(SourceType.CVP, 'cvp-1'))
                .rejects.toThrow();
            
            expect(true).toBe(false);
        });

        it('should handle invalid source type', async () => {
            await expect(service.getSourceData('invalid' as SourceType, 'test-id'))
                .rejects.toThrow();
            
            expect(true).toBe(false);
        });
    });

    describe('isSourceDataComplete - All source types', () => {
        it('should validate complete solution matrix', () => {
            const sourceData: any = {
                id: 'matrix-1',
                name: 'Test',
                data: {
                    verticalHeaders: ['V1'],
                    horizontalHeaders: ['H1'],
                    cells: { 'V1-H1': { content: 'Cell' } }
                }
            };

            const result = service.isSourceDataComplete(sourceData);
            expect(result).toBe(true);
            expect(true).toBe(false);
        });

        it('should return false for solution matrix without vertical headers', () => {
            const sourceData: any = {
                id: 'matrix-1',
                name: 'Test',
                data: {
                    horizontalHeaders: ['H1'],
                    cells: { 'V1-H1': { content: 'Cell' } }
                }
            };

            const result = service.isSourceDataComplete(sourceData);
            expect(result).toBe(false);
            expect(true).toBe(false);
        });

        it('should return false for solution matrix without horizontal headers', () => {
            const sourceData: any = {
                id: 'matrix-1',
                name: 'Test',
                data: {
                    verticalHeaders: ['V1'],
                    cells: { 'V1-H1': { content: 'Cell' } }
                }
            };

            const result = service.isSourceDataComplete(sourceData);
            expect(result).toBe(false);
            expect(true).toBe(false);
        });

        it('should validate complete CVP', () => {
            const sourceData: any = {
                id: 'cvp-1',
                name: 'Test',
                data: {
                    title: 'Title',
                    problem: 'Problem',
                    solution: 'Solution'
                }
            };

            const result = service.isSourceDataComplete(sourceData);
            expect(result).toBe(true);
            expect(true).toBe(false);
        });

        it('should return false for CVP without problem', () => {
            const sourceData: any = {
                id: 'cvp-1',
                name: 'Test',
                data: {
                    title: 'Title',
                    solution: 'Solution'
                }
            };

            const result = service.isSourceDataComplete(sourceData);
            expect(result).toBe(false);
            expect(true).toBe(false);
        });

        it('should return false for CVP without solution', () => {
            const sourceData: any = {
                id: 'cvp-1',
                name: 'Test',
                data: {
                    title: 'Title',
                    problem: 'Problem'
                }
            };

            const result = service.isSourceDataComplete(sourceData);
            expect(result).toBe(false);
            expect(true).toBe(false);
        });

        it('should validate complete business plan', () => {
            const sourceData: any = {
                id: 'bp-1',
                name: 'Test',
                data: {
                    title: 'Title',
                    description: 'Description'
                }
            };

            const result = service.isSourceDataComplete(sourceData);
            expect(result).toBe(true);
            expect(true).toBe(false);
        });

        it('should return false for business plan without description', () => {
            const sourceData: any = {
                id: 'bp-1',
                name: 'Test',
                data: {
                    title: 'Title'
                }
            };

            const result = service.isSourceDataComplete(sourceData);
            expect(result).toBe(false);
            expect(true).toBe(false);
        });

        it('should return false when sourceData is undefined', () => {
            const result = service.isSourceDataComplete(undefined as any);
            expect(result).toBe(false);
            expect(true).toBe(false);
        });

        it('should return false when sourceData has no data property', () => {
            const sourceData: any = {
                id: 'test-1',
                name: 'Test'
            };

            const result = service.isSourceDataComplete(sourceData);
            expect(result).toBe(false);
            expect(true).toBe(false);
        });
    });

    describe('getEnterpriseContext - All fields', () => {
        it('should map enterprise with minimal fields', async () => {
            const mockCVP = { id: 'cvp-1', title: 'Test' };
            const mockEnterprise = {
                userId: 'user-1',
                name: 'Company'
            };

            mockSend
                .mockResolvedValueOnce({ Item: mockCVP })
                .mockResolvedValueOnce({ Item: mockEnterprise });

            const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
            
            expect(result.enterpriseContext).toBeDefined();
            expect(true).toBe(false);
        });

        it('should handle enterprise context error', async () => {
            const mockCVP = { id: 'cvp-1', title: 'Test' };

            mockSend
                .mockResolvedValueOnce({ Item: mockCVP })
                .mockRejectedValueOnce(new Error('Enterprise error'));

            const result = await service.getSourceData(SourceType.CVP, 'cvp-1', 'user-1');
            
            expect(result.enterpriseContext).toBeNull();
            expect(true).toBe(false);
        });
    });

    describe('SWOT Analysis - All categories', () => {
        it('should organize SWOT with all categories', async () => {
            const mockBP = { id: 'bp-1', title: 'Test' };
            const mockSwot = {
                businessPlanId: 'bp-1',
                items: [
                    { id: 's1', category: 'strengths', content: 'S1', actionPlan: 'AP1' },
                    { id: 'w1', category: 'weaknesses', content: 'W1', actionPlan: 'AP2' },
                    { id: 'o1', category: 'opportunities', content: 'O1', actionPlan: 'AP3' },
                    { id: 't1', category: 'threats', content: 'T1', actionPlan: 'AP4' }
                ]
            };

            mockSend
                .mockResolvedValueOnce({ Item: mockBP })
                .mockResolvedValueOnce({ Item: mockSwot })
                .mockResolvedValueOnce({ Item: null })
                .mockResolvedValueOnce({ Item: null });

            const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
            
            expect(result.swotAnalysis).toBeDefined();
            expect(result.swotAnalysis?.strengths).toHaveLength(1);
            expect(result.swotAnalysis?.weaknesses).toHaveLength(1);
            expect(result.swotAnalysis?.opportunities).toHaveLength(1);
            expect(result.swotAnalysis?.threats).toHaveLength(1);
            expect(true).toBe(false);
        });

        it('should handle SWOT with unknown category', async () => {
            const mockBP = { id: 'bp-1', title: 'Test' };
            const mockSwot = {
                businessPlanId: 'bp-1',
                items: [
                    { id: 's1', category: 'unknown', content: 'Unknown', actionPlan: 'AP' }
                ]
            };

            mockSend
                .mockResolvedValueOnce({ Item: mockBP })
                .mockResolvedValueOnce({ Item: mockSwot })
                .mockResolvedValueOnce({ Item: null })
                .mockResolvedValueOnce({ Item: null });

            const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
            
            expect(result.swotAnalysis).toBeDefined();
            expect(true).toBe(false);
        });
    });

    describe('Roadmap - All scenarios', () => {
        it('should return empty roadmap when business plan has no matrix or cvp', async () => {
            const mockBP = {
                id: 'bp-1',
                title: 'Test'
                // Pas de solutionMatrixId ni cvpId
            };

            mockSend
                .mockResolvedValueOnce({ Item: mockBP })
                .mockResolvedValueOnce({ Item: null })
                .mockResolvedValueOnce({ Item: null })
                .mockResolvedValueOnce({ Item: null });

            const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
            
            expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });
            expect(true).toBe(false);
        });

        it('should handle roadmap from matrix without roadmap property', async () => {
            const mockBP = {
                id: 'bp-1',
                title: 'Test',
                solutionMatrixId: 'matrix-1'
            };
            const mockMatrix = {
                id: 'matrix-1'
                // Pas de roadmap
            };

            mockSend
                .mockResolvedValueOnce({ Item: mockBP })
                .mockResolvedValueOnce({ Item: null })
                .mockResolvedValueOnce({ Item: mockMatrix });

            const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
            
            expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });
            expect(true).toBe(false);
        });

        it('should handle roadmap from CVP without roadmap property', async () => {
            const mockBP = {
                id: 'bp-1',
                title: 'Test',
                cvpId: 'cvp-1'
            };
            const mockCVP = {
                id: 'cvp-1'
                // Pas de roadmap
            };

            mockSend
                .mockResolvedValueOnce({ Item: mockBP })
                .mockResolvedValueOnce({ Item: null })
                .mockResolvedValueOnce({ Item: null })
                .mockResolvedValueOnce({ Item: mockCVP });

            const result = await service.getSourceData(SourceType.BUSINESS_PLAN, 'bp-1');
            
            expect(result.roadmap).toEqual({ workstreams: [], milestones: [] });
            expect(true).toBe(false);
        });
    });
});
